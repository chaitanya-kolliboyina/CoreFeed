import { describe, it, expect } from "vitest";
import { rankPosts, computeRecencyScore } from "../src/lib/feed";
import { parseFeedXml, extractImageFromXml } from "../src/lib/ingest";
import type { Post, Tag, Source, PostTag } from "@repo/db";

describe("Feed Ranking Algorithm", () => {
  const mockSource: Source = {
    id: "source-1",
    name: "Tech Blog",
    feedUrl: "http://example.com/feed",
    siteUrl: "http://example.com",
    hasFullFeed: false,
  };

  const createMockPost = (
    id: string,
    publishedAt: Date,
    tagSlugs: string[]
  ): any => {
    return {
      id,
      sourceId: "source-1",
      title: `Post ${id}`,
      url: `http://example.com/${id}`,
      publishedAt,
      excerpt: "Excerpt",
      contentHtml: "<p>Content</p>",
      imageUrl: null,
      wordCount: 500,
      createdAt: new Date(),
      source: mockSource,
      tags: tagSlugs.map((slug) => ({
        postId: id,
        tagId: `tag-${slug}`,
        tag: { id: `tag-${slug}`, slug, label: slug.toUpperCase() },
      })),
    };
  };

  it("should rank posts with matching user interests higher", () => {
    const now = new Date();
    const post1 = createMockPost("1", now, ["react", "nextjs"]);
    const post2 = createMockPost("2", now, ["cooking"]);

    const ranked = rankPosts([post1, post2], ["tag-react"], []);

    expect(ranked[0].id).toBe("1");
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
  });

  it("should apply recency decay (older posts ranked lower)", () => {
    const now = new Date();
    const threeHoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000);
    const post1 = createMockPost("1", threeHoursAgo, ["react"]);
    const post2 = createMockPost("2", now, ["react"]);

    const ranked = rankPosts([post1, post2], ["tag-react"], []);

    // Post 2 is newer and should be ranked higher
    expect(ranked[0].id).toBe("2");
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
  });

  it("should demote read posts", () => {
    const now = new Date();
    const post1 = createMockPost("1", now, ["react"]);
    const post2 = createMockPost("2", now, ["react"]);

    // Post 1 is read
    const ranked = rankPosts([post1, post2], ["tag-react"], ["1"]);

    expect(ranked[0].id).toBe("2");
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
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
