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
* **Split Output (`getRelatedArticles`)**:
  * **Continuations** (`primaryDomain === anchorDomain || attentionScore >= 0.28`): deepens the current concept in flow.
  * **Cross-Domain Bridges** (`primaryDomain !== anchorDomain && semanticOnly >= 0.06`): surfaces adjacent-discipline transfer articles.

---

## 3. Career-Resilience Feed Ranking Engine

* **File**: `apps/web/src/lib/feed.ts` (`rankPosts`, `computeRecencyScore`).
* **Scoring Breakdown**:
  1. **Exponential Freshness Curve**:
     $$\text{Freshness} = 135 \cdot e^{-\text{hoursAge} / 64} - \begin{cases} 0 & \text{hoursAge} \le 336 \\ \min(200, (\text{hoursAge} - 336) \cdot 0.25) & \text{hoursAge} > 336 \end{cases}$$
  2. **Two-Intent Topic Weights (`UserTag.intent`)**:
     * `"learning"` (*Want to Learn Next*): `+110 * postTag.weight` (capped at `+220`)
     * `"core"` (*Current Industry*): `+45 * postTag.weight` (capped at `+135`)
  3. **Cross-Domain Richness Bonus**: `+18` if `origin === "content"` matches `>= 2` distinct domains.
  4. **Contextual Attention Continuity**: `+55 * maxAttn` against the user's last 3 read anchor articles.
  5. **Followed Source Boost**: `+75` if user follows `post.sourceId`.
  6. **Active Synthesis Signal**: `insightThreads * 6 + comments * 3 + likes * 2 + reposts * 2` (capped at `+40`).
  7. **Read Demotion**: `-130` for already-read posts.
  8. **Per-Source Diversity Cap**: Max `2` articles from the same `sourceId` in the top `12` slots (overflow deferred below slot 12) so single blogs cannot spam without fracturing topic coherence.
* **Daily Briefing Mode (`tab=briefing`)**: Filters unread articles only and returns top `8` ranked items for finite calm closure.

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
