import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@repo/db";
import { awardActiveLearningXP } from "@/lib/feed";

export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const threadId = params.id;

  try {
    const thread = await prisma.insightThread.findUnique({
      where: { id: threadId },
      select: { id: true, userId: true },
    });
    if (!thread) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }

    const existing = await prisma.threadUpvote.findUnique({
      where: { userId_threadId: { userId, threadId } },
    });

    if (existing) {
      await prisma.threadUpvote.delete({
        where: { userId_threadId: { userId, threadId } },
      });
      return NextResponse.json({ upvoted: false });
    }

    await prisma.threadUpvote.create({
      data: { userId, threadId },
    });

    // Reward author when someone else finds their analysis/answer insightful
    if (thread.userId !== userId) {
      await awardActiveLearningXP(thread.userId, 15, "Received insight upvote");
    }

    return NextResponse.json({ upvoted: true });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Failed to toggle upvote", details: err.message },
      { status: 500 }
    );
  }
}
