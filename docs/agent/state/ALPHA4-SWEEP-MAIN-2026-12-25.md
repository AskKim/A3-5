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

## PART 2 — FOR AI / DEVELOPERS

### Next turn starts here

1. Take the newest `main` and rerun the 17 sweep steps in order at that tip, starting at `a11y-check`, updating reports and triage lines to the new HEAD. Only 5 domain files differ from `9bf8663c7`; re-check the affected steps and rebuild for the build steps.
2. Log all 17 with `--branch main --adopt` at the new HEAD, then run `node prompts/preflight/uni/scripts/preflight-state.mjs --require-sweep --branch main --version 0.1.0-alpha.4`; stamp and land only when it exits 0 on `main` after the merge.
3. `verify:coverage` and `verify:reflow-browser` stay open for a machine with no time limit; Kim's three human rows stay hers.

**Checks run here:** `preflight:lint` PASS, `verify:decisions` PASS, `verify:landing-tree` PASS, `git diff --check` clean; `preflight-state --require-sweep --branch main --version 0.1.0-alpha.4` exit 1 on `origin/main` with `phase_a_scope_delta` as above.
