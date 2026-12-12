import { NextResponse } from "next/server";
import { prisma, isOpenContentPolicy } from "@repo/db";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const post = await prisma.post.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        title: true,
        url: true,
        author: true,
        excerpt: true,
        contentHtml: true,
        publishedAt: true,
        wordCount: true,
        reflectionPrompt: true,
        source: {
          select: {
            name: true,
            siteUrl: true,
            region: true,
            contentPolicy: true,
          },
        },
      },
    });

    if (!post) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    const contentPolicy = post.source?.contentPolicy || "excerpt_only";
    const allowInAppContent = isOpenContentPolicy(contentPolicy);

    return NextResponse.json(
      {
        ...post,
        contentPolicy,
        contentHtml: allowInAppContent ? post.contentHtml : null,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error) {
    console.error("Public article fetch error:", error);
    return NextResponse.json({ error: "Failed to load article" }, { status: 500 });
  }
}
