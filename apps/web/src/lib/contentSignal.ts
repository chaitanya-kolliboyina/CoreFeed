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
  "biorxiv",
  "nature ",
  "plos ",
  "phys.org",
  "sciencedirect",
  "journal of dairy",
  "chemical engineering journal",
  "food chemistry",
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

/**
 * Technical depth lexicon balanced symmetrically across ALL 20 CoreFeed domains:
 * Software/Systems, AI/ML, Silicon/VLSI, RecSys, HPC, Energy/Nuclear,
 * Chemical/Petrochemical, Materials/Civil/Mechanical, Aerospace/Robotics,
 * Biotech/Biochemistry/CompBio, Food/Agri/Dairy Science, Quantum,
 * Neuroscience/Cognitive Science, and Mathematics.
 */
const TECHNICAL_PATTERNS: RegExp[] = [
  // Software, Distributed Systems, Security & Compilers
  /\b(architecture|architectural|microarchitecture|system design|design doc|postmortem|incident|under the hood|deep dive|how we built)\b/i,
  /\b(benchmark|benchmarks|latency|throughput|p99|profiling|flamegraph|optimization|optimize|optimizing|scaling)\b/i,
  /\b(kernel|ebpf|syscall|linux|operating system|scheduler|allocator|memory safety|garbage collect|concurrency)\b/i,
  /\b(compiler|llvm|mlir|wasm|webassembly|bytecode|jit|rust|zig|c\+\+|simd|avx|assembly)\b/i,
  /\b(distributed|consensus|raft|paxos|replication|sharding|partitioning|storage engine|lsm|b-tree|postgres|clickhouse|sql|query optimizer)\b/i,
  /\b(protocol|tcp|quic|http\/3|bgp|dns|tls|wireguard|zero[- ]?trust|cryptography|encryption|vulnerability|exploit|fuzzing|sandbox)\b/i,

  // AI, LLMs, RecSys & HPC
  /\b(inference|quantization|kv[- ]?cache|vllm|pagedattention|speculative decoding|flashattention|fine[- ]?tun|rlhf|pretraining|post[- ]?training)\b/i,
  /\b(transformer|attention mechanism|diffusion|multimodal|embedding|embeddings|vector search|ann|hnsw|rag|agentic|tool use|mcp|evals)\b/i,
  /\b(algorithm|ranking|recommendation|two[- ]?tower|graph neural|reinforcement learning|bayesian|stochastic|open[- ]?source|open[- ]?weights)\b/i,

  // Semiconductors, VLSI, Silicon & Electronics
  /\b(cuda|triton|gpu|tpu|npu|fpga|asic|vlsi|rtl|verilog|tapeout|lithography|euv|photonics|chiplets|packaging|sram|hbm|dram|transistor|cmos|wafer|finfet|gaafet)\b/i,

  // Energy, Nuclear, Grid & Power Systems
  /\b(fission|fusion|tokamak|stellarator|smr|molten salt|nuclear reactor|neutronics|plasma confinement)\b/i,
  /\b(solid[- ]?state battery|lithium[- ]?iron|sodium[- ]?ion|electrolyte|cathode|anode|perovskite|photovoltaic|hvdc|grid[- ]?forming|inverter|microgrid|geothermal|thermal storage|bess|substation)\b/i,

  // Chemical & Petrochemical Engineering
  /\b(catalysis|catalyst|electrocatalys|distillation|hydrocracking|cracking|pyrolysis|reforming|electrolysis|electrolyzer|ammonia synthesis|polymerization|polymer|zeolite)\b/i,
  /\b(thermodynamics|reaction kinetics|reactor design|carbon capture|desalination|feedstock|refining|petrochemical|solvent|spectroscopy|chromatography|mass spectrometry)\b/i,

  // Materials, Civil, Structural & Mechanical Engineering
  /\b(metallurgy|alloy|superalloy|titanium|graphene|metamaterial|composite|ceramic|hydrogel|tensile|fatigue|corrosion|crystallography|superconductor)\b/i,
  /\b(additive manufacturing|3d printing|finite element|fea|cfd|structural|seismic|concrete|geotechnical|aerodynamics|hydrodynamics|tribology|heat transfer)\b/i,

  // Aerospace, Space & Robotics
  /\b(propulsion|thruster|cryogenic|orbital|trajectory|reentry|avionics|telemetry|lidar|kinematics|slam|actuator|control loop|autonomous|exoplanet|spectrometer|interferometry|magnetosphere)\b/i,

  // Biotechnology, Biochemistry & Computational Biology
  /\b(crispr|cas9|base editing|gene editing|mrna|protein folding|alphafold|molecular dynamics|docking|genomics|bioinformatics|synthetic biology|bioreactor)\b/i,
  /\b(enzyme|ribosome|metabolomics|proteomics|transcriptomics|single[- ]?cell|sequencing|peptide|antibody|ligand|assay|metabolic pathway|cell line|biochemistry)\b/i,

  // Food, Agriculture & Dairy Science / Process Engineering
  /\b(fermentation|precision fermentation|pasteurization|ultrafiltration|membrane filtration|microfiltration|casein|whey|probiotic|starter culture|dairy processing|milk protein)\b/i,
  /\b(emulsification|hydrocolloid|extrusion|cold chain|shelf life|microbiome|hydroponics|nitrogen fixation|cultivar|photosynthesis|crop yield|soil sensor|food chemistry)\b/i,

  // Quantum Science, Neuroscience, Cognitive Science & Mathematics
  /\b(qubit|quantum error|entanglement|cryostat|trapped ion|superconducting circuit|topological qubit|quantum gate|bell inequality)\b/i,
  /\b(synapse|neuron|hippocampus|prefrontal|cortex|fmri|eeg|optogenetics|connectome|bci|brain[- ]?computer|neuroplasticity|working memory|cognitive load|psychophysics|computational neuroscience)\b/i,
  /\b(theorem|proof|manifold|topology|differential equation|eigenvalue|combinatorics|number theory|category theory|linear algebra|numerical method)\b/i,
];

const BUSINESS_OR_FLUFF_PATTERNS: { re: RegExp; weight: number }[] = [
  // Funding, VC, M&A, Corporate Finance & PR wire (across ALL industries)
  { re: /\b(raises?|raised|secures?|secured|closes?|closed)\s+(\$|€|£|₹|pln|usd)?\s?\d+/i, weight: 120 },
  { re: /\bseries\s+[a-f]\b|\bseed round\b|\bpre-seed\b|\bfunding round\b/i, weight: 120 },
  { re: /\b(venture capital|vc firm|investors?|valuation|ipo|spac|quarterly earnings|q[1-4]\s+earnings|wall street|stock price|shares? jump|shares? fall)\b/i, weight: 110 },
  { re: /\b(acquires?|acquisition|merger|buyout|takes over|divests?)\b/i, weight: 85 },
  { re: /\b(signs?|awarded|awards?|wins?)\b.{0,45}\b(million|billion|contract|deal|grant)\b/i, weight: 115 },
  { re: /\b(statement of intent|strategic partnership|memorandum of understanding|mou|joint venture|press release)\b/i, weight: 95 },
  { re: /\b(ceo interview|executive interview|fireside chat|\[podcast\]|podcast episode|webinar)\b/i, weight: 105 },
  { re: /\b(lays? off|layoffs|workforce reduction|short on jobs|job market|hiring freeze|tariff|tariffs|trade war)\b/i, weight: 90 },
  { re: /\b(top selling|market share|sales surge|sales slump|delivery numbers|ev share|disposal problem|price cut|retail sales|consumer spending)\b/i, weight: 95 },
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
 * Evaluates whether an article is substantive technical engineering or scientific
 * knowledge (across all 20 domains — software, silicon, energy, chemical, biotech,
 * dairy/food science, aerospace, quantum, neuroscience, math, etc.) vs. corporate
 * investment/PR news or pop-culture fluff.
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

  // 1. Source tier baseline: engineering blogs AND scientific research journals are equal first-class citizens (+65)
  const tierBonus =
    sourceTier === "engineering" || sourceTier === "research"
      ? 65
      : sourceTier === "tech-trade"
      ? 18
      : -35;

  // 2. Cross-disciplinary technical density (all 20 domains weighted equally)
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

  // Genuine technical posts discussing e.g. "funding open-source compilers" or "grant for fusion tokamak" get partial cushion
  if (techHits >= 3 && businessPenalty > 0 && businessPenalty < 130) {
    businessPenalty = Math.round(businessPenalty * 0.5);
  }

  const isBusinessOrFluff = businessPenalty >= 75;

  // 4. Substantive length bonus (scientific abstracts from research journals aren't penalized for concise length)
  const wc = post.wordCount || 0;
  let depthBonus = 0;
  if (!isBusinessOrFluff) {
    if (wc >= 1000) depthBonus = 28;
    else if (wc >= 400) depthBonus = 16;
    else if (wc > 0 && wc < 110 && sourceTier !== "research") depthBonus = -24;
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
