# CLAUDE.md

Read and follow [`AGENTS.md`](./AGENTS.md) as the single source of truth for CoreFeed architecture, coding invariants, IP protection rules, and the mandatory pre-push documentation/testing workflow.

## Essential Commands

- `pnpm run verify` — Run offline unit tests, TypeScript typecheck, and IP/Service Worker hygiene checks (required before every commit/push).
- `pnpm build` — Generate Prisma Client and verify the full Next.js 14 production build.
- `pnpm --filter @repo/db run db:push` — Push `packages/db/prisma/schema.prisma` changes to Neon DB.
- `pnpm run hooks:install` — Activate `.githooks/pre-push` so tests and doc-update checks run automatically on every `git push`.

## Mandatory Reminders

1. **Before every `git push`:** Update `docs/internal/DEVLOG.md`, **`docs/internal/SYSTEM_DESIGN.md`** (mandatory whenever backend, APIs, schema, algorithms, or security change — plus `docs/internal/system-design-interactive.html`, `DECISIONS_AND_TRADEOFFS.md`, `ARCHITECTURE.md`, `ALGORITHMS_AND_IP.md` when relevant), and public user-facing `CHANGELOG.md` + `apps/web/src/lib/releases.ts`.
2. **Never leak proprietary IP** (ranking formulas, TF-IDF math, attention weights, XP formulas) into `README.md`, `CHANGELOG.md`, `releases.ts`, or public UI components — keep all IP exclusively inside `docs/internal/`.
3. **Never cache `/_next/` or `/api/` in `apps/web/public/sw.js`**, and never select `Post.contentHtml` in feed/list queries.
