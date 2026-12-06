import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@repo/db";
import { awardActiveLearningXP } from "@/lib/feed";

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { body } = await request.json();
    const cleanBody = typeof body === "string" ? body.trim() : "";

    if (cleanBody.length < 15) {
      return NextResponse.json(
        { error: "Reply must be at least 15 characters." },
        { status: 400 }
      );
    }

    const thread = await prisma.insightThread.findUnique({
      where: { id: params.id },
      select: { id: true, kind: true, userId: true },
    });

    if (!thread) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }

    const reply = await prisma.threadReply.create({
      data: {
        threadId: thread.id,
        userId: session.user.id,
        body: cleanBody,
      },
      include: {
        user: { select: { id: true, name: true, image: true, level: true } },
      },
    });

    // Answering a question earns +25 XP; contributing to an analysis/debate earns +15 XP
    const xpAwarded = thread.kind === "question" ? 25 : 15;
    const updatedUser = await awardActiveLearningXP(
      session.user.id,
      xpAwarded,
      thread.kind === "question" ? "Answered technical question" : "Replied to insight thread"
    );

    return NextResponse.json({ reply, xpAwarded, user: updatedUser });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Failed to post reply", details: err.message },
      { status: 500 }
    );
  }
}
