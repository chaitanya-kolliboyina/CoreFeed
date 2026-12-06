export interface TaxonomyTag {
  slug: string;
  label: string;
  pillar: string;
  domain: string;
  keywords: string[];
}

export interface DomainInfo {
  name: string;
  pillar: string;
  tagline: string;
}

export const PILLARS = [
  "Computing, AI & Silicon",
  "Physical, Energy & Industrial",
  "Life Sciences, Bio & Agri-Food",
  "Mind, Math & Frontier Science",
] as const;

export type PillarName = (typeof PILLARS)[number];

export const DOMAINS: DomainInfo[] = [
  // Pillar 1: Computing, AI & Silicon
  {
    name: "Semiconductors, VLSI & Silicon",
    pillar: "Computing, AI & Silicon",
    tagline: "VLSI, RTL, lithography, AI accelerators, on-chip TinyML, and silicon photonics.",
  },
  {
    name: "Distributed Systems & Backend",
    pillar: "Computing, AI & Silicon",
    tagline: "Storage engines, consensus, kernels, networking, and hyperscale data centers.",
  },
  {
    name: "AI, LLMs & Agentic Systems",
    pillar: "Computing, AI & Silicon",
    tagline: "Foundation models, inference serving, agentic tool loops, and open-weights ML.",
  },
  {
    name: "RecSys & Platform Algorithms",
    pillar: "Computing, AI & Silicon",
    tagline: "Recommendation engines, ANN retrieval, social feed ranking, and graph ML.",
  },
  {
    name: "High-Performance Computing (HPC)",
    pillar: "Computing, AI & Silicon",
    tagline: "GPU kernels (CUDA/Triton), supercomputing clusters, and high-speed interconnects.",
  },
  {
    name: "Security, Compilers, Web & Mobile",
    pillar: "Computing, AI & Silicon",
    tagline: "Systems security, cryptography, Rust/C++ compilers, cloud infra, web & mobile.",
  },

  // Pillar 2: Physical, Energy & Industrial
  {
    name: "Energy, Power & Grid Innovation",
    pillar: "Physical, Energy & Industrial",
    tagline: "Nuclear fission & SMRs, fusion reactors, grid-scale storage, solar & geothermal.",
  },
  {
    name: "Chemical & Petrochemical Engineering",
    pillar: "Physical, Energy & Industrial",
    tagline: "Refining, catalysis, process engineering, polymers, carbon capture & green hydrogen.",
  },
  {
    name: "Mechanical, Robotics & Manufacturing",
    pillar: "Physical, Energy & Industrial",
    tagline: "Autonomous robotics, control systems, precision manufacturing & fluid dynamics.",
  },
  {
    name: "Aerospace, Space & Satellites",
    pillar: "Physical, Energy & Industrial",
    tagline: "Rockets, orbital mechanics, satellite networks, avionics & deep-space telemetry.",
  },
  {
    name: "Materials Science & Metallurgy",
    pillar: "Physical, Energy & Industrial",
    tagline: "Nanomaterials, metallurgy, superconductors, composites & battery chemistry.",
  },
  {
    name: "Civil, Structural & Infrastructure",
    pillar: "Physical, Energy & Industrial",
    tagline: "Structural engineering, transit systems, water resources & construction tech.",
  },

  // Pillar 3: Life Sciences, Bio & Agri-Food
  {
    name: "Biotechnology & Genetic Engineering",
    pillar: "Life Sciences, Bio & Agri-Food",
    tagline: "CRISPR gene editing, synthetic biology, bioreactors & cell/gene therapies.",
  },
  {
    name: "Biochemistry & Molecular Science",
    pillar: "Life Sciences, Bio & Agri-Food",
    tagline: "Enzymology, metabolic engineering, structural biology & pharmaceutical chemistry.",
  },
  {
    name: "Computational Biology & Bioinformatics",
    pillar: "Life Sciences, Bio & Agri-Food",
    tagline: "Protein folding, genomics pipelines, systems biology & AI-driven drug discovery.",
  },
  {
    name: "Food Tech, Dairy & Agri-Engineering",
    pillar: "Life Sciences, Bio & Agri-Food",
    tagline: "Dairy processing & fermentation, food safety, alternative proteins & precision agri.",
  },

  // Pillar 4: Mind, Math & Frontier Science
  {
    name: "Quantum Science & Computing",
    pillar: "Mind, Math & Frontier Science",
    tagline: "Qubits, quantum error correction, cryogenics, quantum algorithms & networking.",
  },
  {
    name: "Neuroscience & Neurotech",
    pillar: "Mind, Math & Frontier Science",
    tagline: "Brain-computer interfaces, computational neuroscience, neural circuits & imaging.",
  },
  {
    name: "Psychology & Cognitive Science",
    pillar: "Mind, Math & Frontier Science",
    tagline: "Decision science, behavioral economics, human-AI interaction & learning psychology.",
  },
  {
    name: "Pure & Applied Mathematics",
    pillar: "Mind, Math & Frontier Science",
    tagline: "Optimization, stochastic processes, number theory, geometry & differential equations.",
  },
];

export const TAXONOMY_TAGS: TaxonomyTag[] = [
  // =========================================================================
  // 1. Semiconductors, VLSI & Silicon
  // =========================================================================
  {
    slug: "semiconductors",
    label: "Semiconductors & Chip Design",
    pillar: "Computing, AI & Silicon",
    domain: "Semiconductors, VLSI & Silicon",
    keywords: [
      "semiconductor", "chip design", "wafer", "cmos", "transistor", "finfet",
      "gaafet", "tsmc", "asml", "foundry", "fabless", "chiplet", "packaging", "soc",
    ],
  },
  {
    slug: "vlsi-rtl",
    label: "VLSI & RTL Design",
    pillar: "Computing, AI & Silicon",
    domain: "Semiconductors, VLSI & Silicon",
    keywords: [
      "vlsi", "rtl", "verilog", "systemverilog", "vhdl", "asic", "fpga", "eda",
      "tapeout", "synthesis", "place and route", "timing closure", "verification", "chisel",
    ],
  },
  {
    slug: "lithography-fab",
    label: "Lithography & Fab Process",
    pillar: "Computing, AI & Silicon",
    domain: "Semiconductors, VLSI & Silicon",
    keywords: [
      "lithography", "euv", "high-na", "cleanroom", "etching", "deposition",
      "photoresist", "2nm", "3nm", "angstrom", "wafer fab", "metrology",
    ],
  },
  {
    slug: "ai-accelerators",
    label: "AI Accelerators & NPUs",
    pillar: "Computing, AI & Silicon",
    domain: "Semiconductors, VLSI & Silicon",
    keywords: [
      "npu", "tpu", "ai chip", "ai accelerator", "tensor core", "systolic array",
      "hbm", "hbm3", "hbm4", "cerebras", "groq", "trainium", "blackwell", "mi300",
    ],
  },
  {
    slug: "embedded-ai-chips",
    label: "On-Chip & Embedded AI (TinyML)",
    pillar: "Computing, AI & Silicon",
    domain: "Semiconductors, VLSI & Silicon",
    keywords: [
      "tinyml", "edge ai", "on-device ai", "embedded ai", "microcontroller", "mcu",
      "arm cortex", "risc-v", "firmware", "rtos", "npu inference", "edge inference",
    ],
  },
  {
    slug: "silicon-photonics",
    label: "Silicon Photonics & Interconnects",
    pillar: "Computing, AI & Silicon",
    domain: "Semiconductors, VLSI & Silicon",
    keywords: [
      "silicon photonics", "optical interconnect", "co-packaged optics", "photonic",
      "waveguide", "serdes", "cxl", "ucie", "nvlink", "pcie",
    ],
  },

  // =========================================================================
  // 2. Distributed Systems & Backend
  // =========================================================================
  {
    slug: "backend",
    label: "Backend Engineering",
    pillar: "Computing, AI & Silicon",
    domain: "Distributed Systems & Backend",
    keywords: [
      "backend", "microservice", "grpc", "rest api", "graphql", "kafka", "queue",
      "event-driven", "message broker", "load balancer", "rate limiting", "golang",
    ],
  },
  {
    slug: "system-design",
    label: "Distributed Systems & Architecture",
    pillar: "Computing, AI & Silicon",
    domain: "Distributed Systems & Backend",
    keywords: [
      "distributed system", "consensus", "raft", "paxos", "sharding", "replication",
      "fault tolerance", "consistency", "partition", "crdt", "cap theorem", "high availability",
    ],
  },
  {
    slug: "databases",
    label: "Databases & Storage Engines",
    pillar: "Computing, AI & Silicon",
    domain: "Distributed Systems & Backend",
    keywords: [
      "database", "postgresql", "postgres", "sqlite", "mysql", "lsm-tree", "b-tree",
      "mvcc", "query planner", "olap", "clickhouse", "duckdb", "vector database", "rocksdb",
    ],
  },
  {
    slug: "networking-kernels",
    label: "Networking, OS & Kernels",
    pillar: "Computing, AI & Silicon",
    domain: "Distributed Systems & Backend",
    keywords: [
      "linux kernel", "ebpf", "tcp", "quic", "http/3", "bgp", "dns", "zero-copy",
      "io_uring", "dpdk", "packet", "syscall", "virtual memory", "scheduler",
    ],
  },
  {
    slug: "datacenters-hosting",
    label: "Data Centers & Hosting Infra",
    pillar: "Computing, AI & Silicon",
    domain: "Distributed Systems & Backend",
    keywords: [
      "data center", "datacenter", "hosting", "bare metal", "rack", "liquid cooling",
      "colocation", "edge pop", "serverless", "autoscaling", "cold start", "multi-region",
    ],
  },

  // =========================================================================
  // 3. AI, LLMs & Agentic Systems
  // =========================================================================
  {
    slug: "ai-ml",
    label: "AI & Foundation Models",
    pillar: "Computing, AI & Silicon",
    domain: "AI, LLMs & Agentic Systems",
    keywords: [
      "llm", "large language model", "transformer", "foundation model", "pretraining",
      "fine-tuning", "rlhf", "grpo", "reasoning model", "qwen", "deepseek", "llama", "gemini",
    ],
  },
  {
    slug: "llm-inference",
    label: "LLM Inference & Serving",
    pillar: "Computing, AI & Silicon",
    domain: "AI, LLMs & Agentic Systems",
    keywords: [
      "inference", "vllm", "sglang", "pagedattention", "kv cache", "quantization",
      "fp8", "int4", "speculative decoding", "model serving", "tensorrt-llm", "token throughput",
    ],
  },
  {
    slug: "agentic-ai",
    label: "Agentic AI & Tool Use",
    pillar: "Computing, AI & Silicon",
    domain: "AI, LLMs & Agentic Systems",
    keywords: [
      "ai agent", "agentic", "mcp", "tool calling", "function calling", "multi-agent",
      "autonomous agent", "coding agent", "workflow orchestration", "sandbox execution",
    ],
  },
  {
    slug: "multimodal-ai",
    label: "Multimodal, Vision & Speech AI",
    pillar: "Computing, AI & Silicon",
    domain: "AI, LLMs & Agentic Systems",
    keywords: [
      "multimodal", "vision language", "diffusion", "text-to-video", "speech recognition",
      "asr", "tts", "voice ai", "computer vision", "world model", "indic llm",
    ],
  },
  {
    slug: "ai-evals-safety",
    label: "AI Alignment, Evals & Mechanistic Interp",
    pillar: "Computing, AI & Silicon",
    domain: "AI, LLMs & Agentic Systems",
    keywords: [
      "alignment", "mechanistic interpretability", "benchmark", "evals", "hallucination",
      "red teaming", "prompt injection", "guardrails", "synthetic data",
    ],
  },

  // =========================================================================
  // 4. RecSys & Platform Algorithms
  // =========================================================================
  {
    slug: "recsys",
    label: "Recommendation Engines",
    pillar: "Computing, AI & Silicon",
    domain: "RecSys & Platform Algorithms",
    keywords: [
      "recommendation", "recommender", "recsys", "collaborative filtering", "two-tower",
      "candidate generation", "reranking", "personalization", "cold-start", "ctr prediction",
    ],
  },
  {
    slug: "search-retrieval",
    label: "Search, Ranking & Retrieval (ANN)",
    pillar: "Computing, AI & Silicon",
    domain: "RecSys & Platform Algorithms",
    keywords: [
      "information retrieval", "bm25", "hnsw", "ann search", "embedding retrieval",
      "rag", "semantic search", "learning to rank", "elasticsearch", "hybrid search",
    ],
  },
  {
    slug: "social-graph-algos",
    label: "Social Feeds, Graph ML & Marketplaces",
    pillar: "Computing, AI & Silicon",
    domain: "RecSys & Platform Algorithms",
    keywords: [
      "feed ranking", "social graph", "graph neural network", "gnn", "ad auction",
      "marketplace pricing", "dynamic pricing", "a/b testing", "experimentation platform",
    ],
  },

  // =========================================================================
  // 5. High-Performance Computing (HPC)
  // =========================================================================
  {
    slug: "hpc-gpu",
    label: "GPU Architecture, CUDA & Triton",
    pillar: "Computing, AI & Silicon",
    domain: "High-Performance Computing (HPC)",
    keywords: [
      "cuda", "triton", "gpu kernel", "flashattention", "rocm", "warp", "tensor core",
      "gpu cluster", "nccl", "allreduce", "cutlass", "simd", "avx-512",
    ],
  },
  {
    slug: "supercomputing",
    label: "Supercomputing & Scientific HPC",
    pillar: "Computing, AI & Silicon",
    domain: "High-Performance Computing (HPC)",
    keywords: [
      "supercomputer", "exascale", "hpc", "mpi", "slurm", "infiniband", "rdma",
      "high-performance computing", "parallel computing", "finite element", "cfd simulation",
    ],
  },

  // =========================================================================
  // 6. Security, Compilers, Web & Mobile
  // =========================================================================
  {
    slug: "security",
    label: "Cybersecurity & Cryptography",
    pillar: "Computing, AI & Silicon",
    domain: "Security, Compilers, Web & Mobile",
    keywords: [
      "cybersecurity", "vulnerability", "cve", "zero-day", "cryptography", "zero-knowledge",
      "post-quantum", "tls", "passkey", "supply chain security", "exploit", "sandboxing",
    ],
  },
  {
    slug: "rust",
    label: "Compilers, Rust & Systems Languages",
    pillar: "Computing, AI & Silicon",
    domain: "Security, Compilers, Web & Mobile",
    keywords: [
      "rust", "llvm", "compiler", "webassembly", "wasm", "zig", "c++", "memory safety",
      "borrow checker", "jit", "garbage collector", "type system",
    ],
  },
  {
    slug: "devops",
    label: "Cloud, Kubernetes & DevOps",
    pillar: "Computing, AI & Silicon",
    domain: "Security, Compilers, Web & Mobile",
    keywords: [
      "kubernetes", "k8s", "docker", "terraform", "ci/cd", "observability", "opentelemetry",
      "prometheus", "devops", "sre", "service mesh", "cloud native",
    ],
  },
  {
    slug: "frontend",
    label: "Frontend & Web Platform",
    pillar: "Computing, AI & Silicon",
    domain: "Security, Compilers, Web & Mobile",
    keywords: [
      "frontend", "browser engine", "v8", "css", "webgpu", "html", "pwa", "core web vitals",
      "javascript", "next.js", "vite", "bundler", "web performance",
    ],
  },
  {
    slug: "react",
    label: "React & UI Architecture",
    pillar: "Computing, AI & Silicon",
    domain: "Security, Compilers, Web & Mobile",
    keywords: [
      "react", "server components", "rsc", "hooks", "hydration", "design system", "ui component",
    ],
  },
  {
    slug: "typescript",
    label: "TypeScript & JS Tooling",
    pillar: "Computing, AI & Silicon",
    domain: "Security, Compilers, Web & Mobile",
    keywords: ["typescript", "tsc", "deno", "bun", "node.js", "ecmascript"],
  },
  {
    slug: "mobile",
    label: "Mobile Engineering (Android & iOS)",
    pillar: "Computing, AI & Silicon",
    domain: "Security, Compilers, Web & Mobile",
    keywords: [
      "android", "ios", "swift", "kotlin", "jetpack compose", "flutter", "react native",
      "mobile app", "apk", "swiftui",
    ],
  },
  {
    slug: "web3",
    label: "Decentralized Protocols & Web3",
    pillar: "Computing, AI & Silicon",
    domain: "Security, Compilers, Web & Mobile",
    keywords: ["blockchain", "ethereum", "zk-snark", "smart contract", "web3", "decentralized"],
  },

  // =========================================================================
  // 7. Energy, Power & Grid Innovation
  // =========================================================================
  {
    slug: "nuclear-engineering",
    label: "Nuclear Fission, SMRs & Fusion",
    pillar: "Physical, Energy & Industrial",
    domain: "Energy, Power & Grid Innovation",
    keywords: [
      "nuclear", "smr", "small modular reactor", "fission", "fusion", "tokamak",
      "stellarator", "iter", "plasma", "tritium", "reactor", "uranium", "thorium", "molten salt",
    ],
  },
  {
    slug: "renewable-energy",
    label: "Renewables, Solar & Geothermal",
    pillar: "Physical, Energy & Industrial",
    domain: "Energy, Power & Grid Innovation",
    keywords: [
      "renewable energy", "solar", "perovskite", "photovoltaic", "wind turbine",
      "offshore wind", "geothermal", "enhanced geothermal", "clean energy", "decarbonization",
    ],
  },
  {
    slug: "energy-storage-grid",
    label: "Grid-Scale Batteries, Power & HVDC",
    pillar: "Physical, Energy & Industrial",
    domain: "Energy, Power & Grid Innovation",
    keywords: [
      "battery", "solid-state battery", "sodium-ion", "lfp", "bess", "energy storage",
      "power grid", "hvdc", "microgrid", "inverter", "transformer", "virtual power plant", "megawatt",
    ],
  },

  // =========================================================================
  // 8. Chemical & Petrochemical Engineering
  // =========================================================================
  {
    slug: "chemical-engineering",
    label: "Chemical Process & Catalysis",
    pillar: "Physical, Energy & Industrial",
    domain: "Chemical & Petrochemical Engineering",
    keywords: [
      "chemical engineering", "catalysis", "catalyst", "distillation", "reactor design",
      "electrochemistry", "membrane separation", "thermodynamics", "chemical plant", "process control",
    ],
  },
  {
    slug: "petrochemicals",
    label: "Petrochemicals, Refining & Fuels",
    pillar: "Physical, Energy & Industrial",
    domain: "Chemical & Petrochemical Engineering",
    keywords: [
      "petrochemical", "refinery", "refining", "hydrocracking", "steam cracking",
      "ethylene", "propylene", "lng", "natural gas", "synthetic fuel", "saf", "feedstock", "oil and gas",
    ],
  },
  {
    slug: "polymers-carbon-hydrogen",
    label: "Polymers, Carbon Capture & Hydrogen",
    pillar: "Physical, Energy & Industrial",
    domain: "Chemical & Petrochemical Engineering",
    keywords: [
      "polymer", "plastic recycling", "carbon capture", "direct air capture", "dac",
      "electrolyzer", "green hydrogen", "ammonia synthesis", "haber-bosch", "co2 capture",
    ],
  },

  // =========================================================================
  // 9. Mechanical, Robotics & Manufacturing
  // =========================================================================
  {
    slug: "robotics",
    label: "Robotics & Control Systems",
    pillar: "Physical, Energy & Industrial",
    domain: "Mechanical, Robotics & Manufacturing",
    keywords: [
      "robotics", "humanoid robot", "actuator", "lidar", "slam", "control theory",
      "kinematics", "autonomous robot", "manipulator", "mechatronics", "ros2",
    ],
  },
  {
    slug: "manufacturing-mech",
    label: "Precision Manufacturing & Mechanical",
    pillar: "Physical, Energy & Industrial",
    domain: "Mechanical, Robotics & Manufacturing",
    keywords: [
      "additive manufacturing", "3d printing", "cnc", "fluid dynamics", "heat transfer",
      "turbine", "internal combustion", "electric motor", "cad", "automation factory",
    ],
  },

  // =========================================================================
  // 10. Aerospace, Space & Satellites
  // =========================================================================
  {
    slug: "aerospace",
    label: "Aerospace, Rockets & Satellites",
    pillar: "Physical, Energy & Industrial",
    domain: "Aerospace, Space & Satellites",
    keywords: [
      "aerospace", "rocket", "spacex", "starship", "starlink", "satellite", "launch vehicle",
      "propulsion", "avionics", "hypersonic", "drone", "uav", "orbital", "isro", "nasa",
    ],
  },
  {
    slug: "astrophysics",
    label: "Astrophysics & Space Exploration",
    pillar: "Physical, Energy & Industrial",
    domain: "Aerospace, Space & Satellites",
    keywords: [
      "astrophysics", "exoplanet", "james webb", "jwst", "black hole", "dark matter",
      "cosmology", "mars rover", "lunar", "telescope", "gravitational wave", "solar flare",
    ],
  },

  // =========================================================================
  // 11. Materials Science & Metallurgy
  // =========================================================================
  {
    slug: "material-science",
    label: "Materials Science & Nanomaterials",
    pillar: "Physical, Energy & Industrial",
    domain: "Materials Science & Metallurgy",
    keywords: [
      "material science", "materials science", "graphene", "superconductor", "metamaterial",
      "nanomaterial", "crystal lattice", "carbon nanotube", "ceramic", "composite",
    ],
  },
  {
    slug: "metallurgy-alloys",
    label: "Metallurgy, Alloys & Corrosion",
    pillar: "Physical, Energy & Industrial",
    domain: "Materials Science & Metallurgy",
    keywords: [
      "metallurgy", "alloy", "titanium", "superalloy", "steelmaking", "green steel",
      "corrosion", "fatigue strength", "high-entropy alloy", "smelting",
    ],
  },

  // =========================================================================
  // 12. Civil, Structural & Infrastructure
  // =========================================================================
  {
    slug: "civil-structural",
    label: "Civil, Structural & Infrastructure",
    pillar: "Physical, Energy & Industrial",
    domain: "Civil, Structural & Infrastructure",
    keywords: [
      "civil engineering", "structural engineering", "concrete", "low-carbon cement",
      "bridge", "tunnel", "seismic", "desalination", "water treatment", "urban transit", "high-speed rail",
    ],
  },

  // =========================================================================
  // 13. Biotechnology & Genetic Engineering
  // =========================================================================
  {
    slug: "bioengineering",
    label: "Biotech, CRISPR & Synthetic Biology",
    pillar: "Life Sciences, Bio & Agri-Food",
    domain: "Biotechnology & Genetic Engineering",
    keywords: [
      "biotech", "biotechnology", "crispr", "gene editing", "synthetic biology",
      "mrna", "gene therapy", "cell therapy", "bioreactor", "bioprocessing", "stem cell",
    ],
  },

  // =========================================================================
  // 14. Biochemistry & Molecular Science
  // =========================================================================
  {
    slug: "biochemistry",
    label: "Biochemistry, Enzymes & Pharma",
    pillar: "Life Sciences, Bio & Agri-Food",
    domain: "Biochemistry & Molecular Science",
    keywords: [
      "biochemistry", "enzyme", "enzymology", "metabolic pathway", "molecular biology",
      "peptide", "antibody", "small molecule", "spectroscopy", "chromatography", "metabolite",
    ],
  },

  // =========================================================================
  // 15. Computational Biology & Bioinformatics
  // =========================================================================
  {
    slug: "computational-biology",
    label: "Computational Biology & Bioinformatics",
    pillar: "Life Sciences, Bio & Agri-Food",
    domain: "Computational Biology & Bioinformatics",
    keywords: [
      "computational biology", "bioinformatics", "protein folding", "alphafold",
      "genomics", "sequencing", "rna-seq", "proteomics", "drug discovery", "molecular docking",
    ],
  },

  // =========================================================================
  // 16. Food Tech, Dairy & Agri-Engineering
  // =========================================================================
  {
    slug: "food-dairy-tech",
    label: "Food Tech, Dairy & Fermentation",
    pillar: "Life Sciences, Bio & Agri-Food",
    domain: "Food Tech, Dairy & Agri-Engineering",
    keywords: [
      "food tech", "food science", "dairy", "pasteurization", "whey", "casein",
      "fermentation", "precision fermentation", "probiotic", "microbiome", "alternative protein",
      "cultivated meat", "food processing", "cold chain", "shelf life",
    ],
  },
  {
    slug: "agritech",
    label: "Precision Agriculture & AgriTech",
    pillar: "Life Sciences, Bio & Agri-Food",
    domain: "Food Tech, Dairy & Agri-Engineering",
    keywords: [
      "agriculture", "agritech", "crop yield", "soil microbiome", "hydroponics",
      "vertical farming", "fertilizer", "irrigation", "plant genetics", "food security",
    ],
  },

  // =========================================================================
  // 17. Quantum Science & Computing
  // =========================================================================
  {
    slug: "quantum-computing",
    label: "Quantum Computing & Hardware",
    pillar: "Mind, Math & Frontier Science",
    domain: "Quantum Science & Computing",
    keywords: [
      "quantum computing", "qubit", "quantum processor", "trapped ion", "superconducting qubit",
      "quantum error correction", "surface code", "cryogenics", "dilution refrigerator",
      "quantum entanglement", "quantum supremacy", "quantum network",
    ],
  },

  // =========================================================================
  // 18. Neuroscience & Neurotech
  // =========================================================================
  {
    slug: "neuroscience",
    label: "Neuroscience & Brain-Computer Interfaces",
    pillar: "Mind, Math & Frontier Science",
    domain: "Neuroscience & Neurotech",
    keywords: [
      "neuroscience", "brain-computer interface", "bci", "neuralink", "neuron", "synapse",
      "cortex", "fmri", "eeg", "connectome", "neuroplasticity", "neurotech", "hippocampus",
    ],
  },

  // =========================================================================
  // 19. Psychology & Cognitive Science
  // =========================================================================
  {
    slug: "psychology-cognitive",
    label: "Psychology, Cognition & Behavioral Science",
    pillar: "Mind, Math & Frontier Science",
    domain: "Psychology & Cognitive Science",
    keywords: [
      "psychology", "cognitive science", "behavioral economics", "decision making",
      "cognitive bias", "memory consolidation", "human-ai interaction", "mental health",
      "attention span", "dopamine", "learning science", "habit formation",
    ],
  },

  // =========================================================================
  // 20. Pure & Applied Mathematics
  // =========================================================================
  {
    slug: "mathematics",
    label: "Pure & Applied Mathematics",
    pillar: "Mind, Math & Frontier Science",
    domain: "Pure & Applied Mathematics",
    keywords: [
      "mathematics", "theorem", "proof", "prime number", "topology", "manifold",
      "differential equation", "stochastic", "convex optimization", "linear algebra",
      "combinatorics", "game theory", "probability theory", "formal verification", "lean 4",
    ],
  },
];

export const TAG_BY_SLUG = new Map<string, TaxonomyTag>(
  TAXONOMY_TAGS.map((t) => [t.slug, t])
);
