import { getServerSession } from "next-auth";
import { prisma } from "@repo/db";
import { authOptions } from "../lib/auth";
import { rankPopularPosts } from "@/lib/feed";
import { FLAGSHIP_VERTICALS, getVerticalForDomain } from "@/lib/verticals";
import LandingView from "./LandingView";
import type { PublicPreviewPost } from "@/components/GuestReaderDrawer";

export const dynamic = "force-dynamic";

export default async function RootPage() {
  const session = await getServerSession(authOptions);
  const isLoggedIn = !!session?.user;

  // Fetch real, live technical articles and real source counts directly from Neon DB
  // (strictly omitting Post.contentHtml per performance invariant)
  let totalSources = 100;
  const verticalCounts: Record<string, number> = {};
  const verticalSamples: Record<string, PublicPreviewPost[]> = {};
  const featuredArticles: PublicPreviewPost[] = [];

  try {
    const [sourcesWithTags, recentPosts] = await Promise.all([
      prisma.source.findMany({
        select: {
          id: true,
          tags: { select: { tag: { select: { domain: true } } } },
        },
      }),
      prisma.post.findMany({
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
        take: 220,
      }),
    ]);

    totalSources = sourcesWithTags.length || 100;

    // Count real sources per Flagship Vertical
    for (const v of FLAGSHIP_VERTICALS) {
      verticalCounts[v.id] = 0;
      verticalSamples[v.id] = [];
    }
    for (const src of sourcesWithTags) {
      const matchedVerticals = new Set<string>();
      for (const st of src.tags) {
        matchedVerticals.add(getVerticalForDomain(st.tag.domain).id);
      }
      if (matchedVerticals.size === 0) matchedVerticals.add(FLAGSHIP_VERTICALS[0].id);
      matchedVerticals.forEach((vid) => {
        verticalCounts[vid] = (verticalCounts[vid] || 0) + 1;
      });
    }

    // Rank strictly technical articles (zero funding/PR/pop-fluff)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ranked = rankPopularPosts(recentPosts as any).filter((p) => !p.isBusinessOrFluff);

    const toPreview = (post: (typeof ranked)[number]): PublicPreviewPost => {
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
    };

    // Populate up to 6 real unique-source articles per Flagship Vertical
    for (const v of FLAGSHIP_VERTICALS) {
      const seenSources = new Set<string>();
      const matches: PublicPreviewPost[] = [];
      for (const post of ranked) {
        if (matches.length >= 6) break;
        if (seenSources.has(post.sourceId)) continue;
        const postDomains = post.tags.map((t) => t.tag.domain);
        if (postDomains.some((d) => v.domains.includes(d))) {
          seenSources.add(post.sourceId);
          matches.push(toPreview(post));
        }
      }
      verticalSamples[v.id] = matches;
    }

    // Pick 4 real featured articles for the hero Live Desk spanning distinct verticals & sources
    const heroSeenSources = new Set<string>();
    const heroSeenIds = new Set<string>();
    for (const v of FLAGSHIP_VERTICALS) {
      const candidate = verticalSamples[v.id]?.find(
        (p) => !heroSeenIds.has(p.id) && !heroSeenSources.has(p.source.name)
      );
      if (candidate && featuredArticles.length < 4) {
        heroSeenIds.add(candidate.id);
        heroSeenSources.add(candidate.source.name);
        featuredArticles.push(candidate);
      }
    }
  } catch (err) {
    console.error("Landing page live preview fetch failed:", err);
  }

  return (
    <main className="min-h-screen bg-[#F7F9FC] dark:bg-[#05070B] text-slate-900 dark:text-slate-100 overflow-x-hidden">
      <LandingView
        isLoggedIn={isLoggedIn}
        totalSources={totalSources}
        verticalCounts={verticalCounts}
        verticalSamples={verticalSamples}
        featuredArticles={featuredArticles}
      />
    </main>
  );
}
