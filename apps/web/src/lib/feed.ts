import { prisma } from "@repo/db";
import type { Post, Tag, Source, PostTag } from "@repo/db";
import { AttentionCandidate, computeArticleAttention } from "./attention";

export interface RankedPost extends Post {
  source: Source;
  tags: (PostTag & { tag: Tag })[];
  score: number;
  attentionBoost?: number;
  _count?: {
    likes: number;
    comments: number;
    reposts: number;
    insightThreads?: number;
  };
}

export interface RankOptions {
  learningTagIds?: string[];
  recentAnchors?: AttentionCandidate[];
  applySourceCap?: boolean;
}

/**
 * Smooth freshness curve that strongly rewards recent articles (24-72h)
 * and gradually demotes stale archive content.
 */
export function computeRecencyScore(publishedAt: Date, now: Date = new Date()): number {
  const hoursAge = Math.max(
    0,
    (now.getTime() - new Date(publishedAt).getTime()) / (1000 * 60 * 60)
  );

  const freshnessBoost = 135 * Math.exp(-hoursAge / 64);
  const stalePenalty = hoursAge > 336 ? Math.min(200, (hoursAge - 336) * 0.25) : 0;

  return freshnessBoost - stalePenalty;
}

/**
 * Computes healthy streak progression with optional Weekend Grace
 * (missing Saturday/Sunday doesn't wipe out a weekday engineering reading streak).
 */
export function computeNextStreak(
  currentStreak: number,
  lastReadDate: Date | null,
  now: Date = new Date(),
  weekendGrace: boolean = true
): number {
  if (!lastReadDate) return 1;

  const lastDay = new Date(
    lastReadDate.getFullYear(),
    lastReadDate.getMonth(),
    lastReadDate.getDate()
  );
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((today.getTime() - lastDay.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return Math.max(1, currentStreak);
  if (diffDays === 1) return currentStreak + 1;

  // Weekend Grace: if every skipped day between lastDay and today is Sat (6) or Sun (0), preserve streak
  if (weekendGrace && diffDays <= 3) {
    let allSkippedAreWeekend = true;
    for (let d = 1; d < diffDays; d++) {
      const probe = new Date(lastDay.getTime() + d * 24 * 60 * 60 * 1000);
      const dow = probe.getDay();
      if (dow !== 0 && dow !== 6) {
        allSkippedAreWeekend = false;
        break;
      }
    }
    if (allSkippedAreWeekend) {
      return currentStreak + 1;
    }
  }

  return 1;
}

/**
 * Career-Resilience & Attention-Aware Feed Ranker:
 *  1. Freshness-first exponential curve
 *  2. "Want to Learn" intent (+110 * tagWeight) outranks "Core Industry" (+45 * tagWeight)
 *  3. Contextual Attention continuity boost (+55 * maxAttn) from recently read/threaded articles
 *  4. Followed source boost (+75) + active discussion/engagement signal
 *  5. Gentle per-source cap in the top window (prevents one blog spamming without breaking flow)
 */
export function rankPosts(
  posts: (Post & {
    source: Source;
    tags: (PostTag & { tag: Tag })[];
    _count?: {
      likes: number;
      comments: number;
      reposts: number;
      insightThreads?: number;
    };
  })[],
  userInterestTagIds: string[],
  readPostIds: string[],
  followedSourceIds: string[] = [],
  options: RankOptions = {}
): RankedPost[] {
  const now = new Date();
  const learningSet = new Set(options.learningTagIds || []);
  const coreSet = new Set(
    userInterestTagIds.filter((id) => !learningSet.has(id))
  );
  const anchors = options.recentAnchors || [];
  const applySourceCap = options.applySourceCap ?? true;

  const scored: RankedPost[] = posts.map((post) => {
    let score = 0;

    // 1. Freshness curve
    score += computeRecencyScore(post.publishedAt, now);

    // 2. Weighted Learning vs Core intent boost
    let learningBoost = 0;
    let coreBoost = 0;
    for (const pt of post.tags) {
      const w = typeof pt.weight === "number" ? pt.weight : 1.0;
      if (learningSet.has(pt.tagId)) {
        learningBoost += 110 * w;
      } else if (coreSet.has(pt.tagId)) {
        coreBoost += 45 * w;
      }
    }
    score += Math.min(220, learningBoost) + Math.min(135, coreBoost);

    // 3. Cross-domain richness bonus (articles bridging 2+ domains via content classification)
    const contentDomains = new Set(
      post.tags.filter((pt) => pt.origin === "content").map((pt) => pt.tag.domain)
    );
    if (contentDomains.size >= 2) {
      score += 18;
    }

    // 4. Contextual Attention continuity boost from recent anchors
    let maxAttn = 0;
    if (anchors.length > 0) {
      for (const anchor of anchors) {
        if (anchor.id === post.id) continue;
        const attn = computeArticleAttention(anchor, post, now);
        if (attn > maxAttn) maxAttn = attn;
      }
      score += maxAttn * 55;
    }

    // 5. Followed source boost
    if (followedSourceIds.includes(post.sourceId)) {
      score += 75;
    }

    // 6. Active community synthesis signal (Insight Threads weighted highest!)
    const engagement =
      (post._count?.insightThreads || 0) * 6 +
      (post._count?.likes || 0) * 2 +
      (post._count?.comments || 0) * 3 +
      (post._count?.reposts || 0) * 2;
    score += Math.min(40, engagement);

    // 7. Read penalty
    if (readPostIds.includes(post.id)) {
      score -= 130;
    }

    return {
      ...post,
      score,
      attentionBoost: Number((maxAttn * 55).toFixed(1)),
    };
  });

  scored.sort((a, b) => b.score - a.score);

  if (!applySourceCap || scored.length <= 4) {
    return scored;
  }

  // Gentle per-source cap in top slots: max 2 posts per source in first 12 items
  // Keeps coherent topic clusters intact while stopping a single blog from taking 6 slots in a row.
  const top: RankedPost[] = [];
  const deferred: RankedPost[] = [];
  const sourceCounts = new Map<string, number>();

  for (const post of scored) {
    const count = sourceCounts.get(post.sourceId) || 0;
    if (top.length < 12 && count >= 2) {
      deferred.push(post);
    } else {
      top.push(post);
      sourceCounts.set(post.sourceId, count + 1);
    }
  }

  return [...top, ...deferred];
}

export async function awardActiveLearningXP(
  userId: string,
  amount: number,
  reason: string
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("User not found");

  const now = new Date();
  let newXp = user.xp + amount;
  let newLevel = user.level;

  while (newXp >= newLevel * 100) {
    newXp -= newLevel * 100;
    newLevel += 1;
  }

  const newStreak = computeNextStreak(
    user.currentStreak,
    user.lastReadDate,
    now,
    user.weekendGrace
  );
  const newLongestStreak = Math.max(newStreak, user.longestStreak);

  return await prisma.$transaction(async (tx) => {
    await tx.xpEvent.create({
      data: { userId, amount, reason },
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

    return updatedUser;
  });
}

export async function logReadAndAwardXP(userId: string, postId: string) {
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

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("User not found");

  const now = new Date();
  // Passive reads award +5 XP; active learning (Insight Threads & answering questions) awards +15 to +25 XP
  const xpGained = 5;
  let newXp = user.xp + xpGained;
  let newLevel = user.level;

  while (newXp >= newLevel * 100) {
    newXp -= newLevel * 100;
    newLevel += 1;
  }

  const newStreak = computeNextStreak(
    user.currentStreak,
    user.lastReadDate,
    now,
    user.weekendGrace
  );
  const newLongestStreak = Math.max(newStreak, user.longestStreak);

  return await prisma.$transaction(async (tx) => {
    await tx.readEvent.create({
      data: {
        userId,
        postId,
        method: "reader",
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

    return { success: true, xpGained, user: updatedUser };
  });
}
