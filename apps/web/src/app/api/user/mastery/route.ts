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
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [user, readEvents, threads, replies, userTags] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          xp: true,
          level: true,
          currentStreak: true,
          longestStreak: true,
          dailyGoal: true,
          weekendGrace: true,
        },
      }),
      prisma.readEvent.findMany({
        where: { userId },
        include: {
          post: {
            select: {
              tags: {
                include: { tag: { select: { domain: true, pillar: true } } },
              },
            },
          },
        },
      }),
      prisma.insightThread.findMany({
        where: { userId },
        include: {
          post: {
            select: {
              tags: {
                include: { tag: { select: { domain: true, pillar: true } } },
              },
            },
          },
        },
      }),
      prisma.threadReply.findMany({
        where: { userId },
        include: {
          thread: {
            include: {
              post: {
                select: {
                  tags: {
                    include: { tag: { select: { domain: true, pillar: true } } },
                  },
                },
              },
            },
          },
        },
      }),
      prisma.userTag.findMany({
        where: { userId },
        include: { tag: { select: { domain: true, label: true, slug: true } } },
      }),
    ]);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const learningDomains = new Set(
      userTags.filter((ut) => ut.intent === "learning").map((ut) => ut.tag.domain)
    );
    const coreDomains = new Set(
      userTags.filter((ut) => ut.intent !== "learning").map((ut) => ut.tag.domain)
    );

    const domainStats = new Map<
      string,
      {
        domain: string;
        pillar: string;
        xp: number;
        reads: number;
        threads: number;
        replies: number;
        intent: "learning" | "core" | "explored";
      }
    >();

    const addDomainXp = (
      domain: string,
      pillar: string,
      xp: number,
      field: "reads" | "threads" | "replies"
    ) => {
      const existing = domainStats.get(domain) || {
        domain,
        pillar,
        xp: 0,
        reads: 0,
        threads: 0,
        replies: 0,
        intent: learningDomains.has(domain)
          ? "learning"
          : coreDomains.has(domain)
          ? "core"
          : "explored",
      };
      existing.xp += xp;
      existing[field] += 1;
      domainStats.set(domain, existing);
    };

    let todayReads = 0;
    for (const ev of readEvents) {
      if (new Date(ev.createdAt) >= startOfToday) todayReads += 1;
      const seenDomains = new Set<string>();
      for (const pt of ev.post.tags) {
        if (!seenDomains.has(pt.tag.domain)) {
          seenDomains.add(pt.tag.domain);
          addDomainXp(pt.tag.domain, pt.tag.pillar, 5, "reads");
        }
      }
    }

    for (const th of threads) {
      const seenDomains = new Set<string>();
      for (const pt of th.post.tags) {
        if (!seenDomains.has(pt.tag.domain)) {
          seenDomains.add(pt.tag.domain);
          addDomainXp(pt.tag.domain, pt.tag.pillar, th.kind === "question" ? 15 : 25, "threads");
        }
      }
    }

    for (const rep of replies) {
      const seenDomains = new Set<string>();
      for (const pt of rep.thread.post.tags) {
        if (!seenDomains.has(pt.tag.domain)) {
          seenDomains.add(pt.tag.domain);
          addDomainXp(pt.tag.domain, pt.tag.pillar, 20, "replies");
        }
      }
    }

    const mastery = Array.from(domainStats.values())
      .map((entry) => ({
        ...entry,
        level: Math.floor(entry.xp / 50) + 1,
        progressPct: Math.round(((entry.xp % 50) / 50) * 100),
      }))
      .sort((a, b) => b.xp - a.xp);

    return NextResponse.json({
      dailyGoal: user.dailyGoal,
      todayReads,
      weekendGrace: user.weekendGrace,
      totalReads: readEvents.length,
      totalThreads: threads.length,
      totalReplies: replies.length,
      domainsExplored: mastery.length,
      mastery,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Failed to compute mastery", details: err.message },
      { status: 500 }
    );
  }
}
