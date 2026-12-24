# CI Health Audit — 2026-12-24T20:19:00Z — freebuff — preflight-alpha4-sweep-2026-12-24 @ 6344e6f86 — 0.1.0-alpha.4

**Base:** `9247d5e0076c37dafb3c46692d1489660522ca67` (round-2 audit base, 2026-12-24T11:03Z); this sweep re-check is at `6344e6f865fde7bcca049154734b336d575f09d1` (fresh `origin/main`, 2026-12-24T19:40Z).
**Code fix tips:** `5f10ca872ace9b2102c42d294218a8ea3fd15d6e` (Merge Train/gates fixes) and `d7083d54e7e223fe9866b63927224c51f1c70759` (jsdom wait timeout).
**Engine pin:** submodule `packages/engine` at `b0d65fc8cdcb10beeda46da257a0f30b87661b22` (`v0.1.0-alpha.4`); npm dependency `@askkim/offline-pwa-engine` `0.1.0-alpha.4`.
**Mode:** full sweep step `ci-guide`, round-2 audit and fix, re-checked at the alpha.4 sweep tip. No ceiling or budget raised, no test skipped or narrowed, nothing under `prompts/` changed except this report and its one `_triage.md` line, no manifest edit, no `AGENTS.md`, master prompt or deploy file changed. No manual live-repo or ruleset setting change; code fixes landed through the Merge Train.

## Verdict

**SCORE: 100/100 — PASS (flagged=0 unresolved=0, fixed=8)**

All 8 scored findings are fixed on `main`. The two HIGH defects that let red unit tests reach `main` are closed: the Merge Train now runs the whole-suite known-red baseline before moving `main`, and its red-main reader uses only the current main tip instead of an older cancelled or failed run. Held branches remain queued, are retried with rotation past the 3-branch cap, are no longer reported as quarantined, and a held drain is no longer green. The baseline gate fails closed on a missing or malformed report, the dev-preview bundle budget now measures the deploy's OAuth-id size, and jsdom waits tolerate full-suite load instead of quarantining clean branches on a timing flake. One external owner setting remains an observation, not a scored source defect: ruleset `Main` has no `required_status_checks` rule.

Sweep re-check at `6344e6f86`: the remote workflows on that sha are all completed success (`Repo Guardrails & Workflow Validation`, `Preflight CI`, `CI`, `CodeQL`); `docs/agent/known-red-tests.json` is still empty; the three scripts touched after round 2 (`merge-train.ts`, `verify-bundle-budget.ts`, `verify-test-baseline.ts`) changed only by unexporting helpers, with no behaviour change; `verify:chunks` PASS (568 static edges, 122 precache entries, 18 boot chunks, 0 new circular imports), `verify:knowledge-base` PASS, `verify:landing-tree` PASS, `preflight:lint` and `gen-preflight --check` PASS.

Score rule: start at 100, minus 12 per open HIGH, minus 6 per open MED, minus 3 per open LOW; all 8 findings are fixed and verified.

## Inventory

### Checks run (command — exit — result)

| Command | Exit | Result |
| --- | ---: | --- |
| `git fetch origin refs/heads/main:refs/remotes/origin/main` | 0 | `origin/main` = `9247d5e0076c37dafb3c46692d1489660522ca67` |
| `npm run verify:test-baseline` | 0 | PASS — 9,322 tests ran, none failed, list unchanged (empty); run on the repaired branch tip before the jsdom timeout commit |
| Remote workflow status for `6344e6f86` (GitHub API, `head_sha` filter) | 0 | 4 runs, all completed success: Repo Guardrails & Workflow Validation, Preflight CI, CI, CodeQL |
| `npm run -s verify:chunks` at `6344e6f86` | 0 | PASS — 568 static edges, 122 precache entries, 18 boot chunks, 0 new circular chunk imports |
| `npm run -s verify:knowledge-base` / `verify:landing-tree` / `gen-preflight --check` at `6344e6f86` | 0 | PASS — 10 chapters, 30 dependencies, 25 routes, 138 decisions; landing tree clean; manifest valid (31 steps), generated files in sync |
| `npx vitest run src/domain/__tests__/mergeTrain.test.ts src/domain/__tests__/testBaseline.test.ts src/domain/__tests__/bundleBudgetGate.test.ts src/domain/__tests__/landStatusFreshness.test.ts src/domain/__tests__/landBatch.test.ts src/domain/__tests__/landBranchGuard.test.ts` | 0 | 6 files, 67 tests passed |
| `npx vitest run src/domain/__tests__/mergeTrain.test.ts` | 0 | 39 tests passed, including new rotation, baseline-step, current-tip and held-verdict cases |
| `npx vitest run src/components/__tests__/coldStoreKeeperWords.test.ts src/components/__tests__/componentsBindingBacklogResiduals.test.tsx src/components/__tests__/componentsModalBacklogResiduals.test.tsx src/components/__tests__/importExportHubBackupRestore.render.test.tsx` | 0 | 4 files, 175 tests passed while confirming the live red main fix |
| `npx vitest run src/components/__tests__/externalImporterPanel.render.test.tsx src/components/__tests__/eLegsScreen.render.test.tsx` | 0 | 2 files, 29 tests passed after the jsdom timeout change |
| `for i in 1..15: npx vitest run src/components/__tests__/externalImporterPanel.render.test.tsx` | 0 | 15/15 focused runs passed before the fix and 15/15 after the fix (0 failures) |
| `for i in 1..10: npx vitest run src/components/__tests__/eLegsScreen.render.test.tsx` | 0 | 10/10 focused runs passed (after one full-suite failure in Merge Train run 51556351942) |
| `npx tsc --noEmit` | 0 | PASS |
| `npm run verify:bundle-budget` | 0 | PASS both directions — dev preview precache 4976 KiB, keeper 4644 KiB; no ceiling changed |
| `npm run verify:gates -- --skip-build` | 0 | PASS on the fix branch and main fix tree |
| `npm run verify:decisions` | 0 | PASS — 138 decisions valid; gated invariants hold |
| `npm run verify:knowledge-base` | 0 | PASS — 10 chapters, 30 dependencies, 25 routes, 138 decisions synced |
| `node prompts/preflight/uni/scripts/preflight-lint.mjs` | 0 | `PREFLIGHT_LINT_OK` |
| `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` | 0 | Manifest valid (31 steps); generated files in sync |
| `npm run verify:landing-tree` | 0 | PASS — no test-made file in tree or branch commits |

### What was checked, with evidence

| Surface | Evidence |
| --- | --- |
| Known-red list and how a row gets on or off | `docs/agent/known-red-tests.json:1-4` is empty (`"tests": []`); it was not edited. `scripts/verify-test-baseline.ts:80-113` validates each row (`test`, non-empty `reason`, `YYYY-MM-DD` `added`, no duplicates); `:222-245` compares the current list to `origin/main` and fails any growth. `scripts/verify-test-baseline.ts:115-139` collects failing ids; a file-level failure with no named test is recorded as `<file> > (test file failed without a named test)`. |
| Required checks and what blocks a merge | GitHub ruleset `Main` (id `28299945`, enforcement active) has only `deletion`, `non_fast_forward` and `update`, with 3 always-bypass Integration actors and **no `required_status_checks`**. The real merge blockers are the single-writer Merge Train (`scripts/merge-train.ts`) and `.githooks/pre-push`; `ci.yml:174` keeps `verify:coverage` report-only (`continue-on-error: true`), while `ci.yml:180` runs `verify:test-baseline` after the push. `.github/workflows/land-queue.yml:48-49,57` sets concurrency `main-merge-train` with `cancel-in-progress: false` and a 30-minute job timeout. |
| The step that decides a red is acceptable | `scripts/merge-train.ts:837-864` reads only a completed CI run whose `head_sha` is the current `origin/main` tip (`:826-835`); `:1437-1441` fetches `origin/main` and passes the tip to the reader. A red current-tip run invokes the red-main path: at most 3 branches per pass are tested, each must pass the full `verify:test-baseline` (`:660-681`, `:1497-1516`), and branches that do not clear the red are held, never quarantined. `docs/decisions/decisions.json:1931` records the cap-3 rule, current-tip reader and rotation. |
| Queue run length and where it waits | 10 recent `land-queue.yml` runs measured from created to updated: 1187s, 565s (cancelled), 333s, 325s, 192s (cancelled), 147s, 118s, 66s (cancelled), 2s (cancelled), 1s (cancelled). Our own landings took 431s (run 51569018904) and wait-to-ancestry 210s. Time goes into the full unit suite baseline (about 3–4 minutes per tested branch), two build checks, the 3-branch red-main cap, and waiting for a pending run; pending runs are cancelled when a newer queue push arrives under the single concurrency group. |
| Whether red main blocks the train, and held branch fate | Before the fix any recent red/cancelled run held all branches; now only a completed current-tip CI failure holds the train. A held branch stays on its `queue-*` branch (never dropped or moved to `failed-*`) and is retried on the next pass; previously tested branches sort after untested ones (`scripts/merge-train.ts:1457-1475`), so the cap rotates. Live evidence: run 51556351942 held 12 branches with the 5a01/0ab3 fix behind the first 3, and the old drain exited success while held; the new verdict makes held drains NOT GREEN (`:1799-1814`). |
| Checks that could pass while a real defect ships | `scripts/verify-bundle-budget.ts:66,190-202` now builds the dev preview with a 72-character placeholder OAuth id when none is set, matching `.github/workflows/deploy-pages.yml:228`, and removes it from the keeper build. `scripts/merge-train.ts:628-653` runs `verify:test-baseline` on every non-docs landing and names the first failing test in a 140-character status (`:542-562,578-582`). `scripts/verify-test-baseline.ts:275-302` blocks with exit 2 on a missing/unreadable/JSON-invalid/empty report instead of returning 0 failures. `scripts/land.ts:454` distinguishes a held status from a quarantine; `:362-380` and `:618-631` report HELD and keep waiting. |
| Flaky tests and how often they fire | Read-only look: `externalImporterPanel.render.test.tsx` failed once and passed 15/15 on rerun. This run: externalImporterPanel 15/15 focused passes before the fix and 15/15 after (0 failures); `eLegsScreen.render.test.tsx` failed once inside the Merge Train's full-suite baseline (run 51556351942, 09:41:31Z) and passed 14/14 earlier, 10/10 focused reruns, and 29/29 combined with externalImporterPanel after the fix. `vitest.setup.jsdom.ts:29` raises Testing Library `asyncUtilTimeout` from 1s to 5s, inside the existing 15s test timeout (`vitest.config.ts:164`), without removing any assertion or test. No repo-wide flake-rate ledger exists; these are observed samples. |

### What changed since the 2026-12-03 report

The old report was a build-smoke snapshot, not a Merge Train audit: it described required checks, a two-step promotion path and local `verify:gates`, none of which describes current `main`. The ruleset now has no required status checks, landing is single-writer via `queue-*` branches and `.githooks/pre-push`, and the checked failures are different. The old report's unresolved rows (unknown CI failure on `114da462`, unmeasured reflow/perf) are superseded by this round-2 audit.

## Findings

| # | Severity | Status | Finding, evidence and required fix |
| --- | --- | --- | --- |
| 1 | high | FIXED | **The Merge Train moved `main` without running the unit-suite baseline.** `defaultRunFastChecks` ran only static gates, `preflight:lint` and `gen-preflight`, so a branch that broke a unit test (the Clear All confirm-step tests and the keeper sentence-list test) could land green and turn main CI red after the push. Fixed in `fdb04e7de` (merge `5f10ca872`): `fastCheckSteps` adds `verify:test-baseline` for every non-docs-only tree (`scripts/merge-train.ts:628-653`), and `summariseTestBaselineFailure` puts the first failing test id or BLOCKED cause into the train status (`:542-562,578-582`). Covered by `src/domain/__tests__/mergeTrain.test.ts` CI health helpers. |
| 2 | high | FIXED | **The red-main reader used the latest completed CI run anywhere on `main`, including cancelled/failed runs from an older tip, and counted `cancelled` as red.** On 2026-12-24 run 51545595422 held an unrelated CSS branch for 240s and landed it as a "fix" while main had already moved; run 51553184728 was also held by cancelled run 51544674589 on old tip `f47928ebd`. Fixed in `fdb04e7de` (merge `5f10ca872`): `selectMainCiRun` (`scripts/merge-train.ts:826-835`) filters `name === 'CI' && head_sha === mainTipSha && status === 'completed'`, `defaultGetMainCiRun` (`:837-864`) reads 100 recent runs, and `drainQueue` fetches `origin/main` and passes its tip (`:1437-1441`). Covered by the current-tip test in `mergeTrain.test.ts`. |
| 3 | med | FIXED | **The cap of 3 tested the same first 3 FIFO branches every pass, so a fix behind them starved.** Live evidence: run 51556351942 held 12 branches while the `5a01c08`/`0ab3f52` red-main fix sat beyond the first three; main stayed red from 08:48 to 09:45. Fixed in `fdb04e7de` (merge `5f10ca872`): `scripts/merge-train.ts:1457-1475` reads each branch's latest `merge-train` status and sorts branches previously held with `does not fix the red:` after untested branches, preserving FIFO within each group. Covered by the rotation test in `mergeTrain.test.ts`; decision row `docs/decisions/decisions.json:1931` updated without raising the cap or budget. |
| 4 | med | FIXED | **`land.ts` treated a held branch as quarantined.** `holdBranch` writes `state: 'error'` with description `held: main CI is red...`; `land.ts` treated any `error` as failure, exited 1 and printed a `failed-*` branch that did not exist, though the branch stayed on `queue-*` for retry. Fixed in `7fcd54e91` (merge `5f10ca872`): `isHeldTrainStatus` (`scripts/land.ts:454`) recognises the `held:` error status; single mode (`:618-631`) and batch mode (`:362-380`) keep polling and print HELD with "stays queued and the Merge Train will retry it". Covered by `landStatusFreshness.test.ts`. |
| 5 | med | FIXED | **`verify:test-baseline` failed open on a malformed or missing report.** `failingTests` returned `[]` when `testResults` was absent/non-array, so a truncated or wrong report passed as "0 failing tests"; a missing `--results` file threw an uncaught stack with no named cause. Fixed in `f0f173c9b` (merge `5f10ca872`): `scripts/verify-test-baseline.ts:275-302` catches unreadable report files and exits 2 naming the path, rejects non-object reports and reports with missing/empty `testResults` with exit 2, and keeps JSON parse failure as exit 2. Covered by new cases in `src/domain/__tests__/testBaseline.test.ts`. |
| 6 | med | FIXED | **CI/train bundle-budget measurement did not match the deploy.** The deploy passed a 72-character `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` (`.github/workflows/deploy-pages.yml:228`), while CI and the Merge Train built the dev preview without it; on 2026-12-24 CI measured 4976 KiB (pass) while Deploy measured 4977 KiB (fail) on the same tree. Fixed in `c4bcac1b1` (merge `5f10ca872`): `scripts/verify-bundle-budget.ts:66,190-202` sets a 72-character `DEPLOY_OAUTH_PLACEHOLDER` for the dev-preview child env when none is set, preserves an explicitly supplied id, and removes both `DEV_PAGES_REPO` and the OAuth id for the keeper build. Covered by `bundleBudgetGate.test.ts`; current `verify:bundle-budget` passes both directions with no ceiling raise. |
| 7 | med | FIXED | **A held red-main drain exited 0, so Actions showed success while nothing landed.** `summariseRun` treated only quarantines and lost branches as red; run 51553184728 completed `success` while holding branches. Fixed in `9e24876ae` (merge `5f10ca872`): `scripts/merge-train.ts:1799-1814` collects held outcomes, prints `NOT GREEN: held N branch(es) while main CI is red: <branches>`, and returns exit code 1. Covered by the new held-verdict test in `mergeTrain.test.ts`. |
| 8 | med | FIXED | **One timing flake in jsdom render tests could quarantine a clean branch under full-suite load.** Read-only look: `externalImporterPanel.render.test.tsx` failed once and passed 15/15 on rerun; this run observed `eLegsScreen.render.test.tsx` fail once in the Merge Train full-suite baseline (run 51556351942) and pass 10/10 focused reruns. Testing Library's 1-second default wait was too tight for a CPU-starved four-project jsdom worker. Fixed in `00aa9ce31` (merge `d7083d54e`): `vitest.setup.jsdom.ts:29` sets `configure({ asyncUtilTimeout: 5000 })` inside the existing 15-second per-test timeout; no assertion or test removed. Post-fix externalImporterPanel passed 15/15 focused runs and both files passed 29/29 together. |

## Fix landing log (one row per landing)

| Landing | Finding rows | Commits | Merge onto main | Landed |
| --- | --- | --- | --- | --- |
| Merge Train and gate fixes | 1, 2, 3, 4, 5, 6, 7 | `fdb04e7de` (baseline + current-tip + rotation + baseline failure text), `7fcd54e91` (land held status), `f0f173c9b` (baseline fail closed), `c4bcac1b1` (bundle-budget deploy parity), `9e24876ae` (held drain NOT GREEN) | `5f10ca872ace9b2102c42d294218a8ea3fd15d6e` | 2026-12-24T10:49Z |
| jsdom flake timeout | 8 | `00aa9ce31785696588ab8c1dd4d9f20f2a575d85` | `d7083d54e7e223fe9866b63927224c51f1c70759` | 2026-12-24T10:58Z |
| This report and triage line | — | report commit is the last commit of this landing | landed after the fix tips on `main` | 2026-12-24 |

## Known external limit and observations (not re-scored)

- **Ruleset `Main` has no required status checks.** Queried `GET /repos/AskKim/A3-5/rulesets/28299945`: only `deletion`, `non_fast_forward` and `update` are enforced, with 3 Integration bypass actors (`always`). This is a GitHub settings item outside the source tree; changes to settings are forbidden by this run's gates. The Merge Train is the effective blocker for status checks; an owner who wants GitHub itself to require a check must add `required_status_checks` in repository settings.
- **Pending Merge Train runs are still cancelled by newer queue pushes.** `land-queue.yml:48-49` allows one in-progress run per group but GitHub cancels a pending run when another push arrives; recent samples show 4 cancelled runs (66s, 192s, 565s, 2s). This is a workflow/concurrency trade-off, not a source fix in this topic; no workflow or deploy file was changed.
- **No browser/device run was done.** This topic is CI health; `verify:reflow-browser` and live Pages deploy were not run in this headless shell. The post-change Merge Train was verified by the landed fixes and CI runs, not by a browser.

## Unresolved

| Item | Status | Carried by |
| --- | --- | --- |
| Ruleset `Main` required status checks absent | Owner setting, not scored source defect | GitHub repository settings |
| Repository-wide flake-rate ledger absent; observed focused samples only | Observation | Future CI telemetry |

## Files Changed

Sweep re-check (2026-12-24T20:19Z): `prompts/preflight/uni/reports/ci-health.md` only; no source, script, workflow, gate or config file changed. The round-2 fix landings below are the files that changed for the findings.

- `scripts/merge-train.ts` — fast baseline step, baseline failure text, current-tip CI selection, red-main rotation, held NOT GREEN verdict, tests and generated decision/knowledge files (`KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md`).
- `scripts/land.ts`, `src/domain/__tests__/landStatusFreshness.test.ts` — held status is waiting, not quarantine.
- `scripts/verify-test-baseline.ts`, `src/domain/__tests__/testBaseline.test.ts` — fail closed on missing/malformed reports.
- `scripts/verify-bundle-budget.ts`, `src/domain/__tests__/bundleBudgetGate.test.ts` — deploy OAuth-id parity.
- `src/domain/__tests__/mergeTrain.test.ts` — new rotation, baseline-step, current-tip, failure-message and held-verdict cases.
- `vitest.setup.jsdom.ts` — 5-second Testing Library async wait under full-suite load.
- `docs/user-terms/LANDING.md`, `docs/decisions/decisions.json` — current check list, red-main hold and held/retry behavior.
- `prompts/preflight/uni/reports/ci-health.md`, `prompts/preflight/uni/reports/_triage.md` — this report and its one triage line.

## Durable measurement record

- `REFLOW-BROWSER: UNVERIFIED` — not run in this headless CI-health audit; no browser measurement is claimed.
- `CHUNKS: PASS` — `npm run verify:bundle-budget` passed both directions on the fixed tree: dev preview precache 4976 KiB under its unchanged ceiling, keeper precache 4644 KiB under its unchanged ceiling; no entry ceiling changed.

SEVERITY: crit=0 high=2 med=6 low=0 info=0

Estimated CI Health: 100/100 — all 8 findings are fixed and verified with landed commits and tests; no source, gate, budget or known-red-list row is open, and the only remaining items are GitHub settings or telemetry observations.
