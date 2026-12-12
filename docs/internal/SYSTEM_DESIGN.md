# CoreFeed — Engineering System Design Document (Algorithms, Security & Backend)

> **CONFIDENTIAL — DEVELOPER / ARCHITECT ONLY**
> - **Document ID:** `CF-SDD-001`
> - **Status:** Living Production Specification (`v1.5.0`)
> - **Last Verified Against Code:** `2026-12-12 12:30:00 +0530`
> - **Companion Interactive Explorer:** [`docs/internal/system-design-interactive.html`](./system-design-interactive.html)
> - **Governance:** Protected under the exact same private IP boundary and pre-push hook enforcement as `ALGORITHMS_AND_IP.md`, `ARCHITECTURE.md`, `DEVLOG.md`, and `DECISIONS_AND_TRADEOFFS.md`. **NEVER** import or copy into `apps/web/`. **MUST** be updated whenever backend architecture, algorithms, weights, schemas, or security controls change.

---

## 1. Executive Summary & Core Engineering Principles

CoreFeed is a cross-disciplinary technical intelligence platform serving practitioners across 20 engineering & applied-science domains (presented publicly as 5 dense flagship verticals + custom niche journals) from 116 live-verified global sources.

Four non-negotiable architectural principles govern every backend and algorithmic decision:

1. **Deterministic Zero-LLM Marginal Cost Pipeline:** Classification, multi-domain tagging, sparse semantic vectors, tech-first quality scoring, and temporal lineage execute deterministically in TypeScript + PostgreSQL at **\$0 per ingested article** with 100% offline unit testability.
2. **Anti-Doomscroll Career Resilience:** Ranking explicitly optimizes for **growth into adjacent skills (`Skills to Learn`)**, **cross-disciplinary technical parity** (software blogs and hard-science journals scored equally), and **active synthesis** (`InsightThread` XP ≫ passive click XP) rather than time-on-site or outrage engagement.
3. **License-Aware Hybrid Storage & Defense-in-Depth:** Copyrighted publisher blogs (`excerpt_only`) never persist full third-party `contentHtml` (~80% DB reduction, zero copyright scraping risk); only explicitly open-access / public-domain / open-source release feeds (`open`) persist and render full abstracts/changelogs in-app.
4. **Zero-Hang Serverless Ergonomics:** List queries strictly omit `Post.contentHtml`, hot paths rely on composite PostgreSQL indexes + parallel 3-pool retrieval + SSR initial hydration + client SWR caching with `AbortController` cancellation.

---

## 2. Overall Backend & Data Architecture

### 2.1 High-Level System Topology

```mermaid
flowchart LR
    subgraph Clients["Client Surfaces"]
        WEB["Next.js 14 App Router UI\n(/, /explore, /feed, /login)"]
        PWA["Installable Mobile PWA\n(sw.js v2 — icons & /offline only)"]
        EXT["Manifest V3 Chrome Extension\n(New-Tab Launcher)"]
    end

    subgraph Vercel["Vercel Serverless Runtime (apps/web)"]
        SSR["SSR Hydration\n(/, /explore, /feed)"]
        AUTH["NextAuth v4 JWT\n(scrypt + GitHub/Google OAuth)"]
        API["REST API Layer\n(/api/feed, /api/explore, /api/posts/*,\n/api/threads, /api/sources/submit)"]
        RANK["Pure Algorithm Engines\n(contentSignal, feed, attention, search)"]
        WEBSYNC["Serverless Live Sync\n(/api/ingest — zero-DOM XML)"]
    end

    subgraph Workers["Scheduled Ingestion (GitHub Actions)"]
        FAST["Fast Tier Cron (0 */2 * * *)\n--tier=fast (~16 velocity feeds)"]
        ALL["Full Catalog Cron (15 */8 * * *)\n--tier=all (116 feeds + HTTP 304)"]
        CLI["packages/ingest Worker\n(rss-parser + Readability for open only)"]
    end

    subgraph Data["Neon Serverless PostgreSQL (@repo/db)"]
        PROXY["Lazy Prisma Proxy\n(rhel-openssl-3.0.x)"]
        DB[("Neon PostgreSQL\n18 Models + Composite Indexes\nJSONB termVector")]
    end

    EXT --> WEB
    PWA --> WEB
    WEB --> SSR
    WEB --> API
    SSR --> AUTH
    SSR --> RANK
    API --> AUTH
    API --> RANK
    API --> WEBSYNC
    FAST --> CLI
    ALL --> CLI
    RANK --> PROXY
    WEBSYNC --> PROXY
    CLI --> PROXY
    PROXY --> DB
```

### 2.2 Core Relational Data Model & Index Strategy

```mermaid
erDiagram
    User ||--o{ UserTag : "has intents (core|learning)"
    User ||--o{ UserSource : follows
    User ||--o{ ReadEvent : reads
    User ||--o{ InsightThread : authors
    User ||--o{ Highlight : saves
    User ||--o{ CustomFeed : pins
    User ||--o{ Save : bookmarks

    Source ||--o{ SourceTag : baseline_tags
    Source ||--o{ Post : publishes
    Tag ||--o{ PostTag : classifies
    Post ||--o{ PostTag : "weighted multi-domain"
    Post ||--o{ InsightThread : sparks
    Post ||--o{ Highlight : anchors
    InsightThread ||--o{ ThreadReply : has
    InsightThread ||--o{ ThreadUpvote : earns

    Source {
        string id PK
        string feedUrl UK
        string syncTier "fast|daily|standard (IDX)"
        string contentPolicy "open|excerpt_only (IDX)"
        string etag
        string lastModified
        datetime lastSyncedAt
    }

    Post {
        string id PK
        string sourceId FK
        string url UK
        datetime publishedAt "DESC IDX + (sourceId, publishedAt)"
        string excerpt "max 260 chars attributed"
        string contentHtml "NULL for excerpt_only"
        int wordCount
        json termVector "Top 45 L2-normalized TF-IDF"
        string reflectionPrompt
    }

    PostTag {
        string postId PK,FK
        string tagId PK,FK "IDX"
        float weight "0.45..1.0 content | 0.65 source"
        string origin "content|source"
    }
```

#### Critical Database & Runtime Invariants
| Invariant | Location | Why It Exists |
| :--- | :--- | :--- |
| **Never select `Post.contentHtml` in list endpoints** | `/api/feed`, `/api/explore`, `/api/history`, `/api/posts/[id]/related` | Cuts Neon DB wire transfer & JSON payload size by ~85%. |
| **Lazy `PrismaClient` Proxy** | `packages/db/index.ts` | Prevents Next.js build-time evaluation from crashing when `DATABASE_URL` is absent in CI. |
| **Dual Prisma Binary Targets** | `packages/db/prisma/schema.prisma` (`native`, `rhel-openssl-3.0.x`) | Ensures Prisma query engine loads cleanly on Vercel Linux Lambda. |
| **ES5-Safe Iteration** | `apps/web/tsconfig.json` (no `downlevelIteration`) | Always wrap `Set`/`Map` spreads in `Array.from(...)`. |
| **Composite Index Coverage** | `Post(publishedAt DESC)`, `Post(sourceId, publishedAt DESC)`, `PostTag(tagId)`, `Source(syncTier)`, `Source(contentPolicy)`, `ReadEvent/Save/Like/Repost(userId, createdAt DESC)`, `InsightThread(postId, createdAt DESC)` | Keeps 3-pool feed queries & dual-pool lineage lookups sub-150ms on Neon serverless. |

### 2.3 Authenticated Feed Request Lifecycle (Zero-Waterfall + 3-Pool Retrieval)

```mermaid
sequenceDiagram
    participant Browser
    participant FeedAPI as GET /api/feed
    participant Auth as NextAuth JWT
    participant DB as Neon PostgreSQL
    participant Ranker as rankPosts / buildDailyBriefing

    Browser->>FeedAPI: GET /api/feed?tab=for-you&focus=all&sort=smart
    FeedAPI->>Auth: getServerSession(authOptions)
    Auth-->>FeedAPI: session.user.id
    FeedAPI->>DB: Parallel fetch: UserTag (core+learning), UserSource, ReadEvent, Like, Save, Repost, recent 3 Read Anchors
    DB-->>FeedAPI: User state & intent sets

    par Balanced 3-Pool Parallel Retrieval (omits contentHtml)
        FeedAPI->>DB: Pool 1: Core Stack tag matches (take 110)
        FeedAPI->>DB: Pool 2: Skills-to-Learn tag matches (take 130)
        FeedAPI->>DB: Pool 3: Global recent technical posts (take 100)
    end

    DB-->>FeedAPI: Deduplicated candidate pool (~200-300 posts)
    FeedAPI->>Ranker: evaluateContentSignal + computeRecencyScore + Attention + Interleave + Diversity Cap
    Ranker-->>FeedAPI: Ranked list + pagination slice (cursor + limit=18)
    FeedAPI-->>Browser: JSON payload (posts without contentHtml, nextCursor, bookmarkFolders, todayReads)
```

> **Nuance — Why 3 Parallel Pools Instead of 1 `ORDER BY publishedAt DESC LIMIT 160`?**
> Earlier versions pulled a single `take: 160` recency slice. High-frequency wires (publishing 15–25 short items per 48h) completely pushed weekly deep engineering blogs (Cloudflare, Netflix, ClickHouse, Nature Chemistry) out of the 160-row window before the ranker ever saw them. Pulling `Core` + `Learning` + `Global` in parallel guarantees weekly premier blogs always enter the scoring funnel.

---

## 3. Tiered Ingestion, HTTP 304 Caching & License-Aware Pipeline

### 3.1 Ingestion & License Policy Flowchart

```mermaid
flowchart TD
    TRIG["Trigger: GitHub Actions (--tier=fast every 2h | --tier=all 3x/day)\nOR Vercel Cron / Manual Sync (/api/ingest)"]
    LOAD["Query Source WHERE syncTier = tier (or all)\n+ Load all 51 Taxonomy Tags"]
    FETCH["HTTP GET feedUrl\nHeaders: If-None-Match (etag) + If-Modified-Since (lastModified)\nTimeout: 10s CLI / 8s Serverless | Concurrency: 12"]
    CHK304{"HTTP 304\nNot Modified?"}
    SKIP304["Update Source.lastSyncedAt ONLY\nSkip XML parse, classification & writes"]
    PARSE["Parse RSS/Atom XML\nCap: 25 items/feed (CLI) | 20 (Web)\nFreshness Window: <= 90 days (reject >48h future)"]
    SAVEHDR["Persist updated etag, lastModified, lastSyncedAt"]
    EXIST{"Post URL\nexists?"}
    ENRICH["Backfill missing imageUrl /\ntermVector / reflectionPrompt"]
    POLICY{"Source.contentPolicy\n=== 'open'?"}
    OPENPATH["OPEN ACCESS / RELEASES\n(arXiv, bioRxiv, GH Releases, PLOS, NASA/NREL)\nRun Readability cleanHtml -> Persist contentHtml"]
    EXCERPTPATH["PUBLISHER EXCERPT-ONLY\n(All 96 Company Blogs & Commercial Journals)\nStrip HTML in memory ONLY for wordCount/classifier\nPersist contentHtml = NULL, excerpt <= 260 chars"]
    CLASSIFY["classifyArticle + buildTermVector (top 45 L2)\n+ generateReflectionPrompt"]
    WRITE["prisma.post.create (catch P2002 race)\n+ prisma.postTag.createMany (source 0.65 + content 0.45..1.0)"]

    TRIG --> LOAD --> FETCH --> CHK304
    CHK304 -- Yes --> SKIP304
    CHK304 -- No --> PARSE --> SAVEHDR --> EXIST
    EXIST -- Yes --> ENRICH
    EXIST -- No --> POLICY
    POLICY -- Yes --> OPENPATH --> CLASSIFY
    POLICY -- No --> EXCERPTPATH --> CLASSIFY
    CLASSIFY --> WRITE
```

### 3.2 License-Aware Content Policy Rules (`packages/db/contentPolicy.ts`)
- **`"open"` (20 sources):** Strictly regex-matched to `export.arxiv.org`, `connect.biorxiv.org`, `github.com/*/*/releases.atom` & `commits/*.atom`, `journals.plos.org` (CC-BY 4.0), and US Federal public-domain agencies (`nasa.gov`, `jpl.nasa.gov`, `nrel.gov`, 17 U.S.C. § 105).
- **`"excerpt_only"` (96 sources + default for user-submitted RSS):** Persists `contentHtml = null`, caps attributed `excerpt` at `260` characters (`trimAttributedExcerpt`), and enforces **defense-in-depth** at both `GET /api/posts/[id]` and `GET /api/explore/[id]` (never returns `contentHtml` unless `source.contentPolicy === "open"`).

---

## 4. Algorithms, Weights & Design Nuances

### 4.1 Multi-Domain Weighted Classifier & Sparse TF-IDF Vectorizer
**Source:** `packages/db/classifier.ts` · **Taxonomy:** `packages/db/taxonomy.ts` (4 Pillars → 20 Domains → 51 Sub-Topics)

#### Classification Formula
For each sub-topic tag $t$ and each keyword $k \in \text{keywords}(t)$:
1. Count word-boundary matches in `title`, `excerpt`, and `bodyText.slice(0, 4000)`, capping each field at **4 hits** (`Math.min(4, matches.length)`) so keyword stuffing cannot dominate.
2. Phrase multiplier: $m_k = 1.8$ if $k$ contains a space or hyphen (`"kv-cache"`, `"precision fermentation"`), else $1.0$.
3. Raw tag score:
   $$S_t = \sum_{k} \left(3.0 \cdot h_{\text{title}}(k) + 1.5 \cdot h_{\text{excerpt}}(k) + 0.6 \cdot h_{\text{body}}(k)\right) \cdot m_k$$
4. **Inclusion Gate:** Retain tag $t$ iff $S_t \ge 2.2$ **OR** $(\text{distinctMatched}_t \ge 2 \land S_t \ge 1.8)$.
5. **Normalization & Multi-Domain Merge:** Sort descending, keep top **7** tags, normalize $w_t = \text{clamp}(S_t / S_{\max}, 0.45, 1.0)$ with `origin: "content"`. Merge baseline `SourceTag` entries at `weight = 0.65, origin: "source"` (content weights overwrite source baseline when both match).

#### Sparse TF-IDF Term Vector (`Post.termVector`, JSONB)
- Tokenizes `title` (`3.0×`), `excerpt` (`1.5×`), `bodyText.slice(0, 3500)` (`0.5×`); removes stopwords, pure numbers, and tokens `< 2` or `> 28` chars.
- **Domain Lexicon Boost:** Tokens present in `DOMAIN_VOCAB_TOKENS` receive **`2.4×`** weight.
- **Technical Bigrams:** Adjacent token pairs in `title`/`excerpt` (`weight >= 1.2`) where either token is in `DOMAIN_VOCAB_TOKENS` are emitted as `a_b` with **`1.4×`** weight (sharpening distinction between e.g. `llm_inference` vs. `bayesian_inference`).
- **Log-TF & L2 Normalization:** $v_i = 1 + \ln(\text{raw}_i)$, truncated to top **45** terms, then L2-normalized ($\|\mathbf{v}\|_2 = 1$) so runtime cosine similarity is an exact $O(\min(|A|, |B|))$ dot product with zero magnitude divisions.

> **Why These Exact Nuances Matter:**
> - **Why cap `countKeywordHits` at 4?** A 5,000-word article mentioning "cloud" 40 times would otherwise drown out a 2-hit title mention of `"vlsi"` or `"photonics"`.
> - **Why floor normalized weights at `0.45`?** Prevents weak secondary tags from collapsing to near-zero while preserving a clear `2.2×` ratio between primary (`1.0`) and secondary (`0.45`) domain affinity.
> - **Why `0.65` for `origin: "source"`?** Lets a source's editorial reputation contribute baseline discovery without overpowering explicit cross-domain `content` signals (e.g., SpaceX launching orbital data centers gets `1.0` on Aerospace + `0.75` on Data Centers + `0.65` on Silicon).

---

### 4.2 Cross-Disciplinary Tech-First Content Signal
**Source:** `apps/web/src/lib/contentSignal.ts` (`evaluateContentSignal`, `classifySourceTier`)

$$\text{TotalSignal} = \text{TierBonus} + \text{TechScore} + \text{DepthBonus} - \text{BusinessPenalty}$$

| Component | Exact Rule & Values | Design Nuance & Rationale |
| :--- | :--- | :--- |
| **1. Source Tier Baseline** | `engineering`: **`+65`** · `research`: **`+65`** · `tech-trade`: **`+18`** · `general-news`: **`-35`** | **Strict Cross-Disciplinary Parity:** `engineering` blogs (Cloudflare, ClickHouse, Zerodha) and `research` journals (arXiv, Nature Chemistry, Journal of Dairy Science, NREL, PLOS) are **exact equals (`+65`)** so software never dominates hard sciences. |
| **2. Technical Density (`techScore`)** | 21 balanced domain regex groups; title hit `+2`, excerpt hit `+1`; `min(50, techHits * 9)` | Covers all 20 domains symmetrically (eBPF/Raft, CUDA/VLSI, SMR/perovskite, catalysis/distillation, CRISPR/casein, qubits/connectome/manifolds). Caps at `+50` so jargon density cannot override user intent. |
| **3. Business / PR / Pop-Fluff (`businessPenalty`)** | 14 weighted regex rules (`75..160`); title `1.0×`, excerpt `0.45×`; capped at **`200`** | Demotes Series A–F funding, valuations, M&A, earnings, CEO interviews, layoffs, tariffs, politics, entertainment, and pop-psychology clickbait. **Soft demotion, never hard deletion** — articles remain searchable. |
| **Technical Cushion Nuance** | If `techHits >= 3 && 0 < businessPenalty < 130` → **`businessPenalty *= 0.5`** | Prevents false penalties on deeply technical articles that legitimately mention a grant or contract (e.g. *"DOE grant funds open-source fusion plasma simulator"*). |
| **Fluff Flag (`isBusinessOrFluff`)** | `businessPenalty >= 75` | Used as a clean gate to exclude fluff from `Daily Briefing`, `Deep Dives`, `/explore`, homepage previews, cross-domain bonuses, attention boosts, and Temporal Lineage. |
| **4. Substantive Depth (`depthBonus`)** | `wc >= 1000`: **`+28`** · `wc >= 400`: **`+16`** · `0 < wc < 110 && tier !== "research"`: **`-24`** · `isBusinessOrFluff`: **`0`** | **Research Abstract Exemption:** Peer-reviewed journal abstracts (arXiv, Nature, ScienceDirect) are naturally concise (~90–220 words) and must **never** receive the short-blurb penalty. |

---

### 4.3 Feed Ranking Engine, Daily Briefing & Popular Modes
**Source:** `apps/web/src/lib/feed.ts`

```mermaid
flowchart TD
    IN["Candidate Pool (~200–300 posts from 3 Parallel Pools)"]
    REC["1. Freshness Curve\n115 * exp(-h / 144)\n- min(180, (h - 504) * 0.20) if h > 21d"]
    SIG["2. Tech-First Content Signal\nTier (+65/+18/-35) + Tech (0..+50)\n+ Depth (-24..+28) - Fluff (0..200)"]
    INT["3. Two-Intent Personalization\nfocus=all: Learning (+115*w, cap 210) + Core (+95*w, cap 185), off-topic -55\nfocus=core|learning: Selected (+150*w, cap 240 +40), non-match -110"]
    CTX["4. Enrichment Signals\nCross-Domain (>=2 content domains): +20\nAttention Continuity (last 3 reads): +55 * maxAttn\nFollowed Source: +70\nActive Synthesis: min(40, threads*6 + comments*3 + likes*2 + reposts*2)\n2h Rolling Rotation Jitter (unread): +-16\nAlready Read Penalty: -150"]
    SORT["Sort Descending by Total Score"]
    INTER["5. Core / Learning Interleaving\n(when focus=all and user has both intents)\nRhythm: Learning -> Core -> Both/High-Score"]
    CAP["6. Strict Per-Source Diversity Cap\nSlots 1..10: max 1 post per sourceId\nSlots 11..24: max 2 posts per sourceId\nOverflow appended to deferred tail"]
    OUT["Final Paginated Feed"]

    IN --> REC --> SIG --> INT --> CTX --> SORT --> INTER --> CAP --> OUT
```

#### Exact Parameter Table & Nuance Explanations
| Parameter | Value | Why This Exact Number? |
| :--- | :--- | :--- |
| Freshness amplitude / decay | `115 * exp(-h / 144)` (6-day half-life) | A 24h half-life lets daily news bury weekly engineering blogs. A 6-day half-life keeps a 3-day-old Cloudflare architecture deep dive (`+70`) ahead of a 1-hour news blurb (`+115 - 35 = +80`, losing on tech density & depth). |
| Stale cliff | `h > 504` (21 days), `-0.20/hr`, cap `-180` | Keeps 90-day archive posts available for **Predecessor Lineage** & **Search** without letting 60-day-old posts clog `For You`. |
| `learning` vs. `core` weight | `115 * w` (cap `210`) vs. `95 * w` (cap `185`) | Deliberate `+20%` career-resilience edge for growth skills, capped so a single multi-tagged post cannot score `+600` and overpower quality/fluff controls. |
| Off-topic damping (`focus=all`) | `-55` (only if user has interests AND not followed source) | Prevents unfollowed off-domain articles from beating matched interests while still allowing exceptional breakthroughs if the user has sparse interests. |
| Followed source boost | `+70` | Strong enough to surface followed channels reliably, small enough that a `-120` VC funding blurb from a followed source still drops below real technical work. |
| Read demotion | `-150` | Pushes already-read articles cleanly below unread candidates without hiding them completely when the user exhausts new content. |
| Rolling jitter (`rotationSeed`) | `±16` (2-hour deterministic bucket, unread only) | Prevents `For You` from feeling frozen across visits while staying deterministic during pagination so cards never jump mid-scroll. |

#### Distinct Mode Algorithms (Preventing Duplicate Tabs)
- **`Daily Briefing` (`buildDailyBriefing`):** Uses UTC-date seed (`YYYY*1000 + MM*40 + DD + 777`), filters `!isBusinessOrFluff` & prefers unread, then greedily selects **8 strictly unique-source posts**: **`3 Core Stack` + `3 Skills to Learn (distinct domains)` + `2 Deep Dives (wordCount >= 600, distinct domains)`**, backfilling to 8 if needed.
- **`Popular` (`rankPopularPosts`):** `engagement (threads*18 + comments*10 + likes*8 + reposts*8) + 1.25 * contentSignal + crossDomain (+24) + 55 * exp(-h / 336)` with strict max `1` per source in top `10`, `2` in top `24`.
- **`Deep Dives`:** Filters `wordCount >= 700` and `!isBusinessOrFluff`, ranked via `rankPosts`.

---

### 4.4 Temporal Article Lineage & Attention Engine
**Source:** `apps/web/src/lib/attention.ts` · **Routes:** `/api/posts/[id]/related`, `/api/explore/[id]/related`

Two intentionally distinct similarity functions power two different user jobs:

1. **In-Feed Attention Continuity (`computeArticleAttention` — freshness-aware):**
   $$\text{Attn}(q, k) = 0.60 \cdot \cos(\mathbf{v}_q, \mathbf{v}_k) + 0.25 \cdot \text{WeightedTagOverlap}(q, k) + 0.15 \cdot e^{-h_k / 336}$$
   Used inside `rankPosts` against the user's last 3 read articles (`+55 * maxAttn`) to surface natural follow-up reads in `For You`.

2. **In-Reader Temporal Article Lineage (`computeLineageSimilarity` — strictly TIME-INVARIANT):**
   $$\text{LineageSim}(q, k) = 0.55 \cdot \cos(\mathbf{v}_q, \mathbf{v}_k) + 0.25 \cdot \text{WeightedTagOverlap}(q, k) + 0.18 \cdot \text{TitleEntityOverlap}(q, k) + 0.08 \cdot \mathbb{I}[\text{sameSource}]$$

```mermaid
flowchart TD
    ANCHOR["Anchor Article (q)\n+ Dual-Pool DB Lookup:\nPool A: 180 same-tag / same-source across full DB\nPool B: 100 recent global posts\nFilter: !isBusinessOrFluff"]
    GATE["Relevance Floor Gate\nlineageScore >= 0.14 OR attentionScore >= 0.18"]
    SAME{"isSameTrack?\nsamePrimaryDomain\nOR lineageScore >= 0.24\nOR entityOverlap >= 0.25"}
    DELTA{"deltaMs =\ncandTime - anchorTime"}
    UP["Track 1: Newer Updates & Follow-Ups\ndeltaMs >= 0\nSort: lineageScore + 0.10 * attentionScore\n(+Xd newer)"]
    PRED["Track 2: Foundational Predecessors\ndeltaMs < 0\nSort: lineageScore + (wordCount >= 600 ? 0.05 : 0)\n(Xd earlier)"]
    BRIDGE["Track 3: Cross-Domain Bridges\nprimaryDomain !== anchorDomain\nAND (semanticOnly >= 0.06 OR entityOverlap >= 0.20)\nSort: semanticOnly + 0.40 * entityOverlap"]

    ANCHOR --> GATE --> SAME
    SAME -- Yes --> DELTA
    DELTA -- ">= 0" --> UP
    DELTA -- "< 0" --> PRED
    SAME -- No --> BRIDGE
```

> **Critical Algorithm Nuances:**
> 1. **Why remove freshness decay from `computeLineageSimilarity`?** A 60-day-old foundational paper explaining PagedAttention must never lose to a weakly related 2-day-old article when populating *Foundational Predecessors*.
> 2. **Why `deltaMs >= 0` instead of `deltaMs > +1h`?** Early implementation had a 2-hour dead zone (`-1h < deltaMs < +1h`) that silently dropped same-day multi-part releases; partitioning strictly at `>= 0` vs. `< 0` eliminates that gap.
> 3. **Why exclude `tagSim` from the `bridges` sort?** Cross-domain bridges deliberately span *different* primary domains, so sorting bridges by `semanticOnly + 0.40 * entityOverlap` ensures bridges share real technical concepts rather than broad catch-all tags.

---

### 4.5 Multi-Token Search Engine (`apps/web/src/lib/search.ts`)
- Tokenizes query into up to **6** unique normalized tokens (`len >= 2`).
- Queries PostgreSQL with `AND` across all tokens (`title`, `excerpt`, `author`, `source.name`, `tag.label/domain/slug`); falls back automatically to `OR` only if `AND` returns 0 rows.
- Relevance scorer: Exact phrase (`+140` title / `+70` source or tag / `+45` excerpt) + per-token (`+42` title / `+28` source or tag / `+14` excerpt or author) + all-tokens-matched bonus (`+55`) + mild freshness tiebreaker (`18 * exp(-h / 168)`).

---

### 4.6 Active Learning XP Economy & Weekend-Grace Streaks (`apps/web/src/lib/feed.ts`)
- **Anti-Click-Farming Ratio (`5 : 1`):** Passive read = `+5 XP` (deduplicated via `ReadEvent` composite PK `(userId, postId)`). Active synthesis = `+15 XP` (question / reply / highlight / peer upvote received) to `+25 XP` (Analysis / Apply It / Debate thread, or answering a peer's question).
- **Atomic Persistence:** `awardActiveLearningXP` and `logReadAndAwardXP` execute `XpEvent` + `ReadEvent` + `User` updates inside a single `prisma.$transaction`.
- **Leveling Curve:** Advancing from Level $L$ requires $L \times 100$ XP; cumulative XP for Leaderboard $= \frac{(L - 1)L}{2} \times 100 + \text{xp}$.
- **Weekend Grace (`computeNextStreak`):** If `1 < diffDays <= 3` and every skipped calendar day is Saturday (`6`) or Sunday (`0`), the streak increments instead of resetting.
- **Invariant (Future Relevance Feedback `DTR-018`):** Relevance votes on timeline links must **NEVER** award XP, preventing click-farming corruption of ground-truth relevance labels.

---

## 5. Algorithm Modification Playbook (Safe Tuning Guide)

Whenever a developer modifies ANY weight, regex, threshold, or pool size, follow this exact protocol to avoid silent regressions.

### 5.1 Parameter Coupling & Sensitivity Matrix

| If You Modify... | File(s) | Downstream Risk / Coupling | Required Guard / Verification |
| :--- | :--- | :--- | :--- |
| Freshness amplitude (`115`) or half-life (`144h`) | `feed.ts` | Increasing amplitude `>140` or shortening half-life `<72h` lets hourly news wires overpower weekly engineering blogs. | Verify `feed.test.ts` ("prioritize technical engineering over funding/fluff" + "favor fresh over stale 45d"). |
| `engineering` vs. `research` tier bonus (`+65`) | `contentSignal.ts` | Any asymmetry breaks non-software domain parity (chemical, dairy, materials, energy, biotech). | Keep `engineering === research`. Verify `feed.test.ts` non-software parity test. |
| `BUSINESS_OR_FLUFF_PATTERNS` or cutoff (`75`) | `contentSignal.ts` | Over-broad keywords (e.g., bare `"grant"` or `"market"`) false-positive real research papers. | Test against 5 real technical titles containing borderline words; preserve the `techHits >= 3` cushion rule. |
| `learning` (`115`) vs. `core` (`95`) weights / caps | `feed.ts` | Removing caps (`210`/`185`) lets posts with 5 weak tags jump ahead of `isBusinessOrFluff` penalties. | Keep max tag-intent score `< 250` and `learning > core` when `focus=all`. |
| `computeLineageSimilarity` floor (`0.14`) or `bridges` semantic floor (`0.06`) | `attention.ts` | Lowering below `0.05` introduces noisy keyword-coincidence bridges; raising above `0.25` empties timelines on niche domains. | Run `classifier.test.ts` + `feed.test.ts` temporal lineage test; inspect 10 real articles across all 5 verticals. |
| `TAXONOMY_TAGS` keywords or `STOPWORDS` | `taxonomy.ts`, `classifier.ts` | Changing keywords alters future `PostTag` & `termVector` values; existing rows keep old vectors unless backfilled. | Run `pnpm --filter @repo/db run db:seed` and check `classifier.test.ts` cross-domain SpaceX & non-tech tests. |
| `Per-source diversity cap` (`1` in top `10`, `2` in top `24`) | `feed.ts` | Relaxing top-10 cap causes single-source feed flooding after a batch ingest. | Must satisfy `feed.test.ts` top-10 single-source cap assertion. |

### 5.2 Mandatory 6-Step Algorithm Change Protocol
1. **Baseline First:** Record current behavior (or add a failing unit test reproducing the exact mis-ranked article pair).
2. **Isolate Pure Logic:** Keep all scoring math pure and deterministic (accept `now: Date` as parameter; zero hidden `Date.now()` or DB calls inside scoring functions).
3. **Preserve Caps & Parity:** Verify the Parameter Coupling Matrix above (especially `engineering === research`, fluff demotion > followed source boost, and top-10 source cap = 1).
4. **Add/Update Unit Tests:** Cover the new behavior in `apps/web/__tests__/feed.test.ts`, `classifier.test.ts`, or `search.test.ts`.
5. **Sync ALL Private Engineering Docs:** Update `docs/internal/SYSTEM_DESIGN.md`, `docs/internal/system-design-interactive.html` (if weights/formulas changed), `docs/internal/ALGORITHMS_AND_IP.md`, `docs/internal/DECISIONS_AND_TRADEOFFS.md` (with timestamped rationale), and `docs/internal/DEVLOG.md`. **Never** copy weights/math into public `CHANGELOG.md` or `releases.ts`.
6. **Run Gates:** Execute `pnpm run verify` (and `pnpm build` if routes/schema changed) before committing and pushing.

---

## 6. Security Architecture & Threat Model

### 6.1 Defense-in-Depth Trust Boundaries

```mermaid
flowchart TD
    INTERNET["Untrusted Internet / User Requests"]

    subgraph Edge["Layer 1: Request Validation & Auth Gates"]
        AUTH_G["NextAuth v4 JWT + scrypt\n(Dev Sandbox disabled in PROD)"]
        CRON_G["Cron Bearer CRON_SECRET\n+ 25s Manual Cooldown"]
        SSRF_G["SSRF Guard (/api/sources/submit)\nHTTP(S) only · Block loopback/RFC1918/169.254/.local"]
    end

    subgraph App["Layer 2: Application & Data Boundaries"]
        OWN_G["User Ownership Scoping\n(WHERE userId = session.user.id)"]
        LIC_G["License Policy Gate\n(contentHtml returned ONLY if policy === 'open')"]
        IP_G["CI/Hook IP Boundary\n(scripts/verify-all.sh regex + zero docs/internal imports)"]
    end

    subgraph ClientSec["Layer 3: Browser & Extension Hardening"]
        SW_G["sw.js v2 Safety\n(Never caches /_next/ or /api/;\nunregisters on localhost)"]
        MV3_G["MV3 Extension Strict CSP\n(Zero inline scripts, static PNG icons)"]
    end

    INTERNET --> AUTH_G --> OWN_G
    INTERNET --> CRON_G
    INTERNET --> SSRF_G
    OWN_G --> LIC_G
    IP_G -. static gate .-> App
    SW_G -. client boundary .-> INTERNET
    MV3_G -. client boundary .-> INTERNET
```

### 6.2 Security Control Matrix (Verified Against Live Code)

| Surface | Threat | Implemented Control | Exact Code Path | Residual Risk / Next Hardening |
| :--- | :--- | :--- | :--- | :--- |
| **Password Auth** | Credential stuffing, rainbow tables, timing oracle | Node native `crypto.scryptSync` (`16B` CSPRNG salt, `64B` derived key) + `crypto.timingSafeEqual`; min 8-char password; lowercased trimmed email. | `apps/web/src/lib/password.ts`, `apps/web/src/app/api/auth/register/route.ts` | Add per-IP/per-email rate limiting (Upstash Redis or Vercel WAF) before large public launch. |
| **Dev Sandbox Bypass** | Unauthorized admin/test login in production | `isDevSandboxEnabled` is strictly `NODE_ENV !== "production" || ENABLE_DEV_SANDBOX === "true"`; `/login` is dynamic SSR so button never renders in prod. | `apps/web/src/lib/auth.ts`, `apps/web/src/app/login/page.tsx` | Keep `ENABLE_DEV_SANDBOX` unset in Vercel Production env vars. |
| **OAuth Account Linking** | Account takeover via unverified OAuth email | `allowDangerousEmailAccountLinking: true` enabled ONLY for GitHub & Google (both verify email ownership); placeholder secrets rejected via `isRealSecret()`. | `apps/web/src/lib/auth.ts` | Never enable `allowDangerousEmailAccountLinking` on any future OAuth provider that does not guarantee verified emails. |
| **Custom RSS SSRF** | Probing cloud metadata (`169.254.169.254`), `localhost`, or internal VPCs via `/api/sources/submit` | Requires authenticated session; `isSafePublicUrl()` enforces `http:`/`https:` and blocks `localhost`, `127.0.0.1`, `::1`, `10.*`, `192.168.*`, `169.254.*`, `172.16–31.*`, `.local`, `.internal`; 8s `AbortController` timeout. | `apps/web/src/app/api/sources/submit/route.ts` | **Hardening TODO:** Resolve DNS (`dns.lookup`) before fetch and re-validate resolved IPv4/IPv6 + disable HTTP redirects to private IPs to prevent DNS rebinding / 302-to-metadata SSRF. |
| **XSS in Open-Access Reader** | Malicious `<script>` / event handlers inside third-party RSS XML | `contentHtml` is ONLY persisted for 20 trusted `open` sources (arXiv, bioRxiv, GitHub Releases, PLOS, NASA/NREL) and passed through Mozilla Readability in `packages/ingest`. | `packages/ingest/index.ts`, `apps/web/src/app/api/posts/[id]/route.ts` | **Hardening TODO:** Add `DOMPurify` / `sanitize-html` pass inside `apps/web/src/lib/ingest.ts` as well (serverless regex parser passes `rawHtml` for `open` feeds without Readability) so serverless sync has identical HTML sanitization guarantees as CLI ingest. |
| **Cron / Sync DoS** | Exhausting Neon compute or outbound bandwidth via `/api/ingest` | `GET` requires `Bearer ${CRON_SECRET}` (or authenticated user / `x-vercel-cron: 1`); `POST` requires session + `25s` cooldown; `maxDuration = 60`. | `apps/web/src/app/api/ingest/route.ts` | In-memory `lastManualSyncAt` resets across cold Lambda instances; back with DB timestamp or Redis if public user base grows. |
| **Proprietary IP Leak** | Accidentally shipping internal ranking math or `docs/internal/` into client bundle | Automated `scripts/verify-all.sh` blocks any `docs/internal` import in `apps/web/src/`, blocks internal formula keywords in public files, and blocks `docs/internal` artifacts in `apps/web/public/`. Enforced by `.agents/hooks/pre-push-guard.mjs` and `.githooks/pre-push`. | `scripts/verify-all.sh`, `.agents/hooks/pre-push-guard.mjs`, `.githooks/pre-push` | Keep GitHub repository **Private**; never expose admin diagnostics without strict `ADMIN_EMAIL` server-side session checks. |
| **Service Worker Poisoning** | Stale JS hydration crashes or leaking authenticated API responses across shared devices | `sw.js` (`v2`) strictly skips `/_next/` and `/api/`; only caches `/icons/*` and `/offline`; `PwaRegistrar.tsx` unregisters SW on `localhost`/`127.0.0.1`. | `apps/web/public/sw.js`, `apps/web/src/components/PwaRegistrar.tsx` | Verified automatically on every push by `scripts/verify-all.sh`. |

---

## 7. Known Scaling Limits & Planned Backend Evolution

| Bottleneck | Current Safe Ceiling | Planned Upgrade Path |
| :--- | :--- | :--- |
| Prisma `contains` multi-token search | ~50,000 posts | Migrate to PostgreSQL generated `tsvector` + `GIN` index (zero new infrastructure). |
| GitHub Actions private-repo minutes | ~350 feeds (currently ~285/2,000 mins/mo) | Move `packages/ingest` to dedicated \$5–\$10/mo worker container with per-source adaptive polling intervals. |
| Lexical TF-IDF Lineage recall on synonyms | ~25,000 posts | Hybridize `computeLineageSimilarity` with Neon `pgvector` dense embeddings + pairwise relevance feedback audit (`DTR-018`). |
| Serverless `open` HTML sanitization | 20 trusted open sources | Add `sanitize-html` allowlist in `apps/web/src/lib/ingest.ts` + post-DNS SSRF IP validation in `/api/sources/submit`. |
