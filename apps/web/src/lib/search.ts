export function tokenizeSearchQuery(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .trim()
        .toLowerCase()
        .split(/[^a-z0-9+#.-]+/)
        .map((t) => t.replace(/^\.+|\.+$/g, ""))
        .filter((t) => t.length >= 2)
    )
  ).slice(0, 6);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function buildPrismaSearchWhere(tokens: string[], mode: "and" | "or" = "and"): any {
  if (tokens.length === 0) return {};

  const tokenClauses = tokens.map((token) => ({
    OR: [
      { title: { contains: token, mode: "insensitive" } },
      { excerpt: { contains: token, mode: "insensitive" } },
      { author: { contains: token, mode: "insensitive" } },
      { source: { name: { contains: token, mode: "insensitive" } } },
      {
        tags: {
          some: {
            tag: {
              OR: [
                { label: { contains: token, mode: "insensitive" } },
                { domain: { contains: token, mode: "insensitive" } },
                { slug: { contains: token, mode: "insensitive" } },
              ],
            },
          },
        },
      },
    ],
  }));

  if (tokenClauses.length === 1) return tokenClauses[0];
  return mode === "and" ? { AND: tokenClauses } : { OR: tokenClauses };
}

export interface SearchablePost {
  title: string;
  excerpt: string | null;
  author?: string | null;
  publishedAt: Date | string;
  source: { name: string };
  tags: { tag: { label: string; domain?: string; slug: string } }[];
}

export function scoreSearchRelevance(
  post: SearchablePost,
  rawQuery: string,
  tokens: string[],
  now: Date = new Date()
): number {
  const q = rawQuery.trim().toLowerCase();
  const title = (post.title || "").toLowerCase();
  const excerpt = (post.excerpt || "").toLowerCase();
  const author = (post.author || "").toLowerCase();
  const sourceName = (post.source?.name || "").toLowerCase();
  const tagText = post.tags
    .map((t) => `${t.tag.label} ${t.tag.domain || ""} ${t.tag.slug}`)
    .join(" ")
    .toLowerCase();

  let score = 0;

  // Exact full phrase boost
  if (q.length >= 2) {
    if (title.includes(q)) score += 140;
    else if (sourceName.includes(q) || tagText.includes(q)) score += 70;
    else if (excerpt.includes(q)) score += 45;
  }

  // Per-token matching score
  let matchedTokens = 0;
  for (const token of tokens) {
    let hit = false;
    if (title.includes(token)) {
      score += 42;
      hit = true;
    }
    if (sourceName.includes(token) || tagText.includes(token)) {
      score += 28;
      hit = true;
    }
    if (excerpt.includes(token) || author.includes(token)) {
      score += 14;
      hit = true;
    }
    if (hit) matchedTokens += 1;
  }

  // Bonus when every token matched
  if (tokens.length > 1 && matchedTokens === tokens.length) {
    score += 55;
  }

  // Mild freshness tiebreaker
  const ageHours = Math.max(
    0,
    (now.getTime() - new Date(post.publishedAt).getTime()) / (1000 * 60 * 60)
  );
  score += 18 * Math.exp(-ageHours / 168);

  return score;
}
