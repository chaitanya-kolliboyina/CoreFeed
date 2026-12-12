export type ContentPolicy = 'open' | 'excerpt_only';

/**
 * Sources whose RSS/Atom summaries, scientific abstracts, or release changelogs
 * are explicitly open-access, public domain, or API-distributed for in-app display.
 *
 * Every copyrighted company engineering blog, newsletter, and commercial publication
 * defaults to `"excerpt_only"` (short attributed snippet + prominent outbound link).
 */
const OPEN_CONTENT_URL_PATTERNS: RegExp[] = [
  // arXiv open-access scientific preprint abstracts (explicit API feed)
  /^https?:\/\/(export\.)?arxiv\.org\//i,
  // bioRxiv open-access biology preprint abstracts
  /^https?:\/\/(connect\.)?biorxiv\.org\//i,
  // GitHub open-source software release notes & commit feeds
  /^https?:\/\/github\.com\/[^/]+\/[^/]+\/(releases|commits\/[^/]+)\.atom/i,
  // PLOS strictly CC-BY 4.0 open-access peer-reviewed journals
  /^https?:\/\/journals\.plos\.org\//i,
  // US Federal Government public-domain scientific releases (17 U.S.C. § 105)
  /^https?:\/\/(www\.)?(jpl\.)?nasa\.gov\//i,
  /^https?:\/\/(www\.)?nrel\.gov\//i,
];

export const MAX_ATTRIBUTED_EXCERPT_CHARS = 260;

export function resolveContentPolicy(feedUrl: string): ContentPolicy {
  const normalized = (feedUrl || '').trim();
  if (OPEN_CONTENT_URL_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return 'open';
  }
  return 'excerpt_only';
}

export function isOpenContentPolicy(policy?: string | null): boolean {
  return policy === 'open';
}

export function trimAttributedExcerpt(
  rawText: string,
  maxChars: number = MAX_ATTRIBUTED_EXCERPT_CHARS
): string {
  const clean = (rawText || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (clean.length <= maxChars) return clean;
  const sliced = clean.slice(0, maxChars).replace(/\s+\S*$/, '').trim();
  return `${sliced || clean.slice(0, maxChars).trim()}...`;
}
