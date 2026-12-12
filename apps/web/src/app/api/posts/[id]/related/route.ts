import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@repo/db";
import { getRelatedArticles, LineageItem } from "@/lib/attention";
import { evaluateContentSignal } from "@/lib/contentSignal";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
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
      _count: {
        select: { likes: true, comments: true, reposts: true, insightThreads: true },
      },
    };

    // Dual-pool indexed lookup (never selects contentHtml):
    // 1) Topic-matched pool spanning BOTH newer updates & older foundational predecessors across full DB
    // 2) Broad recent pool for cross-domain bridges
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
            take: 180,
          })
        : Promise.resolve([]),
      prisma.post.findMany({
        where: { id: { not: anchor.id } },
        select: candidateSelect,
        orderBy: { publishedAt: "desc" },
        take: 100,
      }),
    ]);

    const mergedMap = new Map<string, (typeof bridgePool)[number]>();
    for (const p of [...topicPool, ...bridgePool]) {
      if (!mergedMap.has(p.id)) {
        // Keep lineage strictly technical (filter out funding/PR/pop-fluff)
        if (!evaluateContentSignal(p).isBusinessOrFluff) {
          mergedMap.set(p.id, p);
        }
      }
    }

    const candidates = Array.from(mergedMap.values());
    const { newerUpdates, predecessors, continuations, bridges } = getRelatedArticles(
      anchor,
      candidates,
      4
    );

    const serialize = (
      p: (typeof candidates)[number] &
        Partial<LineageItem<(typeof candidates)[number]>> & {
          bridgeDomain?: string;
        }
    ) => ({
      id: p.id,
      title: p.title,
      url: p.url,
      author: p.author,
      excerpt: p.excerpt,
      imageUrl: p.imageUrl,
      publishedAt: p.publishedAt,
      wordCount: p.wordCount,
      reflectionPrompt: p.reflectionPrompt,
      attentionScore: p.attentionScore ?? 0,
      relationType: p.relationType || null,
      deltaDays: typeof p.deltaDays === "number" ? p.deltaDays : null,
      bridgeDomain: p.bridgeDomain || null,
      source: {
        id: p.source.id,
        name: p.source.name,
        siteUrl: p.source.siteUrl,
        region: p.source.region,
        contentPolicy: p.source.contentPolicy,
      },
      tags: p.tags.map((pt) => ({
        id: pt.tag.id,
        slug: pt.tag.slug,
        label: pt.tag.label,
        domain: pt.tag.domain,
        weight: pt.weight,
      })),
      domains: Array.from(new Set(p.tags.map((pt) => pt.tag.domain))),
      isLiked: false,
      isSaved: false,
      bookmarkLabel: null,
      isReposted: false,
      isRead: false,
      likesCount: p._count?.likes || 0,
      commentsCount: p._count?.comments || 0,
      repostsCount: p._count?.reposts || 0,
      threadsCount: p._count?.insightThreads || 0,
    });

    return NextResponse.json(
      {
        newerUpdates: newerUpdates.map(serialize),
        predecessors: predecessors.map(serialize),
        continuations: continuations.map(serialize),
        bridges: bridges.map(serialize),
      },
      {
        headers: { "Cache-Control": "private, max-age=180" },
      }
    );
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Failed to load related articles", details: err.message },
      { status: 500 }
    );
  }
}
