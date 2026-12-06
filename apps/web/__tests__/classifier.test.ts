import { describe, it, expect } from "vitest";
import {
  classifyArticle,
  buildTermVector,
  generateReflectionPrompt,
} from "@repo/db";
import {
  cosineSimilarity,
  computeArticleAttention,
  getRelatedArticles,
  AttentionCandidate,
} from "../src/lib/attention";

describe("20-Domain Weighted Classifier (Zero Placeholders)", () => {
  it("detects cross-domain SpaceX orbital AI silicon data center articles", () => {
    const tags = classifyArticle(
      "SpaceX deploys AI accelerator silicon for orbital Starlink data center inference",
      "Satellite nodes run quantized LLM inference on radiation-hardened NPU chips in orbit."
    );
    const domains = new Set(tags.map((t) => t.domain));

    expect(domains.has("Aerospace, Space & Satellites")).toBe(true);
    expect(domains.has("Semiconductors, VLSI & Silicon")).toBe(true);
    expect(domains.has("AI, LLMs & Agentic Systems")).toBe(true);
    expect(domains.has("Distributed Systems & Backend")).toBe(true);
  });

  it("classifies Petrochemical, Dairy/Food Tech, Neuroscience, and Math accurately", () => {
    const petro = classifyArticle(
      "Catalytic hydrocracking and green hydrogen in modern petrochemical refining",
      "Process optimization lowers ethylene steam cracking emissions."
    );
    expect(petro.some((t) => t.domain === "Chemical & Petrochemical Engineering")).toBe(true);

    const dairy = classifyArticle(
      "Precision fermentation of dairy casein and whey protein processing",
      "Pasteurization and probiotic cultures improve shelf life in food science."
    );
    expect(dairy.some((t) => t.domain === "Food Tech, Dairy & Agri-Engineering")).toBe(true);

    const neuro = classifyArticle(
      "High-bandwidth brain-computer interface decodes cortex neuron spikes",
      "Real-time BCI neurotech implants improve motor decoding."
    );
    expect(neuro.some((t) => t.domain === "Neuroscience & Neurotech")).toBe(true);

    const math = classifyArticle(
      "Stochastic convex optimization on Riemannian manifolds",
      "New convergence proof for differential equations in probability theory."
    );
    expect(math.some((t) => t.domain === "Pure & Applied Mathematics")).toBe(true);
  });

  it("generates a cross-domain critical thinking prompt when an article bridges fields", () => {
    const tags = classifyArticle(
      "VLSI NPU design for autonomous robotics control",
      "ASIC tapeout running TinyML SLAM actuators on edge silicon."
    );
    const prompt = generateReflectionPrompt(
      "VLSI NPU design for autonomous robotics control",
      tags
    );
    expect(prompt).toContain("bridges");
  });
});

describe("TF-IDF Scaled Dot-Product Article Attention Engine", () => {
  function makeCandidate(
    id: string,
    title: string,
    excerpt: string
  ): AttentionCandidate {
    const classified = classifyArticle(title, excerpt);
    return {
      id,
      title,
      publishedAt: new Date(),
      termVector: buildTermVector(title, excerpt),
      tags: classified.map((c) => ({
        tagId: c.slug,
        weight: c.weight,
        tag: {
          id: c.slug,
          slug: c.slug,
          label: c.label,
          domain: c.domain,
        },
      })),
    };
  }

  it("computes high attention between LLM Agents and Agent Hosting/vLLM Inference vs unrelated Dairy", () => {
    const anchor = makeCandidate(
      "anchor",
      "Building reliable agentic AI tool calling loops with LLMs",
      "Autonomous AI agents coordinate function calling and KV cache inference."
    );
    const continuation = makeCandidate(
      "hosting",
      "Hosting agentic AI workloads with vLLM PagedAttention and KV cache quantization",
      "Production LLM inference serving and autoscaling for multi-agent tool calling."
    );
    const unrelated = makeCandidate(
      "dairy",
      "Ultrafiltration improves whey protein recovery in dairy pasteurization",
      "Food processing and cold chain optimization for fermented milk."
    );

    const simContinuation = cosineSimilarity(
      anchor.termVector as Record<string, number>,
      continuation.termVector as Record<string, number>
    );
    const simUnrelated = cosineSimilarity(
      anchor.termVector as Record<string, number>,
      unrelated.termVector as Record<string, number>
    );

    expect(simContinuation).toBeGreaterThan(simUnrelated * 5);
    expect(computeArticleAttention(anchor, continuation)).toBeGreaterThan(
      computeArticleAttention(anchor, unrelated)
    );

    const related = getRelatedArticles(anchor, [continuation, unrelated], 3);
    expect(related.continuations[0]?.id).toBe("hosting");
  });
});
