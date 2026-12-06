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
│       ├── app/                  # Pages (/, /login, /onboarding, /feed, /settings, /changelog, /offline)
│       │   └── api/              # Authenticated REST endpoints + Vercel Cron ingest
│       ├── components/           # Modular UI (feed/*, PwaRegistrar.tsx)
│       └── lib/                  # auth.ts, feed.ts, attention.ts, ingest.ts, releases.ts
├── packages/db/                  # Prisma schema, Neon client Proxy, taxonomy.ts, classifier.ts, seed.ts
├── packages/ingest/              # Full CLI RSS + Readability ingestion worker (GitHub Actions)
├── docs/internal/                # Private IP specs, architecture docs, devlog & runbooks
└── CHANGELOG.md                  # Public semantic-versioned release notes
```

---

## 2. Performance & Zero-Hang Architecture

### 2.1 Database Indexing Strategy (`packages/db/prisma/schema.prisma`)
* `Post`: `@@index([publishedAt(sort: Desc)])` and `@@index([sourceId, publishedAt(sort: Desc)])` — accelerates global newest-first scans and per-channel feeds.
* `PostTag`: `@@index([tagId])` — accelerates topic/domain join filtering.
* `Tag`: `@@index([domain])`, `@@index([pillar])` — accelerates 20-domain filters.
* `ReadEvent`, `Save`, `Like`, `Repost`: `@@index([userId, createdAt(sort: Desc)])` — accelerates history, bookmark ordering, and daily goal counts.
* `InsightThread`: `@@index([postId, createdAt(sort: Desc)])`, `@@index([createdAt(sort: Desc)])` — accelerates per-article reader threads and the global Discussions feed.
* Prisma stdout query logging is disabled by default (`PRISMA_LOG_QUERIES=true` opt-in) to avoid I/O overhead in production.

### 2.2 Payload Trimming & On-Demand Reader Hydration
* List endpoints (`/api/feed`, `/api/history`, `/api/posts/[id]/related`) **never select `Post.contentHtml`**, cutting Neon DB wire transfer and JSON payload size by ~85%.
* Full `contentHtml` is loaded lazily via `GET /api/posts/[id]` (`Cache-Control: private, max-age=300`).
* Hovering or focusing an `ArticleCard` triggers `handlePrefetchPost(postId)`, populating an in-memory map before click so opening `ReaderDrawer` renders immediately (~0ms).

### 2.3 Zero-Waterfall Rendering & Instant Tab Switching
* **SSR Initial Hydration**: `apps/web/src/app/feed/page.tsx` computes and passes the first 18 ranked posts directly from the server, eliminating the initial blank-page fetch waterfall.
* **Stale-While-Revalidate Client Cache**: `feedCacheRef` in `FeedView.tsx` paints previously visited tab/filter states in 0ms while revalidating silently in the background.
* **Request Cancellation**: Every tab/search/filter transition aborts any in-flight `fetch` via `AbortController`, preventing stale out-of-order overwrites and UI hangs.
* **Infinite Scroll**: `IntersectionObserver` (`rootMargin: "400px"`) prefetches the next page seamlessly before the user reaches the bottom.

---

## 3. Complete API Surface Map

| Endpoint | Method | Purpose |
| :--- | :---: | :--- |
| `/api/auth/[...nextauth]` | GET/POST | NextAuth JWT sessions (GitHub, Google; Dev Sandbox disabled in prod) |
| `/api/tags` | GET | Full 20-domain / 51-subtopic taxonomy |
| `/api/onboarding` | POST | Save `coreTags`, `learningTags` (`UserTag.intent`), and `dailyGoal` |
| `/api/feed` | GET | Ranked & filtered feed (`tab`, `domain`, `region`, `sourceId`, `folder`, `search`, `cursor`) |
| `/api/posts/[id]` | GET | On-demand cleaned article `contentHtml` for Reader Drawer |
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
| `/api/ingest` | GET/POST | Vercel Cron (`CRON_SECRET`) & cooldown-guarded manual RSS sync |

---

## 4. Competitive Positioning vs. `daily.dev` (Internal Strategy)

### Where CoreFeed Differentiates & Wins
1. **20-Domain Cross-Disciplinary Scope**: Goes far beyond web/software dev into Semiconductors/VLSI, RecSys, HPC, Energy/Nuclear, Petrochemicals, Food/Dairy Tech, Biotech, CompBio, Quantum, Neuroscience, Psychology, and Mathematics.
2. **Global Non-US Sources + User RSS Submission**: Built-in Indian, Asian, and European innovation feeds plus live-validated custom RSS ingestion.
3. **Anti-Doomscroll Career Resilience Model**: Two-intent ranking (*Core Industry* vs. *Want to Learn Next*), finite *Daily Briefing*, Connected Reading continuation paths, and *Active Learning Insight Threads* that reward synthesis over passive scrolling.
4. **In-App Reader Drawer**: Clean reading + reflection + discussion without leaving the app.

### Gaps to Close in Future Phases (SaaS Roadmap)
1. **Browser New-Tab Extension (Chrome/Firefox)**: `daily.dev`'s #1 retention loop is replacing the browser new-tab page.
2. **Reading-Time / Dwell Telemetry & Highlights**: Highlighting passages inside the Reader Drawer and auto-saving quotes to personal notes.
3. **Team / Org Squads & Shared Curated Feeds (B2B SaaS Monetization)**: Paid team workspaces where engineering orgs share internal reading lists, discussions, and learning tracks.
4. **Full-Text Search Index (PostgreSQL `tsvector` / GIN)**: Replace `ILIKE` substring search with PostgreSQL full-text search as post count scales past 50,000+ rows.
5. **Email Digest Delivery (Resend / Postmark)**: Wire `User.weeklyDigest` and `emailAlerts` to actual scheduled email digests.
