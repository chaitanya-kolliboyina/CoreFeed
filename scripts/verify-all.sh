#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "▶ [1/4] Running offline unit tests..."
pnpm run test:unit

echo "▶ [2/4] Running TypeScript typecheck..."
pnpm run typecheck

echo "▶ [3/4] Running IP & Service Worker hygiene checks..."
# 3a. Ensure apps/web never imports docs/internal or exposes internal HTML in public/
if grep -rn "docs/internal" apps/web/src/ >/dev/null 2>&1; then
  echo "❌ IP VIOLATION: apps/web/src/ must never import from docs/internal/."
  exit 1
fi
if find apps/web/public -iname '*system-design*' -o -iname '*algorithms*' 2>/dev/null | grep -q .; then
  echo "❌ IP VIOLATION: Private internal design files must never be placed in apps/web/public/."
  exit 1
fi

# 3b. Ensure public-facing docs/UI do not leak internal algorithm formulas
PUBLIC_FILES=(
  "README.md"
  "CHANGELOG.md"
  "apps/web/src/lib/releases.ts"
  "apps/web/src/app/LandingView.tsx"
)
LEAK_PATTERN='tf-idf|cosine similarity|attentionScore|\+50 pts|\+100 pts|-100 pts'
if grep -rniE "$LEAK_PATTERN" "${PUBLIC_FILES[@]}" >/dev/null 2>&1; then
  echo "❌ IP VIOLATION: Public-facing file contains proprietary formula terminology:"
  grep -rniE "$LEAK_PATTERN" "${PUBLIC_FILES[@]}"
  exit 1
fi

# 3c. Ensure service worker never caches Next.js JS/CSS bundles
if grep -nE 'caches\.open|cache\.put' apps/web/public/sw.js >/dev/null 2>&1 && \
   grep -n '/_next/static/' apps/web/public/sw.js >/dev/null 2>&1; then
  echo "❌ SW SAFETY VIOLATION: apps/web/public/sw.js must never cache /_next/static/ chunks."
  exit 1
fi

echo "▶ [4/4] Checking Manifest V3 extension integrity..."
node -e '
const fs = require("fs");
const path = require("path");
const mPath = path.join("apps", "extension", "manifest.json");
const manifest = JSON.parse(fs.readFileSync(mPath, "utf8"));
if (manifest.manifest_version !== 3) throw new Error("Expected manifest_version 3");
for (const [size, rel] of Object.entries(manifest.icons || {})) {
  const full = path.join("apps", "extension", rel);
  if (!fs.existsSync(full)) throw new Error(`Missing icon ${size}: ${full}`);
}
'

echo "✅ All CoreFeed verification checks passed."
