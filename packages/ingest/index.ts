import Parser from 'rss-parser';
import { JSDOM } from 'jsdom';
import { Readability } from '@mozilla/readability';
import {
  prisma,
  classifyArticle,
  buildTermVector,
  generateReflectionPrompt,
  isOpenContentPolicy,
  trimAttributedExcerpt,
} from '@repo/db';

export const DEFAULT_MAX_AGE_DAYS = 90;
const FEED_TIMEOUT_MS = 10_000;
const CONCURRENCY = 12;
const MAX_ITEMS_PER_FEED = 25;

export type IngestTier = 'fast' | 'daily' | 'standard' | 'all';

const VALID_TIERS = new Set<IngestTier>(['fast', 'daily', 'standard', 'all']);

export function parseTierArg(
  argv: string[] = process.argv.slice(2),
  envTier: string | undefined = process.env.INGEST_TIER
): IngestTier {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--tier=')) {
      const val = arg.slice('--tier='.length).trim().toLowerCase() as IngestTier;
      if (VALID_TIERS.has(val)) return val;
    } else if (arg === '--tier' && argv[i + 1]) {
      const val = argv[i + 1].trim().toLowerCase() as IngestTier;
      if (VALID_TIERS.has(val)) return val;
    }
  }
  const fromEnv = (envTier || '').trim().toLowerCase() as IngestTier;
  if (VALID_TIERS.has(fromEnv)) return fromEnv;
  return 'all';
}

export function buildConditionalHeaders(source: {
  etag?: string | null;
  lastModified?: string | null;
}): Record<string, string> {
  const headers: Record<string, string> = {
    'User-Agent': 'CoreFeedBot/1.0 (+https://corefeed-plum.vercel.app)',
    Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
  };
  if (source.etag) headers['If-None-Match'] = source.etag;
  if (source.lastModified) headers['If-Modified-Since'] = source.lastModified;
  return headers;
}

interface CustomFeedItem {
  contentEncoded?: string;
  mediaContent?: { $?: { url?: string } } | Array<{ $?: { url?: string } }>;
  mediaThumbnail?: { $?: { url?: string } } | Array<{ $?: { url?: string } }>;
}

const parser = new Parser<Record<string, never>, CustomFeedItem>({
  customFields: {
    item: [
      ['content:encoded', 'contentEncoded'],
      ['media:content', 'mediaContent'],
      ['media:thumbnail', 'mediaThumbnail'],
    ],
  },
});

export function extractImageUrl(
  item: Parser.Item & CustomFeedItem,
  rawHtml: string
): string | null {
  if (item.enclosure?.url && (!item.enclosure.type || item.enclosure.type.startsWith('image/'))) {
    return item.enclosure.url;
  }

  const mediaCandidates = [item.mediaContent, item.mediaThumbnail];
  for (const media of mediaCandidates) {
    if (!media) continue;
    const list = Array.isArray(media) ? media : [media];
    for (const entry of list) {
      const url = entry?.$?.url;
      if (url && /^https?:\/\//i.test(url)) {
        return url;
      }
    }
  }

  if (rawHtml) {
    const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
    let match: RegExpExecArray | null;
    while ((match = imgRegex.exec(rawHtml)) !== null) {
      const candidate = match[1];
      if (
        candidate &&
        /^https?:\/\//i.test(candidate) &&
        !/pixel|tracker|beacon|1x1|gravatar|feedburner|stat\?/i.test(candidate)
      ) {
        return candidate;
      }
    }
  }

  return null;
}

export function isWithinFreshnessWindow(
  publishedAt: Date,
  maxAgeDays: number = DEFAULT_MAX_AGE_DAYS,
  now: Date = new Date()
): boolean {
  if (Number.isNaN(publishedAt.getTime())) return false;
  const ageMs = now.getTime() - publishedAt.getTime();
  if (ageMs < -48 * 60 * 60 * 1000) return false;
  return ageMs <= maxAgeDays * 24 * 60 * 60 * 1000;
}

function cleanHtml(
  html: string,
  url: string
): { contentHtml: string; wordCount: number; excerpt: string; plainText: string } {
  const dom = new JSDOM(html, { url });
  const reader = new Readability(dom.window.document);
  const article = reader.parse();

  if (!article) {
    const plain = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return {
      contentHtml: html,
      wordCount: plain ? plain.split(/\s+/).length : 0,
      excerpt: plain.slice(0, 240) + (plain.length > 240 ? '...' : ''),
      plainText: plain,
    };
  }

  const plainText = article.textContent.replace(/\s+/g, ' ').trim();
  const wordCount = plainText ? plainText.split(/\s+/).length : 0;
  const excerpt = plainText.slice(0, 240) + (plainText.length > 240 ? '...' : '');

  return {
    contentHtml: article.content,
    wordCount,
    excerpt,
    plainText,
  };
}

export interface IngestSummary {
  tier: IngestTier;
  sourcesChecked: number;
  sourcesSucceeded: number;
  sourcesNotModified: number;
  postsCreated: number;
  postsUpdated: number;
  postsSkippedOld: number;
  errors: { source: string; message: string }[];
}

export async function runIngestion(
  maxAgeDays: number = DEFAULT_MAX_AGE_DAYS,
  tier: IngestTier = 'all'
): Promise<IngestSummary> {
  console.log(
    `Starting tiered ingestion [tier=${tier}] (freshness window: ${maxAgeDays} days)...`
  );

  const [sources, allTags] = await Promise.all([
    prisma.source.findMany({
      where: tier === 'all' ? {} : { syncTier: tier },
      include: {
        tags: {
          include: { tag: true },
        },
      },
    }),
    prisma.tag.findMany({ select: { id: true, slug: true } }),
  ]);

  const tagIdBySlug = new Map(allTags.map((t) => [t.slug, t.id]));

  const summary: IngestSummary = {
    tier,
    sourcesChecked: sources.length,
    sourcesSucceeded: 0,
    sourcesNotModified: 0,
    postsCreated: 0,
    postsUpdated: 0,
    postsSkippedOld: 0,
    errors: [],
  };

  const now = new Date();

  async function processSource(source: (typeof sources)[number]) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FEED_TIMEOUT_MS);

    try {
      const response = await fetch(source.feedUrl, {
        signal: controller.signal,
        headers: buildConditionalHeaders(source),
      });

      if (response.status === 304) {
        summary.sourcesSucceeded += 1;
        summary.sourcesNotModified += 1;
        await prisma.source.update({
          where: { id: source.id },
          data: { lastSyncedAt: new Date() },
        });
        console.log(`↷ ${source.name} (304 Not Modified — skipped)`);
        return;
      }

      if (!response.ok) {
        throw new Error(`Status code ${response.status}`);
      }

      const xml = await response.text();
      const feed = await parser.parseString(xml);
      summary.sourcesSucceeded += 1;

      const nextEtag = response.headers.get('etag');
      const nextLastModified = response.headers.get('last-modified');

      await prisma.source.update({
        where: { id: source.id },
        data: {
          etag: nextEtag || source.etag,
          lastModified: nextLastModified || source.lastModified,
          lastSyncedAt: new Date(),
        },
      });

      const items = feed.items.slice(0, MAX_ITEMS_PER_FEED);
      for (const item of items) {
        if (!item.link) continue;

        const rawDate = item.isoDate || item.pubDate;
        const publishedAt = rawDate ? new Date(rawDate) : now;

        if (!isWithinFreshnessWindow(publishedAt, maxAgeDays, now)) {
          summary.postsSkippedOld += 1;
          continue;
        }

        const rawContent = item.contentEncoded || item.content || item.summary || '';
        const imageUrl = extractImageUrl(item, rawContent);
        const title = (item.title || 'Untitled').trim();

        const existing = await prisma.post.findUnique({
          where: { url: item.link },
          select: { id: true, imageUrl: true, termVector: true, reflectionPrompt: true, excerpt: true },
        });

        if (existing) {
          if (!existing.termVector || !existing.reflectionPrompt || (!existing.imageUrl && imageUrl)) {
            const excerptStr = existing.excerpt || (item.contentSnippet || '').replace(/\s+/g, ' ').trim();
            const classified = classifyArticle(title, excerptStr);
            const termVector = buildTermVector(title, excerptStr);
            const reflectionPrompt = generateReflectionPrompt(title, classified);

            await prisma.post.update({
              where: { id: existing.id },
              data: {
                imageUrl: existing.imageUrl || imageUrl,
                termVector,
                reflectionPrompt,
              },
            });

            const contentTagRows = classified
              .map((c) => {
                const tagId = tagIdBySlug.get(c.slug);
                return tagId
                  ? { postId: existing.id, tagId, weight: c.weight, origin: 'content' }
                  : null;
              })
              .filter((r): r is NonNullable<typeof r> => Boolean(r));

            if (contentTagRows.length > 0) {
              await prisma.postTag.createMany({
                data: contentTagRows,
                skipDuplicates: true,
              });
            }
            summary.postsUpdated += 1;
          }
          continue;
        }

        const isOpenSource = isOpenContentPolicy(source.contentPolicy);
        let contentHtml: string | null = null;
        let wordCount: number | null = null;
        let plainBody = '';
        let excerpt = (item.contentSnippet || '').replace(/\s+/g, ' ').trim();

        if (isOpenSource && rawContent && rawContent.trim().length > 80) {
          // Open-access abstracts (arXiv, bioRxiv, PLOS), public-domain NASA/NREL,
          // and open-source GitHub release changelogs render cleanly in-app.
          const cleaned = cleanHtml(rawContent, item.link);
          contentHtml = cleaned.contentHtml;
          wordCount = cleaned.wordCount;
          plainBody = cleaned.plainText;
          if (!excerpt) {
            excerpt = cleaned.excerpt;
          }
        } else if (rawContent) {
          // Publisher-friendly excerpt-only mode: never persist full third-party HTML.
          // Strip tags in memory strictly for classification, word-count estimate, and short excerpt.
          plainBody = rawContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
          if (!excerpt) {
            excerpt = plainBody;
          }
        }

        if (!wordCount && (plainBody || rawContent)) {
          const plain = plainBody || rawContent.replace(/<[^>]+>/g, ' ').trim();
          wordCount = plain ? Math.max(80, plain.split(/\s+/).length) : 250;
        }

        const attributedExcerpt = trimAttributedExcerpt(excerpt);
        const classified = classifyArticle(title, attributedExcerpt, plainBody);
        const termVector = buildTermVector(title, attributedExcerpt, plainBody);
        const reflectionPrompt = generateReflectionPrompt(title, classified);

        let post: { id: string };
        try {
          post = await prisma.post.create({
            data: {
              sourceId: source.id,
              title,
              url: item.link,
              author: item.creator || (item as { author?: string }).author || source.name,
              publishedAt,
              excerpt: attributedExcerpt,
              contentHtml,
              imageUrl,
              wordCount: wordCount || 300,
              termVector,
              reflectionPrompt,
            },
            select: { id: true },
          });
        } catch (createErr: unknown) {
          // Gracefully skip concurrent duplicate-URL race conditions (Prisma P2002)
          if ((createErr as { code?: string })?.code === 'P2002') {
            continue;
          }
          throw createErr;
        }

        const postTagMap = new Map<string, { weight: number; origin: string }>();
        for (const st of source.tags) {
          postTagMap.set(st.tagId, { weight: 0.65, origin: 'source' });
        }
        for (const c of classified) {
          const tagId = tagIdBySlug.get(c.slug);
          if (tagId) {
            postTagMap.set(tagId, { weight: c.weight, origin: 'content' });
          }
        }

        if (postTagMap.size > 0) {
          await prisma.postTag.createMany({
            data: Array.from(postTagMap.entries()).map(([tagId, meta]) => ({
              postId: post.id,
              tagId,
              weight: meta.weight,
              origin: meta.origin,
            })),
            skipDuplicates: true,
          });
        }

        summary.postsCreated += 1;
      }

      console.log(`✓ ${source.name} (${items.length}/${feed.items.length} checked)`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      summary.errors.push({ source: source.name, message });
      console.error(`✗ ${source.name}: ${message}`);
    } finally {
      clearTimeout(timer);
    }
  }

  for (let i = 0; i < sources.length; i += CONCURRENCY) {
    const batch = sources.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map((source) => processSource(source)));
  }

  console.log(
    `Ingestion finished [tier=${tier}]: ${summary.postsCreated} created, ${summary.postsUpdated} enriched, ${summary.sourcesNotModified} unchanged (304), ${summary.postsSkippedOld} older than ${maxAgeDays}d skipped (${summary.sourcesSucceeded}/${summary.sourcesChecked} feeds ok).`
  );
  return summary;
}

const isMainModule =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  (process.argv[1].endsWith('index.ts') || process.argv[1].endsWith('index.js'));

if (isMainModule) {
  const tier = parseTierArg();
  runIngestion(DEFAULT_MAX_AGE_DAYS, tier)
    .then(async () => {
      await prisma.$disconnect();
      process.exit(0);
    })
    .catch(async (e) => {
      console.error(e);
      await prisma.$disconnect();
      process.exit(1);
    });
}
