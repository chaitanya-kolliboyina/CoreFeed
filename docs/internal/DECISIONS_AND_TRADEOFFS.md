# CoreFeed — Internal Decisions, Analysis & Tradeoffs Log

> **CONFIDENTIAL — DEVELOPER / FOUNDER ONLY**
> This ledger has the **same private IP & governance properties** as `docs/internal/ALGORITHMS_AND_IP.md`, `docs/internal/DEVLOG.md`, and `docs/internal/ARCHITECTURE.md`:
> - **NEVER** import any file from `docs/internal/` into `apps/web/`.
> - **NEVER** expose internal decision analysis, algorithm tradeoffs, monetization strategy, or competitive IP in public UI copy, `README.md`, `CHANGELOG.md`, or `apps/web/src/lib/releases.ts`.
> - **ALWAYS** append a new timestamped entry whenever a meaningful architectural, algorithmic, UX, legal, cost, or product-strategy tradeoff is analyzed or decided (both **before** implementation as `UNDER REVIEW` and **after** shipping as `SHIPPED` with commit hash and exact timestamp).
> - Keep this repository **Private**.

---

## Standard Entry Template (For All Future Decisions)

```markdown
## [DTR-XXX] — YYYY-MM-DD HH:MM:SS +0530 — <Short Decision Title>
- **Status:** `UNDER REVIEW` | `SHIPPED` | `PARTIALLY SUPERSEDED` | `SUPERSEDED BY DTR-YYY`
- **Release / Commits:** `vX.Y.Z` (`<short-sha>`) | `Pre-implementation`
- **Category:** Architecture | Algorithm & Ranking | Product & UX | Legal & Compliance | Cost & Infra | Security | Monetization

### Context & Problem
<Why this decision came up, concrete symptoms, or strategic trigger.>

### Options Analyzed & Tradeoffs
| Option | Summary | Pros | Cons / Risks |
| :--- | :--- | :--- | :--- |
| **Option 1** | ... | ... | ... |
| **Option 2** | ... | ... | ... |

### Decision & Rationale
<What was chosen (or currently recommended) and why.>

### Consequences, Mitigations & Revisit Triggers
- **Accepted Tradeoffs:** ...
- **Mitigations:** ...
- **When to Revisit:** <Measurable threshold or milestone that would justify changing course.>
```

---

## Chronological Decision & Tradeoff Ledger (Newest First)

---

## [DTR-019] — 2026-12-12 10:02:00 +0530 — Linear/Vercel Obsidian Glass Redesign, Reworked 3-Voice Typography & Meta Astryx Compatibility Tradeoff
- **Status:** `SHIPPED`
- **Release / Commits:** `v1.5.0`
- **Category:** Product & UX · Architecture · Performance

### Context & Problem
The founder wanted a fluid, responsive, non-AI-generated UI/UX overhaul with 3D motion, reworked fonts/type scale, and asked to evaluate Meta's open-source **Astryx** (`@astryxdesign/core`) design system.
Live npm inspection revealed a critical dependency constraint: `@astryxdesign/core@0.7.23` strictly requires `react >= 19.0.0`, `react-dom >= 19.0.0`, and `@stylexjs/stylex@^0.19.0`. CoreFeed runs `next@14.2.35`, `react@^18`, and `next-auth@4.24.15` (NextAuth v4 is incompatible with React 19). Additionally, initial static editorial mockups felt too plain/low-energy compared to top big-tech web products (Linear, Vercel, Stripe, Apple).

### Options Analyzed & Tradeoffs
| Option | Summary | Pros | Cons / Risks |
| :--- | :--- | :--- | :--- |
| **1. Official Meta `@astryxdesign/core` + Full Framework Migration** | Upgrade Next 14 → 15, React 18 → 19, NextAuth v4 → Auth.js v5 (~20–25 files), then install `@astryxdesign/core` + `@stylexjs/stylex`. | Official Meta Astryx components + React 19 long-term foundation. | High auth/routing migration risk on an early `v0.7.x` package; neutral enterprise tool aesthetic still requires full custom skinning on top. |
| **2. Astryx-Inspired Semantic Token Architecture + Linear/Vercel Obsidian Glass + 3-Voice Typography + 60fps Compositor 3D on Next.js 14** *(Chosen)* | Adopt Astryx's semantic CSS token & concentric geometry architecture natively in `globals.css`; rework typography to `Space Grotesk` (Display) + `Plus Jakarta Sans` (UI/Body) + `JetBrains Mono` (Metadata/Telemetry) via `next/font/google`; ship zero-WebGL 60fps `<canvas>` 3D Fibonacci constellation (`AmbientConstellation`), spring-lerp 4-plane 3D deck (`SpatialHeroDeck`), CSS `linear()` sliding spring pill tabs, and cursor-tracked specular lighting (`SpotlightCard`). | **Zero auth/build regression risk**; **0 KB WebGL bloat** (vs. 500 KB+ Three.js); 60fps GPU-composited motion with WCAG Pause/Play & `prefers-reduced-motion` support; unmistakable big-tech obsidian glass craft + daylight Studio Light toggle. | Defers official `@astryxdesign/core` npm adoption until a planned Next 15 / Auth.js v5 milestone. |
| **3. Heavy WebGL (`Three.js` / React Three Fiber)** | Render 3D WebGL scene in hero. | Flashy 3D shaders. | 500 KB+ bundle bloat, hurts LCP/Core Web Vitals, drains laptop/mobile battery on a daily reading tool. |

### Decision & Rationale
Interactive visual prototyping (`corefeed_design_studio_v2.html`) confirmed **Linear / Vercel Obsidian Glass** as the winning visual language, with reworked fonts (`Space Grotesk` + `Plus Jakarta Sans` + `JetBrains Mono`) and fluid `clamp()` scale replacing generic `Inter` and muted stone surfaces. Defaulted fresh visits to Obsidian Glass (Dark) while preserving the 1-click **Obsidian | Studio** light toggle.

### Consequences, Mitigations & Revisit Triggers
- **Accepted Tradeoffs:** Custom semantic CSS tokens + lightweight motion components instead of `@astryxdesign/core` npm package for now.
- **Mitigations:** Kept token naming clean and layered in `globals.css` (`--cf-*`) so any future migration to Next 15 + React 19 + `@astryxdesign/core` maps 1:1 into `defineTheme()`.
- **When to Revisit:** Re-evaluate adopting `@astryxdesign/core` once it reaches `v1.0+` and CoreFeed schedules a dedicated Next.js 15 + Auth.js v5 upgrade sprint.

---

## [DTR-018] — 2026-12-12 08:01:55 +0530 — Pairwise Relevance Feedback Loop for Article Timeline
- **Status:** `UNDER REVIEW` (Awaiting founder selection before implementation)
- **Release / Commits:** `Pre-implementation` (Analysis requested at `2026-12-12 08:01:55 +0530`)
- **Category:** Algorithm & Ranking · Product & UX · Data Quality

### Context & Problem
With Temporal Article Lineage (`Newer Updates & Follow-Ups`, `Predecessors & Foundational Context`, and `Cross-Domain Bridges`) live across 116 sources, heuristic similarity (`TF-IDF cosine + tag overlap + title entity overlap`) can still produce occasional false-positive links (e.g., superficial shared keywords or loose cross-domain bridges). We need a user feedback mechanism to audit and correct link relevance without poisoning the algorithm.

### Critical Failure Modes Identified (Why Naive Upvote/Downvote Fails)
1. **Article Quality vs. Directed-Edge Relevance:** A plain like/dislike looks like *"Do I like this article?"* rather than *"Does Article B belong linked to Article A?"*. Storing votes on `targetPostId` globally penalizes high-quality articles that were simply mislinked. Votes **must** be keyed to the directed tuple `(userId, anchorPostId, targetPostId, relationType)`.
2. **XP-Farming Corruption:** Awarding XP for relevance votes incentivizes blind clicking and destroys ground-truth precision labels. Relevance voting must carry **0 XP**.
3. **Cold-Start Pair Sparsity:** Any single `(A → B)` pair receives few votes. Without snapshotting the exact algorithm feature vector (`semanticSim`, `tagOverlap`, `entityOverlap`, `sameSource`, `deltaDays`, `anchorDomain`, `targetDomain`, `algoVersion`) at vote time, feedback only patches isolated pairs instead of teaching us how to recalibrate weights or stopwords globally.
4. **Accidental Navigation:** Timeline items are currently clickable buttons; vote controls must live outside or stop event propagation so voting never jumps away from the anchor article.

### Options Analyzed & Tradeoffs

#### A. UI Signal Capture
| Option | Summary | Pros | Cons / Risks |
| :--- | :--- | :--- | :--- |
| **A1. Binary Pairwise Toggle** | Compact `Relevant` / `Not relevant` buttons on each timeline item. | Lowest friction → highest volume; clearly distinct from article `Like`. | Doesn't explain *why* a link failed. |
| **A2. Binary + Optional 1-Click Reason Chips** *(Recommended)* | Clicking `Not relevant` immediately logs vote and reveals 3 optional chips: `Unrelated topic`, `Loose keyword match`, `Wrong timeline slot`. | Zero forced friction (1 click still works), while capturing exact failure taxonomy to debug stopwords vs. tags vs. chronology. | Slightly more inline UI state on dismissal. |
| **A3. 3-Level Scale** | `Spot on` / `Somewhat` / `Irrelevant`. | Richer offline NDCG grading. | Visual clutter on compact drawer cards; lower click-through rate. |
| **Bonus: Post-Jump Reading Trail Prompt** | After jumping from Anchor A → Target B, show quiet prompt in the Reading Trail bar: *"Relevant follow-up from A? Yes / No"*. | Highest label accuracy because the user actually read Target B, not just its title. | Secondary interaction; pairs best on top of A1/A2. |

#### B. Live Ranking Effect
| Option | Summary | Pros | Cons / Risks |
| :--- | :--- | :--- | :--- |
| **B1. Instant Local Mute + Damped Global Rerank** | Voter sees bad link hidden immediately (with Undo); globally damped via Bayesian consensus (needs ≥2–3 net negative votes to suppress for everyone). | Responsive UX + safe against single-user misclicks or griefing. | Slower global cleanup during early single-user testing. |
| **B2. Shadow Logging Only** | Hides locally for voter; zero automated global rerank; manual offline tuning only. | Zero feedback-loop risk. | Community votes don't crowd-curate links automatically. |
| **B3. Hybrid (B1 + `ADMIN_EMAIL` Founder Weight)** *(Recommended)* | Same as B1, plus optional founder account (`ADMIN_EMAIL` env var) carries immediate suppression weight during early beta curation. | Immediate quality curation by founder now + safe crowd consensus at scale later. | Requires tagging admin vs. standard votes cleanly in audit queries. |

#### C. Diagnostics & Algorithm Review (IP-Safe)
| Option | Summary | Pros | Cons / Risks |
| :--- | :--- | :--- | :--- |
| **D1. Private CLI Audit (`pnpm run audit:relevance`)** *(Recommended first)* | Local developer script printing precision per track, worst domain pairs, false-positive shared terms, and threshold suggestions from Neon DB. | Zero public attack surface; 100% compliant with IP boundary; fast to iterate. | Terminal-only (no browser UI). |
| **D2. Private Admin Web Panel (`/admin/relevance`)** | Gated strictly by `ADMIN_EMAIL` session check. | Visual side-by-side pair inspection in browser. | Extra authenticated route surface to maintain. |

### Decision & Rationale
Pending founder decision on exact combination (`A1/A2/A3`, `B1/B2/B3`, Updates+Bridges only vs. all 3 tracks including Predecessors, `D1` vs. `D2`).

### Consequences, Mitigations & Revisit Triggers
- **When to Revisit:** After collecting ≥100 labeled edges, use `audit:relevance` precision metrics to recalibrate `computeLineageSimilarity` thresholds and stopword lists in `apps/web/src/lib/attention.ts`.

---

## [DTR-017] — 2026-12-12 07:54:55 +0530 — License-Aware Hybrid Content Policy & Commercial Monetization Strategy
- **Status:** `SHIPPED`
- **Release / Commits:** `v1.4.2` (`0968297`)
- **Category:** Legal & Compliance · Cost & Infra · Product & UX · Monetization

### Context & Problem
Previously, CoreFeed extracted and persisted full third-party article HTML (`Post.contentHtml`) via Mozilla Readability and rendered it inside `ReaderDrawer.tsx` and `GuestReaderDrawer.tsx`. Before commercial SaaS launch, two major risks surfaced:
1. **Copyright / Publisher Trust Risk:** Republishing full third-party engineering blog posts and commercial journalism inside a paid/monetized SaaS diverts publisher traffic and carries real copyright/DMCA liability (blocking Stripe/App Store trust and B2B publisher partnerships).
2. **Database Storage Economics:** Full `contentHtml` consumed **~80–85% of Neon PostgreSQL storage**, threatening to exhaust the 0.5 GB free tier at ~5,000–8,000 posts instead of holding 50,000+ indexed posts.

At the same time, the founder evaluated how `daily.dev`, Feedly Pro, and Readwise Reader monetize, and whether removing full blog HTML hurts subscription conversion.

### Options Analyzed & Tradeoffs
| Option | Summary | Pros | Cons / Risks |
| :--- | :--- | :--- | :--- |
| **Option A. Strict Excerpt + Link-Out Everywhere** (`daily.dev` / Feedly model) | Never store or render third-party `contentHtml`; every card opens an Intelligence Brief + outbound link. | Lowest legal risk; ~85% DB reduction; publishers view CoreFeed as a traffic partner. | Mildly annoying to click out just to read a 10-line arXiv abstract or GitHub release changelog. |
| **Option B. License-Aware Hybrid** *(Chosen)* | Classify every `Source` via `contentPolicy`: `"open"` (arXiv API, bioRxiv, GitHub Releases/commits, CC-BY PLOS, US public-domain NASA/NREL) renders cleanly in-app; `"excerpt_only"` (all copyrighted company blogs & commercial publications) stores ≤260-char attributed excerpts + metadata only and opens an **Article Intelligence Brief** with prominent *"Read Full Article on [Publisher] ↗"* CTA. | Identical legal safety & B2B publisher trust as Option A; ~80% DB storage savings; superior UX for research abstracts & release notes; zero wasted hover-prefetch DB queries for `excerpt_only` cards. | Minor branching in ingestion workers, API routes, and drawers (`contentPolicy`). |
| **Option C. Public Excerpt + Private Per-User Full Reader** | Shared catalog uses A/B, while private user-submitted RSS feeds optionally render in-app (NetNewsWire/Inoreader model). | Power-user RSS reader feel for personal feeds. | High engineering complexity separating per-user private storage from shared catalog; blurs product positioning. |

### Monetization & Competitive Analysis Captured (`2026-12-11 23:56 +0530` – `2026-12-12 08:00 +0530`)
- **`daily.dev` Business Model:** 100% free B2C feed (uses Option A link-out); primary revenue is **B2B native developer marketing** (in-feed sponsored cards, company pages, Startup plans), supplemented by **`daily.dev Plus`** (~\$7.50–\$10/mo for ad-free, filters, AI tooling). *Tradeoff:* B2B ads require 50k–100k+ MAU before generating meaningful revenue.
- **Feedly Pro / Enterprise:** B2C Pro (\$6–\$12/mo) for filters/AI; primary high-margin revenue is **B2B Team/Enterprise Market & Threat Intelligence** (\$1,000s/yr).
- **Readwise Reader:** \$10–\$13/mo B2C subscription driven by **workflow lock-in** (highlights synced to Obsidian/Notion + spaced repetition), not raw RSS discovery.
- **CoreFeed Positioning & Monetization Fit:** Users will **not** pay \$10/mo for raw RSS links, but *will* pay for CoreFeed's **intelligence & workflow layer**:
  1. **Consumer Pro (~\$7–\$9/mo):** Unlimited custom feeds, full Temporal Article Timelines, Engineering Notebook + future **1-click Markdown/Obsidian/Notion export**, ad-free experience.
  2. **Team / R&D Plans (~\$15–\$25/seat/mo):** Shared domain trackers, private team Insight Threads, automated weekly technical briefings.
  3. **Niche B2B Sponsorships (at 10k–25k+ active specialists):** Higher CPMs in AI Infra, Silicon/VLSI, Energy, and Biotech than generic web-dev ads — unlocked cleanly because Option B makes CoreFeed a traffic partner to publishers.

### Decision & Rationale
Implemented **Option B (License-Aware Hybrid)** across `packages/db/contentPolicy.ts`, `schema.prisma`, `seed.ts`, `packages/ingest/index.ts`, `apps/web/src/lib/ingest.ts`, `/api/sources/submit`, `/api/posts/[id]`, `/api/explore/[id]`, `ReaderDrawer.tsx`, `GuestReaderDrawer.tsx`, and `FeedView.tsx`.
- Immediately classified **20 `open`** + **96 `excerpt_only`** sources and purged **`1,454`** stored full third-party blog HTML blobs from Neon DB while retaining 100% of metadata, excerpts, timelines, tags, highlights, and Insight Threads.

### Consequences, Mitigations & Revisit Triggers
- **Accepted Tradeoffs:** Users read full company blog prose in a new tab on the publisher's domain and paste quotes/takeaways into CoreFeed's drawer.
- **Mitigations:** Upgraded the drawer's Highlight tool to *"Add Takeaway / Log a Takeaway"* so logging insights after reading on the publisher's site takes 1 click; added explicit publisher copyright notices.
- **When to Revisit:** If users strongly request highlighting directly on external publisher pages, build a **browser extension highlight-clipper** (sending selected quotes directly into CoreFeed's `/api/highlights`) rather than ever scraping/rehosting publisher HTML.

---

## [DTR-016] — 2026-12-11 23:39:27 +0530 — Tiered Ingestion Schedule & HTTP 304 Conditional Caching
- **Status:** `SHIPPED`
- **Release / Commits:** `v1.4.1` (`dff6ecc`)
- **Category:** Cost & Infra · Performance

### Context & Problem
Upgrading `.github/workflows/ingest.yml` to run hourly (`0 * * * *`) across all 116 sources in `v1.4.0` improved freshness but risked burning through GitHub's **2,000 free Linux minutes/month** quota on private repositories (~720 runs/mo × ~2 min ≈ 1,440+ mins/mo, leaving minimal headroom as the source catalog grows) and repeatedly re-downloading unchanged XML feeds.

### Options Analyzed & Tradeoffs
| Option | Summary | Estimated Monthly Usage | Pros | Cons / Risks |
| :--- | :--- | :--- | :--- | :--- |
| **1. Uniform Hourly Full Ingest** | Poll all 116 sources every hour unconditionally. | ~1,440–1,800 GitHub mins/mo | Simplest cron config. | Wastes ~80% of compute on slow weekly engineering blogs; hits private-repo free-tier limit as sources scale past 150. |
| **2. Dedicated VPS / Worker (Fly.io / Railway)** | Always-on Node cron worker. | \$5–\$10/mo fixed | Sub-minute scheduling control. | Unnecessary operational & billing overhead at pre-launch stage. |
| **3. Tiered Schedule (`fast`/`daily`/`standard`) + HTTP `304` ETag Caching** *(Chosen)* | `fast` (~16 high-velocity feeds) every 2h (`0 */2 * * *`); `all` (116 feeds) 3×/day (`15 */8 * * *`), sending `If-None-Match` + `If-Modified-Since` and short-circuiting on `304 Not Modified`. | **~285 GitHub mins/mo** (**\$0/mo** inside 2,000 free mins) | **~80% compute reduction**; respectful to publisher bandwidth; verified live (`7/16` fast feeds returned `304` on immediate re-run). | Slightly higher latency (up to 8h) for slow weekly company blogs — negligible because weekly blogs publish infrequently anyway. |

### Infrastructure Cost Roadmap Logged (`2026-12-11 23:30 +0530`)
- **Stage 0 (MVP / Pre-Launch):** **\$0/mo** (GitHub Actions free 2,000 mins, Neon Free 0.5 GB, Vercel Hobby).
- **Stage 1 (Commercial SaaS Launch):** **~\$36–\$45/mo** (Vercel Pro \$20/mo required for commercial use + Neon Launch \$15–\$19/mo + custom domain).
- **Stage 2 (Scale — 500+ feeds / 50k+ MAU):** Move ingestion worker to a cheap dedicated worker (\$5–\$10/mo) and add PostgreSQL `tsvector` GIN search index.

### Decision & Rationale
Shipped Option 3 (`Source.syncTier`, `etag`, `lastModified`, `lastSyncedAt`, `--tier=` CLI flag, `?tier=` API param, and `P2002` duplicate-URL race guard).

### Consequences, Mitigations & Revisit Triggers
- **When to Revisit:** When total active sources exceed ~350 or commercial SLA requires <30-minute breaking release ingestion, move CLI ingestion from GitHub Actions to a dedicated lightweight container worker.

---

## [DTR-015] — 2026-12-11 22:41:14 +0530 — High-Velocity Catalog Scale (116 Sources) & Temporal Article Lineage
- **Status:** `SHIPPED`
- **Release / Commits:** `v1.4.0` (`d51f19f`)
- **Category:** Algorithm & Ranking · Data Ingestion · Product & UX

### Context & Problem
Practitioners in fast-moving fields (AI inference, silicon, distributed systems, biotech) reported that the corpus felt too small/static for daily industry tracking, and that finishing an article lacked a way to see **what happened next** (newer follow-ups/updates) or **what came earlier** (foundational predecessors).
Investigation uncovered four bottlenecks:
1. All 7 `rss.arxiv.org` endpoints returned `0` items on quiet/weekend windows.
2. `DEFAULT_MAX_AGE_DAYS = 30` and `MAX_ITEMS_PER_FEED = 12` discarded foundational context before it could ever link to newer posts.
3. `computeArticleAttention` included exponential freshness decay, systematically burying older foundational predecessors.
4. Initial `/api/posts/[id]/related` only scanned the 120 newest posts globally, missing older same-topic predecessors completely.

### Options Analyzed & Tradeoffs
| Option | Summary | Pros | Cons / Risks |
| :--- | :--- | :--- | :--- |
| **1. External Vector DB + LLM Embeddings** (pgvector / OpenAI embeddings) | Embed every article via API and run ANN nearest-neighbor queries. | High semantic recall across synonyms. | Recurring API cost, external dependency, embedding pipeline latency, harder offline unit testing. |
| **2. Time-Invariant Sparse TF-IDF + Title Entity Overlap + Dual-Pool SQL Lookup** *(Chosen)* | Replace flaky arXiv RSS with 24/7 `export.arxiv.org/api/query`; add 16 high-velocity release/dev/preprint feeds (116 total); widen archive to `90d` / `25` items/feed; build `computeLineageSimilarity` (time-invariant) + dual-pool query (`180` topic/source-matched across full DB + `100` cross-domain) splitting results into `newerUpdates`, `predecessors`, and `bridges`. | **\$0 API cost**, deterministic & unit-tested, works offline in CI, sub-100ms SQL latency, immediately ingested **+1,202 new articles** across `114/117` feeds. | Relies on lexical/domain-vocabulary overlap rather than dense neural embeddings (may miss synonyms with zero shared technical tokens). |

### Decision & Rationale
Shipped Option 2, plus an interactive **Reading Trail Back-Button** in both `ReaderDrawer.tsx` and `GuestReaderDrawer.tsx`. Fixed an edge case caught by unit tests where a 2-hour dead zone (`-1h < deltaMs < +1h`) dropped same-day follow-ups (`deltaMs >= 0` → `newerUpdates`, `deltaMs < 0` → `predecessors`).

### Consequences, Mitigations & Revisit Triggers
- **Accepted Tradeoffs:** Lexical TF-IDF + entity overlap can occasionally link superficially similar keywords across domains.
- **Mitigations:** Pairwise relevance feedback loop (see `DTR-018`) to audit and tighten thresholds/stopwords.
- **When to Revisit:** Once funded/monetized and corpus passes 25,000+ posts, evaluate adding local/cheap dense embeddings (`pgvector` in Neon) as a hybrid signal alongside `computeLineageSimilarity`.

---

## [DTR-014] — 2026-12-11 22:15:03 +0530 — Editorial Brand Redesign, 5 Flagship Verticals & Zero-Login `/explore`
- **Status:** `SHIPPED`
- **Release / Commits:** `v1.3.0` (`6ce2ff3`)
- **Category:** Product & UX · Positioning · Growth

### Context & Problem
Critical product review identified three adoption blockers:
1. **Alienating Visual Identity:** The `>_` terminal icon and dark purple/cyan palette signaled *"indie software tool"*, alienating semiconductor, energy, petrochemical, chemical, and biotech professionals.
2. **Scope-Bloat Math:** Marketing 20 independent domains / 51 sub-topics with ~100 sources averaged ~1.4–2 sources per sub-topic, reading like a personal bookmark list rather than a deep vertical platform.
3. **Synthetic Mockup & Login Wall:** The homepage showed a hardcoded mockup card and forced visitors to sign in before inspecting a single real article.

### Options Analyzed & Tradeoffs
| Option | Summary | Pros | Cons / Risks |
| :--- | :--- | :--- | :--- |
| **1. Delete Non-Software Domains Completely** | Narrow CoreFeed strictly to software & AI. | Tight immediate density. | Throws away CoreFeed's biggest differentiation vs. `daily.dev` (hard-tech & applied science). |
| **2. 5 Dense Flagship Verticals + Niche Custom RSS + Editorial Paper/Obsidian Dual Theme + Zero-Login `/explore`** *(Chosen)* | Consolidate public positioning into **5 Flagship Verticals** (12–35+ real sources each) while keeping the full 20-domain backend taxonomy; add a dedicated *"Plug in your exact niche journals"* section; replace `>_` with geometric `CoreFeedMark`; introduce **Editorial Paper (Light)** ↔ **Editorial Obsidian (Dark)** theme toggle; stream real live Neon DB articles on `/` and launch zero-login `/explore`. | Credible to both software engineers and hard-science practitioners; zero-friction live proof before sign-up; preserves 20-domain classification moat. | Maintaining clean contrast across both Light (`Paper`) and Dark (`Obsidian`) surfaces requires discipline on every new component. |

### Decision & Rationale
Shipped Option 2 (`BrandMark.tsx`, `ThemeProvider.tsx`, `verticals.ts`, `GuestReaderDrawer.tsx`, `/explore`, `/api/explore`, and live SSR homepage previews). Defaulted fresh visitors to Editorial Paper (Light) with instant one-click Obsidian toggle.

### Consequences, Mitigations & Revisit Triggers
- **When to Revisit:** Track Light vs. Dark preference telemetry and `/explore` → `/login` conversion rate after public beta launch to decide whether Paper or Obsidian should remain default.

---

## [DTR-013] — 2026-12-07 01:09:48 +0530 to 01:15:06 +0530 — Cross-Disciplinary Tech-First Signal & 3-Pool Balanced Retrieval
- **Status:** `SHIPPED`
- **Release / Commits:** `v1.2.0` (`5deee90`) & `v1.2.1` (`e2e1d27`)
- **Category:** Algorithm & Ranking · Content Quality

### Context & Problem
User testing exposed severe feed quality defects:
- High-frequency news/PR/pop-psychology feeds (`PsyPost`, `CleanTechnica`, `OilPrice`, `Ars Technica`, `Quantum Computing Report`) published 10–25 blurbs every 48h and saturated the `take: 160` newest-first SQL query, starving weekly engineering blogs and journals.
- `For You`, `Daily Briefing`, and `Popular` showed nearly identical articles because `Popular` fell back to `publishedAt DESC` with low engagement and `Daily Briefing` just sliced `For You`.
- Venture-funding/investment/acquisition PR blurbs outranked deep technical articles, making CoreFeed feel like a general tech-business news site rather than an engineering/science platform.
- Initial `v1.2.0` weighted software engineering blogs higher than non-software scientific journals — violating CoreFeed's cross-disciplinary mission.

### Options Analyzed & Tradeoffs
| Option | Summary | Pros | Cons / Risks |
| :--- | :--- | :--- | :--- |
| **1. Hard-Delete Business/Funding Posts at Ingestion** | Drop any post matching funding/PR keywords before saving to Postgres. | Completely eliminates business noise. | Causes false negatives when a legitimate engineering breakthrough mentions a contract or funding; breaks searchability for users who *do* search industry news. |
| **2. Soft Tech-First Signal + Equalized `engineering`/`research` Parity + 3-Pool Retrieval** *(Chosen)* | Score `engineering` and `research` tiers equally (`+65`) across all 20 domains; symmetrically reward technical depth lexicons across software AND hard sciences; demote VC/funding/PR/pop-fluff in `For You`/`Daily Briefing`/`Popular` (while keeping them searchable); retrieve 3 parallel SQL pools (`Core` + `Learning` + `Global`); purge `PsyPost` and add 29 verified engineering & peer-reviewed journals (72 → 100 sources). | Dramatically improves engineering/science signal-to-noise without deleting searchable records; eliminates high-frequency wire starvation; makes `Daily Briefing`, `For You`, and `Popular` genuinely distinct. | Three parallel SQL pool queries add minor DB work (mitigated by composite indexes); regex lexicons require periodic tuning as jargon evolves. |

### Decision & Rationale
Shipped Option 2 across `apps/web/src/lib/contentSignal.ts`, `apps/web/src/lib/feed.ts`, `/api/feed`, `/feed/page.tsx`, `FeedView.tsx` (`All Domains | Core Stack | Skills to Learn` toggle), and `seed.ts`.

### Consequences, Mitigations & Revisit Triggers
- **When to Revisit:** If users request a toggle to include industry/funding news in their briefing, expose a `"Include Industry & Market News"` user preference flag that turns off the business demotion multiplier for that user.

---

## [DTR-012] — 2026-12-07 00:39:51 +0530 — Agentic Engineering Governance & Pre-Push Quality Gates
- **Status:** `SHIPPED`
- **Release / Commits:** (`8cc7b08`)
- **Category:** Architecture · Developer Experience · Security

### Context & Problem
Rapid AI-assisted iteration across multiple agents/sessions risked silently breaking TypeScript ES5 targets, leaking proprietary IP into public copy, introducing Service Worker caching regressions, or pushing code without updating internal logs and public release notes.

### Options Analyzed & Tradeoffs
| Option | Summary | Pros | Cons / Risks |
| :--- | :--- | :--- | :--- |
| **1. Rely on Prompt Memory / Manual Checklists** | Ask the agent each time to run tests and update docs. | Zero setup overhead. | Fails unpredictably after context compaction or across different IDE/CLI tools. |
| **2. Canonical Charter (`AGENTS.md`/`CLAUDE.md`) + Fast Offline `verify-all.sh` + Dual Hooks (`.agents/hooks.json` & `.githooks/pre-push`)** *(Chosen)* | Single verification script running Vitest offline unit suites, `tsc --noEmit`, IP/docs-import regex scans, SW cache safety check, and MV3 icon checks; enforced automatically before every `git push`. | Deterministic enforcement in <10 seconds offline; catches regressions before they reach `origin/main` or Vercel builds. | Adds ~8s per push and blocks pushes if `DEVLOG.md` wasn't updated alongside code changes. |

### Decision & Rationale
Shipped Option 2. Kept `verify-all.sh` strictly offline so it succeeds inside restricted sandboxes without Neon DB network access.

---

## [DTR-011] — 2026-12-07 00:29:26 +0530 to 00:32:23 +0530 — Service Worker Hydration Safety & Production Password Auth
- **Status:** `SHIPPED`
- **Release / Commits:** `v1.1.1` (`911584f`, `fa460ea`)
- **Category:** Security · Reliability · Architecture

### Context & Problem
Two blocking bugs occurred simultaneously:
1. **React Hydration Crash (`Expected server HTML to contain a matching <div> in <header>`):** `sw.js` (`v1`) cached `/_next/static/*` with stale-while-revalidate. In `next dev`, chunk URLs are unhashed, causing the browser to hydrate fresh SSR HTML against stale cached JS bundles.
2. **Sign-In Failures:** Production users without GitHub/Google OAuth configured had no way to register/login; GitHub OAuth failed on missing `Account.refresh_token_expires_in` and failed when linking an email already registered under another provider.

### Options Analyzed & Tradeoffs
| Decision Area | Chosen Approach | Alternative Rejected | Tradeoff |
| :--- | :--- | :--- | :--- |
| **Service Worker Caching** | Bump to `corefeed-pwa-v2`, **never** intercept `/_next/` or `/api/`, only cache `/icons/*` + `/offline`, and auto-unregister SW on `localhost`/`127.0.0.1`. | Keep caching Next.js static chunks for offline JS execution. | Gives up offline SPA shell caching in exchange for **zero hydration crashes** in both dev and production deploys. |
| **Password Hashing** | Built-in Node `crypto.scryptSync` + per-user random salt + `crypto.timingSafeEqual` (`apps/web/src/lib/password.ts`). | `bcrypt` or `argon2` native C++ npm addons. | Zero native binary compilation failures on Vercel Lambda; slightly slower than native C argon2id, completely sufficient for auth latency. |
| **OAuth Account Linking** | Enable `allowDangerousEmailAccountLinking: true` on GitHub & Google OAuth providers. | Force separate accounts per provider. | Smooth UX for users signing in with GitHub/Google/Email interchangeably; relies on Google and GitHub verifying email ownership (safe for those two providers, would need review before adding unverified OAuth providers). |

---

## [DTR-010] — 2026-12-07 00:18:39 +0530 — Multi-Token Search, Sync Rotation UX, Highlights Notebook & MV3 Extension
- **Status:** `SHIPPED`
- **Release / Commits:** `v1.1.0` (`d1daa2f`)
- **Category:** Product & UX · Architecture · Performance

### Context & Problem
After comparing CoreFeed against `daily.dev`, four concrete product defects/gaps stood out:
1. Search failed on any multi-word query (`"ai inference"`) because Prisma ran a single raw `contains` substring match and sorted by personal interests rather than query relevance.
2. Clicking Sync repeatedly showed identical top 18 cards whenever RSS feeds had 0 newly published posts since the prior check.
3. CoreFeed lacked personal knowledge capture (Highlights/Notebook), Pinned Custom Feeds, and a Chrome New-Tab launcher extension.

### Options Analyzed & Tradeoffs
| Decision Area | Chosen Approach | Alternative Rejected | Tradeoff |
| :--- | :--- | :--- | :--- |
| **Search Engine** | Tokenized multi-word Prisma `AND` (with automatic `OR` fallback) across title/excerpt/author/source/tags + deterministic relevance scorer (`apps/web/src/lib/search.ts`). | External search service (Algolia / Meilisearch / Typesense). | **\$0 extra infra** and zero index-sync drift up to ~50,000 posts; slower than GIN `tsvector` beyond ~50k rows (revisit trigger). |
| **Zero-New-Posts Sync UX** | 25s cooldown with `?force=true` bypass, clear client `feedCacheRef`, add `Smart`/`Latest`/`Shuffle` sort + `Hide Read` + rotate unread-first `shuffleSeed` when `postsCreated === 0`. | Leave feed identical when RSS has 0 new posts. | Makes Sync feel alive and surfaces unseen catalog depth; slightly departs from strict deterministic ordering during manual Shuffle. |
| **Chrome Extension (`apps/extension`)** | Manifest V3 new-tab override with zero inline scripts (strict CSP), exact `16/48/128px` PNGs, and `chrome.storage.sync` Hosted vs. Local `:3000` toggle. | Bundle full React app inside the extension popup/new-tab. | Lightweight, zero-maintenance launcher that deep-links directly into `/feed?q=...` and `/feed?tab=...` without duplicating web auth/UI. |

---

## [DTR-009] — 2026-12-07 00:02:01 +0530 — Zero-Hang Performance Architecture (Indexes, Payload Trimming & SWR Cache)
- **Status:** `SHIPPED`
- **Release / Commits:** `v1.0.1` (`6693204`)
- **Category:** Performance · Architecture

### Context & Problem
Early feed loads felt sluggish and occasionally hung on rapid tab switching because list queries selected `Post.contentHtml`, lacked composite PostgreSQL indexes, executed a client-side fetch waterfall after hydration, and didn't cancel in-flight requests on rapid tab changes.

### Decision & Tradeoffs
- Added **8 composite/sorted PostgreSQL indexes** across `Post`, `PostTag`, `Tag`, `ReadEvent`, `Save`, `Like`, `Repost`, and `InsightThread`; disabled default Prisma query stdout logging.
- Enforced strict invariant: **list queries never select `Post.contentHtml`** (~85% JSON & DB wire payload drop).
- Added **SSR initial 18-post hydration** in `apps/web/src/app/feed/page.tsx`, **in-memory SWR tab cache** (`feedCacheRef`), **`AbortController` cancellation**, and **`IntersectionObserver` infinite scroll**.
- *Tradeoff:* Slightly higher initial SSR server work on `/feed` and small client memory footprint for `feedCacheRef`, massively outweighed by 0ms tab switches and instant first paint.

---

## [DTR-008] — 2026-12-06 23:53:40 +0530 — Public vs. Private IP Boundary & Documentation Split
- **Status:** `SHIPPED`
- **Release / Commits:** `v1.0.0` (`4afb6ff`)
- **Category:** Security · IP Governance · Product & UX

### Context & Problem
The early landing page and UI exposed internal scoring concepts (interactive `+50/+100/-100` relevance simulator, `TF-IDF`, `Attention`, XP weights), leaking CoreFeed's proprietary ranking and gamification IP publicly.

### Options Analyzed & Tradeoffs
| Option | Summary | Pros | Cons / Risks |
| :--- | :--- | :--- | :--- |
| **1. Open-Core Public Docs** | Publish ranking weights and architecture openly like open-source projects. | High developer transparency. | Trivializes cloning for competitors; exposes anti-gaming thresholds (letting users game XP/ranking). |
| **2. Big-Tech Public/Private Split** *(Chosen)* | Keep repository private; store all algorithms, weights, architecture, postmortems, and tradeoffs exclusively in `docs/internal/`; publish strictly user-outcome copy in `CHANGELOG.md`, `/changelog`, `README.md`, and public UI; guard via automated leak regex in `scripts/verify-all.sh`. | Protects proprietary IP and anti-gaming mechanics while giving users crisp, transparent product release notes. | Requires discipline (enforced by hooks) to maintain two layers of documentation. |

---

## [DTR-007] — 2026-12-06 23:39:20 +0530 — 20-Domain Taxonomy, Deterministic Classifier, Sparse TF-IDF Attention & Active-Learning XP
- **Status:** `SHIPPED`
- **Release / Commits:** `v1.0.0` (`2a9e8e0`)
- **Category:** Algorithm & Ranking · Product & UX · Cost & Infra

### Context & Problem
Initial 4-bucket feed (`Semiconductors & Systems`, etc.) compressed massive distinct disciplines into single labels, omitted non-US innovation (India, China/Asia, Europe), had no cross-domain article tagging (e.g., SpaceX spanning Aerospace + Silicon + Data Centers + AI), and rewarded passive screen-time clicks rather than genuine learning.

### Options Analyzed & Tradeoffs
| Decision Area | Chosen Approach | Alternative Rejected | Tradeoff |
| :--- | :--- | :--- | :--- |
| **Auto-Tagging & Cross-Domain Linking** | Deterministic weighted phrase & lexicon classifier (`packages/db/classifier.ts`) assigning weighted multi-domain `PostTag` rows + L2-normalized sparse TF-IDF `termVector` in Postgres JSONB. | Call an LLM API (OpenAI/Gemini) on every ingested article to tag & summarize. | **\$0 marginal ingestion cost**, deterministic testability, instant execution during bulk ingest; less nuanced than an LLM on metaphor-heavy titles (mitigated by title+excerpt+body weighting and continuous lexicon tuning). |
| **Two-Intent Career Ranking** | Separate `UserTag.intent` into `"core"` (*Core Industry*) vs. `"learning"` (*Skills to Learn Next*), deliberately weighting learning goals higher. | Single flat interest list. | Directly serves career resilience in the AI era; adds one extra selection step during onboarding. |
| **Anti-Addiction Gamification** | Minimize passive click XP (`+5`), reward active synthesis (`InsightThread` `+15` to `+25 XP`, answers `+25 XP`, peer upvotes `+15 XP`), add finite Daily Briefing + Weekend-Grace streaks. | Click-based streak & XP farming. | Higher learning retention & community signal quality; slower early vanity engagement metrics compared to addictive infinite-scroll apps. |

---

## [DTR-006] — 2026-12-06 22:35:19 +0530 — Production Auth Gate (Restricting Dev Sandbox to Local Development)
- **Status:** `SHIPPED` (Supersedes `f998ce9` from `2026-08-21 22:59:51 +0530`)
- **Release / Commits:** (`9b28335`)
- **Category:** Security

### Context & Problem
In early prototyping (`f998ce9`, `2026-08-21 22:59:51 +0530`), `Dev Sandbox` credentials bypass was enabled in production so features could be tested quickly on Vercel. Leaving a passwordless dev bypass visible on a hosted SaaS homepage/login screen is a critical authentication vulnerability and breaks product trust.

### Decision & Tradeoffs
- Restricted `dev-sandbox` strictly to `NODE_ENV !== "production"` (with explicit opt-in escape hatch `ENABLE_DEV_SANDBOX="true"` only for temporary staging previews) and converted `/login` into a dynamic Server Component so production never renders the sandbox button.
- *Tradeoff:* Testing on hosted production requires real email/password or OAuth login (solved cleanly in `DTR-011` with salted `scrypt` email/password auth).

---

## [DTR-005] — 2026-12-06 21:05:48 +0530 to 21:21:26 +0530 — Mobile PWA Architecture & Streamlined Auth Flow
- **Status:** `SHIPPED`
- **Release / Commits:** `v0.9.0` (`c089d59`, `4d07c07`)
- **Category:** Architecture · Product & UX

### Context & Problem
CoreFeed needed mobile reading support (Android home-screen install) and suffered from a post-login redirect loop bouncing users back to `/` and skipping `/onboarding`, plus a CLI ingestion hang caused by lingering HTTP keep-alive sockets.

### Decision & Tradeoffs
- **PWA vs. Native App:** Built Next.js PWA (`manifest.ts`, PNG icons `180/192/512px`, `sw.js`, `/offline`) instead of React Native / Flutter. *Tradeoff:* Instant single-codebase iteration and zero App Store fees/review delays, at the cost of no native App Store discovery or iOS background push yet.
- **Auth Flow:** Redirected post-login directly to `/feed` with server-side `interests.length === 0` redirect to `/onboarding`.
- **Ingest Process Exit:** Added explicit `process.exit(0)` after `prisma.$disconnect()` and batched `PostTag` writes via `createMany({ skipDuplicates: true })`.

---

## [DTR-004] — 2026-08-23 09:28:41 +0530 to 2026-12-06 19:46:19 +0530 — Core Social Feed, Directory, Bookmarks & Workspace Shell
- **Status:** `PARTIALLY SUPERSEDED` (Homepage simulator superseded by `DTR-008` & `DTR-014`; feed ranking upgraded by `DTR-007` & `DTR-013`)
- **Release / Commits:** `v0.2.0`–`v0.8.0` (`c3023c3`, `5f938d1`, `6588aff`, `5be34e9`, `c1e3d6e`, `ca90f8d`, `357fc16`, `08d7b6f`)
- **Category:** Product & UX

### Context & Problem
Built out the full interactive SaaS workspace: ranked feed API, company channel following directory, bookmark folders, likes/reposts/comments, settings preferences, history, leaderboard, and `daily.dev`-inspired sidebar navigation.

### Key Tradeoffs Recorded
- **Real PostgreSQL Interactions vs. LocalStorage Prototype:** Persisted every interaction (`Like`, `Save`, `Repost`, `ReadEvent`, `UserSource`, `User` settings) in Neon PostgreSQL from Day 1 — higher initial schema effort, zero migration pain later when adding cross-device sync and PWA support.
- **Early Landing Simulator (`357fc16`):** Built a 3D landing page with a live scoring simulator for demo clarity, later removed in `9b28335` / `4afb6ff` once commercial IP protection took precedence.

---

## [DTR-003] — 2026-08-21 22:31:32 +0530 to 23:18:10 +0530 — JWT Session Strategy & Dual-Worker Ingestion Split
- **Status:** `SHIPPED`
- **Release / Commits:** `v0.1.0` (`570bac1`, `7e65540`, `2978614`)
- **Category:** Architecture · Security

### Context & Problem
1. NextAuth v4 does not allow `CredentialsProvider` when `session.strategy` is `"database"`.
2. Ingesting dozens/hundreds of RSS feeds inside a single Vercel serverless function risks hitting 10s–60s serverless timeouts.

### Decision & Tradeoffs
- **JWT Sessions (`strategy: "jwt"`):** Enabled alongside `PrismaAdapter` so OAuth users persist in PostgreSQL while `CredentialsProvider` (email/password & local dev sandbox) works seamlessly. *Tradeoff:* Cannot instantly revoke a single JWT server-side without a short expiry or token-version check, acceptable for MVP; saves 1 DB lookup per authenticated request.
- **Dual Ingestion Architecture:** Heavy scheduled ingestion runs in `packages/ingest` via GitHub Actions (no 10s timeout), while lightweight manual/Vercel Cron sync runs in `apps/web/src/lib/ingest.ts` using zero-DOM regex XML parsing. *Tradeoff:* Two ingestion entrypoints to keep in parity (both share `@repo/db` classifier, taxonomy, and `contentPolicy` helpers to minimize drift).

---

## [DTR-002] — 2026-08-21 20:29:05 +0530 to 2026-08-23 09:24:25 +0530 — Vercel Serverless + Prisma Monorepo Integration
- **Status:** `SHIPPED`
- **Release / Commits:** (`3bff4d7`, `9ddcda6`, `2eb27f0`, `44665fa`, `80b2f5a`, `14739a6`, `06c1076`)
- **Category:** Architecture · Cost & Infra

### Context & Problem
Deploying a `pnpm` monorepo with Prisma inside `packages/db` to Vercel caused multiple build-time and runtime failures: Next.js static analysis evaluated DB modules without `DATABASE_URL`, and Vercel Lambda failed to locate the `rhel-openssl-3.0.x` Prisma query engine binary.

### Decision & Tradeoffs
- Wrapped `PrismaClient` in a lazy ES `Proxy` (`packages/db/index.ts`) with dummy build-time URL fallback.
- Pinned `binaryTargets = ["native", "rhel-openssl-3.0.x"]` in `packages/db/prisma/schema.prisma`, configured `transpilePackages: ["@repo/db"]`, and declared `@prisma/client` in `apps/web/package.json` for Next file tracing.
- *Tradeoff:* Slightly larger deployment bundle (two Prisma engine binaries), eliminating all Vercel serverless startup crashes.

---

## [DTR-001] — 2026-08-21 18:45:34 +0530 — Core Stack & Monorepo Foundation
- **Status:** `SHIPPED`
- **Release / Commits:** `v0.1.0` (`6b3a534`)
- **Category:** Architecture

### Context & Problem
Needed a fast, full-stack TypeScript foundation capable of running a web SaaS app, background ingestion worker, and shared database/domain logic from a single private repository at \$0 pre-launch cost.

### Options Analyzed & Tradeoffs
| Option | Summary | Pros | Cons / Risks |
| :--- | :--- | :--- | :--- |
| **1. Separate Backend (Express/FastAPI) + Separate Frontend** | Two deployments, duplicated types, CORS/auth bridging. | Independent scaling. | 2× hosting cost & boilerplate for a solo founder. |
| **2. `pnpm` Monorepo (`apps/web` Next.js 14 + `packages/db` Prisma/Neon PostgreSQL + `packages/ingest`)** *(Chosen)* | Shared TypeScript packages, relational PostgreSQL (Neon serverless), App Router SSR + API routes in one repo. | Single-repo atomic commits, strict end-to-end types, relational integrity for many-to-many `PostTag`/`UserTag`/`InsightThread` graphs, \$0 MVP tier. | Bound to Next.js/Vercel serverless constraints (solved via `DTR-002` and `DTR-003`). |

### Decision & Rationale
Selected Option 2. Relational PostgreSQL on Neon proved essential as the schema grew to 18 models with composite indexes, JSONB `termVector`, and multi-domain weighted tag joins.
