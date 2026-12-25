SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Alpha.4 sweep on main — stopped on a scope delta (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

## PART 1 — FOR HUMANS

**Job:** scorecard job 2, the alpha.4 sweep on `main` (A3-5). Started from `origin/main` **`9bf8663c7`** and ran all 17 sweep steps in order: `a11y-check`, `modularity-check`, `spaghetti-audit`, `memory-audit`, `agent-optimization-audit`, `reusability-check`, `engine-hygiene`, `hardening-check`, `regression-check`, `attribution-audit`, `platform-check`, `data-lifecycle`, `crawl-guide`, `backup-check`, `security-check`, `ci-guide`, `click-through`.

## What is through

- **17 of 17 steps logged** at `9bf8663c7`: reports refreshed, 14 triage lines appended to `prompts/preflight/uni/reports/_triage.md`, `docs/preflight-state.json` rewritten to `active_branch: main`, `target_version: 0.1.0-alpha.4`, `ai_studio_status: completed`, `antigravity_status: completed`, `last_error: null`, and 17 `completed` entries for `main @ 0.1.0-alpha.4` at `9bf8663c7`. Commit `446fceefd`, landed as merge **`ff9003e37`**.
- **On the branch before landing**, `node prompts/preflight/uni/scripts/preflight-state.mjs --require-sweep --branch main --version 0.1.0-alpha.4` exited 0: `ok: true`, `sweep 17/17`, `missing: []`, `blocked_reasons: []`.
- **Step results:** `modularity-check`, `reusability-check`, `memory-audit`, `engine-hygiene`, `hardening-check`, `regression-check`, `attribution-audit`, `data-lifecycle`, `backup-check`, `ci-guide` and `click-through` PASS; `a11y-check` FLAG (static gates pass, rendered browser walk not rerun, unverified 1), `spaghetti-audit` FLAG (3 HIGH), `agent-optimization-audit` SCORE 97 / FLAG (2 med), `platform-check` FLAG (2 HIGH), `crawl-guide` FLAG (1 HIGH), `security-check` PASS with F8/F9 unresolved.
- **Not run, per job:** `verify:coverage` and `verify:reflow-browser` stay open for a machine with no time limit. No app code changed and no coverage or full suite run.

## Where it stopped on main

Main moved while the branch was being landed. `73dde4504` ("Sort numeric tags and lot numbers naturally", merge `c3b2d0926`) landed before `ff9003e37` and changed **5 Phase-A scope files**: `src/domain/alerts.ts`, `src/domain/feedInventory.ts`, `src/domain/importers/evans/evansWriter.ts`, `src/domain/pairingMatrix.ts`, `src/domain/showDocuments.ts`.

Read-back on `origin/main` `ff9003e37`: `node prompts/preflight/uni/scripts/preflight-state.mjs --require-sweep --branch main --version 0.1.0-alpha.4` **exits 1** with `blocked_reasons: ["phase_a_scope_delta"]`; `sweep` is 17/17 completed, `missing: []`, `active_branch: main`, `resume_step_id: "a11y-check"`. There is no `branch_mismatch`; the state now names `main`, but the stamp is one concurrent main merge stale.

## Second stop (scorecard job 3, same day)

Scorecard job 3 closed gaps 2 and 3 in `prompts/preflight/uni/reports/release-check-p2.md` using GitHub Actions run `51737720178` on `main` `ff9003e37` (workflow `CI`, all four jobs success, `Test, Typecheck & Build` runs `verify:coverage` and `verify:test-baseline`; the reflow gate installs the headless browser and checks every screen at 400% and 200% zoom). That CI evidence covers `ff9003e37` only and does not claim a pass for any later commit. Both checks still did not run on this machine.

For gap 1, all 17 sweep steps were rerun in order at **`10e732051`**, reports were refreshed to that HEAD, and `docs/preflight-state.json` was stamped `active_branch: main` with 17 completed entries for `main @ 0.1.0-alpha.4` at `10e732051`. On the branch before landing, `preflight-state --require-sweep --branch main --version 0.1.0-alpha.4` exited 0 (`ok: true`, `sweep 17/17`, `missing: []`, `blocked_reasons: []`). Commit `a84161c7a` landed as merge **`25b8602df`**.

Read-back on `origin/main` `25b8602df`: `preflight-state --require-sweep --branch main --version 0.1.0-alpha.4` **exits 1** with `blocked_reasons: ["phase_a_scope_delta"]`, `sweep` 17/17 completed, `missing: []`, `active_branch: main`; there is no `branch_mismatch`. Main moved while the train waited: **29 Phase-A scope files** changed after `10e732051` (for example `package.json`, `src/app/adminModuleReference.ts`, `src/app/ports/incomingFile.tsx`, `src/components/AnimalEditorModal.tsx`, `src/components/SpeciesEditorModal.tsx`, `src/components/pedigree/PedigreeCanvas.tsx`, the settings-sync and speciesEditor components, `src/domain/humanAttentionRegister.ts`, `src/storage/webImageOptimizer.ts`). The stamp was not forced. Gap 1 therefore remains open on current `main`; the next run starts again at `a11y-check` on the newest main.

## Third stop (scorecard job 4, same day)

Base taken at `origin/main` **`8565af041cfa2ea51e747066ec2285d5781188ba`**. All 17 sweep steps were rerun in order at that HEAD, starting at `a11y-check`, and the reports were refreshed to `8565af041`. Phase A was reopened and re-stamped at that HEAD; on the branch, `preflight-state --require-sweep --branch main --version 0.1.0-alpha.4` exited 0 (`ok: true`, `sweep 17/17`, `missing: []`, `blocked_reasons: []`). Commit `011864b2f` landed as merge **`c05ef2c670b86afdcbe39b10c9495b63d3bc93bb`**.

Queue wait: **1664 seconds** from enqueue at 08:51:56Z to merge at 09:19:40Z. Local `npm run land` timed out after 1200 s; the scheduled Merge Train landed the queue branch later. Other branches merged into main while it waited and moved main: `920088ba1` (`queue-1798188409840-fe3874e`, 0 scope files), `9e80c1b62` (`queue-1798188300610-41b40a1`, 4 scope files), `5f854475b` (`queue-1798188576053-761d9c1`, 0 scope files), `ecf126c1a` (`queue-1798188659233-9950481`, 9 scope files), plus registry auto-commits `3c2d7bcc1` and `2f6581324`.

Read-back on `origin/main` `c05ef2c67`: `preflight-state --require-sweep --branch main --version 0.1.0-alpha.4` **exits 1** with `blocked_reasons: ["phase_a_scope_delta"]`, `sweep` 17/17 completed, `missing: []`, `active_branch: main`, `ai_studio_commit_sha: 8565af041...`, `resume_step_id: "a11y-check"`. Exact delta: **13 Phase-A scope files** changed after `8565af041`: `src/components/AnimalPhotoGallery.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/herd/HerdCareJournal.tsx`, `src/components/pedigree/PedigreeCanvas.tsx`, `src/components/speciesDashboard/README.md`, `src/components/speciesDashboard/SpeciesDashboardEmptyState.tsx`, `src/components/speciesDashboard/SpeciesDashboardHubView.tsx`, `src/components/speciesDashboard/useSpeciesDashboardFormState.ts`, `src/components/speciesDashboard/useSpeciesDashboardHandlers.ts`, `src/components/speciesDashboard/useSpeciesDashboardState.ts`, plus `src/domain/__tests__/routeDoors.test.ts`, `src/domain/humanAttentionRegister.ts`, `src/index.css`. The stamp was not forced; gap 1 stays open and the next run starts at `a11y-check` on newest main.

## PART 2 — FOR AI / DEVELOPERS

### Next turn starts here

1. Take the newest `main` (after `c05ef2c67`) and rerun the 17 sweep steps in order at that tip, starting at `a11y-check`, updating reports to the new HEAD. 13 Phase-A scope files differ from `8565af041`; re-check the affected steps and rebuild for the build steps.
2. Log all 17 with `--branch main --adopt` at the new HEAD, then run `node prompts/preflight/uni/scripts/preflight-state.mjs --require-sweep --branch main --version 0.1.0-alpha.4`; stamp and land only when it exits 0 on `main` after the merge. If the stamp is already `completed` for an older commit, reopen Phase A with `preflight-reset.mjs --reopen-phase A` and log one Phase A step at the new HEAD to re-stamp `ai_studio_commit_sha` without erasing history (preflight-log alone does not move a completed stamp).
3. `verify:coverage` and `verify:reflow-browser` are CI-covered for `ff9003e37` only (run `51737720178`); do not rerun them here. Kim's three human rows stay hers.

**Checks run here:** `preflight:lint` PASS, `verify:decisions` PASS, `verify:human-register` PASS, `audit:docs -- --check` PASS, `verify:landing-tree` PASS, `git diff --check` clean; `preflight-state --require-sweep --branch main --version 0.1.0-alpha.4` exit 1 on `origin/main` `c05ef2c67` with `phase_a_scope_delta` as above.
