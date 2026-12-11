export interface AttentionCandidate {
  id: string;
  sourceId?: string;
  title: string;
  publishedAt: Date | string;
  wordCount?: number | null;
  termVector?: unknown;
  tags: {
    tagId: string;
    weight?: number;
    tag: {
      id: string;
      slug: string;
      label: string;
      domain?: string;
    };
  }[];
}

export function parseTermVector(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return raw as Record<string, number>;
}

/**
 * Exact dot product on L2-normalized sparse TF-IDF vectors -> cosine similarity in [0, 1].
 */
export function cosineSimilarity(
  vecA: Record<string, number>,
  vecB: Record<string, number>
): number {
  const keysA = Object.keys(vecA);
  const keysB = Object.keys(vecB);
  if (keysA.length === 0 || keysB.length === 0) return 0;

  const [small, large] = keysA.length <= keysB.length ? [vecA, vecB] : [vecB, vecA];
  let dot = 0;
  for (const key in small) {
    if (key in large) {
      dot += small[key] * large[key];
    }
  }
  return Math.max(0, Math.min(1, dot));
}

/**
 * Weighted Jaccard-like tag & domain overlap between two articles.
 */
export function weightedTagOverlap(
  a: AttentionCandidate["tags"],
  b: AttentionCandidate["tags"]
): number {
  if (a.length === 0 || b.length === 0) return 0;

  const mapA = new Map(a.map((t) => [t.tagId, t.weight ?? 1.0]));
  const mapB = new Map(b.map((t) => [t.tagId, t.weight ?? 1.0]));

  let intersection = 0;
  let union = 0;
  const allIds = Array.from(
    new Set([...Array.from(mapA.keys()), ...Array.from(mapB.keys())])
  );

  for (const id of allIds) {
    const wa = mapA.get(id) ?? 0;
    const wb = mapB.get(id) ?? 0;
    intersection += Math.min(wa, wb);
    union += Math.max(wa, wb);
  }

  return union > 0 ? intersection / union : 0;
}

const TITLE_STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "into", "over", "using",
  "how", "why", "what", "when", "your", "our", "new", "more", "about", "part",
  "building", "scale", "scaling", "engineering", "blog", "post", "release", "update",
]);

function extractTitleEntities(title: string): Set<string> {
  const tokens = title
    .toLowerCase()
    .replace(/[^a-z0-9.+-]+/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !TITLE_STOPWORDS.has(t));
  return new Set(tokens);
}

function titleEntityOverlap(titleA: string, titleB: string): number {
  const a = extractTitleEntities(titleA);
  const b = extractTitleEntities(titleB);
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  a.forEach((tok) => {
    if (b.has(tok)) shared += 1;
  });
  return shared / Math.min(a.size, b.size);
}

/**
 * Scaled dot-product style article attention score in [0, 1]:
 *   Attn(q, k) = 0.60 * cos(v_q, v_k) + 0.25 * weightedTagOverlap(q, k) + 0.15 * freshness(k)
 */
export function computeArticleAttention(
  anchor: AttentionCandidate,
  candidate: AttentionCandidate,
  now: Date = new Date()
): number {
  const vecQ = parseTermVector(anchor.termVector);
  const vecK = parseTermVector(candidate.termVector);
  const semanticSim = cosineSimilarity(vecQ, vecK);
  const tagSim = weightedTagOverlap(anchor.tags, candidate.tags);

  const ageHours = Math.max(
    0,
    (now.getTime() - new Date(candidate.publishedAt).getTime()) / (1000 * 60 * 60)
  );
  const freshness = Math.exp(-ageHours / (14 * 24));

  return Number((0.6 * semanticSim + 0.25 * tagSim + 0.15 * freshness).toFixed(4));
}

/**
 * Time-invariant lineage similarity used to connect:
 *  - Newer Updates (published AFTER anchor on the same topic/entity/series)
 *  - Foundational Predecessors (published BEFORE anchor for deeper background)
 */
export function computeLineageSimilarity(
  anchor: AttentionCandidate,
  candidate: AttentionCandidate
): { score: number; semanticOnly: number; entityOverlap: number } {
  const vecQ = parseTermVector(anchor.termVector);
  const vecK = parseTermVector(candidate.termVector);
  const semanticOnly = cosineSimilarity(vecQ, vecK);
  const tagSim = weightedTagOverlap(anchor.tags, candidate.tags);
  const entityOverlap = titleEntityOverlap(anchor.title, candidate.title);
  const sameSourceBonus =
    anchor.sourceId && candidate.sourceId && anchor.sourceId === candidate.sourceId ? 0.08 : 0;

  const score = Math.min(
    1,
    0.55 * semanticOnly + 0.25 * tagSim + 0.18 * entityOverlap + sameSourceBonus
  );

  return {
    score: Number(score.toFixed(4)),
    semanticOnly: Number(semanticOnly.toFixed(4)),
    entityOverlap: Number(entityOverlap.toFixed(4)),
  };
}

export function getPrimaryDomain(post: AttentionCandidate): string {
  if (!post.tags || post.tags.length === 0) return "General";
  const sorted = [...post.tags].sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1));
  return sorted[0]?.tag.domain || "General";
}

export type LineageItem<T extends AttentionCandidate> = T & {
  attentionScore: number;
  relationType: "update" | "predecessor" | "bridge";
  deltaDays: number;
  bridgeDomain?: string;
};

export interface RelatedArticlesResult<T extends AttentionCandidate> {
  newerUpdates: LineageItem<T>[];
  predecessors: LineageItem<T>[];
  continuations: (T & { attentionScore: number })[];
  bridges: (T & { attentionScore: number; bridgeDomain: string })[];
}

const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_DAY_MS = 24 * ONE_HOUR_MS;

/**
 * Splits semantically & topically linked articles into 3 reader-focused tracks:
 *  1. newerUpdates: newer developments / follow-ups published AFTER the current article
 *  2. predecessors: earlier foundational context / prior parts published BEFORE the current article
 *  3. bridges: cross-domain conceptual links in adjacent disciplines
 */
export function getRelatedArticles<T extends AttentionCandidate>(
  anchor: AttentionCandidate,
  candidates: T[],
  limitPerGroup: number = 4,
  now: Date = new Date()
): RelatedArticlesResult<T> {
  const anchorDomain = getPrimaryDomain(anchor);
  const anchorTime = new Date(anchor.publishedAt).getTime();

  const scored = candidates
    .filter((c) => c.id !== anchor.id)
    .map((candidate) => {
      const lineage = computeLineageSimilarity(anchor, candidate);
      const attn = computeArticleAttention(anchor, candidate, now);
      const candTime = new Date(candidate.publishedAt).getTime();
      const deltaMs = candTime - anchorTime;
      const deltaDays = Math.max(0, Math.round(Math.abs(deltaMs) / ONE_DAY_MS));
      const depthBoost = (candidate.wordCount || 0) >= 600 ? 0.05 : 0;

      return {
        item: candidate,
        lineageScore: lineage.score,
        attentionScore: attn,
        semanticOnly: lineage.semanticOnly,
        entityOverlap: lineage.entityOverlap,
        primaryDomain: getPrimaryDomain(candidate),
        deltaMs,
        deltaDays,
        depthBoost,
      };
    })
    .filter((c) => c.lineageScore >= 0.14 || c.attentionScore >= 0.18);

  const isSameTrack = (c: (typeof scored)[number]) =>
    c.primaryDomain === anchorDomain || c.lineageScore >= 0.24 || c.entityOverlap >= 0.25;

  // 1. Newer Updates (published at or AFTER anchor — what happened next!)
  const newerUpdates: LineageItem<T>[] = scored
    .filter((c) => c.deltaMs >= 0 && isSameTrack(c))
    .sort((a, b) => {
      const scoreA = a.lineageScore + 0.1 * a.attentionScore;
      const scoreB = b.lineageScore + 0.1 * b.attentionScore;
      return scoreB - scoreA;
    })
    .slice(0, limitPerGroup)
    .map((c) => ({
      ...c.item,
      attentionScore: c.lineageScore,
      relationType: "update" as const,
      deltaDays: c.deltaDays,
    }));

  const usedIds = new Set(newerUpdates.map((p) => p.id));

  // 2. Foundational Predecessors (published BEFORE anchor — deeper background & prior parts!)
  const predecessors: LineageItem<T>[] = scored
    .filter((c) => !usedIds.has(c.item.id) && c.deltaMs < 0 && isSameTrack(c))
    .sort((a, b) => {
      const scoreA = a.lineageScore + a.depthBoost;
      const scoreB = b.lineageScore + b.depthBoost;
      return scoreB - scoreA;
    })
    .slice(0, limitPerGroup)
    .map((c) => ({
      ...c.item,
      attentionScore: c.lineageScore,
      relationType: "predecessor" as const,
      deltaDays: c.deltaDays,
    }));

  predecessors.forEach((p) => usedIds.add(p.id));

  // Backward-compatible combined continuations list (newer first, then predecessors)
  const continuations = [...newerUpdates, ...predecessors]
    .slice(0, limitPerGroup)
    .map((c) => ({ ...c, attentionScore: c.attentionScore }));

  // 3. Cross-Domain Bridges (adjacent disciplines sharing real semantic concepts)
  const bridges = scored
    .filter(
      (c) =>
        !usedIds.has(c.item.id) &&
        c.primaryDomain !== anchorDomain &&
        (c.semanticOnly >= 0.06 || c.entityOverlap >= 0.2)
    )
    .sort((a, b) => b.semanticOnly + b.entityOverlap * 0.4 - (a.semanticOnly + a.entityOverlap * 0.4))
    .slice(0, limitPerGroup)
    .map((c) => ({
      ...c.item,
      attentionScore: c.lineageScore,
      bridgeDomain: c.primaryDomain,
    }));

  return { newerUpdates, predecessors, continuations, bridges };
}
