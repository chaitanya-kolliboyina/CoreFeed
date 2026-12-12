# Changelog

All notable user-facing changes to **CoreFeed** are documented in this file.
This project adheres to [Semantic Versioning](https://semver.org/) and [Keep a Changelog](https://keepachangelog.com/).

> Note: Internal architecture notes, proprietary ranking specifications, and engineering postmortems are maintained privately in `docs/internal/` and are not published to end users.

---

## [1.5.0] - 2026-12-12

### Improved
- **Obsidian Glass Visual Redesign & Fluid Motion**: Upgraded CoreFeed across the homepage, Reading Room (`/explore`), workspace feed, intelligence drawers, and sign-in screen to a crisp Obsidian Glass dark surface (with one-click **Obsidian | Studio** light switching), cursor-lit card surfaces, sliding spring-physics vertical tabs, and an interactive 3D spatial preview deck with a built-in Pause/Play motion toggle.
- **Reworked 3-Voice Typography & Fluid Sizing**: Upgraded from generic single-font text to a sculpted pairing of **Space Grotesk** for display & article headlines, **Plus Jakarta Sans** for clean UI & reading prose, and **JetBrains Mono** for timestamps, tags, read times, and live telemetry.

---

## [1.4.2] - 2026-12-12

### Improved
- **Publisher-Friendly Article Intelligence Drawer (License-Aware Hybrid)**: Open-access research abstracts and open-source release notes (arXiv, bioRxiv, GitHub Releases, PLOS, NASA/NREL) render directly in-app with one-click highlighting, while company engineering blogs and commercial publications display an attributed Intelligence Brief with a direct **"Read Full Article on [Publisher]"** link, quick Takeaway logging, Article Timelines, and Insight Threads.

---

## [1.4.1] - 2026-12-11

### Improved
- **Tiered Feed Refresh & Faster Sync**: High-velocity engineering, release, and developer feeds now refresh every 2 hours while slower company blogs and journals sync on a balanced 3×/day cadence, using HTTP `ETag` / `If-Modified-Since` caching to skip unchanged feeds cleanly.

---

## [1.4.0] - 2026-12-11

### Added
- **Article Timeline Inside the Reader (Newer Updates & Foundational Predecessors)**: Finish any article and jump forward to **Newer Updates & Follow-Ups** (`+Xd newer`) to see what shipped next, or step backward to **Predecessors & Foundational Context** (`Xd earlier`) to deepen your understanding — complete with a Reading Trail back button in both the workspace and zero-login Reading Room.
- **16 High-Velocity Engineering, Release & Preprint Feeds + Live 24/7 arXiv**: Added Hacker News Top Tech (100+ pts), vLLM/PyTorch/Transformers/Ollama releases, LWN.net, Phoronix, bioRxiv (Bioengineering, Bioinformatics, Neuroscience), ByteByteGo, Pragmatic Engineer, CNCF, Kubernetes, LLVM, Go Blog, and live 24/7 arXiv API feeds (**116 verified sources total**).

### Improved
- **Faster Hourly Updates & Deeper 90-Day Technical Archive**: Upgraded automated ingestion to run hourly with higher per-source volume and a 90-day archive window so fast-moving practitioners stay current while maintaining rich foundational context.

---

## [1.3.0] - 2026-12-11

### Added
- **Zero-Login Live Reading Room (`/explore`) & Live Homepage Previews**: Browse real engineering blogs and peer-reviewed scientific articles across all 5 flagship verticals and open the full in-app Reader Drawer immediately — no sign-in required.
- **Editorial Paper (Light) & Editorial Obsidian (Dark) Themes**: Switch seamlessly between crisp warm-paper light mode and restrained charcoal dark mode anywhere in CoreFeed using the top-bar theme toggle.
- **New Geometric CoreFeed Brand Mark**: Replaced the terminal icon with a universal precision aperture mark across the web app, mobile PWA icons, and browser extension.

### Improved
- **Focused 5-Vertical Positioning + Niche Journal Onboarding**: Organized the public catalog into 5 dense flagship verticals (12–35+ real publications per vertical) with a clear path for niche-field specialists (dairy science, petrochemicals, civil, agronomy, lab preprints) to plug in any RSS/Atom journal.
- **Replaced Homepage Mockup with Real Live Articles**: The homepage now showcases real, freshly ingested technical posts that open directly in the reader on click.

---

## [1.2.1] - 2026-12-07

### Added
- **10 Peer-Reviewed Scientific & Engineering Journals**: Added *Nature Materials, Nature Chemistry, PLOS Computational Biology, Phys.org Chemistry, Phys.org Physics & Quantum, MIT News Engineering & Energy, IEEE Spectrum Energy & Power, Journal of Dairy Science, Chemical Engineering Journal,* and *Food Chemistry* — bringing CoreFeed to **100 verified global sources**.

### Improved
- **Equal Technical Priority Across All 20 Domains**: Deep technical articles in chemical, petrochemical, energy/nuclear, materials, civil, biotech, dairy/food science, quantum, neuroscience, and mathematics now carry the exact same technical priority as software engineering articles, while corporate investment and retail news across every field takes a back seat.

---

## [1.2.0] - 2026-12-07

### Added
- **Core Stack vs. Skills to Learn Focus Filter**: Switch instantly between **All Tech**, **Core Stack**, and **Skills to Learn** right in the feed bar, with clear **Core** and **Learning** badges on article cards.
- **19 New Premier Engineering & Research Blogs**: Added ClickHouse Engineering, Tailscale, Fly.io, PlanetScale, Datadog Engineering, AWS Architecture, Google Research, BAIR (UC Berkeley AI), Simon Willison, Sebastian Raschka, Lilian Weng, Shopify Engineering, Grab Engineering, High Scalability, Jane Street Tech, MIT News AI, Lobsters Tech, InfoQ Architecture, and SemiAnalysis.

### Improved
- **Tech-First Curation**: Core engineering, architecture, and scientific research articles now consistently lead your feed while corporate funding, PR, and non-technical news take a back seat (still searchable anytime).
- **Distinct Daily Briefing, For You & Popular Views**: Daily Briefing now delivers a dedicated 8-article mix across your Core Stack, Skills to Learn, and Deep Dives; Popular highlights the highest-craft technical articles across the platform; and stricter source variety ensures no single publication dominates your screen.

### Fixed
- Removed low-signal pop-psychology tabloid content so Neuroscience & Cognitive Science stays focused on real research.

---

## [1.1.1] - 2026-12-07

### Added
- **Email & Password Sign-Up & Sign-In**: Create an account or sign in directly with email and password on `/login`, alongside GitHub and Google OAuth.

### Fixed
- **Seamless Account Linking & Clear Login Feedback**: Signing in with GitHub or Google using an existing email now links cleanly, and `/login` displays clear inline messages if an authentication step fails.
- **Instant Workspace Updates**: Improved PWA caching so app updates apply smoothly without stale-bundle errors.

---

## [1.1.0] - 2026-12-07

### Added
- **In-Reader Text Highlighting & Engineering Notebook**: Select any passage inside the Reader Drawer (or add a quick quote + personal note) to build your searchable Engineering Notebook (`Notebook` tab in the sidebar) while earning Mastery XP.
- **Pinned Custom Feeds**: Pin any combination of domain, region, and search query to your left sidebar for one-click access to dedicated intelligence feeds.
- **Sort Modes & Hide Read Filter**: Switch between **Smart**, **Latest**, and **Shuffle** sort modes and toggle **Hide Read** directly from the feed bar.
- **Browser New-Tab Extension (Chrome / Edge / Brave)**: Replace blank browser tabs with a distraction-free CoreFeed launcher featuring instant 20-domain search and one-click shortcuts to Daily Briefing, Deep Dives, Notebook, and Discussions (`apps/extension`).

### Improved
- **Multi-Word Search Across Every Tab**: Search now matches multi-word topics, authors, sources, and domains with relevance ranking across your feed, Discussions, Notebook, Reading History, and Leaderboard, plus instant Enter-to-search and match counters.
- **Smarter Live Feed Sync**: Clicking **Sync** now always forces a live RSS check, clears stale cached results, and refreshes your view with fresh unread picks even when feeds are already up to date.
- **Faster Navigation & Mobile PWA Bar**: Added instant hover-prefetching for the Reader Drawer, faster tab switching, infinite scroll, keyboard shortcuts (`⌘K`, `g`, `1–4`), and a mobile bottom navigation bar.

---

## [1.0.0] - 2026-12-06

### Added
- **20 Independent Domains & 50+ Sub-Topics**: Full coverage across Computing, Silicon & VLSI, AI & LLMs, RecSys, HPC, Energy & Grid, Chemical & Petrochemical Engineering, Robotics, Aerospace, Materials, Civil, Biotechnology, Biochemistry, Computational Biology, Food & Dairy Tech, Quantum, Neuroscience, Psychology, and Mathematics.
- **70+ Global Publications & Custom Feed Submission**: Added verified engineering blogs and scientific journals from India, China & East Asia, Europe, the US, and global research institutions, plus the ability to add any RSS/Atom blog directly in the Global Channels Directory.
- **Two-Intent Onboarding (Core Industry + Learning Goals)**: Choose what you work in today alongside the new skills and fields you want to grow into next, plus a customizable Daily Reading Goal.
- **Daily Briefing & Deep Dives Modes**: Focused daily digest with a clean "caught up" completion state, alongside a dedicated Deep Dives filter for substantive long-form reading.
- **Insight Threads & Discussions**: Share structured analyses, practical applications, questions, and debates directly on articles, reply to other builders, and track per-domain Mastery progress with healthy weekend-grace streaks.
- **Connected Reading Inside the Reader**: Discover related follow-ups and adjacent-field reads right inside the slide-over reader drawer.
- **Public Release Notes**: Added `/changelog` for tracking product updates.

### Improved
- Streamlined public landing page around clear user outcomes with an interactive 4-pillar / 20-domain explorer.
- Restricted local development sign-in shortcuts so hosted deployments show only OAuth sign-in options.

---

## [0.9.0] - 2026-12-06

### Added
- **Installable Mobile PWA**: Added Web App Manifest, adaptive Android & Apple touch icons, offline fallback page, and mobile viewport support for installing CoreFeed on Android and desktop.
- **On-Demand Feed Sync & Automated Scheduling**: Added a one-click Sync button in the top bar and automated background refreshes so articles stay current.
- **In-App Slide-Over Reader Drawer**: Read cleaned articles, bookmark into custom folders, and view discussions without leaving your feed.

### Improved
- Redesigned the feed into a focused 2-column app shell with a sticky top search bar (`⌘K`), slim left navigation sidebar, default Grid card layout with thumbnails, and List view toggle.
- Updated login and onboarding redirects so signing in takes returning users straight to their feed and new users directly to topic setup.

### Fixed
- Replaced broken feed URLs and removed placeholder sample posts so feeds display fresh, live publications.
- Fixed leaderboard total XP calculation and optimistic state syncing on the Reading History view.

---

## [0.5.0] - 2026-08-23

### Added
- Account Settings page (`/settings`) with profile editing, theme and layout density preferences, communication toggles, and real-time topic search-to-add.
- Unified feed search, custom bookmark folder labels, likes, reposts, and article comments.
- Company channel directory modal, channel following, and suggested channels.
- Interactive 3D product landing page at `/`.

---

## [0.1.0] - 2026-08-21

### Added
- Initial CoreFeed release with OAuth authentication, topic onboarding, ranked engineering feed, reading history, XP levels, and daily reading streaks.
