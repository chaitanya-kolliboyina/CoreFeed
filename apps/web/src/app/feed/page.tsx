import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@repo/db";
import { rankPosts } from "@/lib/feed";
import FeedView from "./FeedView";
import type { FeedTab, PostItem } from "@/components/feed/types";

const VALID_TABS: FeedTab[] = [
  "briefing",
  "for-you",
  "deep-dives",
  "discussions",
  "popular",
  "bookmarks",
  "notebook",
  "history",
  "leaderboard",
];

export default async function FeedPage({
  searchParams,
}: {
  searchParams?: { tab?: string; q?: string };
}) {
  const initialTab: FeedTab =
    searchParams?.tab && VALID_TABS.includes(searchParams.tab as FeedTab)
      ? (searchParams.tab as FeedTab)
      : "for-you";
  const initialSearch = typeof searchParams?.q === "string" ? searchParams.q.trim() : "";
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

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
    termVector: true,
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

  const [
    user,
    userInterests,
    readEvents,
    likes,
    saves,
    reposts,
    followedSources,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        xp: true,
        level: true,
        currentStreak: true,
        longestStreak: true,
        layoutDensity: true,
        dailyGoal: true,
      },
    }),
    prisma.userTag.findMany({
      where: { userId },
      select: { tagId: true, intent: true },
    }),
    prisma.readEvent.findMany({
      where: { userId },
      select: { postId: true, createdAt: true },
    }),
    prisma.like.findMany({ where: { userId }, select: { postId: true } }),
    prisma.save.findMany({ where: { userId }, select: { postId: true, label: true } }),
    prisma.repost.findMany({ where: { userId }, select: { postId: true } }),
    prisma.userSource.findMany({ where: { userId }, select: { sourceId: true } }),
  ]);

  if (!user) {
    redirect("/login");
  }

  if (userInterests.length === 0) {
    redirect("/onboarding");
  }

  const interestTagIds = userInterests.map((ui) => ui.tagId);
  const learningTagIds = userInterests
    .filter((ui) => ui.intent === "learning")
    .map((ui) => ui.tagId);
  const coreTagIds = userInterests
    .filter((ui) => ui.intent !== "learning")
    .map((ui) => ui.tagId);
  const coreTagSet = new Set(coreTagIds);
  const learningTagSet = new Set(learningTagIds);

  const [corePool, learningPool, globalPool] = await Promise.all([
    coreTagIds.length > 0
      ? prisma.post.findMany({
          where: { tags: { some: { tagId: { in: coreTagIds } } } },
          select: postSelect,
          orderBy: { publishedAt: "desc" },
          take: 100,
        })
      : Promise.resolve([]),
    learningTagIds.length > 0
      ? prisma.post.findMany({
          where: { tags: { some: { tagId: { in: learningTagIds } } } },
          select: postSelect,
          orderBy: { publishedAt: "desc" },
          take: 120,
        })
      : Promise.resolve([]),
    prisma.post.findMany({
      select: postSelect,
      orderBy: { publishedAt: "desc" },
      take: 80,
    }),
  ]);

  const mergedMap = new Map<string, (typeof globalPool)[number]>();
  for (const p of [...corePool, ...learningPool, ...globalPool]) {
    if (!mergedMap.has(p.id)) mergedMap.set(p.id, p);
  }
  const candidatePosts = Array.from(mergedMap.values()).sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  const readPostIds = readEvents.map((re) => re.postId);
  const readPostSet = new Set(readPostIds);
  const todayReads = readEvents.filter((re) => new Date(re.createdAt) >= startOfToday).length;
  const likedSet = new Set(likes.map((l) => l.postId));
  const savedMap = new Map(saves.map((s) => [s.postId, s.label || "Reading List"]));
  const repostedSet = new Set(reposts.map((r) => r.postId));
  const followedSourceIds = followedSources.map((fs) => fs.sourceId);
  const rollingSeed = Math.floor(Date.now() / (1000 * 60 * 120));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ranked = rankPosts(candidatePosts as any, interestTagIds, readPostIds, followedSourceIds, {
    learningTagIds,
    applySourceCap: true,
    rotationSeed: rollingSeed,
  });

  const initialPosts: PostItem[] = ranked.slice(0, 18).map((post) => {
    const sortedTags = [...post.tags].sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1));
    return {
      id: post.id,
      title: post.title,
      url: post.url,
      author: post.author,
      excerpt: post.excerpt,
      imageUrl: post.imageUrl,
      publishedAt: new Date(post.publishedAt).toISOString(),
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
      domains: Array.from(new Set(sortedTags.map((t) => t.tag.domain))),
      matchesCoreGoal: sortedTags.some((t) => coreTagSet.has(t.tagId)),
      matchesLearningGoal: sortedTags.some((t) => learningTagSet.has(t.tagId)),
      isLiked: likedSet.has(post.id),
      isSaved: savedMap.has(post.id),
      bookmarkLabel: savedMap.get(post.id) || null,
      isReposted: repostedSet.has(post.id),
      isRead: readPostSet.has(post.id),
      likesCount: post._count?.likes || 0,
      commentsCount: post._count?.comments || 0,
      repostsCount: post._count?.reposts || 0,
      threadsCount: post._count?.insightThreads || 0,
    };
  });

  const initialNextCursor = ranked.length > 18 ? 18 : null;
  const initialLatestPostAt =
    candidatePosts.length > 0 ? new Date(candidatePosts[0].publishedAt).toISOString() : null;

  return (
    <main className="min-h-screen bg-[#0B0E14] text-slate-100">
      <FeedView
        initialUser={user}
        initialPosts={initialTab === "for-you" && !initialSearch ? initialPosts : []}
        initialNextCursor={initialTab === "for-you" && !initialSearch ? initialNextCursor : null}
        initialTodayReads={todayReads}
        initialLatestPostAt={initialLatestPostAt}
        initialTab={initialTab}
        initialSearch={initialSearch}
      />
    </main>
  );
}
