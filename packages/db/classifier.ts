import { TAXONOMY_TAGS, TaxonomyTag } from "./taxonomy";

export interface ClassifiedTag {
  slug: string;
  label: string;
  domain: string;
  pillar: string;
  weight: number; // normalized [0.45 .. 1.0]
}

const STOPWORDS = new Set([
  "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are",
  "as", "at", "be", "because", "been", "before", "being", "below", "between", "both", "but",
  "by", "can", "could", "did", "do", "does", "doing", "down", "during", "each", "few", "for",
  "from", "further", "had", "has", "have", "having", "he", "her", "here", "hers", "herself",
  "him", "himself", "his", "how", "i", "if", "in", "into", "is", "it", "its", "itself", "just",
  "me", "more", "most", "my", "myself", "new", "no", "nor", "not", "now", "of", "off", "on",
  "once", "only", "or", "other", "our", "ours", "out", "over", "own", "same", "she", "should",
  "so", "some", "such", "than", "that", "the", "their", "theirs", "them", "themselves", "then",
  "there", "these", "they", "this", "those", "through", "to", "too", "under", "until", "up",
  "using", "very", "was", "we", "were", "what", "when", "where", "which", "while", "who",
  "whom", "why", "will", "with", "would", "you", "your", "yours", "how", "build", "building",
  "making", "make", "next", "year", "years", "today", "says", "said", "post", "blog", "article",
  "read", "learn", "part", "one", "two", "three", "first", "second", "third", "also", "many",
  "much", "well", "like", "use", "used", "via", "get", "way", "best", "top", "why", "look",
]);

// Build a flat lookup of domain vocabulary tokens for TF-IDF domain boosting
const DOMAIN_VOCAB_TOKENS = new Set<string>();
for (const tag of TAXONOMY_TAGS) {
  for (const kw of tag.keywords) {
    for (const part of kw.toLowerCase().split(/[^a-z0-9+#-]+/)) {
      if (part.length >= 2) DOMAIN_VOCAB_TOKENS.add(part);
    }
  }
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function countKeywordHits(text: string, keyword: string): number {
  if (!text) return 0;
  const escaped = escapeRegex(keyword.toLowerCase());
  // Word-boundary match where start/end are alphanumeric; fallback to space-delimited for symbols like C++
  const prefix = /^[a-z0-9]/i.test(keyword) ? "\\b" : "";
  const suffix = /[a-z0-9]$/i.test(keyword) ? "\\b" : "";
  const regex = new RegExp(`${prefix}${escaped}${suffix}`, "gi");
  const matches = text.match(regex);
  return matches ? Math.min(4, matches.length) : 0;
}

/**
 * Real deterministic multi-domain weighted classifier across all 20 domains & 50+ sub-topics.
 * Scores title (3x), excerpt (1.5x), and optional body (0.6x) to detect interrelated fields.
 */
export function classifyArticle(
  title: string,
  excerpt: string = "",
  bodyText: string = ""
): ClassifiedTag[] {
  const cleanTitle = (title || "").toLowerCase();
  const cleanExcerpt = (excerpt || "").toLowerCase();
  const cleanBody = (bodyText || "").slice(0, 4000).toLowerCase();

  const rawScored: { tag: TaxonomyTag; score: number }[] = [];

  for (const tag of TAXONOMY_TAGS) {
    let score = 0;
    let distinctMatched = 0;

    for (const kw of tag.keywords) {
      const isPhrase = kw.includes(" ") || kw.includes("-");
      const phraseMultiplier = isPhrase ? 1.8 : 1.0;

      const titleHits = countKeywordHits(cleanTitle, kw);
      const excerptHits = countKeywordHits(cleanExcerpt, kw);
      const bodyHits = countKeywordHits(cleanBody, kw);

      if (titleHits > 0 || excerptHits > 0 || bodyHits > 0) {
        distinctMatched += 1;
        score +=
          (titleHits * 3.0 + excerptHits * 1.5 + bodyHits * 0.6) * phraseMultiplier;
      }
    }

    // Require meaningful signal: either title match, phrase match, or >= 2 distinct keyword hits
    if (score >= 2.2 || (distinctMatched >= 2 && score >= 1.8)) {
      rawScored.push({ tag, score });
    }
  }

  if (rawScored.length === 0) return [];

  rawScored.sort((a, b) => b.score - a.score);
  const topScore = rawScored[0].score;

  // Keep up to 7 strongest matches spanning interrelated domains
  return rawScored
    .slice(0, 7)
    .map(({ tag, score }) => {
      const normalized = Math.max(0.45, Math.min(1.0, Number((score / topScore).toFixed(2))));
      return {
        slug: tag.slug,
        label: tag.label,
        domain: tag.domain,
        pillar: tag.pillar,
        weight: normalized,
      };
    })
    .filter((entry) => entry.weight >= 0.45);
}

/**
 * Builds an L2-normalized sparse TF-IDF term vector (top 45 technical terms) across all 20 domains
 * for real article-to-article scaled dot-product / cosine attention similarity.
 */
export function buildTermVector(
  title: string,
  excerpt: string = "",
  bodyText: string = ""
): Record<string, number> {
  const counts = new Map<string, number>();

  const addText = (text: string, weight: number) => {
    if (!text) return;
    const tokens = text
      .toLowerCase()
      .replace(/https?:\/\/\S+/g, " ")
      .split(/[^a-z0-9+#.-]+/)
      .map((t) => t.replace(/^\.+|\.+$/g, ""))
      .filter((t) => t.length >= 2 && t.length <= 28 && !STOPWORDS.has(t) && !/^\d+$/.test(t));

    // Unigrams
    for (const token of tokens) {
      const domainBoost = DOMAIN_VOCAB_TOKENS.has(token) ? 2.4 : 1.0;
      counts.set(token, (counts.get(token) || 0) + weight * domainBoost);
    }

    // Technical bigrams from title & excerpt for sharp phrase attention (e.g. "llm_inference", "dairy_fermentation")
    if (weight >= 1.2) {
      for (let i = 0; i < tokens.length - 1; i++) {
        const a = tokens[i];
        const b = tokens[i + 1];
        if (DOMAIN_VOCAB_TOKENS.has(a) || DOMAIN_VOCAB_TOKENS.has(b)) {
          const bigram = `${a}_${b}`;
          counts.set(bigram, (counts.get(bigram) || 0) + weight * 1.4);
        }
      }
    }
  };

  addText(title, 3.0);
  addText(excerpt, 1.5);
  addText(bodyText.slice(0, 3500), 0.5);

  if (counts.size === 0) return {};

  // Log-scaled TF weights, keep top 45 highest-signal terms
  const scored = Array.from(counts.entries())
    .map(([term, raw]) => [term, 1 + Math.log(raw)] as const)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 45);

  // L2 normalize so cosine similarity is a fast exact dot product
  const norm = Math.sqrt(scored.reduce((sum, [, v]) => sum + v * v, 0));
  if (norm === 0) return {};

  const vector: Record<string, number> = {};
  for (const [term, val] of scored) {
    vector[term] = Number((val / norm).toFixed(4));
  }
  return vector;
}

/**
 * Generates an article-grounded critical-thinking & application prompt from real title/domains.
 */
export function generateReflectionPrompt(
  title: string,
  matchedTags: ClassifiedTag[]
): string {
  const cleanTitle = (title || "this article").trim().replace(/[.?!]+$/, "");
  const uniqueDomains = Array.from(new Set(matchedTags.map((t) => t.domain)));
  const topLabel = matchedTags[0]?.label || "this field";

  if (uniqueDomains.length >= 2) {
    return `This piece bridges ${uniqueDomains[0]} and ${uniqueDomains[1]}. What is the core constraint or breakthrough in "${cleanTitle}", and how could ideas from one domain transfer into your own work?`;
  }

  if (/how|why|building|scaling|designing|architecture|optimiz/i.test(cleanTitle)) {
    return `In "${cleanTitle}", what key engineering trade-off or failure mode stands out to you, and where could you apply (or challenge) this approach in a real system?`;
  }

  return `After reading "${cleanTitle}", what assumption in ${topLabel} did this update for you — and what follow-up question or experiment would you test next?`;
}
