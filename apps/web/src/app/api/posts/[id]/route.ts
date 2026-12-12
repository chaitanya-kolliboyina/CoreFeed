import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma, isOpenContentPolicy } from "@repo/db";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const post = await prisma.post.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        contentHtml: true,
        excerpt: true,
        reflectionPrompt: true,
        author: true,
        wordCount: true,
        source: {
          select: {
            contentPolicy: true,
          },
        },
      },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const contentPolicy = post.source?.contentPolicy || "excerpt_only";
    const allowInAppContent = isOpenContentPolicy(contentPolicy);

    return NextResponse.json(
      {
        id: post.id,
        contentPolicy,
        contentHtml: allowInAppContent ? post.contentHtml : null,
        excerpt: post.excerpt,
        reflectionPrompt: post.reflectionPrompt,
        author: post.author,
        wordCount: post.wordCount,
      },
      {
        headers: {
          "Cache-Control": "private, max-age=300",
        },
      }
    );
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Failed to load article content", details: err.message },
      { status: 500 }
    );
  }
}
