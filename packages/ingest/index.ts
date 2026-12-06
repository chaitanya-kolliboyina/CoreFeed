import Parser from 'rss-parser';
import { JSDOM } from 'jsdom';
import { Readability } from '@mozilla/readability';
import { prisma } from '@repo/db';

export const DEFAULT_MAX_AGE_DAYS = 30;
const FEED_TIMEOUT_MS = 10_000;
const CONCURRENCY = 6;

interface CustomFeedItem {
  contentEncoded?: string;
  mediaContent?: { $?: { url?: string } } | Array<{ $?: { url?: string } }>;
  mediaThumbnail?: { $?: { url?: string } } | Array<{ $?: { url?: string } }>;
}

const parser = new Parser<Record<string, never>, CustomFeedItem>({
  timeout: FEED_TIMEOUT_MS,
  headers: {
    'User-Agent': 'CoreFeedBot/1.0 (+https://corefeed.app)',
    Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
  },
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
  // 1. Standard RSS enclosure
  if (item.enclosure?.url && (!item.enclosure.type || item.enclosure.type.startsWith('image/'))) {
    return item.enclosure.url;
  }

  // 2. media:content or media:thumbnail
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

  // 3. First valid <img> inside HTML content (ignore 1x1 tracking pixels)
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
  // Allow slight future clock skew (up to 48h), reject items older than maxAgeDays
  if (ageMs < -48 * 60 * 60 * 1000) return false;
  return ageMs <= maxAgeDays * 24 * 60 * 60 * 1000;
}

function cleanHtml(
  html: string,
  url: string
): { contentHtml: string; wordCount: number; excerpt: string } {
  const dom = new JSDOM(html, { url });
  const reader = new Readability(dom.window.document);
  const article = reader.parse();

  if (!article) {
    const plain = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return {
      contentHtml: html,
      wordCount: plain ? plain.split(/\s+/).length : 0,
      excerpt: plain.slice(0, 220) + (plain.length > 220 ? '...' : ''),
    };
  }

  const text = article.textContent.replace(/\s+/g, ' ').trim();
  const wordCount = text ? text.split(/\s+/).length : 0;
  const excerpt = text.slice(0, 220) + (text.length > 220 ? '...' : '');

  return {
    contentHtml: article.content,
    wordCount,
    excerpt,
  };
}

export interface IngestSummary {
  sourcesChecked: number;
  sourcesSucceeded: number;
  postsCreated: number;
  postsUpdated: number;
  postsSkippedOld: number;
  errors: { source: string; message: string }[];
}

export async function runIngestion(maxAgeDays: number = DEFAULT_MAX_AGE_DAYS): Promise<IngestSummary> {
  console.log(`Starting feed ingestion (freshness window: ${maxAgeDays} days)...`);

  const sources = await prisma.source.findMany({
    include: {
      tags: {
        include: {
          tag: true,
        },
      },
    },
  });

  const summary: IngestSummary = {
    sourcesChecked: sources.length,
    sourcesSucceeded: 0,
    postsCreated: 0,
    postsUpdated: 0,
    postsSkippedOld: 0,
    errors: [],
  };

  const now = new Date();

  async function processSource(source: (typeof sources)[number]) {
    try {
      const feed = await parser.parseURL(source.feedUrl);
      summary.sourcesSucceeded += 1;

      const items = feed.items.slice(0, 25);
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

        const existing = await prisma.post.findUnique({
          where: { url: item.link },
          select: { id: true, imageUrl: true },
        });

        if (existing) {
          // Backfill thumbnail if missing
          if (!existing.imageUrl && imageUrl) {
            await prisma.post.update({
              where: { id: existing.id },
              data: { imageUrl },
            });
            summary.postsUpdated += 1;
          }
          continue;
        }

        const isLongFeed = rawContent.length > 1000;
        let contentHtml: string | null = null;
        let wordCount: number | null = null;
        let excerpt = (item.contentSnippet || '').replace(/\s+/g, ' ').trim();

        if ((source.hasFullFeed || isLongFeed) && rawContent) {
          const cleaned = cleanHtml(rawContent, item.link);
          contentHtml = cleaned.contentHtml;
          wordCount = cleaned.wordCount;
          if (!excerpt) {
            excerpt = cleaned.excerpt;
          }
        }

        if (!excerpt && rawContent) {
          excerpt = rawContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        }

        if (!wordCount && rawContent) {
          const plain = rawContent.replace(/<[^>]+>/g, ' ').trim();
          wordCount = plain ? plain.split(/\s+/).length : 250;
        }

        const post = await prisma.post.create({
          data: {
            sourceId: source.id,
            title: (item.title || 'Untitled').trim(),
            url: item.link,
            author: item.creator || (item as { author?: string }).author || source.name,
            publishedAt,
            excerpt: excerpt.slice(0, 300),
            contentHtml,
            imageUrl,
            wordCount: wordCount || 300,
          },
        });

        if (source.tags.length > 0) {
          await prisma.postTag.createMany({
            data: source.tags.map((st) => ({
              postId: post.id,
              tagId: st.tagId,
            })),
            skipDuplicates: true,
          });
        }

        summary.postsCreated += 1;
      }

      console.log(`✓ ${source.name} (${feed.items.length} items checked)`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      summary.errors.push({ source: source.name, message });
      console.error(`✗ ${source.name}: ${message}`);
    }
  }

  for (let i = 0; i < sources.length; i += CONCURRENCY) {
    const batch = sources.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map((source) => processSource(source)));
  }

  console.log(
    `Ingestion finished: ${summary.postsCreated} created, ${summary.postsUpdated} backfilled, ${summary.postsSkippedOld} older than ${maxAgeDays}d skipped (${summary.sourcesSucceeded}/${summary.sourcesChecked} feeds ok).`
  );
  return summary;
}

const isMainModule =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  (process.argv[1].endsWith('index.ts') || process.argv[1].endsWith('index.js'));

if (isMainModule) {
  runIngestion()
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
