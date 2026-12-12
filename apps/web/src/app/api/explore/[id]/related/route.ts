import { NextResponse } from "next/server";
import { prisma } from "@repo/db";
import { getRelatedArticles } from "@/lib/attention";
import { evaluateContentSignal } from "@/lib/contentSignal";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const anchor = await prisma.post.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        sourceId: true,
        title: true,
        publishedAt: true,
        wordCount: true,
        termVector: true,
        tags: {
          select: {
            tagId: true,
            weight: true,
            tag: { select: { id: true, slug: true, label: true, domain: true } },
          },
        },
      },
    });

    if (!anchor) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    const anchorTagIds = anchor.tags.map((t) => t.tagId);
    const candidateSelect = {
      id: true,
      sourceId: true,
      title: true,
      url: true,
      author: true,
      excerpt: true,
      imageUrl: true,
      publishedAt: true,
      wordCount: true,
      reflectionPrompt: true,
      termVector: true,
      source: {
        select: { id: true, name: true, siteUrl: true, feedUrl: true, region: true, contentPolicy: true },
      },
      tags: {
        select: {
          tagId: true,
          weight: true,
          tag: { select: { id: true, slug: true, label: true, domain: true } },
        },
      },
    };

    const [topicPool, bridgePool] = await Promise.all([
      anchorTagIds.length > 0
        ? prisma.post.findMany({
            where: {
              id: { not: anchor.id },
              OR: [
                { tags: { some: { tagId: { in: anchorTagIds } } } },
                { sourceId: anchor.sourceId },
              ],
            },
            select: candidateSelect,
            orderBy: { publishedAt: "desc" },
            take: 160,
          })
        : Promise.resolve([]),
      prisma.post.findMany({
        where: { id: { not: anchor.id } },
        select: candidateSelect,
        orderBy: { publishedAt: "desc" },
        take: 80,
      }),
    ]);

    const mergedMap = new Map<string, (typeof bridgePool)[number]>();
    for (const p of [...topicPool, ...bridgePool]) {
      if (!mergedMap.has(p.id) && !evaluateContentSignal(p).isBusinessOrFluff) {
        mergedMap.set(p.id, p);
      }
    }

    const candidates = Array.from(mergedMap.values());
    const { newerUpdates, predecessors, bridges } = getRelatedArticles(anchor, candidates, 3);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const serialize = (p: any) => ({
      id: p.id,
      title: p.title,
      url: p.url,
      author: p.author,
      excerpt: p.excerpt,
      imageUrl: p.imageUrl,
      publishedAt: new Date(p.publishedAt).toISOString(),
      wordCount: p.wordCount,
      reflectionPrompt: p.reflectionPrompt,
      deltaDays: typeof p.deltaDays === "number" ? p.deltaDays : null,
      bridgeDomain: p.bridgeDomain || null,
      source: {
        id: p.source.id,
        name: p.source.name,
        siteUrl: p.source.siteUrl,
        region: p.source.region,
        contentPolicy: p.source.contentPolicy,
      },
      tags: p.tags.slice(0, 4).map((pt: { tag: { id: string; slug: string; label: string; domain: string } }) => ({
        id: pt.tag.id,
        slug: pt.tag.slug,
        label: pt.tag.label,
        domain: pt.tag.domain,
      })),
      domains: Array.from(new Set(p.tags.map((pt: { tag: { domain: string } }) => pt.tag.domain))),
    });

    return NextResponse.json(
      {
        newerUpdates: newerUpdates.map(serialize),
        predecessors: predecessors.map(serialize),
        bridges: bridges.map(serialize),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=180, stale-while-revalidate=360",
        },
      }
    );
  } catch (error) {
    console.error("Public related lineage error:", error);
    return NextResponse.json({ error: "Failed to load article timeline" }, { status: 500 });
  }
}
