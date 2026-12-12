import { NextResponse } from "next/server";
import { prisma } from "@repo/db";
import { rankPopularPosts } from "@/lib/feed";
import { getVerticalById } from "@/lib/verticals";
import {
  buildPrismaSearchWhere,
  scoreSearchRelevance,
  tokenizeSearchQuery,
} from "@/lib/search";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const verticalId = (searchParams.get("vertical") || "").trim();
  const region = (searchParams.get("region") || "").trim();
  const search = (searchParams.get("search") || "").trim();
  const cursor = Math.max(0, parseInt(searchParams.get("cursor") || "0", 10));
  const limit = Math.min(30, Math.max(1, parseInt(searchParams.get("limit") || "18", 10)));

  try {
    const vertical = getVerticalById(verticalId);
    const searchTokens = search ? tokenizeSearchQuery(search) : [];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const baseClauses: any[] = [];
    if (vertical) {
      baseClauses.push({ tags: { some: { tag: { domain: { in: vertical.domains } } } } });
    }
    if (region && region !== "All") {
      baseClauses.push({ source: { region } });
    }

    const postSelect = {
      id: true,
      sourceId: true,
      title: true,
      url: true,
      author: true,
      excerpt: true,
      imageUrl: true,
      publishedAt: true,
      wordCount: true,
      reflectionPrompt: true,
      createdAt: true,
      source: {
        select: {
          id: true,
          name: true,
          siteUrl: true,
          feedUrl: true,
          region: true,
          hasFullFeed: true,
          contentPolicy: true,
        },
      },
      tags: {
        select: {
          postId: true,
          tagId: true,
          weight: true,
          origin: true,
          tag: {
            select: {
              id: true,
              slug: true,
              label: true,
              pillar: true,
              domain: true,
            },
          },
        },
      },
      _count: {
        select: {
          likes: true,
          comments: true,
          reposts: true,
          insightThreads: true,
        },
      },
    };

    let posts = await prisma.post.findMany({
      where:
        searchTokens.length > 0
          ? { AND: [...baseClauses, buildPrismaSearchWhere(searchTokens, "and")] }
          : baseClauses.length > 0
          ? { AND: baseClauses }
          : {},
      select: postSelect,
      orderBy: { publishedAt: "desc" },
      take: 180,
    });

    if (posts.length === 0 && searchTokens.length > 1) {
      posts = await prisma.post.findMany({
        where: { AND: [...baseClauses, buildPrismaSearchWhere(searchTokens, "or")] },
        select: postSelect,
        orderBy: { publishedAt: "desc" },
        take: 180,
      });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let ordered: any[] = posts;
    if (search) {
      const now = new Date();
      ordered = [...posts].sort(
        (a, b) =>
          scoreSearchRelevance(b, search, searchTokens, now) -
          scoreSearchRelevance(a, search, searchTokens, now)
      );
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ordered = rankPopularPosts(posts as any).filter((p) => !p.isBusinessOrFluff);
    }

    const sliced = ordered.slice(cursor, cursor + limit);
    const nextCursor = cursor + limit < ordered.length ? cursor + limit : null;

    const payload = sliced.map((post) => {
      const sortedTags = [...post.tags].sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1));
      return {
        id: post.id,
        title: post.title,
        url: post.url,
        author: post.author,
        excerpt: post.excerpt,
        imageUrl: post.imageUrl,
        publishedAt: new Date(post.publishedAt).toISOString(),
        wordCount: post.wordCount,
        reflectionPrompt: post.reflectionPrompt,
        source: {
          id: post.source.id,
          name: post.source.name,
          siteUrl: post.source.siteUrl,
          region: post.source.region,
          contentPolicy: post.source.contentPolicy,
        },
        tags: sortedTags.slice(0, 4).map((t) => ({
          id: t.tag.id,
          slug: t.tag.slug,
          label: t.tag.label,
          domain: t.tag.domain,
        })),
        domains: Array.from(new Set(sortedTags.map((t) => t.tag.domain))),
      };
    });

    return NextResponse.json(
      {
        posts: payload,
        nextCursor,
        totalCount: ordered.length,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
        },
      }
    );
  } catch (error) {
    console.error("Public explore API error:", error);
    return NextResponse.json({ error: "Failed to load public feed" }, { status: 500 });
  }
}
