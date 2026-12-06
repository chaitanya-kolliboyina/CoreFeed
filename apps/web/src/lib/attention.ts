export interface AttentionCandidate {
  id: string;
  title: string;
  publishedAt: Date | string;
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

  // Iterate over the smaller map for O(min(|A|, |B|)) speed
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
  const freshness = Math.exp(-ageHours / (14 * 24)); // 14-day half-life

  return Number((0.6 * semanticSim + 0.25 * tagSim + 0.15 * freshness).toFixed(4));
}

export function getPrimaryDomain(post: AttentionCandidate): string {
  if (!post.tags || post.tags.length === 0) return "General";
  const sorted = [...post.tags].sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1));
  return sorted[0]?.tag.domain || "General";
}

export interface RelatedArticlesResult<T extends AttentionCandidate> {
  continuations: (T & { attentionScore: number })[];
  bridges: (T & { attentionScore: number; bridgeDomain: string })[];
}

/**
 * Splits attention-ranked neighbors into:
 *  - continuations: highest semantic/topic continuity to keep learning in flow
 *  - bridges: high semantic similarity across an ADJACENT domain (cross-domain skill transfer)
 */
export function getRelatedArticles<T extends AttentionCandidate>(
  anchor: AttentionCandidate,
  candidates: T[],
  limitPerGroup: number = 4,
  now: Date = new Date()
): RelatedArticlesResult<T> {
  const anchorDomain = getPrimaryDomain(anchor);
  const scored = candidates
    .filter((c) => c.id !== anchor.id)
    .map((candidate) => ({
      item: candidate,
      attentionScore: computeArticleAttention(anchor, candidate, now),
      primaryDomain: getPrimaryDomain(candidate),
      semanticOnly: cosineSimilarity(
        parseTermVector(anchor.termVector),
        parseTermVector(candidate.termVector)
      ),
    }))
    .filter((c) => c.attentionScore >= 0.14);

  const continuations = scored
    .filter((c) => c.primaryDomain === anchorDomain || c.attentionScore >= 0.28)
    .sort((a, b) => b.attentionScore - a.attentionScore)
    .slice(0, limitPerGroup)
    .map((c) => ({ ...c.item, attentionScore: c.attentionScore }));

  const usedIds = new Set(continuations.map((c) => c.id));

  const bridges = scored
    .filter((c) => !usedIds.has(c.item.id) && c.primaryDomain !== anchorDomain && c.semanticOnly >= 0.06)
    .sort((a, b) => b.semanticOnly - a.semanticOnly)
    .slice(0, limitPerGroup)
    .map((c) => ({
      ...c.item,
      attentionScore: c.attentionScore,
      bridgeDomain: c.primaryDomain,
    }));

  return { continuations, bridges };
}
