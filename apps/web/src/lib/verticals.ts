export interface FlagshipVertical {
  id: string;
  label: string;
  shortLabel: string;
  tagline: string;
  domains: string[];
  flagshipSources: string[];
}

/**
 * 5 dense, focused Flagship Verticals (12–36 real publications per vertical)
 * replacing scattered 51-subtopic positioning on public surfaces,
 * while preserving full domain granularity and custom RSS feeds for niche disciplines.
 */
export const FLAGSHIP_VERTICALS: FlagshipVertical[] = [
  {
    id: "computing-ai",
    label: "AI, LLMs & Computing Systems",
    shortLabel: "AI & Systems",
    tagline:
      "Distributed databases, kernel engineering, foundation models, inference serving, and platform ranking from first-party engineering teams.",
    domains: [
      "AI, LLMs & Agentic Systems",
      "Distributed Systems & Backend",
      "RecSys, Search & Social Algorithms",
      "Security, Compilers & Infra",
      "Web, Frontend & Mobile",
    ],
    flagshipSources: [
      "Cloudflare Blog",
      "ClickHouse Engineering",
      "Hugging Face Blog",
      "Google Research",
      "Netflix TechBlog",
      "BAIR",
      "Zerodha Tech",
      "Qwen Research",
    ],
  },
  {
    id: "silicon-hardware",
    label: "Semiconductors, Silicon & HPC",
    shortLabel: "Silicon & HPC",
    tagline:
      "Chip microarchitecture, VLSI/RTL design, lithography, AI accelerators, GPU kernels, and datacenter supercomputing.",
    domains: ["Semiconductors, VLSI & Silicon", "High-Performance Computing (HPC)"],
    flagshipSources: [
      "SemiAnalysis",
      "Chips and Cheese",
      "NVIDIA Developer Blog",
      "The Next Platform",
      "Arm Newsroom",
      "Embedded.com",
      "arXiv cs.AR",
    ],
  },
  {
    id: "energy-chemistry",
    label: "Energy, Grid & Process Chemistry",
    shortLabel: "Energy & Chemistry",
    tagline:
      "Grid-scale storage, nuclear fission & fusion, electrocatalysis, materials science, petrochemical & industrial process engineering.",
    domains: [
      "Energy, Nuclear & Grid Innovation",
      "Chemical & Process Engineering",
      "Petrochemical & Hydrocarbon Systems",
      "Materials Science & Metallurgy",
      "Civil, Mechanical & Industrial",
    ],
    flagshipSources: [
      "Nature Chemistry",
      "Nature Materials",
      "Chemical Engineering Journal",
      "IEEE Spectrum Energy",
      "MIT Engineering",
      "C&EN (ACS)",
      "World Nuclear News",
    ],
  },
  {
    id: "bio-life-food",
    label: "Bioengineering, CompBio & Food Science",
    shortLabel: "Bio & Food Science",
    tagline:
      "Synthetic biology, computational biology, biochemistry, precision fermentation, and peer-reviewed food & dairy process research.",
    domains: [
      "Biotechnology & Genetic Engineering",
      "Biochemistry & Molecular Science",
      "Computational Biology & Bioinformatics",
      "Food, Agri & Dairy Technology",
    ],
    flagshipSources: [
      "Nature Biotechnology",
      "PLOS Computational Biology",
      "Food Chemistry",
      "Journal of Dairy Science",
      "ScienceDaily Biotech",
      "arXiv q-bio",
    ],
  },
  {
    id: "frontier-science",
    label: "Quantum, Space, Robotics & Neuro",
    shortLabel: "Quantum & Frontier",
    tagline:
      "Quantum hardware & error correction, orbital robotics, computational neuroscience, and foundational mathematics.",
    domains: [
      "Quantum Science & Computing",
      "Aerospace, Space & Robotics",
      "Neuroscience & Brain Science",
      "Psychology & Cognitive Science",
      "Mathematics & Quantitative Theory",
    ],
    flagshipSources: [
      "Quanta Magazine",
      "CERN Courier",
      "Phys.org Physics",
      "NASA",
      "Neuroscience News",
      "MIT News AI",
      "arXiv quant-ph",
    ],
  },
];

export function getVerticalById(id?: string | null): FlagshipVertical | undefined {
  if (!id) return undefined;
  return FLAGSHIP_VERTICALS.find((v) => v.id === id);
}

export function getVerticalForDomain(domain: string): FlagshipVertical {
  return (
    FLAGSHIP_VERTICALS.find((v) => v.domains.includes(domain)) ||
    FLAGSHIP_VERTICALS[0]
  );
}
