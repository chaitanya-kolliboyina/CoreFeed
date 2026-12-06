import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@repo/db";
import { rankPosts } from "@/lib/feed";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const limit = Math.min(40, Math.max(1, parseInt(searchParams.get("limit") || "18", 10)));
  const cursor = Math.max(0, parseInt(searchParams.get("cursor") || "0", 10));
  const search = (searchParams.get("search") || "").trim();
  const tab = (searchParams.get("tab") || "for-you").toLowerCase();
  const sourceId = searchParams.get("sourceId") || "";
  const folder = searchParams.get("folder") || "";

  try {
    const userId = session.user.id;

    // Fetch user preferences and interaction states in parallel
    const [userInterests, readEvents, likes, saves, reposts, followedSources] =
      await Promise.all([
        prisma.userTag.findMany({
          where: { userId },
          select: { tagId: true },
        }),
        prisma.readEvent.findMany({
          where: { userId },
          select: { postId: true },
        }),
        prisma.like.findMany({
          where: { userId },
          select: { postId: true },
        }),
        prisma.save.findMany({
          where: { userId },
          select: { postId: true, label: true, createdAt: true },
          orderBy: { createdAt: "desc" },
        }),
        prisma.repost.findMany({
          where: { userId },
          select: { postId: true },
        }),
        prisma.userSource.findMany({
          where: { userId },
          select: { sourceId: true },
        }),
      ]);

    const interestTagIds = userInterests.map((ui) => ui.tagId);
    const readPostIds = readEvents.map((re) => re.postId);
    const readPostSet = new Set(readPostIds);
    const likedPostIds = new Set(likes.map((l) => l.postId));
    const savedPostLabels = new Map(saves.map((s) => [s.postId, s.label || "Reading List"]));
    const repostedPostIds = new Set(reposts.map((r) => r.postId));
    const followedSourceIds = followedSources.map((fs) => fs.sourceId);

    // Build bookmark folder counts across all saved items
    const folderCounts = new Map<string, number>();
    for (const s of saves) {
      const label = s.label || "Reading List";
      folderCounts.set(label, (folderCounts.get(label) || 0) + 1);
    }
    const bookmarkFolders = Array.from(folderCounts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);

    // Build where filters
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const whereClauses: any[] = [];

    if (search) {
      whereClauses.push({
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { excerpt: { contains: search, mode: "insensitive" } },
          { source: { name: { contains: search, mode: "insensitive" } } },
          {
            tags: {
              some: {
                tag: {
                  label: { contains: search, mode: "insensitive" },
                },
              },
            },
          },
        ],
      });
    }

    if (sourceId) {
      whereClauses.push({ sourceId });
    }

    if (tab === "bookmarks") {
      const targetSavedIds = saves
        .filter((s) => !folder || (s.label || "Reading List") === folder)
        .map((s) => s.postId);

      whereClauses.push({
        id: { in: targetSavedIds.length > 0 ? targetSavedIds : ["__none__"] },
      });
    }

    const where = whereClauses.length > 0 ? { AND: whereClauses } : {};

    // Fetch candidate posts (capped at 250 most recent for speed)
    const posts = await prisma.post.findMany({
      where,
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
      orderBy: { publishedAt: "desc" },
      take: 250,
    });

    // Order according to requested tab
    type CandidatePost = Omit<(typeof posts)[number], "_count"> & {
      _count?: { likes: number; comments: number; reposts: number };
      score?: number;
    };
    let orderedPosts: CandidatePost[] = posts;

    if (tab === "popular") {
      orderedPosts = [...posts].sort((a, b) => {
        const engA =
          (a._count?.likes || 0) * 3 +
          (a._count?.comments || 0) * 4 +
          (a._count?.reposts || 0) * 3;
        const engB =
          (b._count?.likes || 0) * 3 +
          (b._count?.comments || 0) * 4 +
          (b._count?.reposts || 0) * 3;
        if (engB !== engA) return engB - engA;
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      });
    } else if (tab === "bookmarks") {
      const saveOrder = new Map(saves.map((s, idx) => [s.postId, idx]));
      orderedPosts = [...posts].sort(
        (a, b) => (saveOrder.get(a.id) ?? 9999) - (saveOrder.get(b.id) ?? 9999)
      );
    } else if (sourceId) {
      // When viewing a specific channel, sort strictly newest-first
      orderedPosts = [...posts].sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    } else {
      // Personalized freshness-first ranking
      orderedPosts = rankPosts(posts, interestTagIds, readPostIds, followedSourceIds);
    }

    const sliced = orderedPosts.slice(cursor, cursor + limit);
    const hasMore = cursor + limit < orderedPosts.length;
    const nextCursor = hasMore ? cursor + limit : null;

    const latestPostAt =
      posts.length > 0
        ? posts
            .reduce(
              (latest, p) =>
                new Date(p.publishedAt).getTime() > latest.getTime()
                  ? new Date(p.publishedAt)
                  : latest,
              new Date(posts[0].publishedAt)
            )
            .toISOString()
        : null;

    const payloadPosts = sliced.map((post) => ({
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
      isRead: readPostSet.has(post.id),
      likesCount: post._count?.likes || 0,
      commentsCount: post._count?.comments || 0,
      repostsCount: post._count?.reposts || 0,
      score: post.score ?? 0,
    }));

    return NextResponse.json({
      posts: payloadPosts,
      nextCursor,
      totalCount: orderedPosts.length,
      bookmarkFolders,
      latestPostAt,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Internal Server Error", details: err.message },
      { status: 500 }
    );
  }
}
