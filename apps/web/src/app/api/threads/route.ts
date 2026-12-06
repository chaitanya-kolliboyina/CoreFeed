import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@repo/db";
import { awardActiveLearningXP } from "@/lib/feed";

const ALLOWED_KINDS = new Set(["analysis", "application", "question", "debate"]);

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const postId = searchParams.get("postId") || undefined;
  const kind = searchParams.get("kind") || undefined;
  const search = (searchParams.get("search") || "").trim();
  const userId = session.user.id;

  try {
    const threads = await prisma.insightThread.findMany({
      where: {
        ...(postId ? { postId } : {}),
        ...(kind && ALLOWED_KINDS.has(kind) ? { kind } : {}),
        ...(search
          ? {
              OR: [
                { body: { contains: search, mode: "insensitive" } },
                { post: { title: { contains: search, mode: "insensitive" } } },
                { post: { source: { name: { contains: search, mode: "insensitive" } } } },
                { user: { name: { contains: search, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      include: {
        user: { select: { id: true, name: true, image: true, level: true } },
        post: {
          select: {
            id: true,
            title: true,
            url: true,
            source: { select: { name: true } },
            tags: {
              include: { tag: { select: { id: true, label: true, domain: true } } },
              take: 3,
            },
          },
        },
        replies: {
          include: {
            user: { select: { id: true, name: true, image: true, level: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        upvotes: { select: { userId: true } },
      },
      orderBy: { createdAt: "desc" },
      take: postId ? 30 : 40,
    });

    const formatted = threads.map((t) => ({
      id: t.id,
      postId: t.postId,
      kind: t.kind,
      body: t.body,
      createdAt: t.createdAt,
      user: t.user,
      post: {
        id: t.post.id,
        title: t.post.title,
        url: t.post.url,
        sourceName: t.post.source.name,
        domains: Array.from(new Set(t.post.tags.map((pt) => pt.tag.domain))),
      },
      upvotesCount: t.upvotes.length,
      isUpvoted: t.upvotes.some((u) => u.userId === userId),
      replies: t.replies,
    }));

    return NextResponse.json(formatted);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Failed to load insight threads", details: err.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { postId, kind = "analysis", body } = await request.json();
    const cleanBody = typeof body === "string" ? body.trim() : "";

    if (!postId || !ALLOWED_KINDS.has(kind)) {
      return NextResponse.json({ error: "Invalid postId or thread kind" }, { status: 400 });
    }

    const minLength = kind === "question" ? 20 : 40;
    if (cleanBody.length < minLength) {
      return NextResponse.json(
        {
          error: `Please write at least ${minLength} characters of real thought or analysis to earn Mastery XP.`,
        },
        { status: 400 }
      );
    }

    const thread = await prisma.insightThread.create({
      data: {
        postId,
        userId: session.user.id,
        kind,
        body: cleanBody,
      },
      include: {
        user: { select: { id: true, name: true, image: true, level: true } },
        post: {
          select: {
            id: true,
            title: true,
            url: true,
            source: { select: { name: true } },
            tags: {
              include: { tag: { select: { id: true, label: true, domain: true } } },
              take: 3,
            },
          },
        },
        replies: true,
        upvotes: true,
      },
    });

    const xpAwarded = kind === "question" ? 15 : 25;
    const updatedUser = await awardActiveLearningXP(
      session.user.id,
      xpAwarded,
      `Published ${kind} thread`
    );

    return NextResponse.json({
      thread: {
        id: thread.id,
        postId: thread.postId,
        kind: thread.kind,
        body: thread.body,
        createdAt: thread.createdAt,
        user: thread.user,
        post: {
          id: thread.post.id,
          title: thread.post.title,
          url: thread.post.url,
          sourceName: thread.post.source.name,
          domains: Array.from(new Set(thread.post.tags.map((pt) => pt.tag.domain))),
        },
        upvotesCount: 0,
        isUpvoted: false,
        replies: [],
      },
      xpAwarded,
      user: updatedUser,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Failed to publish thread", details: err.message },
      { status: 500 }
    );
  }
}
