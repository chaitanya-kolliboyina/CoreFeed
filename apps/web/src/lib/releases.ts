export type ChangeCategory = "New" | "Improved" | "Fixed";

export interface ReleaseEntry {
  version: string;
  date: string;
  title: string;
  summary: string;
  changes: {
    category: ChangeCategory;
    text: string;
  }[];
}

/**
 * Curated, public-facing product release notes.
 * Strictly user outcomes only — never include internal algorithm formulas, weights, or architecture secrets here.
 */
export const PUBLIC_RELEASES: ReleaseEntry[] = [
  {
    version: "v1.5.0",
    date: "December 12, 2026",
    title: "Obsidian Glass Redesign, Reworked Typography & 3D Spatial Motion",
    summary:
      "A faster, cleaner, high-contrast Obsidian Glass design language paired with reworked three-voice typography and fluid 60fps interactive depth across every page.",
    changes: [
      {
        category: "Improved",
        text: "Obsidian Glass dark surfaces with top-lit borders, cursor-tracked card lighting, sliding spring vertical tabs, and one-click Obsidian / Studio light mode switching.",
      },
      {
        category: "Improved",
        text: "Reworked 3-voice typography pairing Space Grotesk headlines, Plus Jakarta Sans reading prose, and JetBrains Mono metadata with fluid responsive sizing.",
      },
      {
        category: "New",
        text: "Interactive 3D spatial preview deck and ambient constellation canvas on the homepage with a Pause/Play motion control and full reduced-motion accessibility.",
      },
    ],
  },
  {
    version: "v1.4.2",
    date: "December 12, 2026",
    title: "Publisher-Friendly Article Intelligence Drawer",
    summary:
      "Open-access research abstracts and open-source release notes open natively in-app while copyrighted blogs link directly to their publishers alongside your takeaways, timelines, and threads.",
    changes: [
      {
        category: "Improved",
        text: "In-app reader opens full open-access abstracts and open-source release changelogs (arXiv, bioRxiv, GitHub Releases, PLOS, NASA/NREL) with text-selection highlighting.",
      },
      {
        category: "Improved",
        text: "Company engineering blogs and commercial publications display an attributed Article Intelligence Brief with a direct 'Read Full Article on [Publisher]' link, one-click Takeaway logging, Article Timelines, and Insight Threads.",
      },
    ],
  },
  {
    version: "v1.4.1",
    date: "December 11, 2026",
    title: "Tiered Feed Refresh & Faster Sync",
    summary:
      "Fast-moving developer and release feeds stay continuously fresh while slower blogs and journals sync cleanly with conditional caching.",
    changes: [
      {
        category: "Improved",
        text: "Tiered sync schedule refreshes high-velocity feeds every 2 hours and full engineering/journal catalogs 3× daily, skipping unchanged feeds automatically.",
      },
    ],
  },
  {
    version: "v1.4.0",
    date: "December 11, 2026",
    title: "Article Timelines (Newer Updates & Predecessors) + Hourly High-Velocity Feeds",
    summary:
      "Follow fast-moving engineering developments continuously with 116 live sources, hourly updates, and an in-reader Article Timeline linking newer follow-ups and foundational predecessors.",
    changes: [
      {
        category: "New",
        text: "Article Timeline inside the Reader Drawer: jump forward to Newer Updates & Follow-Ups or step back to Predecessors & Foundational Context with a built-in reading trail back button.",
      },
      {
        category: "New",
        text: "Added 16 high-velocity developer, release & preprint sources — including Hacker News Top Tech, vLLM/PyTorch/Transformers/Ollama releases, LWN, Phoronix, bioRxiv, ByteByteGo, CNCF, Kubernetes, LLVM, and Go — plus 24/7 live arXiv feeds (116 verified sources total).",
      },
      {
        category: "Improved",
        text: "Upgraded automated ingestion to run hourly with a deeper 90-day technical archive so both breaking releases and foundational explainers stay connected.",
      },
    ],
  },
  {
    version: "v1.3.0",
    date: "December 11, 2026",
    title: "Editorial Redesign, Paper & Obsidian Themes, Zero-Login Reading Room",
    summary:
      "CoreFeed debuts a universal editorial identity with both Paper (Light) and Obsidian (Dark) modes, live zero-login article reading on / and /explore, and focused 5-vertical organization.",
    changes: [
      {
        category: "New",
        text: "Zero-login Live Reading Room (/explore) and live homepage previews: browse and read real engineering and scientific articles before creating an account.",
      },
      {
        category: "New",
        text: "Editorial Paper (Light) and Editorial Obsidian (Dark) theme toggle available across every page.",
      },
      {
        category: "New",
        text: "Universal geometric CoreFeed brand mark across the web app, PWA icons, and Chrome/Edge/Brave extension.",
      },
      {
        category: "Improved",
        text: "Organized public discovery into 5 dense flagship technical verticals (12–35+ sources each) alongside one-click custom RSS journal support for niche disciplines.",
      },
    ],
  },
  {
    version: "v1.2.1",
    date: "December 7, 2026",
    title: "Cross-Disciplinary Technical Parity & 100 Verified Global Sources",
    summary:
      "Technical depth now applies equally across all 20 engineering and scientific disciplines — from chemical catalysis and dairy process science to materials, energy, biotech, and software.",
    changes: [
      {
        category: "New",
        text: "Added 10 peer-reviewed scientific & engineering journals including Nature Materials, Nature Chemistry, PLOS Computational Biology, Chemical Engineering Journal, Journal of Dairy Science, Food Chemistry, MIT Engineering, and IEEE Power & Energy (100 verified sources total).",
      },
      {
        category: "Improved",
        text: "Equalized technical-first curation across every domain so non-software engineering and research articles rank on equal footing with software blogs, while business/funding headlines stay cleanly separated.",
      },
    ],
  },
  {
    version: "v1.2.0",
    date: "December 7, 2026",
    title: "Tech-First Feed Curation, Core vs. Learning Focus & 19 New Engineering Blogs",
    summary:
      "CoreFeed now puts deep engineering and research articles first, gives every feed tab its own distinct curation, adds a 1-click Core Stack vs. Skills to Learn switch, and expands the catalog with 19 premier tech blogs.",
    changes: [
      {
        category: "New",
        text: "All Tech / Core Stack / Skills to Learn toggle in the feed bar, paired with clear Core and Learning badges on article cards.",
      },
      {
        category: "New",
        text: "19 newly verified engineering and research blogs including ClickHouse, Tailscale, Fly.io, PlanetScale, Datadog, AWS Architecture, Google Research, BAIR, SemiAnalysis, Shopify, Grab, Jane Street, InfoQ, and Lobsters Tech.",
      },
      {
        category: "Improved",
        text: "Engineering deep dives and technical posts now consistently outrank funding/investment headlines and PR wire updates, with stricter variety so no single source dominates your feed.",
      },
      {
        category: "Improved",
        text: "Daily Briefing, For You, Popular, and Deep Dives now each deliver distinct, fresh selections tailored to their purpose.",
      },
      {
        category: "Fixed",
        text: "Removed pop-psychology tabloid feeds so Neuroscience & Psychology stays focused on genuine scientific publications.",
      },
    ],
  },
  {
    version: "v1.1.1",
    date: "December 7, 2026",
    title: "Email & Password Accounts, OAuth Linking & Smoother Updates",
    summary:
      "Sign up or sign in directly with email and password alongside GitHub and Google, with clearer authentication feedback and faster app updates.",
    changes: [
      {
        category: "New",
        text: "Email & Password Sign-Up & Sign-In right on /login, in addition to GitHub and Google OAuth.",
      },
      {
        category: "Fixed",
        text: "Seamless account linking when signing in across providers with the same email, plus clear inline error messages on /login.",
      },
      {
        category: "Fixed",
        text: "Improved PWA asset caching so new updates apply cleanly without stale-bundle errors.",
      },
    ],
  },
  {
    version: "v1.1.0",
    date: "December 7, 2026",
    title: "Engineering Notebook, Pinned Custom Feeds, Multi-Word Search & New-Tab Extension",
    summary:
      "Turn passive reading into lasting engineering notes with in-reader highlighting, pin custom multi-filter feeds to your sidebar, search accurately across every tab, and launch CoreFeed from every new browser tab.",
    changes: [
      {
        category: "New",
        text: "In-Reader Text Highlighting & Engineering Notebook: highlight key passages inside the Reader Drawer, add personal takeaways, and search all saved notes from the new Notebook tab.",
      },
      {
        category: "New",
        text: "Pinned Custom Feeds: save any combination of domain, region, and keyword search right to your sidebar for one-click access.",
      },
      {
        category: "New",
        text: "Browser New-Tab Extension (Chrome, Edge & Brave): replace blank tabs with instant 20-domain search and one-click shortcuts to Daily Briefing, Deep Dives, Notebook, and Discussions.",
      },
      {
        category: "New",
        text: "Feed Sort Modes (Smart, Latest, Shuffle) and a Hide Read toggle right inside the workspace filter bar.",
      },
      {
        category: "Improved",
        text: "Faster browsing with instant hover-preloaded reading, smoother infinite scroll, keyboard shortcuts (⌘K, g, 1–4), and a mobile PWA bottom navigation bar.",
      },
      {
        category: "Fixed",
        text: "Upgraded search to accurately match multi-word queries across articles, authors, domains, Discussions, Notebook, History, and Leaderboard.",
      },
      {
        category: "Fixed",
        text: "Fixed Sync so clicking Sync clears cached results, checks live global feeds, and refreshes your view with fresh unread picks even when feeds are already caught up.",
      },
    ],
  },
  {
    version: "v1.0.0",
    date: "December 6, 2026",
    title: "20 Global Domains, Learning Goals & Insight Threads",
    summary:
      "CoreFeed expands beyond mainstream software into 20 independent engineering and scientific domains, adds global sources from India, Asia, Europe, and the US, and introduces active learning discussions.",
    changes: [
      {
        category: "New",
        text: "20 independent domains across 4 pillars: Semiconductors & VLSI, Distributed Systems, AI & LLMs, RecSys, HPC, Energy & Grid, Petrochemical & Chemical, Robotics, Aerospace, Materials, Civil, Biotech, Biochemistry, Computational Biology, Food & Dairy Tech, Quantum, Neuroscience, Psychology, and Mathematics.",
      },
      {
        category: "New",
        text: "70+ verified global sources spanning India, China & East Asia, Europe, US, and global journals — plus live RSS feed submission inside the Global Channels Directory.",
      },
      {
        category: "New",
        text: "Two-step onboarding separating your Current Industry from the New Skills you want to grow into next, paired with a customizable Daily Reading Goal.",
      },
      {
        category: "New",
        text: "Daily Briefing mode (finite calm reading with a caught-up state), Deep Dives filter, and Connected Reading suggestions inside the Reader Drawer.",
      },
      {
        category: "New",
        text: "Insight Threads & Discussions: post analyses, applications, questions, and replies directly on articles while building per-domain Mastery with weekend-grace streaks.",
      },
      {
        category: "Improved",
        text: "Redesigned landing page with an interactive 4-pillar domain explorer and cleaner product positioning.",
      },
    ],
  },
  {
    version: "v0.9.0",
    date: "December 6, 2026",
    title: "Mobile PWA, Clean 2-Column Workspace & Live Sync",
    summary:
      "A major usability and freshness upgrade introducing Android/desktop PWA installation, a decluttered 2-column reading interface, and faster live feed updates.",
    changes: [
      {
        category: "New",
        text: "Installable Progressive Web App (PWA) with Android & Apple touch icons, standalone full-screen mode, and clean offline fallback.",
      },
      {
        category: "New",
        text: "Slide-over In-App Reader Drawer for distraction-free reading and bookmarking without opening dozens of browser tabs.",
      },
      {
        category: "New",
        text: "One-click Sync button in the header alongside automated background refreshes.",
      },
      {
        category: "Improved",
        text: "Decluttered 2-column layout with sticky ⌘K global search, slim left sidebar, cover thumbnails in Grid view, and a fast List view toggle.",
      },
      {
        category: "Fixed",
        text: "Streamlined login and onboarding redirects so signing in lands directly in your feed (or topic setup for new accounts).",
      },
      {
        category: "Fixed",
        text: "Cleaned out stale placeholder articles and replaced inactive RSS URLs so feeds stay current.",
      },
    ],
  },
  {
    version: "v0.5.0",
    date: "August 23, 2026",
    title: "Account Settings, Custom Bookmark Folders & Channel Following",
    summary:
      "Added personalization controls, custom bookmark organization, and social interactions across articles.",
    changes: [
      {
        category: "New",
        text: "Account Settings page (/settings) for profile details, topic management, display preferences, and email digest controls.",
      },
      {
        category: "New",
        text: "Custom Bookmark Folders to organize saved articles by your own labels and projects.",
      },
      {
        category: "New",
        text: "Channel Directory modal, company following, likes, reposts, comments, and global leaderboard.",
      },
    ],
  },
  {
    version: "v0.1.0",
    date: "August 21, 2026",
    title: "Initial Launch",
    summary:
      "The first release of CoreFeed with OAuth sign-in, personalized engineering feeds, reading history, XP levels, and daily streaks.",
    changes: [
      {
        category: "New",
        text: "GitHub and Google sign-in, topic onboarding, personalized engineering feed, reading history, and XP/streak tracking.",
      },
    ],
  },
];
