import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@repo/db";
import { getRelatedArticles } from "@/lib/attention";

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
      include: {
        source: true,
        tags: {
          include: { tag: true },
        },
      },
    });

    if (!anchor) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Compare against up to 220 recent posts using real TF-IDF + weighted domain attention
    const candidates = await prisma.post.findMany({
      where: { id: { not: anchor.id } },
      include: {
        source: true,
        tags: {
          include: { tag: true },
        },
        _count: {
          select: { likes: true, comments: true, reposts: true, insightThreads: true },
        },
      },
      orderBy: { publishedAt: "desc" },
      take: 220,
    });

    const { continuations, bridges } = getRelatedArticles(anchor, candidates, 4);

    const serialize = (p: (typeof continuations)[number] & { bridgeDomain?: string }) => ({
      id: p.id,
      title: p.title,
      url: p.url,
      author: p.author,
      excerpt: p.excerpt,
      contentHtml: p.contentHtml,
      imageUrl: p.imageUrl,
      publishedAt: p.publishedAt,
      wordCount: p.wordCount,
      reflectionPrompt: p.reflectionPrompt,
      attentionScore: p.attentionScore,
      bridgeDomain: p.bridgeDomain || null,
      source: {
        id: p.source.id,
        name: p.source.name,
        siteUrl: p.source.siteUrl,
        region: p.source.region,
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

    return NextResponse.json({
      continuations: continuations.map(serialize),
      bridges: bridges.map(serialize),
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Failed to compute contextual attention", details: err.message },
      { status: 500 }
    );
  }
}
