import { describe, it, expect } from "vitest";
import {
  rankPosts,
  buildDailyBriefing,
  rankPopularPosts,
  computeRecencyScore,
  computeNextStreak,
} from "../src/lib/feed";
import { evaluateContentSignal } from "../src/lib/contentSignal";
import { getRelatedArticles } from "../src/lib/attention";
import { parseFeedXml, extractImageFromXml } from "../src/lib/ingest";
import type { Source } from "@repo/db";
import {
  resolveContentPolicy,
  isOpenContentPolicy,
  trimAttributedExcerpt,
} from "@repo/db";

describe("Feed Ranking Algorithm & Career Resilience", () => {
  const createMockSource = (id: string, name = "Tech Blog"): Source => ({
    id,
    name,
    feedUrl: `http://example.com/${id}/feed`,
    siteUrl: `http://example.com/${id}`,
    region: "Global",
    hasFullFeed: false,
    contentPolicy: "excerpt_only",
    syncTier: "standard",
    etag: null,
    lastModified: null,
    lastSyncedAt: null,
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

  it("should prioritize technical engineering articles over investment/funding/pop-fluff news", () => {
    const now = new Date();
    const fundingPost = {
      ...createMockPost("vc-1", now, ["quantum-computing"], "qcr"),
      title: "Quantum Startup Raises $140 Million Series B and Signs Strategic Partnership",
      excerpt: "Venture capital investors back corporate valuation and quarterly earnings forecast.",
      wordCount: 85,
      source: createMockSource("qcr", "Quantum Computing Report"),
    };
    const popPsychPost = {
      ...createMockPost("psy-1", now, ["neuroscience"], "psypost"),
      title: "Psychology says your shopping habits reshape romantic commitment",
      excerpt: "New survey explores dating and cuddle styles.",
      wordCount: 1800,
      source: createMockSource("psypost", "PsyPost"),
    };
    const engPost = {
      ...createMockPost(
        "eng-1",
        new Date(now.getTime() - 48 * 3600_000),
        ["llm-inference"],
        "cloudflare"
      ),
      title: "How We Optimized KV-Cache Quantization and GPU Scheduling for Low-Latency Inference",
      excerpt: "Deep dive into distributed memory layout, CUDA kernels, and p99 latency benchmarks.",
      wordCount: 1600,
      source: createMockSource("cloudflare", "Cloudflare Blog"),
    };

    expect(evaluateContentSignal(fundingPost).isBusinessOrFluff).toBe(true);
    expect(evaluateContentSignal(popPsychPost).isBusinessOrFluff).toBe(true);
    expect(evaluateContentSignal(engPost).isBusinessOrFluff).toBe(false);

    const ranked = rankPosts(
      [fundingPost, popPsychPost, engPost],
      ["tag-quantum-computing", "tag-neuroscience", "tag-llm-inference"],
      [],
      [],
      { learningTagIds: ["tag-quantum-computing", "tag-neuroscience"] }
    );

    expect(ranked[0].id).toBe("eng-1");
  });

  it("should treat technical articles across non-software domains (chemical, dairy, energy, biotech) as first-class equals to software", () => {
    const chemSignal = evaluateContentSignal({
      title: "Zeolite Electrocatalysis and Membrane Distillation for Low-Energy Ammonia Synthesis",
      excerpt: "Reaction kinetics and thermodynamics benchmarks in continuous petrochemical reactor design.",
      wordCount: 950,
      source: createMockSource("nchem", "Nature Chemistry"),
    });
    const dairySignal = evaluateContentSignal({
      title: "Precision Fermentation and Ultrafiltration of Casein Micelles in Dairy Processing",
      excerpt: "Membrane filtration kinetics and whey protein emulsification improve cold chain stability.",
      wordCount: 950,
      source: createMockSource("jds", "Journal of Dairy Science"),
    });
    const dairyBusinessSignal = evaluateContentSignal({
      title: "Global Dairy Corp Announces $850 Million Acquisition to Expand Retail Market Share",
      excerpt: "Quarterly earnings and investor valuation jump after strategic partnership.",
      wordCount: 950,
      source: createMockSource("dr", "DairyReporter"),
    });

    expect(chemSignal.sourceTier).toBe("research");
    expect(chemSignal.isBusinessOrFluff).toBe(false);
    expect(chemSignal.totalAdjustment).toBeGreaterThanOrEqual(110);

    expect(dairySignal.isBusinessOrFluff).toBe(false);
    expect(dairySignal.totalAdjustment).toBeGreaterThan(dairyBusinessSignal.totalAdjustment + 120);
    expect(dairyBusinessSignal.isBusinessOrFluff).toBe(true);
  });

  it("should enforce strict 1-per-source cap in top 10 and separate Daily Briefing from Popular", () => {
    const now = new Date();
    const posts = Array.from({ length: 12 }).map((_, i) => ({
      ...createMockPost(
        `p-${i}`,
        new Date(now.getTime() - i * 3600_000),
        i % 2 === 0 ? ["ai-ml"] : ["gpu-cuda"],
        i < 4 ? "same-blog" : `blog-${i}`
      ),
      title: `Deep Dive Architecture Benchmark #${i} for Distributed Systems`,
      wordCount: 1100,
      source: createMockSource(i < 4 ? "same-blog" : `blog-${i}`, i < 4 ? "Cloudflare Blog" : `Eng Blog ${i}`),
    }));

    const briefing = buildDailyBriefing(posts, ["tag-ai-ml", "tag-gpu-cuda"], [], [], {
      learningTagIds: ["tag-gpu-cuda"],
    });
    expect(briefing.length).toBeLessThanOrEqual(8);
    expect(new Set(briefing.map((p) => p.sourceId)).size).toBe(briefing.length);

    const popular = rankPopularPosts(posts);
    const sameBlogInTop8 = popular.slice(0, 8).filter((p) => p.sourceId === "same-blog").length;
    expect(sameBlogInTop8).toBe(1);
  });

  it("should split related articles into Newer Updates vs Foundational Predecessors chronologically", () => {
    const t0 = new Date("2026-11-15T12:00:00Z");
    const anchor = {
      ...createMockPost("anchor", t0, ["llm-inference"], "vllm"),
      title: "vLLM PagedAttention Memory Scheduling Deep Dive",
      termVector: { vllm: 0.6, pagedattention: 0.6, kv_cache: 0.5 },
    };
    const newerUpdate = {
      ...createMockPost("update-1", new Date("2026-12-01T12:00:00Z"), ["llm-inference"], "vllm"),
      title: "vLLM PagedAttention v2 Benchmark and FP8 KV Cache Update",
      termVector: { vllm: 0.6, pagedattention: 0.55, kv_cache: 0.55 },
    };
    const predecessor = {
      ...createMockPost("pred-1", new Date("2026-10-20T12:00:00Z"), ["llm-inference"], "vllm"),
      title: "Understanding KV Cache Bottlenecks Before PagedAttention",
      wordCount: 1400,
      termVector: { kv_cache: 0.65, pagedattention: 0.5, vllm: 0.45 },
    };

    const result = getRelatedArticles(anchor, [newerUpdate, predecessor], 4, new Date("2026-12-10T00:00:00Z"));
    expect(result.newerUpdates.map((p) => p.id)).toContain("update-1");
    expect(result.newerUpdates[0].deltaDays).toBeGreaterThanOrEqual(15);
    expect(result.predecessors.map((p) => p.id)).toContain("pred-1");
    expect(result.predecessors[0].deltaDays).toBeGreaterThanOrEqual(25);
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

  it("should enforce license-aware contentPolicy (open for arXiv/bioRxiv/GH Releases/PLOS/Gov, excerpt_only for publisher blogs)", () => {
    expect(resolveContentPolicy("https://export.arxiv.org/api/query?search_query=cat:cs.LG")).toBe("open");
    expect(resolveContentPolicy("https://connect.biorxiv.org/biorxiv_xml.php?subject=bioengineering")).toBe("open");
    expect(resolveContentPolicy("https://github.com/vllm-project/vllm/releases.atom")).toBe("open");
    expect(resolveContentPolicy("https://journals.plos.org/ploscompbiol/feed/atom")).toBe("open");
    expect(resolveContentPolicy("https://www.jpl.nasa.gov/feeds/news/")).toBe("open");
    expect(resolveContentPolicy("https://www.nrel.gov/news/press/press.xml")).toBe("open");

    // Copyrighted engineering blogs and commercial publications stay strictly excerpt_only
    expect(resolveContentPolicy("https://netflixtechblog.com/feed")).toBe("excerpt_only");
    expect(resolveContentPolicy("https://blog.cloudflare.com/rss/")).toBe("excerpt_only");
    expect(resolveContentPolicy("https://newsletter.pragmaticengineer.com/feed")).toBe("excerpt_only");
    expect(resolveContentPolicy("https://www.nature.com/nmat.rss")).toBe("excerpt_only");
    expect(isOpenContentPolicy("open")).toBe(true);
    expect(isOpenContentPolicy("excerpt_only")).toBe(false);

    const longText = "word ".repeat(100);
    const trimmed = trimAttributedExcerpt(longText, 120);
    expect(trimmed.length).toBeLessThanOrEqual(123);
    expect(trimmed.endsWith("...")).toBe(true);
  });
});
