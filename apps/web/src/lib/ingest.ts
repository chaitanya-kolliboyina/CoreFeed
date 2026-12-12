import {
  prisma,
  classifyArticle,
  buildTermVector,
  generateReflectionPrompt,
  isOpenContentPolicy,
  trimAttributedExcerpt,
} from "@repo/db";

const FEED_TIMEOUT_MS = 8_000;
const CONCURRENCY = 12;
const DEFAULT_MAX_AGE_DAYS = 90;
const MAX_ITEMS_PER_FEED = 20;

export interface ParsedFeedItem {
  title: string;
  url: string;
  author: string | null;
  publishedAt: Date;
  excerpt: string;
  contentHtml: string | null;
  imageUrl: string | null;
  wordCount: number;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function extractTagContent(block: string, tagNames: string[]): string {
  for (const tag of tagNames) {
    const escaped = tag.replace(":", "\\:");
    const regex = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, "i");
    const match = block.match(regex);
    if (match && match[1]) {
      return decodeXmlEntities(match[1]).trim();
    }
  }
  return "";
}

function extractAtomLink(block: string): string {
  const altMatch =
    block.match(/<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']+)["'][^>]*>/i) ||
    block.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']alternate["'][^>]*>/i);
  if (altMatch?.[1]) return decodeXmlEntities(altMatch[1]).trim();

  const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*>/i);
  if (hrefMatch?.[1]) return decodeXmlEntities(hrefMatch[1]).trim();

  return extractTagContent(block, ["link", "guid"]);
}

export function extractImageFromXml(block: string, htmlContent: string): string | null {
  const attrPatterns = [
    /<enclosure[^>]+url=["']([^"']+)["'][^>]*>/i,
    /<media:content[^>]+url=["']([^"']+)["'][^>]*>/i,
    /<media:thumbnail[^>]+url=["']([^"']+)["'][^>]*>/i,
    /<itunes:image[^>]+href=["']([^"']+)["'][^>]*>/i,
  ];

  for (const pattern of attrPatterns) {
    const match = block.match(pattern);
    const url = match?.[1] ? decodeXmlEntities(match[1]).trim() : "";
    if (url && /^https?:\/\//i.test(url) && !/\.mp3$|\.m4a$|\.mp4$/i.test(url)) {
      return url;
    }
  }

  if (htmlContent) {
    const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
    let match: RegExpExecArray | null;
    while ((match = imgRegex.exec(htmlContent)) !== null) {
      const candidate = decodeXmlEntities(match[1]).trim();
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

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseFeedXml(xml: string, defaultAuthor: string): ParsedFeedItem[] {
  const isAtom = /<entry[\s>]/i.test(xml) && !/<item[\s>]/i.test(xml);
  const blockRegex = isAtom
    ? /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi
    : /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  const items: ParsedFeedItem[] = [];
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(xml)) !== null && items.length < MAX_ITEMS_PER_FEED) {
    const block = match[1];
    const title = stripHtml(extractTagContent(block, ["title"]));
    const url = isAtom
      ? extractAtomLink(block)
      : extractTagContent(block, ["link"]) || extractAtomLink(block);

    if (!url || !/^https?:\/\//i.test(url)) continue;

    const rawDate = extractTagContent(block, ["pubDate", "published", "updated", "dc:date"]);
    const publishedAt = rawDate ? new Date(rawDate) : new Date();
    if (Number.isNaN(publishedAt.getTime())) continue;

    const rawHtml =
      extractTagContent(block, ["content:encoded", "content", "description", "summary"]) || "";
    const plainText = stripHtml(rawHtml);
    const excerpt = trimAttributedExcerpt(plainText);
    const wordCount = plainText ? Math.max(80, plainText.split(/\s+/).length) : 250;
    const author =
      stripHtml(extractTagContent(block, ["dc:creator", "author", "name"])) || defaultAuthor;
    const imageUrl = extractImageFromXml(block, rawHtml);

    items.push({
      title: title || "Untitled",
      url,
      author,
      publishedAt,
      excerpt,
      contentHtml: rawHtml.trim().length > 80 ? rawHtml : null,
      imageUrl,
      wordCount,
    });
  }

  return items;
}

export type SyncTier = "fast" | "daily" | "standard" | "all";

export interface LiveSyncResult {
  tier: SyncTier;
  sourcesChecked: number;
  sourcesSucceeded: number;
  sourcesNotModified: number;
  postsCreated: number;
  postsUpdated: number;
  syncedAt: string;
}

export async function syncLiveFeeds(
  maxAgeDays: number = DEFAULT_MAX_AGE_DAYS,
  tier: SyncTier = "all"
): Promise<LiveSyncResult> {
  const [sources, allTags] = await Promise.all([
    prisma.source.findMany({
      where: tier === "all" ? {} : { syncTier: tier },
      include: { tags: true },
    }),
    prisma.tag.findMany({ select: { id: true, slug: true } }),
  ]);

  const tagIdBySlug = new Map(allTags.map((t) => [t.slug, t.id]));
  const now = new Date();
  const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;
  let sourcesSucceeded = 0;
  let sourcesNotModified = 0;
  let postsCreated = 0;
  let postsUpdated = 0;

  async function syncSource(source: (typeof sources)[number]) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FEED_TIMEOUT_MS);

    try {
      const headers: Record<string, string> = {
        "User-Agent": "CoreFeedBot/1.0 (+https://corefeed-plum.vercel.app)",
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
      };
      if (source.etag) headers["If-None-Match"] = source.etag;
      if (source.lastModified) headers["If-Modified-Since"] = source.lastModified;

      const response = await fetch(source.feedUrl, {
        signal: controller.signal,
        headers,
        cache: "no-store",
      });

      if (response.status === 304) {
        sourcesSucceeded += 1;
        sourcesNotModified += 1;
        await prisma.source.update({
          where: { id: source.id },
          data: { lastSyncedAt: new Date() },
        });
        return;
      }

      if (!response.ok) return;
      const xml = await response.text();
      const parsedItems = parseFeedXml(xml, source.name);
      sourcesSucceeded += 1;

      await prisma.source.update({
        where: { id: source.id },
        data: {
          etag: response.headers.get("etag") || source.etag,
          lastModified: response.headers.get("last-modified") || source.lastModified,
          lastSyncedAt: new Date(),
        },
      });

      for (const item of parsedItems) {
        const ageMs = now.getTime() - item.publishedAt.getTime();
        if (ageMs > maxAgeMs || ageMs < -48 * 60 * 60 * 1000) continue;

        const existing = await prisma.post.findUnique({
          where: { url: item.url },
          select: { id: true, imageUrl: true, termVector: true },
        });

        if (existing) {
          if (!existing.termVector || (!existing.imageUrl && item.imageUrl)) {
            const classified = classifyArticle(item.title, item.excerpt);
            const termVector = buildTermVector(item.title, item.excerpt);
            const reflectionPrompt = generateReflectionPrompt(item.title, classified);

            await prisma.post.update({
              where: { id: existing.id },
              data: {
                imageUrl: existing.imageUrl || item.imageUrl,
                termVector,
                reflectionPrompt,
              },
            });
            postsUpdated += 1;
          }
          continue;
        }

        const classified = classifyArticle(item.title, item.excerpt);
        const termVector = buildTermVector(item.title, item.excerpt);
        const reflectionPrompt = generateReflectionPrompt(item.title, classified);
        const allowInAppContent = isOpenContentPolicy(source.contentPolicy);

        const created = await prisma.post.create({
          data: {
            sourceId: source.id,
            title: item.title,
            url: item.url,
            author: item.author,
            publishedAt: item.publishedAt,
            excerpt: item.excerpt,
            contentHtml: allowInAppContent ? item.contentHtml : null,
            imageUrl: item.imageUrl,
            wordCount: item.wordCount,
            termVector,
            reflectionPrompt,
          },
        });

        const tagWeights = new Map<string, { weight: number; origin: string }>();
        for (const st of source.tags) {
          tagWeights.set(st.tagId, { weight: 0.65, origin: "source" });
        }
        for (const c of classified) {
          const tagId = tagIdBySlug.get(c.slug);
          if (tagId) {
            tagWeights.set(tagId, { weight: c.weight, origin: "content" });
          }
        }

        if (tagWeights.size > 0) {
          await prisma.postTag.createMany({
            data: Array.from(tagWeights.entries()).map(([tagId, meta]) => ({
              postId: created.id,
              tagId,
              weight: meta.weight,
              origin: meta.origin,
            })),
            skipDuplicates: true,
          });
        }

        postsCreated += 1;
      }
    } catch {
      // Skip unreachable or slow feeds without failing the whole sync
    } finally {
      clearTimeout(timer);
    }
  }

  for (let i = 0; i < sources.length; i += CONCURRENCY) {
    const batch = sources.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map((src) => syncSource(src)));
  }

  return {
    tier,
    sourcesChecked: sources.length,
    sourcesSucceeded,
    sourcesNotModified,
    postsCreated,
    postsUpdated,
    syncedAt: new Date().toISOString(),
  };
}
