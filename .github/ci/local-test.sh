#!/usr/bin/env bash
# Executed only by the trusted private central Mac workflow, never by a fork.
set -euo pipefail

[[ "$(uname -s)" == Darwin && "$(uname -m)" == arm64 ]] || {
  echo "::error::Website validation requires an Apple Silicon Mac" >&2
  exit 2
}
: "${SOURCE_SHA:?Central CI must provide the reviewed source SHA}"
: "${RUNNER_TEMP:?Runner temporary directory is required}"
[[ "$SOURCE_SHA" =~ ^[0-9a-f]{40}$ && "$(git rev-parse HEAD)" == "$SOURCE_SHA" ]] || {
  echo "::error::Checked out commit differs from the approved SHA" >&2
  exit 2
}
node -e 'const [major, minor] = process.versions.node.split(".").map(Number); if (major !== 22 || minor < 12) process.exit(1)'
command -v npm >/dev/null

# Isolate npm state; do not read user npm config or deploy anything from the Mac.
scratch="$(mktemp -d "$RUNNER_TEMP/website-ci.XXXXXXXX")"
trap 'rm -rf -- "$scratch"' EXIT
export npm_config_cache="$scratch/npm-cache"
export npm_config_userconfig="$scratch/npmrc"
export CI=true
unset ASTRO_BASE INSIGHTS_PREVIEW
npm ci --no-audit --no-fund
npm run verify
ASTRO_BASE=/dev/ INSIGHTS_PREVIEW=1 npm run verify
unset ASTRO_BASE INSIGHTS_PREVIEW
node scripts/check-insights-production.mjs
