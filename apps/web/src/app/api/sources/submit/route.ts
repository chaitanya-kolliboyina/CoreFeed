import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import {
  prisma,
  classifyArticle,
  buildTermVector,
  generateReflectionPrompt,
  resolveContentPolicy,
  isOpenContentPolicy,
} from "@repo/db";
import { parseFeedXml } from "@/lib/ingest";

const ALLOWED_REGIONS = new Set(["Global", "US", "India", "China & Asia", "Europe"]);

function isSafePublicUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { name, feedUrl, siteUrl, region = "Global" } = await request.json();
    const cleanName = typeof name === "string" ? name.trim() : "";
    const parsedFeed = isSafePublicUrl(typeof feedUrl === "string" ? feedUrl.trim() : "");

    if (!cleanName || !parsedFeed) {
      return NextResponse.json(
        { error: "Please enter a valid blog name and public HTTP/HTTPS RSS or Atom URL." },
        { status: 400 }
      );
    }

    const cleanRegion = ALLOWED_REGIONS.has(region) ? region : "Global";
    const parsedSite =
      typeof siteUrl === "string" && siteUrl.trim()
        ? isSafePublicUrl(siteUrl.trim())
        : null;
    const resolvedSiteUrl = parsedSite ? parsedSite.toString() : `${parsedFeed.protocol}//${parsedFeed.host}/`;

    // Live-validate the RSS/Atom XML before adding to catalog
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8_000);
    let xml = "";
    try {
      const res = await fetch(parsedFeed.toString(), {
        signal: controller.signal,
        headers: {
          "User-Agent": "CoreFeedBot/1.0 (+https://corefeed.app)",
          Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        },
        cache: "no-store",
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: `Feed returned HTTP ${res.status}. Double-check the RSS/Atom URL.` },
          { status: 400 }
        );
      }
      xml = await res.text();
    } finally {
      clearTimeout(timer);
    }

    const parsedItems = parseFeedXml(xml, cleanName);
    if (parsedItems.length === 0) {
      return NextResponse.json(
        { error: "No valid RSS or Atom articles were found at that URL." },
        { status: 400 }
      );
    }

    // Auto-classify the source's domains from its latest titles/excerpts
    const combinedTitles = parsedItems.map((i) => i.title).join(" ");
    const combinedExcerpts = parsedItems.map((i) => i.excerpt).join(" ");
    const detected = classifyArticle(combinedTitles, combinedExcerpts);

    const allTags = await prisma.tag.findMany({ select: { id: true, slug: true } });
    const tagIdBySlug = new Map(allTags.map((t) => [t.slug, t.id]));
    const sourceTagIds = detected
      .slice(0, 4)
      .map((c) => tagIdBySlug.get(c.slug))
      .filter((id): id is string => Boolean(id));

    const contentPolicy = resolveContentPolicy(parsedFeed.toString());

    const source = await prisma.source.upsert({
      where: { feedUrl: parsedFeed.toString() },
      update: { name: cleanName, siteUrl: resolvedSiteUrl, region: cleanRegion, contentPolicy },
      create: {
        name: cleanName,
        feedUrl: parsedFeed.toString(),
        siteUrl: resolvedSiteUrl,
        region: cleanRegion,
        hasFullFeed: parsedItems.some((i) => Boolean(i.contentHtml)),
        contentPolicy,
        tags: {
          create: sourceTagIds.map((tagId) => ({ tagId })),
        },
      },
      include: {
        tags: { include: { tag: true } },
      },
    });

    // Follow it automatically for the submitting user
    await prisma.userSource.upsert({
      where: {
        userId_sourceId: { userId: session.user.id, sourceId: source.id },
      },
      update: {},
      create: { userId: session.user.id, sourceId: source.id },
    });

    // Ingest its latest articles right away (within 60 days)
    const now = Date.now();
    let ingestedCount = 0;
    for (const item of parsedItems.slice(0, 10)) {
      if (now - item.publishedAt.getTime() > 60 * 24 * 60 * 60 * 1000) continue;
      const exists = await prisma.post.findUnique({ where: { url: item.url }, select: { id: true } });
      if (exists) continue;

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

      const tagRows = new Map<string, { weight: number; origin: string }>();
      for (const st of source.tags) tagRows.set(st.tagId, { weight: 0.65, origin: "source" });
      for (const c of classified) {
        const tagId = tagIdBySlug.get(c.slug);
        if (tagId) tagRows.set(tagId, { weight: c.weight, origin: "content" });
      }
      if (tagRows.size > 0) {
        await prisma.postTag.createMany({
          data: Array.from(tagRows.entries()).map(([tagId, meta]) => ({
            postId: created.id,
            tagId,
            weight: meta.weight,
            origin: meta.origin,
          })),
          skipDuplicates: true,
        });
      }
      ingestedCount += 1;
    }

    return NextResponse.json({
      source: {
        id: source.id,
        name: source.name,
        siteUrl: source.siteUrl,
        region: source.region,
        tags: source.tags.map((t) => ({
          id: t.tag.id,
          slug: t.tag.slug,
          label: t.tag.label,
          domain: t.tag.domain,
        })),
        isFollowed: true,
      },
      ingestedCount,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Could not validate or add feed", details: err.message },
      { status: 500 }
    );
  }
}
