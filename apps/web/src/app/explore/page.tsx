import { getServerSession } from "next-auth";
import { prisma } from "@repo/db";
import { authOptions } from "@/lib/auth";
import { rankPopularPosts } from "@/lib/feed";
import { getVerticalById } from "@/lib/verticals";
import ExploreView from "./ExploreView";
import type { PublicPreviewPost } from "@/components/GuestReaderDrawer";

export const dynamic = "force-dynamic";

export default async function ExplorePage({
  searchParams,
}: {
  searchParams?: { vertical?: string; q?: string };
}) {
  const session = await getServerSession(authOptions);
  const isLoggedIn = !!session?.user;
  const initialVertical = getVerticalById(searchParams?.vertical)?.id || "all";
  const initialQuery = typeof searchParams?.q === "string" ? searchParams.q.trim() : "";

  const verticalObj = getVerticalById(initialVertical);

  const rawPosts = await prisma.post.findMany({
    where: verticalObj
      ? { tags: { some: { tag: { domain: { in: verticalObj.domains } } } } }
      : {},
    select: {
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
    },
    orderBy: { publishedAt: "desc" },
    take: 140,
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ranked = rankPopularPosts(rawPosts as any).filter((p) => !p.isBusinessOrFluff);

  const initialPosts: PublicPreviewPost[] = ranked.slice(0, 18).map((post) => {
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

  return (
    <ExploreView
      isLoggedIn={isLoggedIn}
      initialPosts={initialQuery ? [] : initialPosts}
      initialNextCursor={!initialQuery && ranked.length > 18 ? 18 : null}
      initialVertical={initialVertical}
      initialQuery={initialQuery}
    />
  );
}
