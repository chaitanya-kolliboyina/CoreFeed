# CoreFeed

**CoreFeed** is a cross-disciplinary engineering and deep-tech intelligence platform designed to help developers, researchers, and builders stay current in their core field while intentionally learning new domains — without doomscrolling.

Live app: **[corefeed-plum.vercel.app](https://corefeed-plum.vercel.app)** · Public release notes: **[CHANGELOG.md](./CHANGELOG.md)**

---

## Key Capabilities

- **5 Focused Technical Verticals (100 Verified Publications):** Dense coverage across *AI & Computing Systems*, *Semiconductors, Silicon & HPC*, *Energy, Grid & Process Chemistry*, *Bioengineering, CompBio & Food Science*, and *Quantum, Space, Robotics & Neuro*.
- **Zero-Login Live Reading (`/explore` & `/`):** Visitors can browse, filter, search, and read full cleaned articles immediately without signing in.
- **Custom Niche Journals (Any RSS / Atom Feed):** Specialists in niche disciplines (petrochemical process engineering, dairy science, structural metallurgy, agronomy, university lab feeds) can plug in any RSS/Atom URL directly inside CoreFeed.
- **Editorial Paper (Light) & Obsidian (Dark) Themes:** Instant top-bar theme switcher designed for comfortable long-form technical reading.
- **Two-Intent Personalization:** Separate your *Core Specialty* from the *Skills to Learn* next, with a one-click focus toggle and a finite **Daily Briefing**.
- **In-App Reader Drawer & Engineering Notebook:** Read cleaned full articles in a slide-over drawer, discover connected follow-up reads, highlight key passages with personal notes into a searchable **Notebook**, and organize **Bookmarks** into custom folders.
- **Active Learning Insight Threads:** Post structured analyses, practical applications, questions, and debates directly on articles while tracking per-domain Mastery progress and weekend-grace streaks.
- **Multi-Word Search, Sort Controls & Pinned Custom Feeds:** Relevance-ranked search across articles, authors, domains, Discussions, Notebook, History, and Leaderboard; `Smart` / `Latest` / `Shuffle` sort modes; `Hide Read` toggle; and one-click sidebar **Pinned Feeds**.
- **Installable Mobile PWA & Browser New-Tab Extension:** Install on Android/desktop via Web App Manifest or load the Manifest V3 Chrome/Edge/Brave new-tab launcher from [`apps/extension`](./apps/extension/README.md).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Web App** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS |
| **Database & ORM** | Neon PostgreSQL + Prisma ORM (`@repo/db`) |
| **Authentication** | NextAuth v4 — Email & Password (salted `scrypt`), GitHub OAuth, Google OAuth |
| **Ingestion** | RSS/Atom + Mozilla Readability (`@repo/ingest`), Vercel Cron & GitHub Actions |
| **Browser Extension** | Manifest V3 New-Tab Extension (`apps/extension`) |
| **Testing** | Vitest (unit & integration), Playwright (E2E) |
| **Hosting** | Vercel (Web + Cron) + Neon (PostgreSQL) |

---

## Monorepo Structure

```text
CoreFeed/
├── apps/
│   ├── web/              # Next.js 14 App Router SaaS application & REST APIs
│   └── extension/        # Manifest V3 Chrome/Edge/Brave new-tab extension
├── packages/
│   ├── db/               # Prisma schema, Neon client, 20-domain taxonomy, classifier, seed
│   └── ingest/           # Live RSS + Readability ingestion worker
├── scripts/              # Automated verification & IP hygiene scripts
├── .agents/              # Antigravity lifecycle hooks (pre-push & stop guards)
├── .githooks/            # Git pre-push enforcement hook
├── docs/internal/        # Private engineering logs, architecture & IP specs (never imported by web)
├── AGENTS.md             # Canonical AI-agent rules & workflow charter
├── CLAUDE.md             # Claude Code entrypoint referencing AGENTS.md
└── CHANGELOG.md          # Public user-facing release notes
```

---

## Getting Started

### 1. Prerequisites
- Node.js 20+
- `pnpm` 9+
- PostgreSQL database (e.g., [Neon](https://neon.tech))

### 2. Environment Variables
Create `.env` (root) and `apps/web/.env`:

```bash
DATABASE_URL="postgresql://..."
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="generate-a-long-random-secret"

# Optional OAuth providers (Email & Password works without these)
GITHUB_ID=""
GITHUB_SECRET=""
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""

# Optional cron protection for GET /api/ingest
CRON_SECRET=""
```

### 3. Install, Push Schema, Seed & Run
```bash
pnpm install
pnpm --filter @repo/db run db:push
pnpm --filter @repo/db run db:seed
pnpm --filter @repo/ingest start
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Browser New-Tab Extension (Optional)
1. Open `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
2. Enable **Developer mode** → click **Load unpacked** → select `apps/extension`.
3. Use the top-right toggle on the new tab to switch between **Hosted** and **Local :3000**.

---

## Development, Testing & Agentic Hooks

Enable the repository Git hooks once after cloning:

```bash
pnpm run hooks:install
```

### Verification Commands
```bash
pnpm run test:unit    # Run fast offline Vitest unit suites
pnpm run typecheck    # Run strict TypeScript check across apps/web
pnpm run verify       # Run unit tests + typecheck + IP hygiene & SW safety checks
pnpm build            # Regenerate Prisma Client + full Next.js production build
pnpm test             # Full Vitest suite (including live DB integration tests)
```

### Automated Quality & Documentation Gates
- **Agent Rules:** [`AGENTS.md`](./AGENTS.md) and [`CLAUDE.md`](./CLAUDE.md) define repository conventions, IP boundaries, and mandatory pre-push checks.
- **Antigravity Hooks:** [`.agents/hooks.json`](./.agents/hooks.json) enforces pre-push verification and reminds agents to update logs/docs before finishing code changes.
- **Git Pre-Push Hook:** [`.githooks/pre-push`](./.githooks/pre-push) runs `pnpm run verify` and verifies that `docs/internal/DEVLOG.md` is updated whenever code under `apps/` or `packages/` changes.

---

## Documentation & Release Policy

- **Public Release Notes:** User-facing changes live in [`CHANGELOG.md`](./CHANGELOG.md) and `/changelog` (`apps/web/src/lib/releases.ts`) — outcomes only, zero internal IP or formula details.
- **Private Internal Docs:** Architecture diagrams, bug postmortems, operational runbooks, and proprietary ranking/scoring specifications live exclusively in `docs/internal/`.

## License

See [LICENSE](./LICENSE).
