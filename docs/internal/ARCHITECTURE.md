# CoreFeed — Internal System Architecture & Performance Reference

> **CONFIDENTIAL — DEVELOPER ONLY**
> Keep this document accurate whenever routes, database indexes, caching layers, or package boundaries change. Never import `docs/internal/` into `apps/web`.

---

## 1. Monorepo Architecture

```text
CoreFeed/
├── apps/web/                     # Next.js 14 App Router SaaS application
│   ├── public/                   # PWA service worker (sw.js) & PNG icons
│   └── src/
│       ├── app/                  # Pages (/, /explore, /login, /onboarding, /feed, /settings, /changelog, /offline)
│       │   └── api/              # Authenticated & public (/api/explore) REST endpoints + Vercel Cron ingest
│       ├── components/           # BrandMark.tsx, ThemeProvider.tsx, GuestReaderDrawer.tsx, motion/* (AmbientConstellation, SpatialHeroDeck, SpotlightCard), feed/*, PwaRegistrar.tsx
│       └── lib/                  # auth.ts, password.ts, contentSignal.ts, verticals.ts, feed.ts, attention.ts, search.ts, ingest.ts, releases.ts
├── apps/extension/               # Manifest V3 Chrome/Edge/Brave New-Tab launcher extension
├── packages/db/                  # Prisma schema, Neon client Proxy, taxonomy.ts, classifier.ts, contentPolicy.ts, seed.ts
├── packages/ingest/              # Full CLI RSS + Readability ingestion worker (GitHub Actions)
├── scripts/                      # Automated verify-all.sh (tests + typecheck + IP/SW hygiene)
├── .agents/                      # Antigravity lifecycle hooks (pre-push & stop doc guards)
├── .githooks/                    # Git pre-push enforcement hook (pnpm run hooks:install)
├── docs/internal/                # Private IP specs (SYSTEM_DESIGN.md, system-design-interactive.html, ALGORITHMS_AND_IP.md, ARCHITECTURE.md, DEVLOG.md, DECISIONS_AND_TRADEOFFS.md)
├── AGENTS.md / CLAUDE.md         # Canonical AI-agent rules & mandatory pre-push workflow
└── CHANGELOG.md                  # Public semantic-versioned release notes
```

---

## 2. Performance & Zero-Hang Architecture

### 2.1 Database Indexing Strategy (`packages/db/prisma/schema.prisma`)
* `Source`: `@@index([syncTier])` and `@@index([contentPolicy])` — accelerates tiered ingestion queries (`fast`, `daily`, `standard`), tracks `etag`/`lastModified`/`lastSyncedAt` for HTTP `304` feed caching, and enforces license-aware hybrid storage (`open` vs. `excerpt_only`).
* `Post`: `@@index([publishedAt(sort: Desc)])` and `@@index([sourceId, publishedAt(sort: Desc)])` — accelerates global newest-first scans and per-channel feeds.
* `PostTag`: `@@index([tagId])` — accelerates topic/domain join filtering.
* `Tag`: `@@index([domain])`, `@@index([pillar])` — accelerates 20-domain filters.
* `ReadEvent`, `Save`, `Like`, `Repost`: `@@index([userId, createdAt(sort: Desc)])` — accelerates history, bookmark ordering, and daily goal counts.
* `InsightThread`: `@@index([postId, createdAt(sort: Desc)])`, `@@index([createdAt(sort: Desc)])` — accelerates per-article reader threads and the global Discussions feed.
* `Highlight`: `@@index([userId, createdAt(sort: Desc)])`, `@@index([postId])` — accelerates Engineering Notebook listing and per-article reader highlights.
* `CustomFeed`: `@@index([userId, createdAt(sort: Desc)])` — accelerates pinned custom feed sidebar hydration.
* Prisma stdout query logging is disabled by default (`PRISMA_LOG_QUERIES=true` opt-in) to avoid I/O overhead in production.

### 2.2 Payload Trimming, License-Aware Storage & On-Demand Hydration
* List endpoints (`/api/feed`, `/api/history`, `/api/explore`, `/api/posts/[id]/related`) **never select `Post.contentHtml`**, cutting Neon DB wire transfer and JSON payload size by ~85%.
* **License-Aware Hybrid Storage (`packages/db/contentPolicy.ts`)**: Only explicitly open-access, public-domain, or open-source release feeds (`contentPolicy: "open"` — arXiv, bioRxiv, GitHub Releases, PLOS CC-BY, NASA/NREL) persist cleaned `contentHtml`. All copyrighted publisher blogs (`contentPolicy: "excerpt_only"`) persist attributed ≤260-char excerpts + metadata only (`contentHtml: null`).
* `GET /api/posts/[id]` and `GET /api/explore/[id]` enforce `contentPolicy === "open"` before returning `contentHtml`.
* `FeedView.tsx` triggers hover-prefetch (`handlePrefetchPost`) exclusively for `open` sources, eliminating unnecessary detail fetches for `excerpt_only` cards.

### 2.3 Zero-Waterfall Rendering & Instant Tab Switching
* **SSR Initial Hydration**: `apps/web/src/app/feed/page.tsx` computes and passes the first 18 ranked posts directly from the server, eliminating the initial blank-page fetch waterfall.
* **Stale-While-Revalidate Client Cache**: `feedCacheRef` in `FeedView.tsx` paints previously visited tab/filter states in 0ms while revalidating silently in the background.
* **Request Cancellation**: Every tab/search/filter transition aborts any in-flight `fetch` via `AbortController`, preventing stale out-of-order overwrites and UI hangs.
* **Infinite Scroll**: `IntersectionObserver` (`rootMargin: "400px"`) prefetches the next page seamlessly before the user reaches the bottom.

---

## 3. Complete API Surface Map

| Endpoint | Method | Purpose |
| :--- | :---: | :--- |
| `/api/auth/[...nextauth]` | GET/POST | NextAuth JWT sessions (Email & Password, GitHub, Google; Dev Sandbox disabled in prod) |
| `/api/auth/register` | POST | Salted `scrypt` email + password account registration (or OAuth password linking) |
| `/api/tags` | GET | Full 20-domain / 51-subtopic taxonomy |
| `/api/onboarding` | POST | Save `coreTags`, `learningTags` (`UserTag.intent`), and `dailyGoal` |
| `/api/explore` | GET | Public read-only live technical feed (`vertical`, `region`, `search`, `cursor`, omits `contentHtml`) |
| `/api/explore/[id]` | GET | Public lazy-loaded detail (returns `contentHtml` strictly for `open` sources) |
| `/api/explore/[id]/related` | GET | Public Temporal Lineage (Newer Updates, Foundational Predecessors, Cross-Domain Bridges) |
| `/api/feed` | GET | Ranked & filtered feed (`tab`, `focus`, `domain`, `region`, `sourceId`, `folder`, `search`, `sort`, `seed`, `hideRead`, `cursor`) |
| `/api/highlights` | GET/POST | List/search Engineering Notebook highlights or save passage quote + note (`+10–15 XP`) |
| `/api/highlights/[id]` | DELETE | Remove a saved highlight |
| `/api/custom-feeds` | GET/POST | List or pin custom domain/region/search feeds to the sidebar |
| `/api/custom-feeds/[id]` | DELETE | Unpin a custom feed |
| `/api/posts/[id]` | GET | On-demand article detail (returns `contentHtml` strictly for `open` sources) |
| `/api/posts/[id]/related` | GET | TF-IDF scaled attention Continuations + Cross-Domain Bridges |
| `/api/posts/[id]/read` | POST | Log read event, award passive XP (`+5`), update Weekend-Grace streak |
| `/api/posts/[id]/like` | POST | Toggle post like |
| `/api/posts/[id]/repost` | POST | Toggle post repost |
| `/api/posts/[id]/save` | POST | Toggle bookmark with custom folder `label` |
| `/api/posts/[id]/comments` | GET/POST | Legacy article comments |
| `/api/threads` | GET/POST | Fetch or publish structured `InsightThread` (`analysis`/`application`/`question`/`debate`) |
| `/api/threads/[id]/replies` | POST | Answer/reply to an Insight Thread (`+15` to `+25 XP`) |
| `/api/threads/[id]/upvote` | POST | Toggle thread upvote (`+15 XP` to author) |
| `/api/sources` | GET | Global channel directory with `region` and follow status |
| `/api/sources/[id]/follow` | POST | Toggle channel subscription |
| `/api/sources/suggestions` | GET | Tag-overlap channel recommendations |
| `/api/sources/submit` | POST | Live-validated SSRF-safe RSS/Atom submission + instant ingest |
| `/api/history` | GET | User's read history |
| `/api/leaderboard` | GET | Top 20 users by Level + XP |
| `/api/user/mastery` | GET | Per-domain Mastery aggregation across all 20 domains + daily goal stats |
| `/api/user/settings` | GET/POST | Profile, theme, layout density, alerts, and followed tags |
| `/api/ingest` | GET/POST | Vercel Cron (`CRON_SECRET`) & manual RSS sync supporting `?tier=fast\|daily\|standard\|all` and HTTP `304` ETag caching |

---

## 4. Competitive Positioning vs. `daily.dev` (Internal Strategy)

### Where CoreFeed Differentiates & Wins
1. **20-Domain Cross-Disciplinary Scope**: Goes far beyond web/software dev into Semiconductors/VLSI, RecSys, HPC, Energy/Nuclear, Petrochemicals, Food/Dairy Tech, Biotech, CompBio, Quantum, Neuroscience, Psychology, and Mathematics.
2. **Global Non-US Sources + User RSS Submission**: Built-in Indian, Asian, and European innovation feeds plus live-validated custom RSS ingestion.
3. **Anti-Doomscroll Career Resilience Model**: Two-intent ranking (*Core Industry* vs. *Want to Learn Next*), finite *Daily Briefing*, Connected Reading continuation paths, and *Active Learning Insight Threads* that reward synthesis over passive scrolling.
4. **In-App Reader Drawer**: Clean reading + reflection + discussion without leaving the app.

### Shipped Differentiators & Next SaaS Roadmap Phases
1. **Browser New-Tab Extension (`apps/extension`) — SHIPPED (v1.1.0)**: Manifest V3 new-tab override supporting hosted Vercel & local dev targets, instant search (`/feed?q=...`), and tab deep links (`/feed?tab=...`).
2. **In-Reader Highlights & Engineering Notebook (`Highlight`) — SHIPPED (v1.1.0)**: Text-selection capture inside `ReaderDrawer`, searchable `Notebook` tab, and XP incentives.
3. **Pinned Custom Feeds (`CustomFeed`) — SHIPPED (v1.1.0)**: Multi-filter saved sidebar feeds (`domain + region + search`).
4. **Team / Org Squads & Shared Curated Feeds (Next — B2B SaaS Monetization)**: Paid team workspaces where engineering orgs share internal reading lists, discussions, and learning tracks.
5. **Full-Text Search Index (PostgreSQL `tsvector` / GIN)**: Upgrade multi-token Prisma `AND`/`OR` search (`apps/web/src/lib/search.ts`) to PostgreSQL GIN `tsvector` if post volume exceeds 50,000+ rows.
6. **Email Digest Delivery (Resend / Postmark)**: Wire `User.weeklyDigest` and `emailAlerts` to actual scheduled email digests.
