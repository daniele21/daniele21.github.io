# MCB evidence: daily synchronization

Operational guide for the live Model Capability Benchmark evidence. Plan: `docs/workstreams/mcb-executive-dashboard-plan.md` (on master). Source contract: [PUBLIC_CONTRACT.md](https://github.com/daniele21/experiments/blob/main/experiments/model-capability-benchmark/PUBLIC_CONTRACT.md) (`advanced-public-v1`).

## Two snapshots, two purposes

| File | Content | Updates |
| --- | --- | --- |
| `public/evidence/model-capability/v1/overview.json` | Core portfolio, pinned 2026-12-09 | Manual only (`npm run mcb:sync -- <commit>`). Published articles, evidence blocks and covers read it: their figures stay reproducible. |
| `public/evidence/model-capability/v2/advanced.json` | Advanced v1 scope, compact (about 40 KB of a 13 MB bundle) | Daily, automatic, only when the source file changes. Feeds the live view at `/research/model-capability/live/` (`McbObservatory.astro`, logic in `src/lib/mcb-observatory.mjs`), the homepage lab model card (Pareto chart and `homeLead`) and the entry points on `/research/`. Homepage signal 02 cites the pinned comparison instead. |

The website never rescores or reranks. `src/scripts/mcbAdvanced.mjs` extracts `overview.comparison_scopes.advanced` and validates it as the contract describes (types, 0-100 scores, exact case counts, lineage, overall score equal to the capability mean, resolvable runs, no duplicates). Any violation fails closed and the current snapshot stays.

## Daily run

`deploy.yml`, schedule `17 5 * * *` (05:17 UTC: 06:17 in Italy in winter, 07:17 in summer), on master. It is the same daily run that rebuilds production for scheduled Updates; there is no second schedule.

1. **MCB evidence check** (`npm run mcb:check`): resolves `experiments/main` to a commit, reads the blob SHA of `results/published/dashboard-data.json` from the directory listing (no download), compares it with the committed snapshot and with the one served live.
   - `unchanged`: nothing else happens for MCB.
   - `sync`: the source file changed.
   - `redeploy`: the committed snapshot is current but the live site does not serve it (an earlier deploy failed).
   - API or network failure: the job fails. It is never treated as unchanged.
2. **MCB evidence sync** (only on `sync`): downloads the bundle at the pinned commit, verifies the bytes against the observed blob, validates, runs `tests/mcb-advanced.test.mjs`, commits the snapshot to master (fast-forward only).
3. **Deploy to Production**: checks out the master head (so it includes that commit), builds, runs smoke, deploys. On `sync` or `redeploy` it then polls the live JSON until it reports the expected blob (up to 10 minutes) and fails otherwise.

The job summary reports outcome, source commit and blob, committed and live blobs.

## Guarantees

- Same bytes: no download, no install, no commit for MCB.
- Older or shrinking evidence is refused (`compareWithPrior`): a stale or queued run cannot roll back newer data.
- A failed validation, push or deploy leaves the last valid evidence online, marks the run failed and is retried by the next daily run while the source still differs.
- Ordinary deploys read the master head, so they always carry the latest validated snapshot.

## Manual operations

- **Run the check now**: Actions, "CI & Multi-Environment Deploy", Run workflow on master (input `mcb_check` on by default).
- **Inspect locally**: `npm run mcb:check` (prints the decision, writes nothing).
- **Sync locally** (for review on a branch): `npm run mcb:sync-advanced -- --commit <sha> --blob <blob>`. Same validation as CI.
- **Roll back**: revert the bot commit "Sync MCB Advanced evidence ..." on master. The next daily check sees the source differ again and resyncs unless the source is also fixed, so pause by disabling the workflow if the source itself is wrong.
- **Contract change** on the MCB side (renamed or removed fields): the sync fails closed. Update `mcbAdvanced.mjs` and its tests together with the new contract version.
