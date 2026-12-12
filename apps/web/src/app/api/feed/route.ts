import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@repo/db";
import {
  buildDailyBriefing,
  FeedFocusIntent,
  rankPopularPosts,
  rankPosts,
} from "@/lib/feed";
import {
  tokenizeSearchQuery,
  buildPrismaSearchWhere,
  scoreSearchRelevance,
} from "@/lib/search";

function seededHash(str: string, seed: number): number {
  let h = seed | 0;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 2654435761);
  }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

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
  const sort = (searchParams.get("sort") || "smart").toLowerCase(); // smart | latest | shuffle
  const rawFocus = (searchParams.get("focus") || "all").toLowerCase();
  const focus: FeedFocusIntent =
    rawFocus === "core" || rawFocus === "learning" ? rawFocus : "all";
  const shuffleSeed = parseInt(searchParams.get("seed") || "1", 10) || 1;
  const hideRead = searchParams.get("hideRead") === "true";
  const sourceId = searchParams.get("sourceId") || "";
  const domain = searchParams.get("domain") || "";
  const region = searchParams.get("region") || "";
  const folder = searchParams.get("folder") || "";

  try {
    const userId = session.user.id;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const searchTokens = search ? tokenizeSearchQuery(search) : [];
    const needsAttention =
      !search &&
      sort === "smart" &&
      (tab === "for-you" || tab === "briefing" || tab === "deep-dives");

    const [
      userMeta,
      userInterests,
      readEvents,
      recentAnchorReads,
      likes,
      saves,
      reposts,
      followedSources,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { dailyGoal: true },
      }),
      prisma.userTag.findMany({
        where: { userId },
        select: { tagId: true, intent: true },
      }),
      prisma.readEvent.findMany({
        where: { userId },
        select: { postId: true, createdAt: true },
      }),
      needsAttention
        ? prisma.readEvent.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" },
            take: 3,
            include: {
              post: {
                select: {
                  id: true,
                  title: true,
                  publishedAt: true,
                  termVector: true,
                  tags: {
                    include: {
                      tag: { select: { id: true, slug: true, label: true, domain: true } },
                    },
                  },
                },
              },
            },
          })
        : Promise.resolve([]),
      prisma.like.findMany({ where: { userId }, select: { postId: true } }),
      prisma.save.findMany({
        where: { userId },
        select: { postId: true, label: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.repost.findMany({ where: { userId }, select: { postId: true } }),
      prisma.userSource.findMany({ where: { userId }, select: { sourceId: true } }),
    ]);

    const interestTagIds = userInterests.map((ui) => ui.tagId);
    const learningTagIds = userInterests
      .filter((ui) => ui.intent === "learning")
      .map((ui) => ui.tagId);
    const coreTagIds = userInterests
      .filter((ui) => ui.intent !== "learning")
      .map((ui) => ui.tagId);
    const coreTagSet = new Set(coreTagIds);
    const learningTagSet = new Set(learningTagIds);

    const readPostIds = readEvents.map((re) => re.postId);
    const readPostSet = new Set(readPostIds);
    const todayReads = readEvents.filter((re) => new Date(re.createdAt) >= startOfToday).length;
    const recentAnchors = recentAnchorReads.map((r) => r.post);

    const likedPostIds = new Set(likes.map((l) => l.postId));
    const savedPostLabels = new Map(saves.map((s) => [s.postId, s.label || "Reading List"]));
    const repostedPostIds = new Set(reposts.map((r) => r.postId));
    const followedSourceIds = followedSources.map((fs) => fs.sourceId);

    const folderCounts = new Map<string, number>();
    for (const s of saves) {
      const label = s.label || "Reading List";
      folderCounts.set(label, (folderCounts.get(label) || 0) + 1);
    }
    const bookmarkFolders = Array.from(folderCounts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);

    // Build base non-search filter clauses
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const baseClauses: any[] = [];
    if (sourceId) baseClauses.push({ sourceId });
    if (domain) baseClauses.push({ tags: { some: { tag: { domain } } } });
    if (region && region !== "All") baseClauses.push({ source: { region } });
    if (tab === "deep-dives") baseClauses.push({ wordCount: { gte: 700 } });
    if (focus === "core" && coreTagIds.length > 0 && !sourceId && tab !== "bookmarks") {
      baseClauses.push({ tags: { some: { tagId: { in: coreTagIds } } } });
    } else if (focus === "learning" && learningTagIds.length > 0 && !sourceId && tab !== "bookmarks") {
      baseClauses.push({ tags: { some: { tagId: { in: learningTagIds } } } });
    }
    if (hideRead && readPostIds.length > 0 && tab !== "bookmarks") {
      baseClauses.push({ id: { notIn: readPostIds } });
    }
    if (tab === "bookmarks") {
      const targetSavedIds = saves
        .filter((s) => !folder || (s.label || "Reading List") === folder)
        .map((s) => s.postId);
      baseClauses.push({
        id: { in: targetSavedIds.length > 0 ? targetSavedIds : ["__none__"] },
      });
    }

    const postSelect = {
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
      termVector: needsAttention,
      createdAt: true,
      source: {
        select: {
          id: true,
          name: true,
          siteUrl: true,
          feedUrl: true,
          region: true,
          hasFullFeed: true,
          contentPolicy: true,
        },
      },
      tags: {
        select: {
          postId: true,
          tagId: true,
          weight: true,
          origin: true,
          tag: {
            select: {
              id: true,
              slug: true,
              label: true,
              pillar: true,
              domain: true,
            },
          },
        },
      },
      _count: {
        select: {
          likes: true,
          comments: true,
          reposts: true,
          insightThreads: true,
        },
      },
    };

    const queryTake = search ? 250 : sort === "shuffle" ? 280 : 180;
    const useBalancedPools =
      !search &&
      !sourceId &&
      !domain &&
      tab !== "bookmarks" &&
      focus === "all" &&
      (coreTagIds.length > 0 || learningTagIds.length > 0);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let posts: any[] = [];

    if (useBalancedPools) {
      // Pull balanced Core Industry + Skills-to-Learn + Global pools in parallel
      // so high-frequency news wires never starve deep engineering & research blogs.
      const [corePool, learningPool, globalPool] = await Promise.all([
        coreTagIds.length > 0
          ? prisma.post.findMany({
              where: {
                AND: [
                  ...baseClauses,
                  { tags: { some: { tagId: { in: coreTagIds } } } },
                ],
              },
              select: postSelect,
              orderBy: { publishedAt: "desc" },
              take: 110,
            })
          : Promise.resolve([]),
        learningTagIds.length > 0
          ? prisma.post.findMany({
              where: {
                AND: [
                  ...baseClauses,
                  { tags: { some: { tagId: { in: learningTagIds } } } },
                ],
              },
              select: postSelect,
              orderBy: { publishedAt: "desc" },
              take: 130,
            })
          : Promise.resolve([]),
        prisma.post.findMany({
          where: baseClauses.length > 0 ? { AND: baseClauses } : {},
          select: postSelect,
          orderBy: { publishedAt: "desc" },
          take: 100,
        }),
      ]);

      const mergedMap = new Map<string, (typeof globalPool)[number]>();
      for (const p of [...corePool, ...learningPool, ...globalPool]) {
        if (!mergedMap.has(p.id)) mergedMap.set(p.id, p);
      }
      posts = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    } else {
      // Multi-token search: try strict AND first; if 0 matches on 2+ tokens, gracefully fall back to OR
      posts = await prisma.post.findMany({
        where:
          searchTokens.length > 0
            ? { AND: [...baseClauses, buildPrismaSearchWhere(searchTokens, "and")] }
            : baseClauses.length > 0
            ? { AND: baseClauses }
            : {},
        select: postSelect,
        orderBy: { publishedAt: "desc" },
        take: queryTake,
      });

      if (posts.length === 0 && searchTokens.length > 1) {
        posts = await prisma.post.findMany({
          where: { AND: [...baseClauses, buildPrismaSearchWhere(searchTokens, "or")] },
          select: postSelect,
          orderBy: { publishedAt: "desc" },
          take: queryTake,
        });
      }
    }

    // 2-hour rolling seed keeps For You naturally alive across sessions without jumping mid-scroll
    const rollingSeed = Math.floor(Date.now() / (1000 * 60 * 120));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let orderedPosts: any[] = posts;

    if (search) {
      // Rank strictly by multi-token search relevance (exact phrase, title hits, tags, source, excerpt)
      const now = new Date();
      orderedPosts = [...posts].sort(
        (a, b) =>
          scoreSearchRelevance(b, search, searchTokens, now) -
          scoreSearchRelevance(a, search, searchTokens, now)
      );
    } else if (sort === "latest") {
      orderedPosts = [...posts].sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    } else if (sort === "shuffle") {
      // Deterministic fresh shuffle prioritizing unread technical posts across all feeds
      orderedPosts = [...posts].sort((a, b) => {
        const readA = readPostSet.has(a.id) ? 1 : 0;
        const readB = readPostSet.has(b.id) ? 1 : 0;
        if (readA !== readB) return readA - readB;
        return seededHash(a.id, shuffleSeed) - seededHash(b.id, shuffleSeed);
      });
    } else if (tab === "popular") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      orderedPosts = rankPopularPosts(posts as any);
    } else if (tab === "bookmarks") {
      const saveOrder = new Map(saves.map((s, idx) => [s.postId, idx]));
      orderedPosts = [...posts].sort(
        (a, b) => (saveOrder.get(a.id) ?? 9999) - (saveOrder.get(b.id) ?? 9999)
      );
    } else if (sourceId) {
      orderedPosts = [...posts].sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    } else if (tab === "briefing") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      orderedPosts = buildDailyBriefing(posts as any, interestTagIds, readPostIds, followedSourceIds, {
        learningTagIds,
        recentAnchors,
        focusIntent: focus,
      });
    } else if (tab === "deep-dives") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rankedDeep = rankPosts(posts as any, interestTagIds, readPostIds, followedSourceIds, {
        learningTagIds,
        recentAnchors,
        applySourceCap: true,
        focusIntent: focus,
      });
      orderedPosts = rankedDeep.filter((p) => !p.isBusinessOrFluff);
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      orderedPosts = rankPosts(posts as any, interestTagIds, readPostIds, followedSourceIds, {
        learningTagIds,
        recentAnchors,
        applySourceCap: true,
        focusIntent: focus,
        rotationSeed: rollingSeed,
      });
    }

    const effectiveLimit = tab === "briefing" && !search ? 8 : limit;
    const sliced = orderedPosts.slice(cursor, cursor + effectiveLimit);
    const hasMore = (tab !== "briefing" || Boolean(search)) && cursor + effectiveLimit < orderedPosts.length;
    const nextCursor = hasMore ? cursor + effectiveLimit : null;

    const latestPostAt =
      posts.length > 0 ? new Date(posts[0].publishedAt).toISOString() : null;

    const payloadPosts = sliced.map((post) => {
      const sortedTags = [...post.tags].sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1));
      const uniqueDomains = Array.from(new Set(sortedTags.map((t) => t.tag.domain)));
      const matchesLearningGoal = sortedTags.some((t) => learningTagSet.has(t.tagId));
      const matchesCoreGoal = sortedTags.some((t) => coreTagSet.has(t.tagId));

      return {
        id: post.id,
        title: post.title,
        url: post.url,
        author: post.author,
        excerpt: post.excerpt,
        imageUrl: post.imageUrl,
        publishedAt: post.publishedAt,
        wordCount: post.wordCount,
        reflectionPrompt: post.reflectionPrompt,
        source: {
          id: post.source.id,
          name: post.source.name,
          siteUrl: post.source.siteUrl,
          region: post.source.region,
          contentPolicy: post.source.contentPolicy,
        },
        tags: sortedTags.slice(0, 5).map((t) => ({
          id: t.tag.id,
          slug: t.tag.slug,
          label: t.tag.label,
          domain: t.tag.domain,
          weight: t.weight,
        })),
        domains: uniqueDomains,
        matchesCoreGoal,
        matchesLearningGoal,
        isLiked: likedPostIds.has(post.id),
        isSaved: savedPostLabels.has(post.id),
        bookmarkLabel: savedPostLabels.get(post.id) || null,
        isReposted: repostedPostIds.has(post.id),
        isRead: readPostSet.has(post.id),
        likesCount: post._count?.likes || 0,
        commentsCount: post._count?.comments || 0,
        repostsCount: post._count?.reposts || 0,
        threadsCount: post._count?.insightThreads || 0,
      };
    });

    return NextResponse.json({
      posts: payloadPosts,
      nextCursor,
      totalCount: orderedPosts.length,
      bookmarkFolders,
      latestPostAt,
      todayReads,
      dailyGoal: userMeta?.dailyGoal || 3,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Internal Server Error", details: err.message },
      { status: 500 }
    );
  }
}
