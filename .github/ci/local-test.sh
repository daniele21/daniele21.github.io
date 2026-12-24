#!/usr/bin/env bash
# Executed only by the trusted private central Mac workflow, never by a fork.
# Runs every compute-heavy website check on the shared Apple Silicon runners:
# install, editorial policy, unit/contract tests, builds, smoke, isolation,
# Playwright visual reviews and (for PRs) the static PR preview bundle.
# Publishing (gh-pages) stays on GitHub. Nothing here deploys or reads Notion.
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
# Optional PR number from the central gate (already validated there); digits only.
preview_pr="${WEBSITE_PREVIEW_PR:-}"
[[ -z "$preview_pr" || "$preview_pr" =~ ^[1-9][0-9]{0,5}$ ]] || {
  echo "::error::Invalid preview PR number" >&2
  exit 2
}
node -e 'const [major, minor] = process.versions.node.split(".").map(Number); if (major !== 22 || minor < 12) process.exit(1)'
command -v npm >/dev/null
command -v python3 >/dev/null
command -v ffprobe >/dev/null || { echo "::error::ffprobe is required for the published video check" >&2; exit 2; }
[[ -d "/Applications/Google Chrome.app" ]] || { echo "::error::Google Chrome is required for H.264 evidence playback" >&2; exit 2; }

# Isolate npm state; do not read user npm config or deploy anything from the Mac.
scratch="$(mktemp -d "$RUNNER_TEMP/website-ci.XXXXXXXX")"
server_pid=""
stop_server() { [[ -n "$server_pid" ]] && kill "$server_pid" 2>/dev/null || true; server_pid=""; }
trap 'stop_server; rm -rf -- "$scratch"' EXIT
export npm_config_cache="$scratch/npm-cache"
export npm_config_userconfig="$scratch/npmrc"
export CI=true
# Playwright browsers persist in the runner tool cache across runs (no re-download per job).
export PLAYWRIGHT_BROWSERS_PATH="${RUNNER_TOOL_CACHE:-$HOME/.cache}/ms-playwright-website"
artifacts="$PWD/.ci-artifacts"
rm -rf "$artifacts" && mkdir -p "$artifacts/visual"

step() { echo "::group::$1"; SECONDS_STEP=$SECONDS; }
end_step() { echo "::endgroup::"; echo "  ($((SECONDS - SECONDS_STEP))s)"; }

# Four runners share this Mac: every static server gets its own free port.
serve_dist() {
  stop_server
  local port
  port="$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1", 0)); print(s.getsockname()[1]); s.close()')"
  python3 -m http.server "$port" --bind 127.0.0.1 --directory dist >"$scratch/http-$port.log" 2>&1 &
  server_pid=$!
  for _ in $(seq 1 30); do curl --fail --silent "http://127.0.0.1:$port/" >/dev/null && break; sleep 0.5; done
  curl --fail --silent "http://127.0.0.1:$port/" >/dev/null || { cat "$scratch/http-$port.log"; exit 1; }
  BASE_URL="http://127.0.0.1:$port"
}

unset ASTRO_BASE INSIGHTS_PREVIEW
step "Install dependencies"
npm ci --no-audit --no-fund
npm install --no-save --package-lock=false playwright@1.55.0
npx playwright install chromium
end_step

step "Verify production build (editorial policy, unit/contract tests, smoke)"
npm run verify
end_step
step "Verify staging preview build"
ASTRO_BASE=/dev/ INSIGHTS_PREVIEW=1 npm run verify
end_step
step "Production/staging route, metadata and demo isolation"
node scripts/check-insights-production.mjs
end_step

step "Product experience visual review (production build)"
npm run build
serve_dist
export VISUAL_REVIEW_BASE_URL="$BASE_URL"
export HOME_VISUAL_REVIEW_OUTPUT="$artifacts/visual/home"
export VISUAL_REVIEW_OUTPUT="$artifacts/visual/projects"
CONNECT_PREVIEW_URL="$BASE_URL/connect/" node scripts/capture-connect-card.mjs
node scripts/capture-home.mjs
node scripts/check-mobile-home-v2.mjs
RESEARCH_BROWSER_CHANNEL=chrome node scripts/check-research-mobile.mjs
node scripts/capture-inference-research.mjs
node scripts/capture-research-library.mjs
node scripts/capture-project-pages.mjs
stop_server
end_step

step "Updates visual review (design-review build)"
INSIGHTS_PREVIEW=1 npm run build
serve_dist
REVIEW_URL="$BASE_URL" node scripts/capture-insights-preview.mjs
stop_server
end_step

for dir in visual-review-connect visual-review-inference visual-review-research visual-review-insights; do
  [[ -d "$dir" ]] && mv "$dir" "$artifacts/visual/"
done

if [[ -n "$preview_pr" ]]; then
  step "PR preview bundle for /pr-preview/$preview_pr/"
  export ASTRO_BASE="/pr-preview/$preview_pr/" INSIGHTS_PREVIEW=1
  npm run verify
  npm run updates:capture-evidence
  unset ASTRO_BASE INSIGHTS_PREVIEW
  # The publish job on GitHub deploys exactly this bundle; the review images travel inside it.
  mv dist "$artifacts/pr-preview"
  printf '{"sha":"%s","pr":%s}\n' "$SOURCE_SHA" "$preview_pr" >"$artifacts/pr-preview.json"
  end_step
fi
echo "Website Mac validation complete for $SOURCE_SHA"
