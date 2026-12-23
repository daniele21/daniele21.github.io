# Website validation on the shared Mac

The private `daniele21/local-runner-infra` repository owns the Apple Silicon
runners, as for ClosedRoom. Do not register a runner on this public repository.
The central workflow checks the source, purpose, actor, branch and exact SHA
before checkout, then runs `.github/ci/local-test.sh` with Node 22. It reports
`local-ci/mac` on the exact website commit.

- Owner pushes to `dev` and `master`, or manually starts the Website central Mac
  validation workflow on either branch. The small hosted job dispatches the
  SHA and waits for a new status. Fork PRs never dispatch.
- For a reviewed same-repository feature branch, an owner can request the run
  directly from a checkout of the private central repo:
  `bash scripts/request_ci.sh daniele21/daniele21.github.io feat/my-branch`.
  This path does not consume hosted runner minutes. Review the exact revision
  before requesting it; do not use an untrusted branch.
- The website must have `CENTRAL_DISPATCH_TOKEN` (write access to dispatch
  in the private CI repository); central `CENTRAL_SOURCE_TOKEN` must read
  the website and write commit statuses. Never place tokens in source or logs.

The Mac runs the lockfile install, build, editorial policy checks, unit and
contract tests, smoke checks in production and staging preview modes, and the
public route/metadata/demo isolation integration tests. No Notion sync, deploy,
or private draft import runs on the Mac. Hosted PR previews, visual checks
and GitHub Pages deployment are preserved until a successful real Mac run
establishes parity. This initial lane is supplementary, not a cutover.
