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
