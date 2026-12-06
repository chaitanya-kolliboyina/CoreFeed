export type SourceTier = "engineering" | "research" | "tech-trade" | "general-news";

const GENERAL_NEWS_PATTERNS = [
  "psypost",
  "arstechnica",
  "ars technica",
  "cleantechnica",
  "oilprice",
  "analytics india",
  "quantum computing report",
  "techcrunch",
  "yourstory",
  "inc42",
];

const TECH_TRADE_PATTERNS = [
  "semiwiki",
  "next platform",
  "arm newsroom",
  "openai news",
  "mit technology review",
  "spacenews",
  "world nuclear news",
  "canary media",
  "utility dive",
  "foodnavigator",
  "dairyreporter",
  "nasa breaking",
];

const RESEARCH_PATTERNS = [
  "arxiv",
  "nature ",
  "cern courier",
  "quanta magazine",
  "nasa jpl",
  "nrel ",
  "ieee spectrum",
  "chemistry world",
  "chemical & engineering news",
  "neuroscience news",
  "sciencedaily",
  "mit news",
  "google research",
  "bair",
  "qwen",
  "deepseek",
  "moonshot",
];

const TECHNICAL_PATTERNS: RegExp[] = [
  /\b(architecture|architectural|microarchitecture|system design|design doc)\b/i,
  /\b(benchmark|benchmarks|latency|throughput|p99|profiling|flamegraph|optimization|optimize|optimizing)\b/i,
  /\b(kernel|ebpf|syscall|linux|operating system|scheduler|allocator|memory safety|garbage collect)\b/i,
  /\b(compiler|llvm|mlir|wasm|webassembly|bytecode|jit|rust|zig|c\+\+|simd|avx|assembly)\b/i,
  /\b(inference|quantization|kv[- ]?cache|vllm|pagedattention|speculative decoding|flashattention|fine[- ]?tun|rlhf|pretraining|post[- ]?training)\b/i,
  /\b(transformer|attention mechanism|diffusion|multimodal|embedding|embeddings|vector search|ann|hnsw|rag|agentic|tool use|mcp|evals)\b/i,
  /\b(distributed|consensus|raft|paxos|replication|sharding|partitioning|storage engine|lsm|b-tree|postgres|clickhouse|sql|query optimizer|index)\b/i,
  /\b(cuda|triton|gpu|tpu|npu|fpga|asic|vlsi|rtl|verilog|tapeout|lithography|euv|photonics|chiplets|packaging|sram|hbm|dram)\b/i,
  /\b(protocol|tcp|quic|http\/3|bgp|dns|tls|wireguard|zero[- ]?trust|cryptography|encryption|vulnerability|exploit|fuzzing|sandbox)\b/i,
  /\b(algorithm|ranking|recommendation|two[- ]?tower|graph neural|reinforcement learning|bayesian|stochastic|theorem|proof)\b/i,
  /\b(open[- ]?source|open[- ]?weights|github|implementation|postmortem|incident|migration|debugging|how we built|deep dive|under the hood|scaling)\b/i,
  /\b(qubit|quantum error|superconduct|tokamak|fusion|smr|nuclear reactor|solid[- ]?state battery|electrolyte|cathode|perovskite|hvdc|microgrid)\b/i,
  /\b(crispr|protein folding|alphafold|genomics|bioinformatics|enzyme|catalyst|polymer|fermentation|membrane|hydrogel|alloy|metamaterial)\b/i,
  /\b(neural|synapse|cortex|bci|brain[- ]?computer|kinematics|slam|actuator|control loop|orbital|propulsion|telemetry|avionics)\b/i,
];

const BUSINESS_OR_FLUFF_PATTERNS: { re: RegExp; weight: number }[] = [
  // Funding, VC, M&A, Corporate Finance & PR wire
  { re: /\b(raises?|raised|secures?|secured|closes?|closed)\s+(\$|€|£|₹|pln|usd)?\s?\d+/i, weight: 120 },
  { re: /\bseries\s+[a-f]\b|\bseed round\b|\bpre-seed\b|\bfunding round\b/i, weight: 120 },
  { re: /\b(venture capital|vc firm|investors?|valuation|ipo|spac|quarterly earnings|q[1-4]\s+earnings|wall street|stock price|shares? jump|shares? fall)\b/i, weight: 110 },
  { re: /\b(acquires?|acquisition|merger|buyout|takes over|divests?)\b/i, weight: 85 },
  { re: /\b(signs?|awarded|awards?|wins?)\b.{0,45}\b(million|billion|contract|deal|grant)\b/i, weight: 115 },
  { re: /\b(statement of intent|strategic partnership|memorandum of understanding|mou|joint venture|press release)\b/i, weight: 95 },
  { re: /\b(ceo interview|executive interview|fireside chat|\[podcast\]|podcast episode|webinar)\b/i, weight: 105 },
  { re: /\b(lays? off|layoffs|workforce reduction|short on jobs|job market|hiring freeze|tariff|tariffs|trade war)\b/i, weight: 90 },
  { re: /\b(top selling|market share|sales surge|sales slump|delivery numbers|ev share|disposal problem|price cut)\b/i, weight: 95 },
  { re: /\b(funding|invests?|investment|backed by|billion[- ]dollar)\b/i, weight: 75 },

  // Pop-culture, entertainment, politics & pop-psychology clickbait
  { re: /\b(trailer|prime video|netflix series|box office|celebrity|oscars|grammys|ccxp|steam'?s)\b/i, weight: 140 },
  { re: /\b(donald trump|political style|election|senate|congress|iran war|geopolitic|sanctions?)\b/i, weight: 130 },
  { re: /\b(cuddle|romantic commitment|dating|love life|shopping habits|grocery list|men'?s faces|1970s kids|word of the year|slopaganda)\b/i, weight: 160 },
  { re: /\bpsychology says\b/i, weight: 150 },
];

export function classifySourceTier(sourceName: string, feedUrl?: string | null): SourceTier {
  const hay = `${sourceName} ${feedUrl || ""}`.toLowerCase();
  if (GENERAL_NEWS_PATTERNS.some((p) => hay.includes(p))) return "general-news";
  if (TECH_TRADE_PATTERNS.some((p) => hay.includes(p))) return "tech-trade";
  if (RESEARCH_PATTERNS.some((p) => hay.includes(p))) return "research";
  return "engineering";
}

export interface ContentSignal {
  sourceTier: SourceTier;
  techScore: number;
  businessPenalty: number;
  depthBonus: number;
  isBusinessOrFluff: boolean;
  totalAdjustment: number;
}

/**
 * Evaluates whether an article is substantive technical engineering/science
 * vs. corporate investment news, PR wire, or pop-culture fluff.
 */
export function evaluateContentSignal(post: {
  title: string;
  excerpt?: string | null;
  wordCount?: number | null;
  source?: { name: string; feedUrl?: string | null } | null;
}): ContentSignal {
  const sourceTier = classifySourceTier(post.source?.name || "", post.source?.feedUrl);
  const title = post.title || "";
  const excerpt = post.excerpt || "";
  const combined = `${title} ${excerpt}`;

  // 1. Source tier baseline
  const tierBonus =
    sourceTier === "engineering"
      ? 65
      : sourceTier === "research"
      ? 55
      : sourceTier === "tech-trade"
      ? 12
      : -35;

  // 2. Technical engineering/science density
  let techHits = 0;
  for (const re of TECHNICAL_PATTERNS) {
    if (re.test(title)) {
      techHits += 2;
    } else if (re.test(excerpt)) {
      techHits += 1;
    }
  }
  const techScore = Math.min(50, techHits * 9);

  // 3. Business / investment / PR / pop-fluff demotion
  let businessPenalty = 0;
  for (const rule of BUSINESS_OR_FLUFF_PATTERNS) {
    if (rule.re.test(title)) {
      businessPenalty += rule.weight;
    } else if (rule.re.test(combined)) {
      businessPenalty += Math.round(rule.weight * 0.45);
    }
  }
  businessPenalty = Math.min(200, businessPenalty);

  // Genuine technical posts discussing e.g. "funding open-source Rust compilers" get partial cushion
  if (techHits >= 3 && businessPenalty > 0 && businessPenalty < 130) {
    businessPenalty = Math.round(businessPenalty * 0.5);
  }

  const isBusinessOrFluff = businessPenalty >= 75;

  // 4. Substantive length bonus (skip for fluff essays like 2500w clickbait)
  const wc = post.wordCount || 0;
  let depthBonus = 0;
  if (!isBusinessOrFluff) {
    if (wc >= 1000) depthBonus = 28;
    else if (wc >= 400) depthBonus = 16;
    else if (wc > 0 && wc < 110 && sourceTier !== "research") depthBonus = -26;
  }

  const totalAdjustment = tierBonus + techScore + depthBonus - businessPenalty;

  return {
    sourceTier,
    techScore,
    businessPenalty,
    depthBonus,
    isBusinessOrFluff,
    totalAdjustment,
  };
}
