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
  respond({ decision: "allow" });
}

const cmd = String(payload?.toolCall?.args?.CommandLine || "");
if (!/\bgit\s+push\b/.test(cmd)) {
  respond({ decision: "allow" });
}

try {
  // Determine files modified in commits being pushed
  let diffOutput = "";
  try {
    diffOutput = execSync("git diff --name-only origin/main..HEAD", {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    diffOutput = execSync("git show --pretty='' --name-only HEAD", {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  }

  const changedFiles = diffOutput
    .split(/\r?\n/)
    .map((f) => f.trim())
    .filter(Boolean);

  const touchedCode = changedFiles.some(
    (f) => f.startsWith("apps/") || f.startsWith("packages/")
  );
  const touchedBackendOrAlgo = changedFiles.some(
    (f) =>
      f.startsWith("packages/db/") ||
      f.startsWith("packages/ingest/") ||
      f.startsWith("apps/web/src/lib/") ||
      f.startsWith("apps/web/src/app/api/")
  );
  const touchedDevlog = changedFiles.includes("docs/internal/DEVLOG.md");
  const touchedSystemDesign = changedFiles.includes("docs/internal/SYSTEM_DESIGN.md");

  if (touchedCode && !touchedDevlog) {
    respond({
      decision: "deny",
      reason:
        "Push blocked by CoreFeed pre-push guard: code under apps/ or packages/ changed, but docs/internal/DEVLOG.md was not updated in the commits being pushed. Update docs/internal/DEVLOG.md (and SYSTEM_DESIGN.md / DECISIONS_AND_TRADEOFFS.md / ARCHITECTURE.md / ALGORITHMS_AND_IP.md / CHANGELOG.md / releases.ts if applicable), commit, and retry.",
    });
  }

  if (touchedBackendOrAlgo && !touchedSystemDesign) {
    respond({
      decision: "deny",
      reason:
        "Push blocked by CoreFeed pre-push guard: backend, schema, API, security, or algorithm code changed (packages/db, packages/ingest, apps/web/src/lib, or apps/web/src/app/api), but docs/internal/SYSTEM_DESIGN.md was not updated. Reflect the update in docs/internal/SYSTEM_DESIGN.md (and docs/internal/system-design-interactive.html if formulas/weights/diagrams changed), commit, and retry.",
    });
  }

  // Run fast verification suite (offline unit tests + typecheck + IP & SW hygiene)
  execSync("bash ./scripts/verify-all.sh", {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });

  respond({ decision: "allow" });
} catch (err) {
  const stderr = String(err?.stderr || err?.stdout || err?.message || "Verification failed");
  const tail = stderr.trim().split("\n").slice(-12).join("\n");
  respond({
    decision: "deny",
    reason: `Push blocked by CoreFeed pre-push guard (scripts/verify-all.sh failed):\n${tail}`,
  });
}
