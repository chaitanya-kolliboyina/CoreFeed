import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@repo/db";
import { awardActiveLearningXP } from "@/lib/feed";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const postId = searchParams.get("postId") || undefined;
  const search = (searchParams.get("search") || "").trim();

  try {
    const highlights = await prisma.highlight.findMany({
      where: {
        userId: session.user.id,
        ...(postId ? { postId } : {}),
        ...(search
          ? {
              OR: [
                { quote: { contains: search, mode: "insensitive" } },
                { note: { contains: search, mode: "insensitive" } },
                { post: { title: { contains: search, mode: "insensitive" } } },
                { post: { source: { name: { contains: search, mode: "insensitive" } } } },
              ],
            }
          : {}),
      },
      include: {
        post: {
          select: {
            id: true,
            title: true,
            url: true,
            source: { select: { name: true } },
            tags: {
              include: { tag: { select: { domain: true } } },
              take: 3,
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: postId ? 30 : 100,
    });

    const formatted = highlights.map((h) => ({
      id: h.id,
      postId: h.postId,
      quote: h.quote,
      note: h.note,
      createdAt: h.createdAt,
      post: {
        id: h.post.id,
        title: h.post.title,
        url: h.post.url,
        sourceName: h.post.source.name,
        domains: Array.from(new Set(h.post.tags.map((pt) => pt.tag.domain))),
      },
    }));

    return NextResponse.json(formatted);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Failed to load highlights", details: err.message },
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
    const { postId, quote, note } = await request.json();
    const cleanQuote = typeof quote === "string" ? quote.trim() : "";
    const cleanNote = typeof note === "string" && note.trim() ? note.trim() : null;

    if (!postId || cleanQuote.length < 10) {
      return NextResponse.json(
        { error: "Highlight must be at least 10 characters." },
        { status: 400 }
      );
    }

    const created = await prisma.highlight.create({
      data: {
        userId: session.user.id,
        postId,
        quote: cleanQuote.slice(0, 1200),
        note: cleanNote ? cleanNote.slice(0, 600) : null,
      },
      include: {
        post: {
          select: {
            id: true,
            title: true,
            url: true,
            source: { select: { name: true } },
            tags: {
              include: { tag: { select: { domain: true } } },
              take: 3,
            },
          },
        },
      },
    });

    const xpAwarded = cleanNote ? 15 : 10;
    const updatedUser = await awardActiveLearningXP(
      session.user.id,
      xpAwarded,
      "Saved article highlight"
    );

    return NextResponse.json({
      highlight: {
        id: created.id,
        postId: created.postId,
        quote: created.quote,
        note: created.note,
        createdAt: created.createdAt,
        post: {
          id: created.post.id,
          title: created.post.title,
          url: created.post.url,
          sourceName: created.post.source.name,
          domains: Array.from(new Set(created.post.tags.map((pt) => pt.tag.domain))),
        },
      },
      xpAwarded,
      user: updatedUser,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Failed to save highlight", details: err.message },
      { status: 500 }
    );
  }
}
