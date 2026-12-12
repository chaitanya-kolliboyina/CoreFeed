import { PrismaClient } from '@prisma/client';
import { TAXONOMY_TAGS } from '../taxonomy';
import { resolveContentPolicy } from '../contentPolicy';

const prisma = new PrismaClient();

const BROKEN_FEED_URLS = [
  'https://www.asml.com/feed',
  'https://www.spacex.com/feed',
  'https://www.intel.com/content/www/us/en/research/intel-labs.feed.xml',
  'https://www.uber.com/en-IN/blog/engineering/rss/',
  'https://stripe.com/blog/engineering/rss',
  'https://github.blog/category/engineering/feed/',
  'https://semiengineering.com/feed/',
  // Removed pop-psychology clickbait tabloid feed (replaced by Neuroscience News, ScienceDaily Mind & Brain, Quanta & arXiv)
  'https://www.psypost.org/feed/',
  // Replaced flaky weekend-empty rss.arxiv.org endpoints with live 24/7 export.arxiv.org API feeds
  'https://rss.arxiv.org/rss/cs.LG',
  'https://rss.arxiv.org/rss/cs.IR',
  'https://rss.arxiv.org/rss/cs.DC',
  'https://rss.arxiv.org/rss/cs.AR',
  'https://rss.arxiv.org/rss/quant-ph',
  'https://rss.arxiv.org/rss/q-bio',
  'https://rss.arxiv.org/rss/math',
];

interface SeedSource {
  name: string;
  siteUrl: string;
  feedUrl: string;
  region: 'Global' | 'US' | 'India' | 'China & Asia' | 'Europe';
  tags: string[];
  hasFullFeed: boolean;
  syncTier?: 'fast' | 'daily' | 'standard';
}

const FAST_TIER_PATTERNS = [
  'hnrss.org',
  'lobste.rs',
  '/releases.atom',
  'phoronix.com',
  'lwn.net',
  'arstechnica.com',
  'cleantechnica.com',
  'oilprice.com',
  'analyticsindiamag.com',
  'quantumcomputingreport.com',
  'openai.com/news',
  'simonwillison.net',
  'feed.infoq.com',
];

const DAILY_TIER_PATTERNS = [
  'export.arxiv.org',
  'connect.biorxiv.org',
  'phys.org',
  'sciencedaily.com',
  'nasa.gov/rss',
  'spacenews.com',
  'news.mit.edu',
  'neurosciencenews.com',
  'cen.acs.org',
  'world-nuclear-news.org',
  'utilitydive.com',
  'canarymedia.com',
  'foodnavigator.com',
  'dairyreporter.com',
];

function resolveSeedSyncTier(src: SeedSource): 'fast' | 'daily' | 'standard' {
  if (src.syncTier) return src.syncTier;
  const hay = `${src.name} ${src.feedUrl}`.toLowerCase();
  if (FAST_TIER_PATTERNS.some((p) => hay.includes(p))) return 'fast';
  if (DAILY_TIER_PATTERNS.some((p) => hay.includes(p))) return 'daily';
  return 'standard';
}

const VERIFIED_SOURCES: SeedSource[] = [
  // =========================================================================
  // India Engineering & AI
  // =========================================================================
  {
    name: 'Zerodha Tech',
    siteUrl: 'https://zerodha.tech/',
    feedUrl: 'https://zerodha.tech/index.xml',
    region: 'India',
    tags: ['backend', 'system-design', 'databases', 'devops'],
    hasFullFeed: true,
  },
  {
    name: 'Razorpay Engineering',
    siteUrl: 'https://engineering.razorpay.com/',
    feedUrl: 'https://engineering.razorpay.com/feed',
    region: 'India',
    tags: ['backend', 'system-design', 'security', 'mobile'],
    hasFullFeed: true,
  },
  {
    name: 'Postman Blog',
    siteUrl: 'https://blog.postman.com/',
    feedUrl: 'https://blog.postman.com/feed/',
    region: 'India',
    tags: ['backend', 'devops', 'ai-ml', 'frontend'],
    hasFullFeed: false,
  },
  {
    name: 'Analytics India Magazine',
    siteUrl: 'https://analyticsindiamag.com/',
    feedUrl: 'https://analyticsindiamag.com/feed/',
    region: 'India',
    tags: ['ai-ml', 'llm-inference', 'agentic-ai', 'semiconductors'],
    hasFullFeed: false,
  },

  // =========================================================================
  // China & East Asia Innovation
  // =========================================================================
  {
    name: 'Qwen (Alibaba) Research',
    siteUrl: 'https://qwenlm.github.io/blog/',
    feedUrl: 'https://qwenlm.github.io/blog/index.xml',
    region: 'China & Asia',
    tags: ['ai-ml', 'llm-inference', 'multimodal-ai', 'agentic-ai'],
    hasFullFeed: true,
  },
  {
    name: 'DeepSeek Research Updates',
    siteUrl: 'https://github.com/deepseek-ai/DeepSeek-V3',
    feedUrl: 'https://github.com/deepseek-ai/DeepSeek-V3/commits/main.atom',
    region: 'China & Asia',
    tags: ['ai-ml', 'llm-inference', 'hpc-gpu'],
    hasFullFeed: false,
  },
  {
    name: 'Moonshot Kimi Updates',
    siteUrl: 'https://github.com/MoonshotAI/Kimi-k1.5',
    feedUrl: 'https://github.com/MoonshotAI/Kimi-k1.5/commits/main.atom',
    region: 'China & Asia',
    tags: ['ai-ml', 'agentic-ai', 'multimodal-ai'],
    hasFullFeed: false,
  },
  {
    name: 'Mercari Engineering',
    siteUrl: 'https://engineering.mercari.com/en/blog/',
    feedUrl: 'https://engineering.mercari.com/en/blog/feed.xml',
    region: 'China & Asia',
    tags: ['backend', 'recsys', 'social-graph-algos', 'mobile'],
    hasFullFeed: true,
  },
  {
    name: 'LY Corp / LINE Tech',
    siteUrl: 'https://techblog.lycorp.co.jp/en/',
    feedUrl: 'https://techblog.lycorp.co.jp/en/feed/index.xml',
    region: 'China & Asia',
    tags: ['backend', 'system-design', 'recsys', 'ai-ml'],
    hasFullFeed: true,
  },

  // =========================================================================
  // Europe Engineering, Silicon & Science
  // =========================================================================
  {
    name: 'Zalando Engineering',
    siteUrl: 'https://engineering.zalando.com/',
    feedUrl: 'https://engineering.zalando.com/atom.xml',
    region: 'Europe',
    tags: ['backend', 'recsys', 'devops', 'system-design'],
    hasFullFeed: true,
  },
  {
    name: 'Spotify Engineering',
    siteUrl: 'https://engineering.atspotify.com/',
    feedUrl: 'https://engineering.atspotify.com/feed/',
    region: 'Europe',
    tags: ['backend', 'recsys', 'mobile', 'ai-ml'],
    hasFullFeed: true,
  },
  {
    name: 'Arm Newsroom & Silicon',
    siteUrl: 'https://newsroom.arm.com/',
    feedUrl: 'https://newsroom.arm.com/feed',
    region: 'Europe',
    tags: ['semiconductors', 'embedded-ai-chips', 'ai-accelerators', 'vlsi-rtl'],
    hasFullFeed: false,
  },
  {
    name: 'Hugging Face Blog',
    siteUrl: 'https://huggingface.co/blog',
    feedUrl: 'https://huggingface.co/blog/feed.xml',
    region: 'Europe',
    tags: ['ai-ml', 'llm-inference', 'agentic-ai', 'multimodal-ai'],
    hasFullFeed: true,
  },
  {
    name: 'CERN Courier',
    siteUrl: 'https://cerncourier.com/',
    feedUrl: 'https://cerncourier.com/feed/',
    region: 'Europe',
    tags: ['nuclear-engineering', 'quantum-computing', 'material-science', 'supercomputing'],
    hasFullFeed: true,
  },
  {
    name: 'Chemistry World (RSC)',
    siteUrl: 'https://www.chemistryworld.com/',
    feedUrl: 'https://www.chemistryworld.com/426.rss',
    region: 'Europe',
    tags: ['chemical-engineering', 'biochemistry', 'material-science', 'polymers-carbon-hydrogen'],
    hasFullFeed: false,
  },
  {
    name: 'Nature Materials',
    siteUrl: 'https://www.nature.com/nmat/',
    feedUrl: 'https://www.nature.com/nmat.rss',
    region: 'Europe',
    tags: ['material-science', 'metallurgy-alloys', 'semiconductors', 'energy-storage-grid'],
    hasFullFeed: false,
  },
  {
    name: 'Nature Chemistry',
    siteUrl: 'https://www.nature.com/nchem/',
    feedUrl: 'https://www.nature.com/nchem.rss',
    region: 'Europe',
    tags: ['chemical-engineering', 'biochemistry', 'polymers-carbon-hydrogen', 'material-science'],
    hasFullFeed: false,
  },
  {
    name: 'Nature Biotechnology',
    siteUrl: 'https://www.nature.com/nbt/',
    feedUrl: 'https://www.nature.com/nbt.rss',
    region: 'Europe',
    tags: ['bioengineering', 'computational-biology', 'biochemistry'],
    hasFullFeed: false,
  },

  // =========================================================================
  // Semiconductors, VLSI, Embedded AI & HPC
  // =========================================================================
  {
    name: 'SemiWiki',
    siteUrl: 'https://semiwiki.com/',
    feedUrl: 'https://semiwiki.com/feed/',
    region: 'US',
    tags: ['semiconductors', 'vlsi-rtl', 'lithography-fab', 'ai-accelerators'],
    hasFullFeed: false,
  },
  {
    name: 'Chips and Cheese',
    siteUrl: 'https://chipsandcheese.com/',
    feedUrl: 'https://chipsandcheese.com/feed/',
    region: 'US',
    tags: ['semiconductors', 'hpc-gpu', 'ai-accelerators', 'vlsi-rtl'],
    hasFullFeed: true,
  },
  {
    name: 'Embedded.com',
    siteUrl: 'https://www.embedded.com/',
    feedUrl: 'https://www.embedded.com/feed/',
    region: 'US',
    tags: ['embedded-ai-chips', 'semiconductors', 'robotics', 'networking-kernels'],
    hasFullFeed: false,
  },
  {
    name: 'NVIDIA Developer Blog',
    siteUrl: 'https://developer.nvidia.com/blog/',
    feedUrl: 'https://developer.nvidia.com/blog/feed/',
    region: 'US',
    tags: ['hpc-gpu', 'ai-accelerators', 'llm-inference', 'robotics'],
    hasFullFeed: false,
  },
  {
    name: 'The Next Platform',
    siteUrl: 'https://www.nextplatform.com/',
    feedUrl: 'https://www.nextplatform.com/feed/',
    region: 'US',
    tags: ['supercomputing', 'hpc-gpu', 'datacenters-hosting', 'ai-accelerators'],
    hasFullFeed: false,
  },

  // =========================================================================
  // Distributed Systems, Backend, AI, RecSys, Security & Web
  // =========================================================================
  {
    name: 'SemiAnalysis',
    siteUrl: 'https://www.semianalysis.com/',
    feedUrl: 'https://www.semianalysis.com/feed',
    region: 'US',
    tags: ['semiconductors', 'ai-accelerators', 'hpc-gpu', 'datacenters-hosting', 'lithography-fab'],
    hasFullFeed: false,
  },
  {
    name: 'ClickHouse Engineering',
    siteUrl: 'https://clickhouse.com/blog',
    feedUrl: 'https://clickhouse.com/rss.xml',
    region: 'Europe',
    tags: ['databases', 'system-design', 'backend', 'hpc-gpu'],
    hasFullFeed: true,
  },
  {
    name: 'Tailscale Blog',
    siteUrl: 'https://tailscale.com/blog',
    feedUrl: 'https://tailscale.com/blog/index.xml',
    region: 'US',
    tags: ['networking-kernels', 'security', 'system-design', 'devops'],
    hasFullFeed: true,
  },
  {
    name: 'Fly.io Engineering',
    siteUrl: 'https://fly.io/blog/',
    feedUrl: 'https://fly.io/blog/feed.xml',
    region: 'US',
    tags: ['datacenters-hosting', 'networking-kernels', 'system-design', 'rust'],
    hasFullFeed: true,
  },
  {
    name: 'PlanetScale Blog',
    siteUrl: 'https://planetscale.com/blog',
    feedUrl: 'https://planetscale.com/blog/rss.xml',
    region: 'US',
    tags: ['databases', 'backend', 'system-design'],
    hasFullFeed: true,
  },
  {
    name: 'Datadog Engineering',
    siteUrl: 'https://www.datadoghq.com/blog/engineering/',
    feedUrl: 'https://www.datadoghq.com/blog/engineering/index.xml',
    region: 'US',
    tags: ['system-design', 'devops', 'networking-kernels', 'databases'],
    hasFullFeed: true,
  },
  {
    name: 'AWS Architecture Blog',
    siteUrl: 'https://aws.amazon.com/blogs/architecture/',
    feedUrl: 'https://aws.amazon.com/blogs/architecture/feed/',
    region: 'US',
    tags: ['system-design', 'datacenters-hosting', 'devops', 'ai-ml'],
    hasFullFeed: false,
  },
  {
    name: 'Google Research Blog',
    siteUrl: 'https://research.google/blog/',
    feedUrl: 'https://research.google/blog/rss/',
    region: 'US',
    tags: ['ai-ml', 'llm-inference', 'multimodal-ai', 'quantum-computing', 'computational-biology'],
    hasFullFeed: false,
  },
  {
    name: 'BAIR (UC Berkeley AI)',
    siteUrl: 'https://bair.berkeley.edu/blog/',
    feedUrl: 'https://bair.berkeley.edu/blog/feed.xml',
    region: 'US',
    tags: ['ai-ml', 'agentic-ai', 'robotics', 'llm-inference'],
    hasFullFeed: true,
  },
  {
    name: 'Simon Willison Weblog',
    siteUrl: 'https://simonwillison.net/',
    feedUrl: 'https://simonwillison.net/atom/everything/',
    region: 'Global',
    tags: ['agentic-ai', 'llm-inference', 'ai-ml', 'databases', 'backend'],
    hasFullFeed: true,
  },
  {
    name: 'Sebastian Raschka (Ahead of AI)',
    siteUrl: 'https://magazine.sebastianraschka.com/',
    feedUrl: 'https://magazine.sebastianraschka.com/feed',
    region: 'Global',
    tags: ['ai-ml', 'llm-inference', 'agentic-ai', 'ai-evals-safety'],
    hasFullFeed: false,
  },
  {
    name: "Lilian Weng (Lil'Log)",
    siteUrl: 'https://lilianweng.github.io/',
    feedUrl: 'https://lilianweng.github.io/index.xml',
    region: 'US',
    tags: ['ai-ml', 'agentic-ai', 'llm-inference', 'ai-evals-safety'],
    hasFullFeed: true,
  },
  {
    name: 'Shopify Engineering',
    siteUrl: 'https://shopify.engineering/',
    feedUrl: 'https://shopify.engineering/blog.atom',
    region: 'Global',
    tags: ['backend', 'system-design', 'databases', 'frontend'],
    hasFullFeed: true,
  },
  {
    name: 'Grab Engineering',
    siteUrl: 'https://engineering.grab.com/',
    feedUrl: 'https://engineering.grab.com/feed.xml',
    region: 'China & Asia',
    tags: ['backend', 'system-design', 'recsys', 'mobile', 'ai-ml'],
    hasFullFeed: true,
  },
  {
    name: 'High Scalability',
    siteUrl: 'https://highscalability.com/',
    feedUrl: 'https://highscalability.com/rss/',
    region: 'Global',
    tags: ['system-design', 'databases', 'datacenters-hosting', 'backend'],
    hasFullFeed: false,
  },
  {
    name: 'Jane Street Tech Blog',
    siteUrl: 'https://blog.janestreet.com/',
    feedUrl: 'https://blog.janestreet.com/feed.xml',
    region: 'US',
    tags: ['networking-kernels', 'system-design', 'mathematics', 'semiconductors'],
    hasFullFeed: true,
  },
  {
    name: 'MIT News AI & Computing',
    siteUrl: 'https://news.mit.edu/topic/artificial-intelligence2',
    feedUrl: 'https://news.mit.edu/topic/mitartificial-intelligence2-rss.xml',
    region: 'US',
    tags: ['ai-ml', 'robotics', 'semiconductors', 'neuroscience', 'quantum-computing'],
    hasFullFeed: false,
  },
  {
    name: 'Lobsters Tech',
    siteUrl: 'https://lobste.rs/',
    feedUrl: 'https://lobste.rs/rss',
    region: 'Global',
    tags: ['networking-kernels', 'rust', 'databases', 'security', 'system-design', 'backend'],
    hasFullFeed: false,
  },
  {
    name: 'InfoQ Architecture',
    siteUrl: 'https://www.infoq.com/architecture-design/',
    feedUrl: 'https://feed.infoq.com/architecture-design/',
    region: 'Global',
    tags: ['system-design', 'backend', 'devops', 'ai-ml', 'datacenters-hosting'],
    hasFullFeed: false,
  },
  {
    name: 'Cloudflare Blog',
    siteUrl: 'https://blog.cloudflare.com/',
    feedUrl: 'https://blog.cloudflare.com/rss/',
    region: 'US',
    tags: ['networking-kernels', 'datacenters-hosting', 'security', 'system-design'],
    hasFullFeed: true,
  },
  {
    name: 'Netflix TechBlog',
    siteUrl: 'https://netflixtechblog.com/',
    feedUrl: 'https://netflixtechblog.com/feed',
    region: 'US',
    tags: ['system-design', 'recsys', 'backend', 'ai-ml'],
    hasFullFeed: true,
  },
  {
    name: 'Meta Engineering',
    siteUrl: 'https://engineering.fb.com/',
    feedUrl: 'https://engineering.fb.com/feed/',
    region: 'US',
    tags: ['system-design', 'recsys', 'social-graph-algos', 'ai-ml', 'datacenters-hosting'],
    hasFullFeed: true,
  },
  {
    name: 'Pinterest Engineering',
    siteUrl: 'https://medium.com/pinterest-engineering',
    feedUrl: 'https://medium.com/feed/pinterest-engineering',
    region: 'US',
    tags: ['recsys', 'search-retrieval', 'social-graph-algos', 'ai-ml'],
    hasFullFeed: true,
  },
  {
    name: 'Airbnb Engineering',
    siteUrl: 'https://medium.com/airbnb-engineering',
    feedUrl: 'https://medium.com/feed/airbnb-engineering',
    region: 'US',
    tags: ['recsys', 'search-retrieval', 'backend', 'frontend'],
    hasFullFeed: true,
  },
  {
    name: 'GitHub Engineering',
    siteUrl: 'https://github.blog/engineering/',
    feedUrl: 'https://github.blog/engineering/feed/',
    region: 'US',
    tags: ['devops', 'backend', 'security', 'agentic-ai'],
    hasFullFeed: true,
  },
  {
    name: 'Discord Blog',
    siteUrl: 'https://discord.com/blog',
    feedUrl: 'https://discord.com/blog/rss.xml',
    region: 'US',
    tags: ['system-design', 'rust', 'databases', 'backend'],
    hasFullFeed: true,
  },
  {
    name: 'Slack Engineering',
    siteUrl: 'https://slack.engineering/',
    feedUrl: 'https://slack.engineering/feed/',
    region: 'US',
    tags: ['backend', 'frontend', 'system-design'],
    hasFullFeed: true,
  },
  {
    name: 'Dropbox Tech',
    siteUrl: 'https://dropbox.tech/',
    feedUrl: 'https://dropbox.tech/feed',
    region: 'US',
    tags: ['databases', 'system-design', 'rust', 'ai-ml'],
    hasFullFeed: true,
  },
  {
    name: 'Stripe Blog',
    siteUrl: 'https://stripe.com/blog',
    feedUrl: 'https://stripe.com/blog/feed.rss',
    region: 'US',
    tags: ['backend', 'system-design', 'databases', 'security'],
    hasFullFeed: false,
  },
  {
    name: 'PyTorch Blog',
    siteUrl: 'https://pytorch.org/blog/',
    feedUrl: 'https://pytorch.org/blog/feed.xml',
    region: 'US',
    tags: ['ai-ml', 'hpc-gpu', 'llm-inference'],
    hasFullFeed: true,
  },
  {
    name: 'OpenAI News',
    siteUrl: 'https://openai.com/news/',
    feedUrl: 'https://openai.com/news/rss.xml',
    region: 'US',
    tags: ['ai-ml', 'agentic-ai', 'ai-evals-safety', 'multimodal-ai'],
    hasFullFeed: false,
  },
  {
    name: 'Trail of Bits',
    siteUrl: 'https://blog.trailofbits.com/',
    feedUrl: 'https://blog.trailofbits.com/feed/',
    region: 'US',
    tags: ['security', 'rust', 'web3'],
    hasFullFeed: true,
  },
  {
    name: 'Rust Blog',
    siteUrl: 'https://blog.rust-lang.org/',
    feedUrl: 'https://blog.rust-lang.org/feed.xml',
    region: 'Global',
    tags: ['rust', 'backend', 'networking-kernels'],
    hasFullFeed: true,
  },
  {
    name: 'Vercel Blog',
    siteUrl: 'https://vercel.com/blog',
    feedUrl: 'https://vercel.com/atom',
    region: 'US',
    tags: ['frontend', 'react', 'typescript', 'datacenters-hosting'],
    hasFullFeed: false,
  },
  {
    name: 'Martin Fowler',
    siteUrl: 'https://martinfowler.com/',
    feedUrl: 'https://martinfowler.com/feed.atom',
    region: 'Global',
    tags: ['system-design', 'backend'],
    hasFullFeed: true,
  },
  {
    name: 'Overreacted',
    siteUrl: 'https://overreacted.io/',
    feedUrl: 'https://overreacted.io/rss.xml',
    region: 'US',
    tags: ['frontend', 'react', 'typescript'],
    hasFullFeed: true,
  },
  {
    name: 'Canva Engineering',
    siteUrl: 'https://www.canva.dev/blog/engineering/',
    feedUrl: 'https://www.canva.dev/blog/engineering/rss.xml',
    region: 'Global',
    tags: ['frontend', 'backend', 'system-design'],
    hasFullFeed: true,
  },
  {
    name: 'Ars Technica',
    siteUrl: 'https://arstechnica.com/',
    feedUrl: 'https://feeds.arstechnica.com/arstechnica/index',
    region: 'US',
    tags: ['semiconductors', 'aerospace', 'security', 'ai-ml'],
    hasFullFeed: false,
  },

  // =========================================================================
  // Energy, Nuclear, Petrochemical, Chemical, Materials, Civil & Space
  // =========================================================================
  {
    name: 'Canary Media',
    siteUrl: 'https://www.canarymedia.com/',
    feedUrl: 'https://www.canarymedia.com/rss.rss',
    region: 'US',
    tags: ['renewable-energy', 'energy-storage-grid', 'polymers-carbon-hydrogen'],
    hasFullFeed: false,
  },
  {
    name: 'Utility Dive',
    siteUrl: 'https://www.utilitydive.com/',
    feedUrl: 'https://www.utilitydive.com/feeds/news/',
    region: 'US',
    tags: ['energy-storage-grid', 'nuclear-engineering', 'renewable-energy', 'datacenters-hosting'],
    hasFullFeed: false,
  },
  {
    name: 'CleanTechnica',
    siteUrl: 'https://cleantechnica.com/',
    feedUrl: 'https://cleantechnica.com/feed/',
    region: 'Global',
    tags: ['renewable-energy', 'energy-storage-grid', 'material-science'],
    hasFullFeed: false,
  },
  {
    name: 'NREL Energy Research',
    siteUrl: 'https://www.nrel.gov/',
    feedUrl: 'https://www.nrel.gov/news/press/press.xml',
    region: 'US',
    tags: ['renewable-energy', 'energy-storage-grid', 'chemical-engineering'],
    hasFullFeed: true,
  },
  {
    name: 'World Nuclear News',
    siteUrl: 'https://www.world-nuclear-news.org/',
    feedUrl: 'https://www.world-nuclear-news.org/rss',
    region: 'Global',
    tags: ['nuclear-engineering', 'energy-storage-grid'],
    hasFullFeed: false,
  },
  {
    name: 'OilPrice Energy & Petrochem',
    siteUrl: 'https://oilprice.com/',
    feedUrl: 'https://oilprice.com/rss/main',
    region: 'Global',
    tags: ['petrochemicals', 'energy-storage-grid', 'nuclear-engineering'],
    hasFullFeed: false,
  },
  {
    name: 'Chemical & Engineering News',
    siteUrl: 'https://cen.acs.org/',
    feedUrl: 'https://cen.acs.org/feeds/rss/latestnews.xml',
    region: 'US',
    tags: ['chemical-engineering', 'petrochemicals', 'polymers-carbon-hydrogen', 'biochemistry'],
    hasFullFeed: false,
  },
  {
    name: 'ScienceDaily Chemistry',
    siteUrl: 'https://www.sciencedaily.com/news/matter_energy/chemistry/',
    feedUrl: 'https://www.sciencedaily.com/rss/matter_energy/chemistry.xml',
    region: 'Global',
    tags: ['chemical-engineering', 'polymers-carbon-hydrogen', 'material-science'],
    hasFullFeed: false,
  },
  {
    name: 'ScienceDaily Materials',
    siteUrl: 'https://www.sciencedaily.com/news/matter_energy/materials_science/',
    feedUrl: 'https://www.sciencedaily.com/rss/matter_energy/materials_science.xml',
    region: 'Global',
    tags: ['material-science', 'metallurgy-alloys', 'semiconductors'],
    hasFullFeed: false,
  },
  {
    name: 'ScienceDaily Engineering & Civil',
    siteUrl: 'https://www.sciencedaily.com/news/matter_energy/engineering/',
    feedUrl: 'https://www.sciencedaily.com/rss/matter_energy/engineering.xml',
    region: 'Global',
    tags: ['civil-structural', 'manufacturing-mech', 'robotics'],
    hasFullFeed: false,
  },
  {
    name: 'IEEE Spectrum Energy & Power',
    siteUrl: 'https://spectrum.ieee.org/topic/energy/',
    feedUrl: 'https://spectrum.ieee.org/feeds/topic/energy.rss',
    region: 'Global',
    tags: ['energy-storage-grid', 'renewable-energy', 'nuclear-engineering'],
    hasFullFeed: false,
  },
  {
    name: 'MIT News Engineering & Energy',
    siteUrl: 'https://news.mit.edu/topic/engineering',
    feedUrl: 'https://news.mit.edu/topic/mitengineering-rss.xml',
    region: 'US',
    tags: ['manufacturing-mech', 'civil-structural', 'material-science', 'energy-storage-grid', 'robotics'],
    hasFullFeed: false,
  },
  {
    name: 'Chemical Engineering Journal',
    siteUrl: 'https://www.sciencedirect.com/journal/chemical-engineering-journal',
    feedUrl: 'https://rss.sciencedirect.com/publication/science/13858947',
    region: 'Global',
    tags: ['chemical-engineering', 'petrochemicals', 'polymers-carbon-hydrogen', 'material-science'],
    hasFullFeed: false,
  },
  {
    name: 'Phys.org Chemistry',
    siteUrl: 'https://phys.org/chemistry-news/',
    feedUrl: 'https://phys.org/rss-feed/chemistry-news/',
    region: 'Global',
    tags: ['chemical-engineering', 'biochemistry', 'material-science', 'polymers-carbon-hydrogen'],
    hasFullFeed: false,
  },
  {
    name: 'Phys.org Physics & Quantum',
    siteUrl: 'https://phys.org/physics-news/',
    feedUrl: 'https://phys.org/rss-feed/physics-news/',
    region: 'Global',
    tags: ['quantum-computing', 'nuclear-engineering', 'astrophysics', 'material-science'],
    hasFullFeed: false,
  },
  {
    name: 'IEEE Spectrum',
    siteUrl: 'https://spectrum.ieee.org/',
    feedUrl: 'https://spectrum.ieee.org/feeds/feed.rss',
    region: 'Global',
    tags: ['semiconductors', 'robotics', 'energy-storage-grid', 'aerospace', 'quantum-computing'],
    hasFullFeed: false,
  },
  {
    name: 'NASA JPL News',
    siteUrl: 'https://www.jpl.nasa.gov/news',
    feedUrl: 'https://www.jpl.nasa.gov/feeds/news/',
    region: 'US',
    tags: ['astrophysics', 'aerospace', 'robotics'],
    hasFullFeed: true,
  },
  {
    name: 'NASA Breaking News',
    siteUrl: 'https://www.nasa.gov/',
    feedUrl: 'https://www.nasa.gov/rss/dyn/breaking_news.rss',
    region: 'US',
    tags: ['astrophysics', 'aerospace'],
    hasFullFeed: false,
  },
  {
    name: 'SpaceNews',
    siteUrl: 'https://spacenews.com/',
    feedUrl: 'https://spacenews.com/feed/',
    region: 'Global',
    tags: ['aerospace', 'astrophysics', 'datacenters-hosting'],
    hasFullFeed: false,
  },

  // =========================================================================
  // Biotech, Biochemistry, CompBio, Food & Dairy Tech
  // =========================================================================
  {
    name: 'Journal of Dairy Science',
    siteUrl: 'https://www.sciencedirect.com/journal/journal-of-dairy-science',
    feedUrl: 'https://rss.sciencedirect.com/publication/science/00220302',
    region: 'Global',
    tags: ['food-dairy-tech', 'biochemistry', 'agritech'],
    hasFullFeed: false,
  },
  {
    name: 'Food Chemistry',
    siteUrl: 'https://www.sciencedirect.com/journal/food-chemistry',
    feedUrl: 'https://rss.sciencedirect.com/publication/science/03088146',
    region: 'Global',
    tags: ['food-dairy-tech', 'biochemistry', 'chemical-engineering'],
    hasFullFeed: false,
  },
  {
    name: 'PLOS Computational Biology',
    siteUrl: 'https://journals.plos.org/ploscompbiol/',
    feedUrl: 'https://journals.plos.org/ploscompbiol/feed/atom',
    region: 'Global',
    tags: ['computational-biology', 'bioengineering', 'neuroscience', 'mathematics'],
    hasFullFeed: false,
  },
  {
    name: 'FoodNavigator',
    siteUrl: 'https://www.foodnavigator.com/',
    feedUrl: 'https://www.foodnavigator.com/Info/FoodNavigator-RSS',
    region: 'Global',
    tags: ['food-dairy-tech', 'agritech', 'biochemistry'],
    hasFullFeed: false,
  },
  {
    name: 'DairyReporter',
    siteUrl: 'https://www.dairyreporter.com/',
    feedUrl: 'https://www.dairyreporter.com/Info/DairyReporter-RSS',
    region: 'Global',
    tags: ['food-dairy-tech', 'biochemistry', 'chemical-engineering'],
    hasFullFeed: false,
  },
  {
    name: 'ScienceDaily Food & Agri',
    siteUrl: 'https://www.sciencedaily.com/news/plants_animals/food_and_agriculture/',
    feedUrl: 'https://www.sciencedaily.com/rss/plants_animals/food_and_agriculture.xml',
    region: 'Global',
    tags: ['food-dairy-tech', 'agritech', 'bioengineering'],
    hasFullFeed: false,
  },
  {
    name: 'ScienceDaily Biotechnology',
    siteUrl: 'https://www.sciencedaily.com/news/plants_animals/biotechnology/',
    feedUrl: 'https://www.sciencedaily.com/rss/plants_animals/biotechnology.xml',
    region: 'Global',
    tags: ['bioengineering', 'computational-biology'],
    hasFullFeed: false,
  },
  {
    name: 'ScienceDaily Biochemistry',
    siteUrl: 'https://www.sciencedaily.com/news/matter_energy/biochemistry/',
    feedUrl: 'https://www.sciencedaily.com/rss/matter_energy/biochemistry.xml',
    region: 'Global',
    tags: ['biochemistry', 'computational-biology', 'bioengineering'],
    hasFullFeed: false,
  },
  {
    name: 'MIT Technology Review',
    siteUrl: 'https://www.technologyreview.com/',
    feedUrl: 'https://www.technologyreview.com/feed/',
    region: 'US',
    tags: ['ai-ml', 'bioengineering', 'quantum-computing', 'renewable-energy'],
    hasFullFeed: false,
  },

  // =========================================================================
  // Quantum, Neuroscience, Psychology & Mathematics + arXiv
  // =========================================================================
  {
    name: 'Quantum Computing Report',
    siteUrl: 'https://quantumcomputingreport.com/',
    feedUrl: 'https://quantumcomputingreport.com/feed/',
    region: 'Global',
    tags: ['quantum-computing', 'semiconductors'],
    hasFullFeed: false,
  },
  {
    name: 'Neuroscience News',
    siteUrl: 'https://neurosciencenews.com/',
    feedUrl: 'https://neurosciencenews.com/feed/',
    region: 'Global',
    tags: ['neuroscience', 'psychology-cognitive', 'ai-ml'],
    hasFullFeed: false,
  },
  {
    name: 'ScienceDaily Mind & Brain',
    siteUrl: 'https://www.sciencedaily.com/news/mind_brain/',
    feedUrl: 'https://www.sciencedaily.com/rss/mind_brain.xml',
    region: 'Global',
    tags: ['neuroscience', 'psychology-cognitive'],
    hasFullFeed: false,
  },
  {
    name: 'Quanta Magazine',
    siteUrl: 'https://www.quantamagazine.org/',
    feedUrl: 'https://www.quantamagazine.org/feed/',
    region: 'Global',
    tags: ['mathematics', 'quantum-computing', 'astrophysics', 'computational-biology'],
    hasFullFeed: false,
  },
  {
    name: 'Hacker News Top Tech (100+ pts)',
    siteUrl: 'https://news.ycombinator.com/',
    feedUrl: 'https://hnrss.org/newest?points=100',
    region: 'Global',
    tags: ['system-design', 'ai-ml', 'networking-kernels', 'semiconductors', 'security'],
    hasFullFeed: false,
  },
  {
    name: 'vLLM Releases',
    siteUrl: 'https://github.com/vllm-project/vllm/releases',
    feedUrl: 'https://github.com/vllm-project/vllm/releases.atom',
    region: 'Global',
    tags: ['llm-inference', 'hpc-gpu', 'ai-ml', 'ai-accelerators'],
    hasFullFeed: true,
  },
  {
    name: 'PyTorch Releases',
    siteUrl: 'https://github.com/pytorch/pytorch/releases',
    feedUrl: 'https://github.com/pytorch/pytorch/releases.atom',
    region: 'Global',
    tags: ['ai-ml', 'hpc-gpu', 'llm-inference'],
    hasFullFeed: true,
  },
  {
    name: 'Hugging Face Transformers Releases',
    siteUrl: 'https://github.com/huggingface/transformers/releases',
    feedUrl: 'https://github.com/huggingface/transformers/releases.atom',
    region: 'Europe',
    tags: ['ai-ml', 'multimodal-ai', 'llm-inference', 'agentic-ai'],
    hasFullFeed: true,
  },
  {
    name: 'Ollama Releases',
    siteUrl: 'https://github.com/ollama/ollama/releases',
    feedUrl: 'https://github.com/ollama/ollama/releases.atom',
    region: 'Global',
    tags: ['llm-inference', 'embedded-ai-chips', 'agentic-ai'],
    hasFullFeed: true,
  },
  {
    name: 'LWN.net Linux & Kernel',
    siteUrl: 'https://lwn.net/',
    feedUrl: 'https://lwn.net/headlines/rss',
    region: 'Global',
    tags: ['networking-kernels', 'security', 'rust', 'system-design'],
    hasFullFeed: false,
  },
  {
    name: 'Phoronix Hardware & Linux',
    siteUrl: 'https://www.phoronix.com/',
    feedUrl: 'https://www.phoronix.com/rss.php',
    region: 'Global',
    tags: ['semiconductors', 'hpc-gpu', 'networking-kernels', 'ai-accelerators'],
    hasFullFeed: false,
  },
  {
    name: 'ByteByteGo Newsletter',
    siteUrl: 'https://blog.bytebytego.com/',
    feedUrl: 'https://blog.bytebytego.com/feed',
    region: 'Global',
    tags: ['system-design', 'backend', 'databases', 'datacenters-hosting'],
    hasFullFeed: false,
  },
  {
    name: 'Pragmatic Engineer',
    siteUrl: 'https://newsletter.pragmaticengineer.com/',
    feedUrl: 'https://newsletter.pragmaticengineer.com/feed',
    region: 'Europe',
    tags: ['system-design', 'backend', 'devops', 'ai-ml'],
    hasFullFeed: false,
  },
  {
    name: 'CNCF Cloud Native Blog',
    siteUrl: 'https://www.cncf.io/blog/',
    feedUrl: 'https://www.cncf.io/blog/feed/',
    region: 'Global',
    tags: ['devops', 'datacenters-hosting', 'networking-kernels', 'security'],
    hasFullFeed: false,
  },
  {
    name: 'Kubernetes Blog',
    siteUrl: 'https://kubernetes.io/blog/',
    feedUrl: 'https://kubernetes.io/feed.xml',
    region: 'Global',
    tags: ['devops', 'datacenters-hosting', 'system-design'],
    hasFullFeed: true,
  },
  {
    name: 'LLVM Blog',
    siteUrl: 'https://blog.llvm.org/',
    feedUrl: 'https://blog.llvm.org/index.xml',
    region: 'Global',
    tags: ['rust', 'hpc-gpu', 'semiconductors', 'networking-kernels'],
    hasFullFeed: true,
  },
  {
    name: 'Go Official Blog',
    siteUrl: 'https://go.dev/blog/',
    feedUrl: 'https://go.dev/blog/feed.atom',
    region: 'Global',
    tags: ['backend', 'system-design', 'networking-kernels'],
    hasFullFeed: true,
  },
  {
    name: 'bioRxiv Bioengineering',
    siteUrl: 'https://www.biorxiv.org/collection/bioengineering',
    feedUrl: 'https://connect.biorxiv.org/biorxiv_xml.php?subject=bioengineering',
    region: 'Global',
    tags: ['bioengineering', 'biochemistry', 'material-science'],
    hasFullFeed: false,
  },
  {
    name: 'bioRxiv Bioinformatics',
    siteUrl: 'https://www.biorxiv.org/collection/bioinformatics',
    feedUrl: 'https://connect.biorxiv.org/biorxiv_xml.php?subject=bioinformatics',
    region: 'Global',
    tags: ['computational-biology', 'bioengineering', 'ai-ml'],
    hasFullFeed: false,
  },
  {
    name: 'bioRxiv Neuroscience',
    siteUrl: 'https://www.biorxiv.org/collection/neuroscience',
    feedUrl: 'https://connect.biorxiv.org/biorxiv_xml.php?subject=neuroscience',
    region: 'Global',
    tags: ['neuroscience', 'psychology-cognitive', 'computational-biology'],
    hasFullFeed: false,
  },
  {
    name: 'arXiv AI & ML (cs.LG)',
    siteUrl: 'https://arxiv.org/list/cs.LG/recent',
    feedUrl: 'https://export.arxiv.org/api/query?search_query=cat:cs.LG&sortBy=submittedDate&sortOrder=descending&max_results=20',
    region: 'Global',
    tags: ['ai-ml', 'llm-inference', 'agentic-ai'],
    hasFullFeed: false,
  },
  {
    name: 'arXiv RecSys & IR (cs.IR)',
    siteUrl: 'https://arxiv.org/list/cs.IR/recent',
    feedUrl: 'https://export.arxiv.org/api/query?search_query=cat:cs.IR&sortBy=submittedDate&sortOrder=descending&max_results=20',
    region: 'Global',
    tags: ['recsys', 'search-retrieval', 'social-graph-algos'],
    hasFullFeed: false,
  },
  {
    name: 'arXiv Distributed & HPC (cs.DC)',
    siteUrl: 'https://arxiv.org/list/cs.DC/recent',
    feedUrl: 'https://export.arxiv.org/api/query?search_query=cat:cs.DC&sortBy=submittedDate&sortOrder=descending&max_results=20',
    region: 'Global',
    tags: ['system-design', 'supercomputing', 'hpc-gpu'],
    hasFullFeed: false,
  },
  {
    name: 'arXiv Hardware Arch (cs.AR)',
    siteUrl: 'https://arxiv.org/list/cs.AR/recent',
    feedUrl: 'https://export.arxiv.org/api/query?search_query=cat:cs.AR&sortBy=submittedDate&sortOrder=descending&max_results=20',
    region: 'Global',
    tags: ['semiconductors', 'vlsi-rtl', 'ai-accelerators', 'embedded-ai-chips'],
    hasFullFeed: false,
  },
  {
    name: 'arXiv Quantum Physics (quant-ph)',
    siteUrl: 'https://arxiv.org/list/quant-ph/recent',
    feedUrl: 'https://export.arxiv.org/api/query?search_query=cat:quant-ph&sortBy=submittedDate&sortOrder=descending&max_results=20',
    region: 'Global',
    tags: ['quantum-computing', 'mathematics'],
    hasFullFeed: false,
  },
  {
    name: 'arXiv CompBio (q-bio)',
    siteUrl: 'https://arxiv.org/list/q-bio/recent',
    feedUrl: 'https://export.arxiv.org/api/query?search_query=cat:q-bio&sortBy=submittedDate&sortOrder=descending&max_results=20',
    region: 'Global',
    tags: ['computational-biology', 'bioengineering', 'neuroscience'],
    hasFullFeed: false,
  },
  {
    name: 'arXiv Applied Math (math.OC/PR)',
    siteUrl: 'https://arxiv.org/list/math.OC/recent',
    feedUrl: 'https://export.arxiv.org/api/query?search_query=cat:math.OC+OR+cat:math.PR&sortBy=submittedDate&sortOrder=descending&max_results=20',
    region: 'Global',
    tags: ['mathematics', 'ai-ml'],
    hasFullFeed: false,
  },
];

async function main() {
  console.log('Seeding 20-domain taxonomy & global verified sources...');

  // 1. Sync all taxonomy tags with pillar + domain metadata
  const tagMap = new Map<string, string>();
  for (const tag of TAXONOMY_TAGS) {
    const upserted = await prisma.tag.upsert({
      where: { slug: tag.slug },
      update: {
        label: tag.label,
        pillar: tag.pillar,
        domain: tag.domain,
      },
      create: {
        slug: tag.slug,
        label: tag.label,
        pillar: tag.pillar,
        domain: tag.domain,
      },
    });
    tagMap.set(upserted.slug, upserted.id);
  }
  console.log(`Synced ${tagMap.size} taxonomy sub-topics across 20 domains.`);

  // 2. Clean up broken / removed sources (including PsyPost pop-psych clickbait)
  const brokenSources = await prisma.source.findMany({
    where: { feedUrl: { in: BROKEN_FEED_URLS } },
    include: { _count: { select: { posts: true } } },
  });
  for (const broken of brokenSources) {
    const forceRemove = broken.feedUrl.includes('psypost.org');
    if (broken._count.posts === 0 || forceRemove) {
      await prisma.post.deleteMany({ where: { sourceId: broken.id } });
      await prisma.sourceTag.deleteMany({ where: { sourceId: broken.id } });
      await prisma.userSource.deleteMany({ where: { sourceId: broken.id } });
      await prisma.source.delete({ where: { id: broken.id } });
      console.log(`Removed source: ${broken.name}`);
    }
  }

  // 3. Upsert all verified global sources with region & tags
  for (const src of VERIFIED_SOURCES) {
    const validTagIds = src.tags
      .map((slug) => tagMap.get(slug))
      .filter((id): id is string => Boolean(id));

    const existing = await prisma.source.findUnique({
      where: { feedUrl: src.feedUrl },
    });

    const syncTier = resolveSeedSyncTier(src);
    const contentPolicy = resolveContentPolicy(src.feedUrl);

    if (!existing) {
      await prisma.source.create({
        data: {
          name: src.name,
          siteUrl: src.siteUrl,
          feedUrl: src.feedUrl,
          region: src.region,
          hasFullFeed: src.hasFullFeed,
          contentPolicy,
          syncTier,
          tags: {
            create: validTagIds.map((tagId) => ({ tagId })),
          },
        },
      });
    } else {
      await prisma.source.update({
        where: { id: existing.id },
        data: {
          name: src.name,
          siteUrl: src.siteUrl,
          region: src.region,
          hasFullFeed: src.hasFullFeed,
          contentPolicy,
          syncTier,
        },
      });
      await prisma.sourceTag.createMany({
        data: validTagIds.map((tagId) => ({ sourceId: existing.id, tagId })),
        skipDuplicates: true,
      });
    }
  }

  // 4. Enforce license-aware storage: remove previously stored full HTML for excerpt_only sources
  const purged = await prisma.post.updateMany({
    where: {
      contentHtml: { not: null },
      source: { contentPolicy: 'excerpt_only' },
    },
    data: { contentHtml: null },
  });

  const openSourcesCount = VERIFIED_SOURCES.filter(
    (s) => resolveContentPolicy(s.feedUrl) === 'open'
  ).length;
  console.log(
    `Synced ${VERIFIED_SOURCES.length} live-verified global sources (${openSourcesCount} open-access/release in-app, ${VERIFIED_SOURCES.length - openSourcesCount} publisher excerpt-only).`
  );
  if (purged.count > 0) {
    console.log(
      `Purged stored full contentHtml from ${purged.count} excerpt_only publisher posts (metadata, excerpts, and timelines preserved).`
    );
  }
  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
