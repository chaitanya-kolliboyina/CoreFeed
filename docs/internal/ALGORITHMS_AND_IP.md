# CoreFeed — Internal Algorithms, Ranking & IP Specification

> **CONFIDENTIAL — DEVELOPER / FOUNDER ONLY**
> Do **not** import files from `docs/internal/` into `apps/web`, and do **not** expose internal weights, scoring formulas, or implementation techniques on public pages or `/changelog`. Keep this repository **Private**.

---

## 1. Multi-Domain Taxonomy & Weighted Content Classifier

* **Source of truth**: `packages/db/taxonomy.ts` & `packages/db/classifier.ts`
* **Hierarchy**: 4 Macro-Pillars → 20 Independent Domains → 51 Granular Sub-Topics (`Tag.pillar`, `Tag.domain`, `Tag.slug`).
* **Classification Scoring**:
  * Every ingested article is scanned across all sub-topic keyword dictionaries using word-boundary regexes (multi-word/hyphenated technical phrases receive a `1.8×` multiplier).
  * Field weights:
    * `title`: `3.0×`
    * `excerpt`: `1.5×`
    * `bodyText` (first 4,000 chars): `0.6×`
  * Inclusion threshold: `score >= 2.2` OR (`distinctMatched >= 2 && score >= 1.8`).
  * Top 7 matching tags are normalized to `weight ∈ [0.45, 1.0]` relative to `topScore` and persisted to `PostTag(weight, origin: "content")`. Source baseline tags are merged at `weight: 0.65, origin: "source"` so cross-domain articles natively link all relevant domains.

---

## 2. Sparse TF-IDF Vectorizer & Article-to-Article Attention Engine

* **Files**: `packages/db/classifier.ts` (`buildTermVector`), `apps/web/src/lib/attention.ts`, `apps/web/src/app/api/posts/[id]/related/route.ts`.
* **Vector Construction (`Post.termVector`, JSONB in PostgreSQL)**:
  * Tokenizes `title` (`3.0×`), `excerpt` (`1.5×`), and `bodyText` (`0.5×`) after stopword removal.
  * Domain vocabulary boost: tokens present in the 20-domain technical lexicon receive a `2.4×` domain-IDF boost; technical bigrams (`a_b`) from title/excerpt receive `1.4×`.
  * Log-scaled TF (`1 + ln(raw)`), truncated to top **45** terms, then **L2-normalized** so cosine similarity is an exact $O(\min(|A|, |B|))$ dot product.
* **Scaled Attention Formula**:
  $$\text{Attn}(q, k) = 0.60 \cdot \cos(v_q, v_k) + 0.25 \cdot \text{WeightedTagOverlap}(q, k) + 0.15 \cdot e^{-\text{ageHours}_k / 336}$$
* **Temporal Lineage & Connected Reading (`computeLineageSimilarity` & `getRelatedArticles`)**:
  * Computes time-invariant lineage similarity so older foundational predecessors are never buried by freshness decay:
    $$\text{LineageSim}(q, k) = 0.55 \cdot \cos(v_q, v_k) + 0.25 \cdot \text{WeightedTagOverlap}(q, k) + 0.18 \cdot \text{TitleEntityOverlap}(q, k) + 0.08 \cdot \mathbb{I}[\text{sameSource}]$$
  * Dual-pool indexed lookup in `/api/posts/[id]/related` and `/api/explore/[id]/related` fetches up to `180` topic/source-matched articles across full DB history + `100` recent cross-domain candidates (filtered for `!isBusinessOrFluff`).
  * Splits linked articles into 3 reader tracks:
    1. **Newer Updates (`newerUpdates`)**: `candidate.publishedAt > anchor.publishedAt + 1h` — follow-up releases, benchmarks, and newer developments (`+Xd newer`).
    2. **Foundational Predecessors (`predecessors`)**: `candidate.publishedAt < anchor.publishedAt - 1h` (plus `+0.05` substantive depth boost for `wordCount >= 600`) — earlier background & prior architecture (`Xd earlier`).
    3. **Cross-Domain Bridges (`bridges`)**: `primaryDomain !== anchorDomain && (semanticOnly >= 0.06 || entityOverlap >= 0.20)`.

---

## 3. Tech-First Career-Resilience Feed Ranking Engine

* **Files**: `apps/web/src/lib/contentSignal.ts`, `apps/web/src/lib/feed.ts` (`rankPosts`, `buildDailyBriefing`, `rankPopularPosts`, `computeRecencyScore`).
* **Balanced 3-Pool Candidate Retrieval (`/api/feed` & `/feed` SSR)**:
  * Pulls up to `110` Core Stack posts + `130` Skills-to-Learn posts + `100` global posts in parallel and deduplicates them — eliminating starvation where high-frequency news wires previously pushed slower weekly engineering blogs out of the top 160 rows.
* **Tech-First Content Signal (`evaluateContentSignal`)**:
  * **Source Authority Tiers**: `engineering` (`+65`) and `research` (`+65`) are scored as strict equals (so peer-reviewed chemical, dairy, materials, energy, biotech, neuroscience, and physics journals compete on equal footing with software blogs); `tech-trade` (`+18`), `general-news` (`-35`).
  * **Cross-Disciplinary Technical Density**: Symmetrical regex lexicon covering all 20 domains (software/systems, AI/RecSys, silicon/VLSI, energy/nuclear/grid, chemical/petrochemical catalysis, materials/civil/mechanical, aerospace/robotics, biotech/biochemistry/compbio, food/agri/dairy process science, quantum, neuroscience/cognition, and mathematics) scanning title (`2×`) and excerpt (`1×`) (up to `+50`).
  * **Business / VC Funding / PR / Pop-Fluff Demotion**: Regex detector for funding rounds, valuations, contracts, CEO interviews, layoffs, politics, entertainment trailers, and pop-psychology clickbait (`-75` to `-200`, half-cushioned if the post has `>= 3` deep technical hits). Articles remain searchable and accessible in `Latest` / channel views without hijacking core engineering feeds.
  * **Substantive Depth Bonus**: `wordCount >= 1000` (`+28`), `>= 400` (`+16`), short non-research blurbs `< 110w` (`-26`).
* **Scoring Breakdown (`rankPosts`)**:
  1. **Exponential Freshness Curve (6-day half-life)**:
     $$\text{Freshness} = 115 \cdot e^{-\text{hoursAge} / 144} - \begin{cases} 0 & \text{hoursAge} \le 504 \\ \min(180, (\text{hoursAge} - 504) \cdot 0.20) & \text{hoursAge} > 504 \end{cases}$$
  2. **Balanced Two-Intent Weights (`UserTag.intent` + `focus` lens)**:
     * `"learning"` (*Skills to Learn*): `+115 * postTag.weight` (capped at `+210`; `+150 * w` when `focus=learning`)
     * `"core"` (*Core Stack*): `+95 * postTag.weight` (capped at `+185`; `+150 * w` when `focus=core`)
     * Zero-match damping (`-55`) when user has interests and a post matches neither Core, Learning, nor followed sources.
     * Core/Learning interleaving (`Learning → Core → Bridge/Top`) when `focus=all` and user has both intents configured.
  3. **Cross-Domain Richness Bonus**: `+20` if `origin === "content"` matches `>= 2` distinct domains (non-fluff only).
  4. **Contextual Attention Continuity**: `+55 * maxAttn` against the user's last 3 read anchor articles (non-fluff only).
  5. **Followed Source Boost**: `+70` if user follows `post.sourceId`.
  6. **Active Synthesis Signal**: `insightThreads * 6 + comments * 3 + likes * 2 + reposts * 2` (capped at `+40`).
  7. **2-Hour Rolling Rotation Jitter**: Deterministic `±16` jitter for unread posts so `For You` stays alive across sessions without jumping mid-scroll.
  8. **Read Demotion**: `-150` for already-read posts.
  9. **Strict Per-Source Diversity Cap**: Max `1` article per `sourceId` in the top `10` slots, max `2` in top `24`.
* **Distinct Mode Algorithms**:
  * **Daily Briefing (`buildDailyBriefing`)**: Curates `8` unread non-fluff articles (`3 Core Stack + 3 diverse-domain Skills to Learn + 2 Deep Dives >= 600w`), strictly `1` per source, rotated by daily UTC seed.
  * **Popular (`rankPopularPosts`)**: Ranks by `engagement + 1.25 * contentSignal + crossDomainBonus + 14-day recency`, enforcing max `1` post per source in top `10`.
  * **Deep Dives**: `wordCount >= 700` ranked by `rankPosts` with `isBusinessOrFluff` filtered out.

---

## 4. Active Learning XP Economy & Healthy Gamification

* **Files**: `apps/web/src/lib/feed.ts`, `apps/web/src/app/api/threads/**`, `apps/web/src/app/api/user/mastery/route.ts`.
* **XP Weights** (deliberately minimizes passive click farming):
  * Passive read (`/api/posts/[id]/read`): `+5 XP`
  * Ask a technical question (`kind: "question"`, min 20 chars): `+15 XP`
  * Publish Analysis / Application / Debate thread (min 40 chars): `+25 XP`
  * Answer a Question thread (min 15 chars): `+25 XP`
  * Reply to an Analysis/Debate thread (min 15 chars): `+15 XP`
  * Receive an upvote from another user (`/api/threads/[id]/upvote`): `+15 XP` to author (self-upvotes excluded).
* **Leveling**: Level $L$ requires $L \times 100$ XP to advance; cumulative total XP $= \frac{(L - 1)L}{2} \times 100 + \text{xp}$.
* **Domain Mastery (`/api/user/mastery`)**: Aggregates reads (`+5`), threads (`+15/+25`), and replies (`+20`) across each distinct `Tag.domain` (`level = floor(domainXp / 50) + 1`).
* **Weekend Grace Streaks (`computeNextStreak`)**: Preserves streaks when every skipped calendar day between `lastReadDate` and `today` falls on Saturday or Sunday (`diffDays <= 3`).

---

## 5. Security & Production Boundaries

* **Dev Sandbox Auth Gating** (`apps/web/src/lib/auth.ts`): `isDevSandboxEnabled` is `true` only when `NODE_ENV !== "production"` (or explicit `ENABLE_DEV_SANDBOX="true"`). Production deployments expose OAuth providers only.
* **SSRF Protection on Feed Submission** (`apps/web/src/app/api/sources/submit/route.ts`): Restricts URLs to public HTTP/HTTPS hosts, rejecting `localhost`, RFC1918 private subnets, link-local metadata IPs (`169.254.*`), and `.local`/`.internal` domains before live XML fetch (8s abort timeout).
* **Cron Authorization** (`apps/web/src/app/api/ingest/route.ts`): `GET` validates `Bearer ${CRON_SECRET}` or Vercel Cron header; `POST` requires an authenticated session with a 2-minute cooldown.
