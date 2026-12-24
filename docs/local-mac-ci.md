# Website CI on the shared Mac

The private `daniele21/local-runner-infra` repository owns the Apple Silicon
runners (four on the Mac mini M6), shared with ClosedRoom and the other
projects. Do not register a runner on this public repository.

## Where each task runs

| Task | Where |
| --- | --- |
| Install, editorial policy, unit/contract tests, Astro builds, smoke, route isolation | Mac (`.github/ci/local-test.sh`) |
| Playwright visual reviews (product experience, Updates, desktop and mobile screenshots) | Mac |
| PR preview bundle (`/pr-preview/N/` build and evidence snapshots) | Mac |
| Dispatch, waiting for `local-ci/mac`, PR preview publication | GitHub (`local-mac-ci.yml`, small jobs) |
| GitHub Pages deploy of `dev` and `master` | GitHub (`deploy.yml`, unchanged) |

## Trust boundary

The central workflow checks source, purpose, actor, branch, ancestry and exact
SHA before checkout, then runs `.github/ci/local-test.sh` with Node 22 and
reports `local-ci/mac` on the exact website commit.

- Automatic runs: owner pushes to `dev`/`master`, and owner-authored
  same-repository PRs whose head branch is `feat/...` or `fix/...` and is based
  on current `dev` or `master`. A preview PR number is accepted only if that PR
  is open, same-repository and its head is exactly the requested branch and SHA.
- Fork PRs and other branch names never reach the Mac; their checks keep
  running on GitHub-hosted runners.
- Manual run for a reviewed branch, from a checkout of the central repo:
  `bash scripts/request_ci.sh daniele21/daniele21.github.io feat/my-branch`.

Secrets: the website needs `CENTRAL_DISPATCH_TOKEN` (fine-grained, only
`local-runner-infra`: Contents read/write for dispatch, Actions read to download
the preview bundle). The central `CENTRAL_SOURCE_TOKEN` must read this repository
and write commit statuses. Never place tokens in source or logs.

## Cutover switch

Repository variable `MAC_CI_CUTOVER`:

- unset/`false` (default): the Mac validates in addition to the existing hosted
  PR preview and visual review jobs.
- `true`: for events the Mac covers, the hosted `pr-preview` build and the two
  visual review workflows are skipped, the Mac builds the PR preview bundle and
  `local-mac-ci.yml` publishes it to `gh-pages/pr-preview/N/`. Set it back to
  `false` to return to hosted runners immediately.

Make `local-ci/mac` a required status check on `dev` and `master` only after the
switch is on and a few PRs have passed on the Mac.
