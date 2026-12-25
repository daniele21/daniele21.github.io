# MCB executive research view and daily evidence synchronization

Status: proposed implementation plan, not implemented
Date: 2026-12-25
Owner: daniele21.github.io
Companion plan: [MCB public evidence contract](https://github.com/daniele21/experiments/blob/main/experiments/model-capability-benchmark/WEBSITE_PUBLICATION_PLAN.md)

## 1. Objective and audience

Turn the existing MCB research page into an always-current, simple, executive and interactive AI model observatory. Demonstrate experimentally grounded Local AI First decisions to founders, decision makers and engineers, not merely display a benchmark spreadsheet.

The page should answer quickly:

1. Which tested configuration fits the workload?
2. What is the measured quality versus latency trade-off?
3. Which capabilities or configuration choices drive the difference?
4. What evidence and methodology support the comparison?

Keep the existing detailed MCB dashboard in experiments as a complementary research instrument. This website is a curated interface on the same public evidence, not a second benchmark system. Visual quality, speed on mobile and methodological clarity are requirements.

## 2. Current implementation and gap

- `scripts/sync-mcb-overview.mjs`: existing pinned-commit import; computes Git blob SHA and projects source data.
- `src/scripts/mcbPortfolio.mjs`: deterministic projection and conservative core-cohort selection.
- `public/evidence/model-capability/v1/overview.json`: existing compact snapshot included in builds; stores source repository, path, commit, blob_sha, generated_at_utc and inventory counts.
- `src/pages/research/[track].astro`: existing research track route; model-capability is the desired surface.
- `src/components/research/McbFrontier.astro`: existing interactive Pareto chart; currently oriented in part to core and historical capability categories.
- `src/components/landing/ExperimentResultsExplorer.astro`: detail and related evidence including JEV bridge.
- `tests/mcb-portfolio.test.mjs`, `package.json`: current verification and `npm run mcb:sync -- <commit>`.
- `.github/workflows/deploy.yml`: current Astro build, smoke checks and production/staging deployment; serializes deploys with `pages-deploy`. Production uses master and publishes `gh-pages`; dev is staging at /dev/.

At the preceding audit, the distributed snapshot was dated 2026-12-09 while experiments had a newer bundle publication on 2026-12-25. The source bundle was about 12.3 MB; the compact site snapshot about 205 KB. These are observation baselines, not performance guarantees or values to hardcode. Reverify before implementation.

## 3. Daily synchronization architecture

### 3.1 Explicit decision

There is exactly one scheduled MCB check per day in this repository. No cross-repository dispatch, webhook, external service, additional secret or self-hosted Mac job. Both repositories are public; use GitHub's read APIs with the site's scoped GitHub Actions identity as needed. The experiments publication workflow stays unchanged. Ordinary code deployments continue as today; they are not additional scheduled MCB checks.

Monitor one file only:

```text
daniele21/experiments
branch: main
experiments/model-capability-benchmark/results/published/dashboard-data.json
```

Proposed schedule in the existing deployment workflow or an explicitly shared deployment path:

```yaml
on:
  schedule:
    - cron: '17 6 * * *'
      timezone: 'Europe/Rome'
```

This example adds schedule alongside the existing triggers, not replaces them. Confirm cron/timezone support in the repository and use the equivalent documented UTC schedule if required. 06:17 local is a proposed default, minimizing overlap at the top of an hour. Scheduled events run on the default branch and may be delayed or disabled after inactivity; use the existing manual workflow dispatch for recovery when needed, not a second schedule.

Reference: [GitHub schedule syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onschedule).

### 3.2 Gate and atomic workflow

1. A lightweight check job resolves the current experiments main commit to an immutable SHA, then requests metadata for the exact file at that SHA. Use the contents object media type or directory/tree metadata to obtain the Git blob SHA without downloading the 12 MB bundle. Do not use the last repo commit date as the change signal.
2. Read the source blob SHA of the last successfully deployed production snapshot. Compare the public/live snapshot with the deployment reference where needed, using cache-busting and bounded retries. A stale/failed deploy must not be mistaken for success. For initial setup with no valid production marker, treat as changed only after validating the source.
3. If unchanged, return a successful no-op. No npm install, bundle content download, projection, tests, build, commit or deploy. A change to experiments code without a file content change is a no-op. On metadata/API failure, fail the check clearly; never equate a failed request to unchanged.
4. If changed, acquire/retain the existing serialized deploy lane and recheck relevant current source/deployed state to avoid duplicate work or rollback from queued runs. Download from the exact pinned commit, verify bytes against the observed Git blob SHA, and reuse/extend `npm run mcb:sync -- <commit>`.
5. Validate and generate the compact versioned snapshot in a temporary location; replace the build input only after schema and integrity success. Record source URL, immutable commit, blob SHA, source generation timestamp, counts and contract version; no partially written output. Preserve prior evidence and fail closed on invalid/incompatible input.
6. Run focused contract tests, build and existing smoke verification. Deploy through the existing production path in the same workflow, preserving the /dev/ staging directory. Do not rely on an automatic GitHub-token-created commit triggering a separate workflow.
7. Verify the served production JSON/page references the intended blob SHA (bounded retries to allow Pages propagation), then report success in the job summary. On pre-deploy failure retain the last valid production build; on deployment/verification failure report failure and retry on the next daily run. Retain the previous verified revision for rollback.

Store the generated compact snapshot/provenance in the site repository (preferred: data-only versioned commit on master after checks, if branch protections allow) so normal code deploys do not restore obsolete JSON. Any ordinary master deploy must consume the latest validated master snapshot and not read a stale queued ref; coordinate with the same deploy concurrency and reject rollback of source evidence. Avoid auto-commit loops, no force push, no blanket branch-protection bypass. If direct generated commits conflict with policies, choose a last-known-good deployment artifact strategy and ensure normal builds reuse it before implementation. Do not silently drop this durability requirement.

Check existing Pages publishing settings and confirm actual serving, not just a successful push to gh-pages. If existing branch deployment cannot publish a bot-generated build, use the supported Pages Actions deployment approach with a tested production/staging preservation strategy. No deployment topology change without validating that ordinary production and /dev/ paths still work.

The daily job may start once to check and exit, but expensive work is conditional on changed source bytes. A new generation timestamp with identical measurements still changes the blob and is a valid update under the requested file-change rule. If a changed candidate fails, keep attempting it while it differs from the last successful production snapshot. Explicitly document deployment rollback behavior and verify old snapshots cannot overwrite newer verified data.

### 3.3 Security and observability

Minimal read permissions for gate; restrict write permissions to the existing site deploy/data-commit job. No cross-repository credentials, no arbitrary source URL or input from untrusted PRs, no executable code from external bundle, no secrets/logging of private data. Use fixed repository/branch/path and exact source SHA. Validate numeric bounds, size and schema before build; render text safely.

Job summary: checked_at, source_commit, source_blob_sha, prior verified deployed blob, no-op/changed/error, inventory and eligible-scope counts, validation/deploy outcome, link to source and served evidence. Use existing GitHub Actions failure notifications. Log errors distinctly. Production schedule is the only MCB automatic synchronization trigger.

## 4. Data adapter and methodological contract

Coordinate with the companion MCB contract plan before modifying scientific fields. Keep one public input bundle; introduce a compact versioned executive projection (v2 path if breaking the current v1 shape). Retain the v1 adapter until dependent research and JEV surfaces are migrated or explicitly supported. Avoid shipping raw bundle to each page visit; extract only needed aggregates, configuration metadata, capability rows, comparability IDs/policy, provenance, coverage and optional measured metrics. If payload grows, measure and split method/detail data lazily; no backend.

- All science (scoring, eligible official scopes, run selection and identity, comparability) belongs to MCB. No duplicate ranking rules reconstructed from partial legacy cells; use authoritative suite/cohort output.
- Dynamically discover Core, Advanced v1, Advanced v2 Quick (screening only, 48 cases), Full (96), Extended / v2 XL (192) and future supported suites/profiles. Separate exact evaluator/data lineages. Coding is shown as deterministic pass@1 within applicable scopes; never silently fold diagnostic test-pass rate or multiple suite scores together.
- Unique keys retain run/config/model signature and cohort. Distinguish model families, distinct configurations and runs in all counts/labels. Preserve hidden/dominated/missing observations in the inventory; show coverage and missing data as unavailable, not zero.
- Filter by authoritative cohort, hardware, runtime/deployment and selected model families/configs. Local and API latency are distinct; compare cross-runtime only when explicitly scoped. Never compute mixed-suite global frontiers or infer a quality/latency pair from different incompatible runs.
- Validate source schema and history identity/coverage from MCB plus local projection integrity. An unsupported new schema fails closed with explicit error and last-valid data, not an empty public page. No browser fetches of the full 12 MB source bundle.

## 5. UX strategy and desired layout

### 5.1 Main surface

Keep the existing research route, ideally `/research/model-capability/`, with its navigation and site design tokens. Avoid a new top-level route/site or separate dashboard navigation unless the existing information architecture makes this necessary. Reuse the current research components and interaction utilities, and retain useful detailed evidence links. Astro remains the default; no framework migration unless the mock/prototype shows a concrete need. No em dash (U+2014) in site content, template or metadata; respect editorial and existing mobile accessibility standards.

Page hierarchy (desktop):

```text
Research navigation | Model Capability Benchmark
Which model fits your workload?
Short framing + latest published evidence date / source
[Model configurations] [Published runs] [Capabilities in scope]

[Suite / profile] [Comparison cohort / hardware] [Families / configurations]

Quality vs response time        | Selected configuration
Large interactive Pareto chart  | Score, p50, status, context, source

Key findings (maximum 2-3 meaningful statements)
Capability breakdown (selected models x capabilities)
Detailed results (collapsed/expandable) | Methodology and evidence boundary
```

Mobile: title and evidence date, compact KPI row, suite and scope controls, chart occupying full width, selected point detail immediately below, insights, capability view and progressive disclosure. Avoid desktop-only hover, tiny charts, unnecessary horizontal page scroll, forced fullscreen or duplicated control sets. For wide detail tables, use a labeled local scroll region or condensed per-model view, not page-level overflow.

### 5.2 Information hierarchy

| Block | Purpose | Default behavior |
| --- | --- | --- |
| Evidence headline | Establish scope and freshness | One concise question, one sentence, link to pinned evidence; no decorative counters |
| KPI strip | Orient the reader | Unique tested configurations, published runs, capabilities in selection. Define global vs scoped counts clearly |
| Shared filters | Control entire view | Explicit current suite/profile and cohort, multi-select model families and configurations, optional hardware/runtime/deployment filters collapsed when not needed |
| Pareto | Main decision surface | Quality vs p50 response time; logarithmic latency if range warrants it, units in seconds in UI; relevant cohort only |
| Selected config | Explain a point | Quality, latency, coverage/cases, model alias/quantization/reasoning, hardware/runtime, source; unavailable metrics labeled |
| Key findings | Reduce interpretation burden | At most 2-3 data-backed insights with exact scope and numbers; suppress claims when evidence insufficient |
| Capability breakdown | Diagnose differences | Compact heatmap or comparison bars for the selected configurations only; columns from suite metadata |
| Explorer | Inspect/reproduce | Collapsible sortable table/detail rows with signatures, metrics, samples, completion date and original evidence |
| Methodology | Qualify findings | Concise inline qualifications plus expandable methodology/limitations and link to MCB |

Default scope: favor the newest official supported suite that has sufficient matched complete comparison points; if absent choose a valid Core cohort, or show an explanatory empty state. Do not silently select arbitrary recent diagnostic runs. Local hardware (e.g. Mac mini) is a reasonable default only if present and eligible. Display selected scope, comparison rules and a clear reset action. Filter options generated from data rather than static model dropdowns. Use shareable URL state for suite/cohort/selection when feasible and keep all sections synchronized. Filters always preserve valid selections or explain reset when switching scope.

### 5.3 Pareto analysis

- Main chart: quality score (vertical, higher better) vs measured median end-to-end response latency (horizontal, lower better). Label axes, units, timing semantics and sample coverage. Do not promise speed for a different workload.
- Include all eligible comparable configurations, including dominated points. Distinguish Pareto-optimal points from dominated points with color and symbol (not color alone); partial/non-comparable data may be contextual, clearly excluded from the frontier/rank.
- Point click, keyboard focus and mobile tap reveal the same inspector. Fast zoom/pan/reset if helpful, readable labels, no overlapping controls. Show unplottable counts and reasons.
- Other axes (memory or artifact size) only if comparable measurements exist; do not invent values or give a composite best score. Clarify that lowest latency is not automatically the best.
- Comparison findings derived from the exact filtered scope. Use canonical quality and timing metadata. Do not mix Core with Advanced, unmatched dataset lineages, Quick with Full or Extended, or API/local timing as a single controlled frontier.

### 5.4 Insight generation (no LLM)

Generate deterministic, defensible insights from eligible measurements, e.g.:

- Highest observed quality among selected comparable configurations.
- Lowest p50 response time among comparable configurations.
- Two measured frontier alternatives: score difference in percentage points together with latency ratio.
- Matched reasoning-budget or quantization variant contrast only with an explicitly supported comparison context.
- Capability gap based on measured comparable cells, not a model's presumed strengths.

Rank usefulness and limit to 2-3 statements; include configurations, values, denominators/scope and any meaningful uncertainty. Suppress unsupported cases or ties that do not justify a claim. Use no AI-generated investment/decision advice, invented narrative, hardcoded winners or arbitrary "best overall" index. Latest experiments may be a small detail list rather than another above-the-fold widget.

### 5.5 Visual and performance acceptance

Maintain the site's native editorial language, neutral palette, typography and blue research accents. Evidence-rich and minimal: no filler headings, badges, cards or chart legend clutter. The page should remain useful for a non-technical visitor while preserving provenance for technical readers.

Prototype in current site style using real supported public evidence, explicitly labeled where only a fixture is available. Review at 360, 390/414, 768 and desktop widths; ≥44px tap targets, readable labels/contrast, keyboard focus, accessible chart/list fallback, and reduced-motion behavior. No page-level horizontal overflow, clipped labels or auto-scroll traps. Inspect actual rendered mobile and desktop screenshots before committing the UI. Measure transferred payload and target a compact initial evidence payload comparable to existing projection order of magnitude; do not ship the raw upstream bundle or large new JS dependency without justification.

## 6. Evidence blocks and editorial handling

Live research page and any explicitly dynamic portfolio widgets update from the newly deployed snapshot. Articles retain source-specific figures pinned to the original experiment/snapshot for reproducibility. Never rewrite a published article's conclusion when a new benchmark arrives. Link from pinned evidence to latest research page where useful and show source/schema/date separately.

## 7. Work plan and dependencies

| Phase | Implementation | Acceptance gate |
| --- | --- | --- |
| W1 | Audit adapter, actual current deployed data, component usages, source contract and deployment/branch settings. Joint agreement with MCB M1-M2. | Map real fields and existing surfaces; address public snapshot persistence and Pages verification; no unrelated styling changes. |
| W2 | Extend `mcbPortfolio.mjs` / `sync-mcb-overview.mjs` with versioned suite-aware projection, backward compatibility, exact blob verification and safe candidate creation. Coordinate producer M3-M4. | Old snapshot readable; new scopes valid; historical/invalid candidate guards; no raw bundle in public build. |
| W3 | Implement lightweight check and conditional daily job in existing deploy flow, keep staging/ordinary deploy behavior. Use existing workflow dispatch only as recovery/test. | Unchanged source: no install/build/deploy/commit. Changed source: pinned sync, build/deploy and live verification. Failed validation or deploy: clear error and no false success; next check retries. |
| W4 | Create desktop/mobile mockup with supported evidence and shared filters. Review/approve executive hierarchy and compare interaction. | One primary chart, concise KPI strip, useful insights, mobile and source visibility. No full implementation of unapproved mock. |
| W5 | Implement suite-aware Pareto, inspector and filters, using existing Astro/UI components and a shared state model. | Multi-family/model selection, valid scope switching, no mixed rankings, correct units/missingness, keyboard and touch interactions. |
| W6 | Add deterministic key findings, capability comparison and progressive detailed explorer. | Same selection everywhere; correct references and scope; user can reproduce claims; no duplicate methodology or unsupported ranking. |
| W7 | Focused tests plus dev preview and end-to-end production verification when approved, then enable production daily update. | Latest valid evidence visible in dev and production, staging preserved, no regressions in research/JEV/evidence blocks, daily no-op tested. |
| W8 | Document schedule, workflow recovery, rollback, freshness and data contract versioning; verify first real changed and unchanged daily outcomes. | Source of status is served blob SHA; operators can diagnose and recover without local Mac involvement. |

Deliver in bounded changes, with MCB and website contract compatibility reviewed before deploying. Can implement W1-W3 against the existing compatible projection first, but do not publish unsupported suite claims. Do not change unrelated website pages or create a new application/backend.

## 8. Lean QA test matrix

| Scenario | Expected behavior |
| --- | --- |
| Same content SHA, newer unrelated experiments commit | Check succeeds, zero expensive steps |
| New valid content SHA | Exactly one synchronization/deployment for current source; live JSON records expected SHA |
| Several file updates before next check | Single deployment of latest pinned valid snapshot, historical inventory retained |
| New commit during download | Downloaded bytes match pinned revision; next daily check handles later revision |
| Metadata or download failure | Failure, no successful no-op claim, retain current public version |
| Unsupported schema, missing history or integrity failure | Abort before public deploy; preserve last verified evidence |
| Build/deploy failure or stale public response | Failure visible, no false verified marker, retry next daily check; rollback if required |
| Ordinary master/dev deploy overlaps daily workflow | Serialized, no stale production rollback, /dev/ preserved |
| Quick vs Full vs XL, changed lineage, unmatched host | Scope separation, no misleading shared frontier |
| Multi-model filters and missing score/timing | Coherent all-section updates, unavailable labeled, no fabricated points |
| Mobile and keyboard navigation | Readable, tap/keyboard accessible, no overflow |
| Article or external evidence link | Immutable source reference retained; live page uses latest snapshot |

Prefer node unit tests in the existing suite for pure adapter/comparison and gate logic, a small fixture for invalid/new contract shapes, one smoke check for rendered main evidence, and targeted desktop/mobile visual review. Use `npm run test`, `npm run build`, `npm run smoke` as appropriate on relevant changes. No full inference, paid APIs, new Mac CI job, exhaustive cross-product UI test suite, or redundant always-on workflows. The unchanged daily check must skip all such work.

## 9. Definition of done

- Only one daily MCB synchronization check exists; it updates only when the exact public file bytes differ from the last successful deployment, and recovers safely.
- Both repositories preserve their boundaries. No new secret, service, inference or duplicate scientific computation.
- Site presents the latest verified sanitized results, scope and pinned provenance; ordinary site deployment cannot silently restore old evidence.
- Executive view is interactive, intuitive, mobile-first and minimal, with one dominant Pareto visualization, a few useful insights, model/suite filters, capability detail and optional deeper evidence.
- Old and new suites, historical run identities and article provenance remain intact. Missing or incomparable evidence is clear.
- First successful sync and unchanged no-op are observed; live production and staging verified; implementation includes concise operational documentation.

This is a plan only. No pipeline, UI, data, deployment or scoring changes are included with this documentation commit.
