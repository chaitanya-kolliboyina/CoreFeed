# CoreFeed — Internal Development Log & Maintenance Runbook

> **DEVELOPER ONLY** — Chronological engineering log, bug postmortems, schema history, and operational runbook for maintaining CoreFeed. User-facing release notes live in root `CHANGELOG.md` and `apps/web/src/lib/releases.ts`.

---

## Engineering & Bug Fix Log

### 2026-12-12 — Engineering System Design Doc & Interactive Explorer (`CF-SDD-001`)
* Added private developer-only `docs/internal/SYSTEM_DESIGN.md` covering end-to-end backend topology, ER schema & index invariants, tiered HTTP 304 + license-aware ingestion pipeline, exact verified weights/nuances for Classifier, TF-IDF, Content Signal, Feed Ranker, Temporal Lineage, Search, and XP Economy, a 6-step Safe Algorithm Modification Playbook with parameter coupling matrix, and a full Security Threat Model.
* Added private interactive HTML companion `docs/internal/system-design-interactive.html` with clickable architecture topology inspector, live Feed Ranking & Content Signal simulator (with SVG freshness decay curve & preset scenarios), Temporal Lineage track router, filterable Security Threat Matrix, and interactive Weight Modification Impact Checker.
* Wired `docs/internal/SYSTEM_DESIGN.md` enforcement directly into `AGENTS.md`, `CLAUDE.md`, `.agents/hooks/pre-push-guard.mjs`, `.githooks/pre-push` (automatically blocks pushes touching `packages/db`, `packages/ingest`, `apps/web/src/lib`, or `apps/web/src/app/api` if `SYSTEM_DESIGN.md` is not updated), and `scripts/verify-all.sh` (blocks accidental placement in `apps/web/public/`).

### 2026-12-12 — v1.5.0 (Linear/Vercel Obsidian Glass Redesign, 3-Voice Typography & 60fps 3D Spatial Motion)
* **Typography & Token Architecture (`layout.tsx`, `tailwind.config.ts`, `globals.css`, `ThemeProvider.tsx`)**:
  * Replaced single-font `Inter` with a reworked 3-voice self-hosted `next/font/google` stack: **`Space Grotesk`** (`--font-display`, tight `-0.032em` tracking + `text-wrap: balance`), **`Plus Jakarta Sans`** (`--font-sans`), and **`JetBrains Mono`** (`--font-mono`, `tabular-nums`), with fluid `clamp()` display scaling and Astryx-inspired semantic CSS tokens (`--cf-*`) + CSS `linear()` spring easing.
  * Switched default theme to **Obsidian Glass (Dark)** (`#05070B` canvas, top-lit specular glass bevels, electric sapphire/indigo/emerald signals) while preserving the instant **Obsidian | Studio** toggle (`#F7F9FC` daylight high-contrast mode).
* **60fps Zero-WebGL 3D Motion Components (`apps/web/src/components/motion/`)**:
  * `AmbientConstellation.tsx`: 60fps `<canvas>` specular top-down beam + 3D rotating Fibonacci knowledge-constellation sphere with WCAG Pause/Play control and `prefers-reduced-motion` support.
  * `SpatialHeroDeck.tsx`: 4-plane spring-interpolated (`requestAnimationFrame` lerp) 3D perspective workspace deck displaying real live Neon DB articles with interactive `3D Deck | Timeline Layer | Signal Layer` Z-axis focus controls.
  * `SpotlightCard.tsx`: Zero-re-render cursor-tracked specular surface & border lighting wrapper.
* **Cohesive Surface Upgrade (`LandingView.tsx`, `ExploreView.tsx`, `ArticleCard.tsx`, `ReaderDrawer.tsx`, `GuestReaderDrawer.tsx`, `LoginForm.tsx`, `BrandMark.tsx`)**:
  * Upgraded landing page with `AmbientConstellation`, `SpatialHeroDeck`, sliding spring-physics vertical pill tabs, and cursor-lit cards; upgraded `/explore`, `/feed` cards, both intelligence drawers, and `/login` to matching Obsidian Glass & reworked 3-voice typography.
  * Logged full Meta Astryx compatibility & visual system tradeoff analysis in `docs/internal/DECISIONS_AND_TRADEOFFS.md` (`DTR-019`).

### 2026-12-12 — Internal Decisions, Analysis & Tradeoffs Ledger (`docs/internal/DECISIONS_AND_TRADEOFFS.md`)
* Added private developer-only `docs/internal/DECISIONS_AND_TRADEOFFS.md` containing 18 detailed, reverse-chronological decision & tradeoff records (`DTR-001` through `DTR-018`) anchored to exact `git log` commit timestamps from `2026-08-21 18:45:34 +0530` through `2026-12-12 08:01:55 +0530` (including the pending Pairwise Relevance Feedback analysis).
* Registered `docs/internal/DECISIONS_AND_TRADEOFFS.md` under the exact same IP-protection boundary and mandatory pre-push maintenance charter as `ALGORITHMS_AND_IP.md`, `DEVLOG.md`, and `ARCHITECTURE.md` across `AGENTS.md`, `CLAUDE.md`, `docs/internal/ARCHITECTURE.md`, `.agents/hooks/pre-push-guard.mjs`, and `.githooks/pre-push`.

### 2026-12-12 — v1.4.2 (License-Aware Hybrid Content Policy & Publisher-Friendly Article Intelligence Drawer)
* **Schema & Shared Policy Module (`packages/db/prisma/schema.prisma`, `packages/db/contentPolicy.ts`, `packages/db/prisma/seed.ts`)**:
  * Added `Source.contentPolicy` (`"open"` | `"excerpt_only"`, indexed) and exported `resolveContentPolicy`, `isOpenContentPolicy`, and `trimAttributedExcerpt` from `@repo/db`.
  * Classified all **116 verified sources** via `db:seed`: **20 `open` sources** (arXiv API, bioRxiv, open-source GitHub Releases/commits, CC-BY PLOS, and US public-domain NASA/NREL) render full abstracts/changelogs in-app; **96 `excerpt_only` publisher blogs & commercial journals** store short attributed excerpts (≤260 chars) + metadata only.
  * Purged **1,454** previously stored full third-party `contentHtml` blobs from `excerpt_only` posts in Neon DB while keeping all titles, excerpts, `termVector`, `reflectionPrompt`, tags, highlights, threads, and timelines intact (~80% DB storage reduction).
* **License-Aware Ingestion & API Enforcement (`packages/ingest/index.ts`, `apps/web/src/lib/ingest.ts`, `/api/sources/submit`, `/api/posts/[id]`, `/api/explore/[id]`)**:
  * Ingestion workers skip Readability HTML extraction and persist `contentHtml: null` for `excerpt_only` sources; API detail routes enforce defense-in-depth by gating `contentHtml` on `contentPolicy === "open"`.
  * `FeedView.tsx` skips hover-prefetching `/api/posts/[id]` for `excerpt_only` cards, eliminating redundant DB reads on hover.
* **Article Intelligence Drawers (`ReaderDrawer.tsx`, `GuestReaderDrawer.tsx`, `LandingView.tsx`)**:
  * Upgraded both drawers to display an editorial **Article Intelligence Brief** with attributed excerpt, prominent *"Read Full Article on [Publisher] ↗"* outbound CTA, quick *"Log a Takeaway"* action, Article Timeline, Insight Threads, and publisher copyright attribution notice — while preserving full in-app reading and text-selection highlighting for `open` research abstracts and release notes.

### 2026-12-11 — v1.4.1 (Tiered Ingestion Schedule & HTTP 304 Conditional Feed Caching)
* **Schema (`packages/db/prisma/schema.prisma`)**: Added `Source.syncTier` (`fast` | `daily` | `standard`, indexed), `etag`, `lastModified`, and `lastSyncedAt`; pushed to Neon DB via `db:push` and backfilled all 116 sources via `db:seed`.
* **Conditional HTTP Caching (`packages/ingest/index.ts`, `apps/web/src/lib/ingest.ts`, `/api/ingest`)**:
  * Added `If-None-Match` (`ETag`) and `If-Modified-Since` conditional headers with HTTP `304 Not Modified` fast-path (skips XML parsing, Readability, and DB writes for unchanged feeds).
  * Added CLI `--tier=fast|daily|standard|all` (`INGEST_TIER` env fallback) and `?tier=` query param on `/api/ingest`, plus graceful Prisma `P2002` duplicate-URL skip.
* **Tiered GitHub Actions Schedule (`.github/workflows/ingest.yml`)**:
  * `0 */2 * * *` (every 2h) runs `--tier=fast` (~16 high-velocity sources: HN, Lobsters, GitHub Releases, LWN, Phoronix, breaking tech feeds).
  * `15 */8 * * *` (3×/day) runs `--tier=all` (all 116 sources with `304` caching), cutting GitHub Actions private-repo usage by ~80% (~285 mins/month, comfortably inside the 2,000-min free tier).

### 2026-12-11 — v1.4.0 (High-Velocity Ingestion Scale + Temporal Article Lineage: Newer Updates & Foundational Predecessors)
* **Ingestion Scale & Velocity Overhaul**:
  * Identified why the corpus felt limited: `MAX_ITEMS_PER_FEED=12`, `DEFAULT_MAX_AGE_DAYS=30`, 2-hour cron cadence, and all 7 `rss.arxiv.org` endpoints returning `0` items on quiet/weekend windows.
  * Replaced all 7 arXiv sources with 24/7 `export.arxiv.org/api/query` feeds and added **16 live-verified high-velocity technical, release & preprint feeds** (*Hacker News Top Tech 100+ pts, vLLM Releases, PyTorch Releases, Hugging Face Transformers Releases, Ollama Releases, LWN.net, Phoronix, bioRxiv Bioengineering/Bioinformatics/Neuroscience, ByteByteGo, Pragmatic Engineer, CNCF, Kubernetes, LLVM, Go Blog*) — bringing CoreFeed to **116 live-verified global sources**.
  * Increased `packages/ingest/index.ts` & `apps/web/src/lib/ingest.ts` to `90-day` freshness window (so foundational predecessors exist in Neon DB), `25/20` items per feed, `12` concurrency, and upgraded `.github/workflows/ingest.yml` to **hourly (`0 * * * *`)**.
* **Temporal Article Lineage (`attention.ts`, `/api/posts/[id]/related`, `/api/explore/[id]/related`, `ReaderDrawer.tsx`, `GuestReaderDrawer.tsx`)**:
  * Added time-invariant `computeLineageSimilarity` (TF-IDF cosine + tag overlap + shared title entities + same-source continuity) and dual-pool topic+bridge candidate retrieval across the full DB history.
  * Upgraded both authenticated & guest Reader Drawers with **Article Timeline & Connected Reading**: **↑ Newer Updates & Follow-Ups** (`+Xd newer`), **↓ Predecessors & Foundational Context** (`Xd earlier`), **⇄ Cross-Domain Bridges**, and an interactive **Reading Trail Back-Button** for seamless jumping along a topic's evolution.

### 2026-12-11 — v1.3.0 (Editorial Brand Redesign, Paper/Obsidian Dual Theme, 5 Flagship Verticals & Zero-Login Live Reading)
* **Brand & Visual Identity Overhaul**:
  * Replaced all `Terminal` (`>_`) icons across `/`, `/explore`, `/feed`, `/login`, `/onboarding`, `/changelog`, PWA icons (`180/192/512px`), and MV3 extension icons (`16/48/128px`) with bespoke geometric `CoreFeedMark` (`apps/web/src/components/BrandMark.tsx`).
  * Built dual-theme `ThemeProvider` + `ThemeToggle` (`apps/web/src/components/ThemeProvider.tsx`) with `darkMode: "class"` in `tailwind.config.ts` and pre-paint init script in `layout.tsx`, offering **Editorial Paper (Light)** (`#FAF9F6`) and **Editorial Obsidian (Dark)** (`#0E1116`) with restrained Scientific Teal (`#0D9488`) & Warm Amber (`#D97706`) accents.
* **Focused Scope Positioning + Niche Journal Support**:
  * Created `apps/web/src/lib/verticals.ts` consolidating public positioning into **5 dense Flagship Verticals** (12–36 real sources per vertical across 100 verified sources) while preserving full 20-domain taxonomy and adding a dedicated *"Bring Any Niche Journal / RSS"* workflow for specialists (Dairy Science, Petrochemical, Civil, Agronomy, lab feeds).
* **Real Live Homepage & Zero-Login `/explore` Reading Room**:
  * Deleted synthetic hero mockup from `apps/web/src/app/LandingView.tsx`; `apps/web/src/app/page.tsx` now fetches real live non-fluff technical articles & per-vertical source counts from Neon DB.
  * Added public read-only endpoints `GET /api/explore` (omitting `contentHtml`) and `GET /api/explore/[id]` (lazy reader HTML), reusable `GuestReaderDrawer.tsx`, and `/explore` (`ExploreView.tsx`) so visitors can read full cleaned articles before ever signing in.
  * Updated `scripts/verify-all.sh` IP scan path to `apps/web/src/app/LandingView.tsx`.

### 2026-12-07 — v1.2.1 (Cross-Disciplinary Technical Parity Across All 20 Domains + 10 Peer-Reviewed Non-Software Journals)
* **Equalized Technical Scoring Across All 20 Domains (`apps/web/src/lib/contentSignal.ts`)**:
  * Raised `research` source tier to `+65` (equal to `engineering` blogs) so hard-science & non-software engineering publications compete on equal footing with software engineering blogs.
  * Expanded `TECHNICAL_PATTERNS` symmetrically across Chemical/Petrochemical, Energy/Nuclear/Grid, Materials/Civil/Mechanical, Aerospace/Robotics, Biotech/Biochemistry/CompBio, Food/Agri/Dairy Science, Quantum, Neuroscience/Cognitive Science, and Mathematics, while keeping business/M&A/retail-sales demotion uniform across all industries.
  * Renamed focus pill in `FeedView.tsx` from `"All Tech"` to `"All Domains"`.
* **10 New Peer-Reviewed Non-Software Feeds (`packages/db/prisma/seed.ts`)**: Live-verified and added *Nature Materials, Nature Chemistry, PLOS Computational Biology, Phys.org Chemistry, Phys.org Physics & Quantum, MIT News Engineering & Energy, IEEE Spectrum Energy & Power, Journal of Dairy Science, Chemical Engineering Journal,* and *Food Chemistry* (bringing CoreFeed to **100 live-verified global sources**).

### 2026-12-07 — v1.2.0 (Tech-First Ranking, Core vs. Learning Focus, Distinct Tabs & 19 New Engineering Blogs)
* **Root Cause Analysis (Feed Quality & Static Tabs)**:
  * High-frequency news/PR/pop-psychology sites (`PsyPost`, `CleanTechnica`, `Ars Technica`, `Quantum Computing Report`, `OilPrice`) published 10–25 blurbs/48h and saturated the `take: 160` newest-first candidate window, starving weekly engineering blogs.
  * `Popular` fell back to `publishedAt DESC` when engagement counts were zero, and `Daily Briefing` simply sliced the top 8 items of `For You`, causing all three tabs to display the same articles.
  * Corporate investment/funding/contract announcements and pop-psych clickbait outranked deep engineering posts solely due to fresher timestamps.
* **Fixes & Upgrades**:
  * Created `apps/web/src/lib/contentSignal.ts` (`evaluateContentSignal`, `classifySourceTier`) to strongly boost engineering/research sources and technical depth while demoting VC funding/PR/pop-culture fluff (keeping them searchable without hijacking engineering feeds).
  * Upgraded `apps/web/src/lib/feed.ts` with 6-day freshness half-life, balanced Core Stack + Skills-to-Learn interleaving, 2-hour rolling unread rotation, strict max-1-per-source cap in top 10, and dedicated `buildDailyBriefing()` + `rankPopularPosts()` functions.
  * Upgraded `/api/feed` and `/feed` SSR to pull a balanced 3-pool candidate set (Core + Learning + Global) in parallel and accept `focus=all|core|learning`.
  * Added **All Tech | Core Stack | Skills to Learn** focus toggle in `FeedView.tsx` and crisp **Core** / **Learning** badges in `ArticleCard.tsx`.
  * Removed `PsyPost` (and purged its existing posts) and added **19 live-verified premier engineering & AI research blogs** (ClickHouse, Tailscale, Fly.io, PlanetScale, Datadog, AWS Architecture, Google Research, BAIR, Simon Willison, Sebastian Raschka, Lilian Weng, Shopify, Grab, High Scalability, Jane Street, MIT News AI, Lobsters Tech, InfoQ Architecture, SemiAnalysis) in `packages/db/prisma/seed.ts`.

### 2026-12-07 — Agentic Workflow, README, AGENTS.md / CLAUDE.md & Pre-Push Hooks
* **README & Agent Charters**: Replaced legacy `README.md` with accurate documentation covering all 20 domains, auth, PWA, extension, and verification commands. Added canonical `AGENTS.md` and `CLAUDE.md` defining monorepo architecture, IP boundaries, ES5/SW/Prisma invariants, and mandatory pre-push checks.
* **Verification Script & Hooks**:
  * Added `scripts/verify-all.sh` (`pnpm run verify`): runs offline Vitest suites (`test:unit`), TypeScript typecheck (`typecheck`), IP leak & `docs/internal` import scans, `sw.js` chunk-caching safety check, and Manifest V3 extension icon validation.
  * Added Antigravity hooks (`.agents/hooks.json`, `.agents/hooks/pre-push-guard.mjs`, `.agents/hooks/stop-check.mjs`) enforcing `docs/internal/DEVLOG.md` updates and `scripts/verify-all.sh` on `git push` and reminding on uncommitted code changes at stop.
  * Added Git hook `.githooks/pre-push` (`pnpm run hooks:install`) so terminal, Claude Code, and IDE pushes all enforce the same gate.

### 2026-12-07 — v1.1.1 (Service Worker Hydration Fix + Production Email/Password & OAuth Auth)
* **Hydration Error Postmortem (`Expected server HTML to contain a matching <div> in <header>`)**:
  * *Root Cause*: `apps/web/public/sw.js` (`v1`) previously cached `/_next/static/*` with stale-while-revalidate. In `next dev`, chunk URLs are unhashed (`/_next/static/chunks/app/feed/page.js`), so the browser hydrated freshly rendered SSR HTML against a stale cached JS bundle.
  * *Fix*: Bumped SW to `corefeed-pwa-v2`, removed `/_next/` interception completely (only `/icons/*` and `/offline` are cached in SW), and updated `PwaRegistrar.tsx` to auto-unregister service workers and purge SW caches on `localhost`/`127.0.0.1`.
* **Authentication & Sign-In Fixes**:
  * Added production-grade **Email & Password** sign-up/sign-in (`User.passwordHash`, salted Node `crypto.scryptSync` + `timingSafeEqual` in `apps/web/src/lib/password.ts`, `POST /api/auth/register`, and `email-password` CredentialsProvider in `apps/web/src/lib/auth.ts`).
  * Enabled `allowDangerousEmailAccountLinking: true` on GitHub & Google OAuth providers, added `Account.refresh_token_expires_in` for GitHub OAuth compatibility, added an explicit `jwt` callback, set `pages.error: "/login"`, and added clear human-readable `?error=` alert banners in `LoginForm.tsx`.

### 2026-12-07 — v1.1.0 (Search & Sync Fixes, Highlights Notebook, Custom Feeds & Chrome New-Tab Extension)
* **Search Bug Postmortem & Fix**:
  * *Root Cause*: `/api/feed` previously matched the raw query string as a single `contains` substring (breaking any 2+ word query like `"ai inference"` unless consecutive), omitted `author` and `tag.slug`, ranked search results by personal interest weights instead of query relevance, and ignored `search` on `Discussions` and `Leaderboard`.
  * *Fix*: Added `apps/web/src/lib/search.ts` (`tokenizeSearchQuery`, `buildPrismaSearchWhere`, `scoreSearchRelevance`). `/api/feed` now executes multi-token `AND` search across `title`, `excerpt`, `author`, `source.name`, `tag.label`, `tag.domain`, and `tag.slug` with automatic `OR` fallback and relevance-ranked sorting. Extended search to `/api/threads` (`Discussions`), `Notebook`, `History`, and `Leaderboard`; wrapped search input in a `<form>` for instant Enter-to-search and added match count banner + 1-click "Search across all 20 domains".
* **Sync Refresh Bug Postmortem & Fix**:
  * *Root Cause*: `POST /api/ingest` enforced a 2-minute cooldown, `FeedView` skipped refetching when `postsCreated === 0` without clearing `feedCacheRef`, and `/api/feed` returned the identical deterministic top 18 posts every time.
  * *Fix*: Lowered cooldown to 25s with `?force=true` bypass on manual click; cleared `feedCacheRef` on every sync; added `sort=smart|latest|shuffle` + `seed=<n>` (unread-first deterministic shuffle) + `hideRead=true` to `/api/feed`. When RSS feeds have 0 brand-new publications since the last check, Sync rotates `shuffleSeed` to surface fresh unread articles from the Neon catalog while reporting checked feeds & total indexed articles.
* **Schema (`packages/db/prisma/schema.prisma`)**: Added `Highlight` and `CustomFeed` models with composite indexes; pushed to Neon via `db:push`.
* **New Endpoints & UI**: Added `/api/highlights`, `/api/highlights/[id]`, `/api/custom-feeds`, `/api/custom-feeds/[id]`; added text-selection highlight saver in `ReaderDrawer.tsx`; added `Notebook` tab, `Pinned Feeds` sidebar section, sort pills (`Smart` | `Latest` | `Shuffle`), and `Hide Read` toggle in `FeedView.tsx`; added `?tab=` and `?q=` URL deep-link support in `apps/web/src/app/feed/page.tsx`.
* **Browser Extension (`apps/extension/`)**: Built Manifest V3 Chrome/Edge/Brave new-tab override extension with exact `16/48/128px` PNG icons, `chrome.storage.sync` Hosted vs. Local `:3000` toggle, instant search, and tab quick-launch tiles.

### 2026-12-06 — v1.0.1 (Performance, Zero-Hang UX & Internal Architecture Docs)
* **PostgreSQL Indexes**: Added 8 composite/sorted indexes across `Post`, `PostTag`, `Tag`, `ReadEvent`, `Save`, `Like`, `Repost`, and `InsightThread` and pushed to Neon DB. Disabled default Prisma stdout query logging (`log: ['error']`, opt-in via `PRISMA_LOG_QUERIES=true`).
* **Payload Reduction (~85%)**: Stripped `contentHtml` from `/api/feed`, `/api/history`, and `/api/posts/[id]/related`; added `GET /api/posts/[id]` (`max-age=300`) with hover-to-prefetch in `ArticleCard` and instant hydration in `ReaderDrawer`.
* **Zero-Waterfall & Zero-Hang UX**: Added SSR initial feed hydration in `apps/web/src/app/feed/page.tsx`, stale-while-revalidate in-memory tab cache (`feedCacheRef`), `AbortController` cancellation on rapid tab/search/filter changes, `IntersectionObserver` infinite scroll (`400px` pre-trigger), keyboard shortcuts (`⌘K`/`/`, `g`, `1–4`, `Esc`), and a mobile PWA bottom navigation bar.
* **Internal Docs**: Added `docs/internal/ARCHITECTURE.md` documenting monorepo layout, DB index strategy, caching architecture, complete API surface map, and `daily.dev` competitive gap roadmap.

### 2026-12-06 — v1.0.0 (Phase 11 + IP / Docs Governance)
* **Schema**: Extended `Tag` (`pillar`, `domain`), `UserTag` (`intent`), `Source` (`region`), `Post` (`termVector`, `reflectionPrompt`), `PostTag` (`weight`, `origin`), `User` (`dailyGoal`, `weekendGrace`), `ReadEvent` (`note`), and added `InsightThread`, `ThreadReply`, `ThreadUpvote`. Pushed to Neon via `db:push`.
* **Live Global Feed Verification**: Ran HTTP/XML audit across 54 new candidate feeds; kept 46 passing feeds and removed dead URLs (`semiengineering.com`, `asml.com/feed`, `spacex.com/feed`, `intel-labs.feed.xml`, `uber.com/en-IN/...`, `stripe.com/blog/engineering/rss`). Total live catalog: **72 verified sources** (70/73 succeeded in live ingest; 281 created, 170 enriched).
* **Build Fix**: Fixed ES5 `MapIterator` spread error in `apps/web/src/lib/attention.ts` using `Array.from(...)` to satisfy `tsconfig.json` without `downlevelIteration`.
* **Security / IP Hygiene**:
  * Gated `CredentialsProvider` (`Dev Sandbox`) in `apps/web/src/lib/auth.ts` so it is disabled in production (`NODE_ENV === "production"`), and converted `/login` to a dynamic Server Component (`LoginForm.tsx`).
  * Removed internal relevance simulator and internal algorithm terminology (`TF-IDF`, `Attention`, XP weights) from public UI (`LandingView.tsx`, `FeedView.tsx`, `ReaderDrawer.tsx`, `onboarding/page.tsx`).
  * Split public release notes (`CHANGELOG.md` + `/changelog`) from private IP/dev docs (`docs/internal/`).

### 2026-12-06 — v0.9.0 (Phase 10 + PWA)
* **PWA**: Added `apps/web/src/app/manifest.ts`, generated PNG icons (`180`, `192`, `512`, `512-maskable`) in `apps/web/public/icons/`, added network-first `public/sw.js` (skipping `/api/*`), `/offline` fallback, and `no-cache` headers for `/sw.js` in `next.config.mjs`.
* **Auth Flow Fix**: Fixed post-login redirect loop where `callbackUrl: "/"` bounced users back to the landing page and skipped `/onboarding`. Updated login callbacks to `/feed` and added server-side `interests === 0` redirect to `/onboarding` in `apps/web/src/app/feed/page.tsx`.
* **Ingest Exit Fix**: Added explicit `process.exit(0)` after `prisma.$disconnect()` in `packages/ingest/index.ts` (HTTP keep-alive sockets previously kept the CLI event loop open after finishing) and switched `postTag.upsert` loops to batched `createMany({ skipDuplicates: true })`.
* **Leaderboard & History Bug Fixes**: Fixed cumulative XP formula in leaderboard (`(level - 1) * level * 50 + xp`), added real Prisma `_count` to `/api/history`, and synced optimistic updates across feed & history views.
* **Typography Fix**: Removed `Arial, Helvetica` override in `apps/web/src/app/globals.css` so Next.js `Inter` applies cleanly everywhere.

### 2026-08-21 to 2026-08-23 — v0.1.0 to v0.5.0 (Phases 1–9)
* **Vercel Prisma Engine Fix**: Added `binaryTargets = ["native", "rhel-openssl-3.0.x"]` in `packages/db/prisma/schema.prisma` and lazy PrismaClient Proxy in `packages/db/index.ts` to resolve Vercel serverless query engine resolution errors.
* **Core Platform**: Scaffolded pnpm monorepo (`apps/web`, `packages/db`, `packages/ingest`), NextAuth (GitHub, Google, dev credentials), Neon PostgreSQL schema, RSS ingestion with Readability, ranked feed, bookmarks with custom folders, comments, likes, reposts, settings page, and landing page.

---

## Operational Maintenance Runbook

### 1. Local Development
```bash
pnpm dev                     # Start Next.js dev server at http://localhost:3000
pnpm build                   # Generate Prisma client + verify production Next.js build
```

### 2. Database & Content Operations
```bash
pnpm --filter @repo/db run db:push      # Push schema.prisma changes to Neon DB
pnpm --filter @repo/db run db:generate  # Regenerate Prisma Client
pnpm --filter @repo/db run db:seed      # Sync 20-domain taxonomy & 72 verified sources
pnpm --filter @repo/ingest start        # Run full live RSS ingestion (30-day window)
```

### 3. Testing
```bash
pnpm exec vitest run apps/web/__tests__/feed.test.ts apps/web/__tests__/classifier.test.ts apps/web/__tests__/auth.test.ts packages/ingest/__tests__/parser.test.ts
pnpm test                    # Full suite (requires network access to Neon for db.test.ts)
```

### 4. Scheduled Ingestion
* **GitHub Actions**: `.github/workflows/ingest.yml` runs every 2 hours (`0 */2 * * *`). Requires `DATABASE_URL` in GitHub Repo Secrets.
* **Vercel Cron**: `vercel.json` triggers `GET /api/ingest` daily (`0 6 * * *`). Set `CRON_SECRET` in Vercel Environment Variables.

### 5. Mandatory Pre-Push & Release Checklist (Every Run)
Before **every** `git commit` & `git push` to the remote repository:
1. Update `docs/internal/DEVLOG.md` with technical details, root causes, and any schema/bug notes from the run.
2. Update `docs/internal/DECISIONS_AND_TRADEOFFS.md` with exact timestamped options, tradeoffs, and rationale whenever architectural, algorithmic, legal, cost, UX, or strategy decisions are analyzed or shipped.
3. Update `docs/internal/ARCHITECTURE.md` if routes, DB models/indexes, caching layers, or packages changed.
4. Update `docs/internal/ALGORITHMS_AND_IP.md` if ranking weights, classifier rules, or XP formulas changed.
5. Add a clean, outcome-focused user entry to `CHANGELOG.md` and `apps/web/src/lib/releases.ts` (strictly zero internal IP or formula details!).
6. Run unit tests + build verification, then commit and push to `main`.
