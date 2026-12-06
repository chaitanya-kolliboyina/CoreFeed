import { describe, it, expect } from "vitest";
import {
  tokenizeSearchQuery,
  buildPrismaSearchWhere,
  scoreSearchRelevance,
} from "../src/lib/search";

describe("Multi-Token Search Engine", () => {
  it("tokenizes multi-word queries and deduplicates normalized tokens", () => {
    expect(tokenizeSearchQuery("  AI   Inference,  CUDA! ai ")).toEqual([
      "ai",
      "inference",
      "cuda",
    ]);
    expect(tokenizeSearchQuery("a")).toEqual([]);
    expect(tokenizeSearchQuery("")).toEqual([]);
  });

  it("builds AND and OR Prisma search filters across title, excerpt, author, source, and tags", () => {
    const andWhere = buildPrismaSearchWhere(["quantum", "error"], "and");
    expect(andWhere).toHaveProperty("AND");
    expect(Array.isArray(andWhere.AND)).toBe(true);
    expect((andWhere.AND as unknown[]).length).toBe(2);

    const orWhere = buildPrismaSearchWhere(["quantum", "error"], "or");
    expect(orWhere).toHaveProperty("OR");
    expect(Array.isArray(orWhere.OR)).toBe(true);
    expect((orWhere.OR as unknown[]).length).toBe(2);
  });

  it("ranks exact title and multi-token matches ahead of weak partial matches", () => {
    const now = new Date();
    const strongMatch = {
      title: "High-Throughput LLM Inference on Custom VLSI Silicon",
      excerpt: "Deep dive into quantization and paged attention.",
      author: "Jane Doe",
      publishedAt: now,
      source: { name: "SemiAnalysis" },
      tags: [
        { tag: { label: "Inference & Quantization", domain: "AI, LLMs & Foundation Models", slug: "inference" } },
        { tag: { label: "VLSI & RTL Design", domain: "Semiconductors, VLSI & Silicon", slug: "vlsi" } },
      ],
    };

    const partialMatch = {
      title: "Weekly Systems Digest",
      excerpt: "Brief mention of inference workloads in passing.",
      author: "John Smith",
      publishedAt: now,
      source: { name: "Generic Blog" },
      tags: [{ tag: { label: "Distributed Systems", domain: "Distributed Systems & Backend", slug: "distributed-systems" } }],
    };

    const tokens = tokenizeSearchQuery("llm inference vlsi");
    const strongScore = scoreSearchRelevance(strongMatch, "llm inference vlsi", tokens);
    const partialScore = scoreSearchRelevance(partialMatch, "llm inference vlsi", tokens);

    expect(strongScore).toBeGreaterThan(partialScore * 2);
  });

  it("matches non-CS engineering domains such as Dairy Tech and Petrochemical", () => {
    const dairyPost = {
      title: "Precision Fermentation Advances in Modern Dairy Processing",
      excerpt: "Membrane filtration and cold-chain automation.",
      author: "Dr. Patel",
      publishedAt: new Date(),
      source: { name: "Dairy Reporter" },
      tags: [{ tag: { label: "Dairy Science & Processing", domain: "Food, Agri & Dairy Technology", slug: "dairy-tech" } }],
    };

    const tokens = tokenizeSearchQuery("dairy fermentation");
    const score = scoreSearchRelevance(dairyPost, "dairy fermentation", tokens);
    expect(score).toBeGreaterThan(25);
  });
});
