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
      select: {
        id: true,
        title: true,
        publishedAt: true,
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

    // Explicitly omit `contentHtml` so related-post lookup stays ultra-fast
    const candidates = await prisma.post.findMany({
      where: { id: { not: anchor.id } },
      select: {
        id: true,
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
          select: { id: true, name: true, siteUrl: true, region: true },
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
      },
      orderBy: { publishedAt: "desc" },
      take: 140,
    });

    const { continuations, bridges } = getRelatedArticles(anchor, candidates, 4);

    const serialize = (p: (typeof continuations)[number] & { bridgeDomain?: string }) => ({
      id: p.id,
      title: p.title,
      url: p.url,
      author: p.author,
      excerpt: p.excerpt,
      imageUrl: p.imageUrl,
      publishedAt: p.publishedAt,
      wordCount: p.wordCount,
      reflectionPrompt: p.reflectionPrompt,
      bridgeDomain: p.bridgeDomain || null,
      source: p.source,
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
