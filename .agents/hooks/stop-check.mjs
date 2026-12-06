#!/usr/bin/env node
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");

function respond(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
  process.exit(0);
}

let payload = {};
try {
  const raw = fs.readFileSync(0, "utf8");
  if (raw.trim()) payload = JSON.parse(raw);
} catch {
  respond({});
}

// Never loop on forced continuations or non-normal exits
if (
  payload.continuationActive === true ||
  payload.terminationReason !== "NO_TOOL_CALL" ||
  payload.fullyIdle === false
) {
  respond({});
}

try {
  const status = execSync("git status --porcelain", {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });

  const dirtyFiles = status
    .split(/\r?\n/)
    .map((line) => line.slice(3).trim())
    .filter(Boolean);

  const dirtyCode = dirtyFiles.some(
    (f) => f.startsWith("apps/") || f.startsWith("packages/")
  );
  const dirtyDevlog = dirtyFiles.includes("docs/internal/DEVLOG.md");

  if (dirtyCode && !dirtyDevlog) {
    respond({
      decision: "continue",
      reason:
        "CoreFeed stop guard: uncommitted code changes exist under apps/ or packages/ without a docs/internal/DEVLOG.md update. Run `pnpm run verify` and update `docs/internal/DEVLOG.md` (and `CHANGELOG.md` / `apps/web/src/lib/releases.ts` if user-facing) before concluding.",
    });
  }
} catch {
  // Ignore git errors outside repo
}

respond({});
