import { prisma } from "@repo/db";
import type { Post, Tag, Source, PostTag } from "@repo/db";
import { AttentionCandidate, computeArticleAttention } from "./attention";
import { evaluateContentSignal } from "./contentSignal";

export type FeedFocusIntent = "all" | "core" | "learning";

export interface RankedPost extends Post {
  source: Source;
  tags: (PostTag & { tag: Tag })[];
  score: number;
  attentionBoost?: number;
  matchesCore?: boolean;
  matchesLearning?: boolean;
  isBusinessOrFluff?: boolean;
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
  focusIntent?: FeedFocusIntent;
  rotationSeed?: number;
}

function deterministicJitter(id: string, seed: number): number {
  let h = seed | 0;
  for (let i = 0; i < id.length; i++) {
    h = Math.imul(h ^ id.charCodeAt(i), 2654435761);
  }
  // Maps to [-1, +1]
  return (((h ^ (h >>> 16)) >>> 0) / 4294967295) * 2 - 1;
}

/**
 * Smooth freshness curve tuned for deep engineering & research blogs:
 * rewards recent articles while keeping 1-3 week deep dives competitive
 * against hourly news wire blurbs.
 */
export function computeRecencyScore(publishedAt: Date, now: Date = new Date()): number {
  const hoursAge = Math.max(
    0,
    (now.getTime() - new Date(publishedAt).getTime()) / (1000 * 60 * 60)
  );

  const freshnessBoost = 115 * Math.exp(-hoursAge / 144);
  const stalePenalty = hoursAge > 504 ? Math.min(180, (hoursAge - 504) * 0.2) : 0;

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
 * Tech-First, Career-Resilience & Attention-Aware Feed Ranker:
 *  1. Freshness curve with 6-day half-life (deep blogs compete fairly against daily news)
 *  2. Tech-first content signal (engineering/research blogs + technical depth boosted;
 *     VC funding / corporate PR / pop-fluff strongly demoted)
 *  3. Balanced Core Stack (+95 * w) + Skills to Learn (+115 * w), with off-topic damping
 *  4. Contextual Attention continuity boost from recently read/threaded articles
 *  5. Followed source boost + active synthesis engagement
 *  6. Strict per-source diversity cap (max 1 per source in top 10, max 2 in top 24)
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
  const hasInterests = coreSet.size > 0 || learningSet.size > 0;
  const anchors = options.recentAnchors || [];
  const applySourceCap = options.applySourceCap ?? true;
  const focusIntent = options.focusIntent || "all";
  const rotationSeed = options.rotationSeed;
  const readSet = new Set(readPostIds);
  const followedSet = new Set(followedSourceIds);

  const scored: RankedPost[] = posts.map((post) => {
    let score = 0;

    // 1. Freshness curve
    score += computeRecencyScore(post.publishedAt, now);

    // 2. Tech-first content signal (engineering/research boost vs. funding/PR/fluff demotion)
    const signal = evaluateContentSignal(post);
    score += signal.totalAdjustment;

    // 3. Weighted Core Stack & Skills-to-Learn intent boosts
    let learningBoost = 0;
    let coreBoost = 0;
    let matchesCore = false;
    let matchesLearning = false;
    for (const pt of post.tags) {
      const w = typeof pt.weight === "number" ? pt.weight : 1.0;
      if (learningSet.has(pt.tagId)) {
        matchesLearning = true;
        learningBoost += (focusIntent === "learning" ? 150 : 115) * w;
      }
      if (coreSet.has(pt.tagId)) {
        matchesCore = true;
        coreBoost += (focusIntent === "core" ? 150 : 95) * w;
      }
    }

    if (focusIntent === "core") {
      score += Math.min(240, coreBoost) + (matchesCore ? 40 : -110);
    } else if (focusIntent === "learning") {
      score += Math.min(240, learningBoost) + (matchesLearning ? 40 : -110);
    } else {
      score += Math.min(210, learningBoost) + Math.min(185, coreBoost);
      if (hasInterests && !matchesCore && !matchesLearning && !followedSet.has(post.sourceId)) {
        score -= 55;
      }
    }

    // 4. Cross-domain richness bonus (authentic multi-domain content classification)
    const contentDomains = new Set(
      post.tags.filter((pt) => pt.origin === "content").map((pt) => pt.tag.domain)
    );
    if (contentDomains.size >= 2 && !signal.isBusinessOrFluff) {
      score += 20;
    }

    // 5. Contextual Attention continuity boost from recent anchors
    let maxAttn = 0;
    if (anchors.length > 0 && !signal.isBusinessOrFluff) {
      for (const anchor of anchors) {
        if (anchor.id === post.id) continue;
        const attn = computeArticleAttention(anchor, post, now);
        if (attn > maxAttn) maxAttn = attn;
      }
      score += maxAttn * 55;
    }

    // 6. Followed source boost
    if (followedSet.has(post.sourceId)) {
      score += 70;
    }

    // 7. Active community synthesis signal (Insight Threads weighted highest!)
    const engagement =
      (post._count?.insightThreads || 0) * 6 +
      (post._count?.likes || 0) * 2 +
      (post._count?.comments || 0) * 3 +
      (post._count?.reposts || 0) * 2;
    score += Math.min(40, engagement);

    // 8. Gentle periodic rotation jitter so returning hours later surfaces fresh picks naturally
    if (typeof rotationSeed === "number" && !readSet.has(post.id)) {
      score += deterministicJitter(post.id, rotationSeed) * 16;
    }

    // 9. Read penalty
    if (readSet.has(post.id)) {
      score -= 150;
    }

    return {
      ...post,
      score,
      attentionBoost: Number((maxAttn * 55).toFixed(1)),
      matchesCore,
      matchesLearning,
      isBusinessOrFluff: signal.isBusinessOrFluff,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  if (!applySourceCap || scored.length <= 4) {
    return scored;
  }

  // Interleave Core & Learning smoothly when user has both and focusIntent === "all"
  let ordered = scored;
  if (focusIntent === "all" && coreSet.size > 0 && learningSet.size > 0) {
    const coreOnly = scored.filter((p) => p.matchesCore && !p.matchesLearning && !p.isBusinessOrFluff);
    const learningOnly = scored.filter((p) => p.matchesLearning && !p.matchesCore && !p.isBusinessOrFluff);
    const bothOrOther = scored.filter(
      (p) => !coreOnly.includes(p) && !learningOnly.includes(p)
    );

    if (coreOnly.length >= 2 && learningOnly.length >= 2) {
      const merged: RankedPost[] = [];
      let ci = 0;
      let li = 0;
      let bi = 0;
      // Alternating rhythm: Learning -> Core -> Both/High-Score
      while (ci < coreOnly.length || li < learningOnly.length || bi < bothOrOther.length) {
        if (li < learningOnly.length) merged.push(learningOnly[li++]);
        if (ci < coreOnly.length) merged.push(coreOnly[ci++]);
        if (bi < bothOrOther.length) merged.push(bothOrOther[bi++]);
      }
      ordered = merged;
    }
  }

  // Strict per-source diversity cap:
  // - Max 1 post per source in the first 10 slots
  // - Max 2 posts per source in the first 24 slots
  const top: RankedPost[] = [];
  const deferred: RankedPost[] = [];
  const sourceCounts = new Map<string, number>();

  for (const post of ordered) {
    const count = sourceCounts.get(post.sourceId) || 0;
    const cap = top.length < 10 ? 1 : top.length < 24 ? 2 : 99;
    if (count >= cap) {
      deferred.push(post);
    } else {
      top.push(post);
      sourceCounts.set(post.sourceId, count + 1);
    }
  }

  return [...top, ...deferred];
}

/**
 * Curates a distinct 8-card Daily Briefing digest:
 * 3 Core Industry + 3 Skills to Learn + 2 Cross-Domain / Deep Dives,
 * strictly 1 article per source, strictly technical (no VC/PR/fluff),
 * rotated by daily seed so it never mirrors "For You".
 */
export function buildDailyBriefing(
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
  const readSet = new Set(readPostIds);
  const unread = posts.filter((p) => !readSet.has(p.id));
  const pool = unread.length >= 8 ? unread : posts;

  const now = new Date();
  const daySeed =
    now.getUTCFullYear() * 1000 +
    (now.getUTCMonth() + 1) * 40 +
    now.getUTCDate() +
    777;

  const ranked = rankPosts(pool, userInterestTagIds, [], followedSourceIds, {
    ...options,
    applySourceCap: false,
    rotationSeed: daySeed,
  }).filter((p) => !p.isBusinessOrFluff);

  const selected: RankedPost[] = [];
  const usedIds = new Set<string>();
  const usedSources = new Set<string>();
  const usedDomains = new Set<string>();

  const pickFrom = (candidates: RankedPost[], count: number, preferNewDomain: boolean) => {
    let picked = 0;
    for (const p of candidates) {
      if (picked >= count || selected.length >= 8) break;
      if (usedIds.has(p.id) || usedSources.has(p.sourceId)) continue;
      const primaryDomain = p.tags[0]?.tag.domain || "";
      if (preferNewDomain && primaryDomain && usedDomains.has(primaryDomain)) continue;
      selected.push(p);
      usedIds.add(p.id);
      usedSources.add(p.sourceId);
      if (primaryDomain) usedDomains.add(primaryDomain);
      picked++;
    }
  };

  const coreCandidates = ranked.filter((p) => p.matchesCore);
  const learningCandidates = ranked.filter((p) => p.matchesLearning);
  const deepCandidates = ranked.filter((p) => (p.wordCount || 0) >= 600);

  // 3 Core Stack picks -> 3 Skills-to-Learn picks (diverse domains) -> 2 Deep Dives
  pickFrom(coreCandidates, 3, false);
  pickFrom(learningCandidates, 3, true);
  pickFrom(deepCandidates, 2, true);
  // Fill any remaining slots up to 8 with best unique-source technical posts
  pickFrom(ranked, 8 - selected.length, false);

  return selected;
}

/**
 * Ranks Popular & High-Craft posts distinctly from "For You":
 * rewards community synthesis + technical craft + substantive length + cross-domain depth,
 * demotes VC/PR/pop-fluff, and enforces max 1 post per source in the top 10.
 */
export function rankPopularPosts(
  posts: (Post & {
    source: Source;
    tags: (PostTag & { tag: Tag })[];
    _count?: {
      likes: number;
      comments: number;
      reposts: number;
      insightThreads?: number;
    };
  })[]
): RankedPost[] {
  const now = new Date();
  const scored: RankedPost[] = posts.map((post) => {
    const signal = evaluateContentSignal(post);
    const eng =
      (post._count?.insightThreads || 0) * 18 +
      (post._count?.comments || 0) * 10 +
      (post._count?.likes || 0) * 8 +
      (post._count?.reposts || 0) * 8;

    const uniqueDomains = new Set(post.tags.map((pt) => pt.tag.domain)).size;
    const crossDomainBonus = uniqueDomains >= 2 && !signal.isBusinessOrFluff ? 24 : 0;

    // Gentle recency (14-day half-life) so high-craft engineering posts stay visible
    const hoursAge = Math.max(
      0,
      (now.getTime() - new Date(post.publishedAt).getTime()) / (1000 * 60 * 60)
    );
    const recency = 55 * Math.exp(-hoursAge / 336);

    const score = eng + signal.totalAdjustment * 1.25 + crossDomainBonus + recency;
    return {
      ...post,
      score,
      isBusinessOrFluff: signal.isBusinessOrFluff,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  const top: RankedPost[] = [];
  const deferred: RankedPost[] = [];
  const sourceCounts = new Map<string, number>();

  for (const post of scored) {
    const count = sourceCounts.get(post.sourceId) || 0;
    const cap = top.length < 10 ? 1 : top.length < 24 ? 2 : 99;
    if (count >= cap) {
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
