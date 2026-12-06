import { describe, it, expect } from "vitest";
import { rankPosts, computeRecencyScore, computeNextStreak } from "../src/lib/feed";
import { parseFeedXml, extractImageFromXml } from "../src/lib/ingest";
import type { Source } from "@repo/db";

describe("Feed Ranking Algorithm & Career Resilience", () => {
  const createMockSource = (id: string, name = "Tech Blog"): Source => ({
    id,
    name,
    feedUrl: `http://example.com/${id}/feed`,
    siteUrl: `http://example.com/${id}`,
    region: "Global",
    hasFullFeed: false,
  });

  const createMockPost = (
    id: string,
    publishedAt: Date,
    tagSlugs: string[],
    sourceId = "source-1"
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): any => ({
    id,
    sourceId,
    title: `Post ${id}`,
    url: `http://example.com/${id}`,
    publishedAt,
    excerpt: "Excerpt",
    contentHtml: "<p>Content</p>",
    imageUrl: null,
    wordCount: 500,
    termVector: null,
    reflectionPrompt: null,
    createdAt: new Date(),
    source: createMockSource(sourceId),
    tags: tagSlugs.map((slug) => ({
      postId: id,
      tagId: `tag-${slug}`,
      weight: 1.0,
      origin: "content",
      tag: {
        id: `tag-${slug}`,
        slug,
        label: slug.toUpperCase(),
        pillar: "Computing, AI & Silicon",
        domain: "AI, LLMs & Agentic Systems",
      },
    })),
  });

  it("should rank posts with matching user interests higher", () => {
    const now = new Date();
    const post1 = createMockPost("1", now, ["react", "nextjs"]);
    const post2 = createMockPost("2", now, ["cooking"]);

    const ranked = rankPosts([post1, post2], ["tag-react"], []);

    expect(ranked[0].id).toBe("1");
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
  });

  it("should prioritize 'Want to Learn' topics above 'Core' topics", () => {
    const now = new Date();
    const corePost = createMockPost("core", now, ["agentic-ai"]);
    const learningPost = createMockPost("learn", now, ["llm-inference"]);

    const ranked = rankPosts(
      [corePost, learningPost],
      ["tag-agentic-ai", "tag-llm-inference"],
      [],
      [],
      { learningTagIds: ["tag-llm-inference"] }
    );

    expect(ranked[0].id).toBe("learn");
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
  });

  it("should apply recency decay (older posts ranked lower)", () => {
    const now = new Date();
    const threeHoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000);
    const post1 = createMockPost("1", threeHoursAgo, ["react"]);
    const post2 = createMockPost("2", now, ["react"]);

    const ranked = rankPosts([post1, post2], ["tag-react"], []);

    expect(ranked[0].id).toBe("2");
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
  });

  it("should demote read posts", () => {
    const now = new Date();
    const post1 = createMockPost("1", now, ["react"]);
    const post2 = createMockPost("2", now, ["react"]);

    const ranked = rankPosts([post1, post2], ["tag-react"], ["1"]);

    expect(ranked[0].id).toBe("2");
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
  });

  it("should cap single-source dominance in the top slots", () => {
    const now = new Date();
    const posts = [
      createMockPost("a1", now, ["react"], "blog-a"),
      createMockPost("a2", now, ["react"], "blog-a"),
      createMockPost("a3", now, ["react"], "blog-a"),
      createMockPost("a4", now, ["react"], "blog-a"),
      createMockPost("b1", new Date(now.getTime() - 3600_000), ["react"], "blog-b"),
    ];

    const ranked = rankPosts(posts, ["tag-react"], []);
    const firstThreeIds = ranked.slice(0, 3).map((p) => p.sourceId);
    expect(firstThreeIds).toContain("blog-b");
  });

  it("should strongly favor fresh articles over stale 45-day-old posts", () => {
    const now = new Date();
    const fresh = computeRecencyScore(new Date(now.getTime() - 2 * 60 * 60 * 1000), now);
    const weekOld = computeRecencyScore(new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000), now);
    const stale = computeRecencyScore(new Date(now.getTime() - 45 * 24 * 60 * 60 * 1000), now);

    expect(fresh).toBeGreaterThan(weekOld);
    expect(weekOld).toBeGreaterThan(stale);
    expect(stale).toBeLessThan(0);
  });

  it("should preserve streaks across weekends when Weekend Grace is enabled", () => {
    // Friday Dec 4, 2026 -> Monday Dec 7, 2026
    const friday = new Date(2026, 11, 4, 15, 0, 0);
    const monday = new Date(2026, 11, 7, 9, 0, 0);
    const wednesday = new Date(2026, 11, 2, 15, 0, 0);

    expect(computeNextStreak(5, friday, monday, true)).toBe(6);
    expect(computeNextStreak(5, friday, monday, false)).toBe(1);
    // Missing Thu+Fri+Sat+Sun should still reset
    expect(computeNextStreak(5, wednesday, monday, true)).toBe(1);
  });
});

describe("Serverless RSS/Atom Parser", () => {
  it("should parse RSS items and extract cover images", () => {
    const sampleRss = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
        <channel>
          <item>
            <title><![CDATA[High-NA EUV Progress]]></title>
            <link>https://example.com/high-na-euv</link>
            <pubDate>Sun, 06 Dec 2026 10:00:00 GMT</pubDate>
            <media:content url="https://cdn.example.com/euv.png" medium="image" />
            <description><![CDATA[<p>Deep dive into lithography optics.</p>]]></description>
          </item>
        </channel>
      </rss>`;

    const items = parseFeedXml(sampleRss, "Chip Blog");
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe("High-NA EUV Progress");
    expect(items[0].url).toBe("https://example.com/high-na-euv");
    expect(items[0].imageUrl).toBe("https://cdn.example.com/euv.png");
    expect(items[0].excerpt).toContain("Deep dive into lithography optics.");
  });

  it("should ignore tracking pixel images and extract real article images", () => {
    const html = `<img src="https://tracker.example.com/pixel.gif" /><img src="https://cdn.example.com/hero.jpg" />`;
    expect(extractImageFromXml("", html)).toBe("https://cdn.example.com/hero.jpg");
  });
});
