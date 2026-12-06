import { prisma } from "@repo/db";
import type { Post, Tag, Source, PostTag } from "@repo/db";

export interface RankedPost extends Post {
  source: Source;
  tags: (PostTag & { tag: Tag })[];
  score: number;
  _count?: {
    likes: number;
    comments: number;
    reposts: number;
  };
}

/**
 * Smooth freshness curve that strongly rewards articles from the last 24-72 hours
 * and gradually demotes older posts so stale archive content cannot dominate.
 */
export function computeRecencyScore(publishedAt: Date, now: Date = new Date()): number {
  const hoursAge = Math.max(
    0,
    (now.getTime() - new Date(publishedAt).getTime()) / (1000 * 60 * 60)
  );

  // Exponential decay bonus: +140 at 0h, ~+95 at 24h, ~+44 at 72h, ~+12 at 7d
  const freshnessBoost = 140 * Math.exp(-hoursAge / 60);
  // Gentle long-tail age penalty for articles older than 14 days
  const stalePenalty = hoursAge > 336 ? Math.min(200, (hoursAge - 336) * 0.25) : 0;

  return freshnessBoost - stalePenalty;
}

export function rankPosts(
  posts: (Post & {
    source: Source;
    tags: (PostTag & { tag: Tag })[];
    _count?: {
      likes: number;
      comments: number;
      reposts: number;
    };
  })[],
  userInterestTagIds: string[],
  readPostIds: string[],
  followedSourceIds: string[] = []
): RankedPost[] {
  const now = new Date();

  return posts
    .map((post) => {
      let score = 0;

      // 1. Freshness-first recency curve
      score += computeRecencyScore(post.publishedAt, now);

      // 2. Tag relevance (+45 points per matching interest tag, capped at 3)
      const postTagIds = post.tags.map((pt) => pt.tagId);
      const matchingTagsCount = Math.min(
        3,
        postTagIds.filter((tagId) => userInterestTagIds.includes(tagId)).length
      );
      score += matchingTagsCount * 45;

      // 3. Company subscription boost (+85 points if following this company/source)
      if (followedSourceIds.includes(post.sourceId)) {
        score += 85;
      }

      // 4. Community engagement signal (capped so viral old posts don't bury new ones)
      const engagement =
        (post._count?.likes || 0) * 2 +
        (post._count?.comments || 0) * 3 +
        (post._count?.reposts || 0) * 2;
      score += Math.min(35, engagement);

      // 5. Read penalty (-120 points for already-read articles)
      if (readPostIds.includes(post.id)) {
        score -= 120;
      }

      return {
        ...post,
        score,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export async function logReadAndAwardXP(userId: string, postId: string) {
  // 1. Check if user already read this post
  const existingRead = await prisma.readEvent.findUnique({
    where: {
      userId_postId: {
        userId,
        postId,
      },
    },
  });

  if (existingRead) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    return { success: false, reason: "Already read", user };
  }

  // 2. Fetch user to check XP, Level, and Streak
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) throw new Error("User not found");

  const now = new Date();
  const xpGained = 10;
  let newXp = user.xp + xpGained;
  let newLevel = user.level;

  // Level up logic (100 XP * level)
  while (newXp >= newLevel * 100) {
    newXp -= newLevel * 100;
    newLevel += 1;
  }

  // Streak logic
  let newStreak = user.currentStreak;
  if (!user.lastReadDate) {
    newStreak = 1;
  } else {
    const hoursSinceLastRead =
      (now.getTime() - user.lastReadDate.getTime()) / (1000 * 60 * 60);
    const lastReadLocalDate = new Date(user.lastReadDate).toLocaleDateString();
    const nowLocalDate = now.toLocaleDateString();

    if (lastReadLocalDate !== nowLocalDate) {
      if (hoursSinceLastRead <= 36) {
        newStreak += 1;
      } else {
        newStreak = 1;
      }
    }
  }

  const newLongestStreak = Math.max(newStreak, user.longestStreak);

  return await prisma.$transaction(async (tx) => {
    await tx.readEvent.create({
      data: {
        userId,
        postId,
        method: "manual",
        scrollPct: 100,
        dwellSec: 10,
        xpAwarded: xpGained,
      },
    });

    await tx.xpEvent.create({
      data: {
        userId,
        amount: xpGained,
        reason: "Read article",
      },
    });

    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: {
        xp: newXp,
        level: newLevel,
        currentStreak: newStreak,
        longestStreak: newLongestStreak,
        lastReadDate: now,
      },
    });

    return { success: true, user: updatedUser };
  });
}
