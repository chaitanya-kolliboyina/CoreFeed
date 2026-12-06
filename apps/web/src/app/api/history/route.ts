import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@repo/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    const [historyEvents, likes, saves, reposts] = await Promise.all([
      prisma.readEvent.findMany({
        where: { userId },
        include: {
          post: {
            include: {
              source: true,
              tags: {
                include: {
                  tag: true,
                },
              },
              _count: {
                select: {
                  likes: true,
                  comments: true,
                  reposts: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 40,
      }),
      prisma.like.findMany({
        where: { userId },
        select: { postId: true },
      }),
      prisma.save.findMany({
        where: { userId },
        select: { postId: true, label: true },
      }),
      prisma.repost.findMany({
        where: { userId },
        select: { postId: true },
      }),
    ]);

    const likedPostIds = new Set(likes.map((l) => l.postId));
    const savedPostLabels = new Map(saves.map((s) => [s.postId, s.label || "Reading List"]));
    const repostedPostIds = new Set(reposts.map((r) => r.postId));

    const result = historyEvents.map((event) => {
      const post = event.post;
      return {
        id: post.id,
        title: post.title,
        url: post.url,
        author: post.author,
        excerpt: post.excerpt,
        contentHtml: post.contentHtml,
        imageUrl: post.imageUrl,
        publishedAt: post.publishedAt,
        wordCount: post.wordCount,
        source: {
          id: post.source.id,
          name: post.source.name,
          siteUrl: post.source.siteUrl,
        },
        tags: post.tags.map((t) => ({
          id: t.tag.id,
          slug: t.tag.slug,
          label: t.tag.label,
        })),
        isLiked: likedPostIds.has(post.id),
        isSaved: savedPostLabels.has(post.id),
        bookmarkLabel: savedPostLabels.get(post.id) || null,
        isReposted: repostedPostIds.has(post.id),
        isRead: true,
        likesCount: post._count?.likes || 0,
        commentsCount: post._count?.comments || 0,
        repostsCount: post._count?.reposts || 0,
      };
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Failed to fetch history", details: err.message },
      { status: 500 }
    );
  }
}
