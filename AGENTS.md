# CoreFeed — Agent Engineering Charter (`AGENTS.md`)

This file defines mandatory rules, architectural invariants, and repetitive quality gates for **all AI coding agents** (Antigravity, Claude Code, Codex, Cursor) and contributors operating in the CoreFeed monorepo.

---

## 1. Repository Map

- `apps/web/` — Next.js 14 App Router SaaS web app (`src/app/`, `src/components/`, `src/lib/`, `public/sw.js`).
- `apps/extension/` — Manifest V3 Chrome/Edge/Brave New-Tab launcher extension.
- `packages/db/` — Prisma schema (`prisma/schema.prisma`), Neon Prisma proxy (`index.ts`), 20-domain taxonomy (`taxonomy.ts`), content classifier (`classifier.ts`), and global feed seeder (`seed.ts`).
- `packages/ingest/` — CLI RSS/Atom + Mozilla Readability ingestion worker (`index.ts`).
- `docs/internal/` — **Private** developer documentation (`SYSTEM_DESIGN.md`, `system-design-interactive.html`, `ARCHITECTURE.md`, `DEVLOG.md`, `ALGORITHMS_AND_IP.md`, `DECISIONS_AND_TRADEOFFS.md`).
- `scripts/` & `.agents/` & `.githooks/` — Verification scripts and automated agent/Git hooks.

---

## 2. Mandatory Pre-Push Workflow (Every Single Run)

Before running `git commit` or `git push` after ANY code change, you **MUST** complete all 4 steps in order:

1. **Update Internal Logs & Engineering Design Docs:**
   - Always add a concise chronological entry to `docs/internal/DEVLOG.md` documenting what changed, any bug root causes/fixes, and any schema changes.
   - **Always update `docs/internal/SYSTEM_DESIGN.md`** (and sync `docs/internal/system-design-interactive.html` whenever formulas, weights, diagrams, or security controls change) on ANY change to `packages/db/`, `packages/ingest/`, `apps/web/src/lib/`, or `apps/web/src/app/api/` (**enforced by pre-push hooks**).
   - Update `docs/internal/DECISIONS_AND_TRADEOFFS.md` with an accurate timestamp (`YYYY-MM-DD HH:MM:SS +0530`) whenever architectural, algorithmic, UX, legal, cost, security, or monetization options and tradeoffs are analyzed or decided.
   - Update `docs/internal/ARCHITECTURE.md` whenever API endpoints, database models/indexes, caching layers, or monorepo directories change.
   - Update `docs/internal/ALGORITHMS_AND_IP.md` whenever ranking weights, classifier rules, attention math, or XP mechanics change.
2. **Update Public Release Notes (User-Facing Changes Only):**
   - Add a clean, outcome-focused entry to `CHANGELOG.md` and `apps/web/src/lib/releases.ts`.
   - **Zero IP leakage** (see Section 3).
3. **Run Automated Verification (`pnpm run verify` + `pnpm build`):**
   - Run `pnpm run verify` (offline unit tests + `tsc --noEmit` + IP hygiene & Service Worker checks).
   - Run `pnpm build` whenever pages, API routes, Prisma schema, or Next.js config changed.
4. **Keep Local Dev Server Healthy:**
   - If you stopped `pnpm dev` before running `pnpm build`, restart it cleanly when done.

> Enforced automatically by `.agents/hooks.json` (Antigravity `PreToolUse` & `Stop` hooks) and `.githooks/pre-push`.

---

## 3. Strict IP Protection & Security Invariants

1. **Public vs. Private IP Boundary:**
   - **NEVER** import anything from `docs/internal/` into `apps/web/`.
   - **NEVER** expose internal ranking formulas, TF-IDF math, attention equations, decay constants, or XP calculation tables in public UI copy, `README.md`, `CHANGELOG.md`, or `apps/web/src/lib/releases.ts`.
   - Public copy must describe **user outcomes only**.
2. **Production Auth Gate:**
   - `Dev Sandbox` (`id: "dev-sandbox"`) in `apps/web/src/lib/auth.ts` MUST stay disabled when `NODE_ENV === "production"` (unless `ENABLE_DEV_SANDBOX="true"` is explicitly set).
   - Never log secrets or commit real `.env` credentials.
3. **SSRF & Input Safety:**
   - Keep private-IP/localhost SSRF blocking intact in `/api/sources/submit`.
   - Keep `scrypt` salted hashing + `timingSafeEqual` in `apps/web/src/lib/password.ts`.

---

## 4. Performance, Database & Build Invariants

1. **Never Select `Post.contentHtml` in List Queries:**
   - Endpoints like `/api/feed`, `/api/history`, and `/api/posts/[id]/related` must omit `contentHtml`. Full article HTML is fetched lazily via `GET /api/posts/[id]` with hover-prefetch.
2. **Prisma Schema Changes:**
   - Whenever modifying `packages/db/prisma/schema.prisma`, run `pnpm --filter @repo/db run db:push` (to sync Neon DB and regenerate Prisma Client) before testing or building.
   - Keep `binaryTargets = ["native", "rhel-openssl-3.0.x"]` intact for Vercel serverless compatibility.
3. **TypeScript ES5 Target Constraint:**
   - `apps/web/tsconfig.json` compiles without `downlevelIteration`. Always wrap `Set` / `Map` spreads in `Array.from(...)` (e.g., `Array.from(new Set(items))`).
4. **Vitest Module Resolution:**
   - Inside `apps/web/src/lib/`, prefer relative imports (`./password`, `./search`, etc.) for modules imported by root Vitest unit tests so both Next.js and Vitest resolve them cleanly.
5. **Service Worker Hydration Safety (`apps/web/public/sw.js`):**
   - **NEVER** cache `/_next/` JS/CSS chunks or `/api/` responses in `sw.js`. Only cache `/icons/*` and `/offline`.
   - Keep `PwaRegistrar.tsx` unregistering service workers on `localhost`/`127.0.0.1` so `next dev` unhashed chunks never cause React hydration mismatches.
6. **Manifest V3 Extension Rules (`apps/extension/`):**
   - Never use inline `<script>` tags (strict MV3 CSP).
   - Every icon referenced in `manifest.json` must be a real PNG at its exact declared pixel dimensions (`16`, `48`, `128`).
7. **Zero Mocks / Placeholders:**
   - All product features must work end-to-end against real Neon PostgreSQL data and live RSS feeds.

---

## 5. Quick Command Reference

```bash
pnpm run verify                     # Offline unit tests + typecheck + IP/SW hygiene checks
pnpm run test:unit                  # Vitest offline unit suites
pnpm run typecheck                  # TypeScript check in apps/web
pnpm build                          # Prisma generate + Next.js production build
pnpm --filter @repo/db run db:push  # Sync Prisma schema to Neon DB
pnpm --filter @repo/db run db:seed  # Sync 20-domain taxonomy & 72 verified global sources
pnpm --filter @repo/ingest start    # Run live RSS + Readability ingestion
pnpm run hooks:install              # Enable .githooks/pre-push for this clone
```
