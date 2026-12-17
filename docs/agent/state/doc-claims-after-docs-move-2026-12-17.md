SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — doc claims after the docs move, 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

**Job:** DOC-CLAIMS-AFTER-DOCS-MOVE-2026-12-17, fix the `npm run check:doc-claims` findings left by the 2026-12-17 docs move to `AskKim/buffy`.
**Branch:** `docs/doc-claims-after-docs-move`, cut from fresh `origin/main` `26aca8f00`.
**Scope:** docs only. No file was moved or deleted, and `scripts/check-doc-claims.ts`, `scripts/lib/doc-claims.ts`, rules, prompts, scorecard, deploy files, budgets, ceilings or `AskKim/Pedigree` were not changed.

## PART 1 — FOR HUMANS

### What was found

`npm run check:doc-claims` on fresh `origin/main` `26aca8f00` exited 1 with **42 findings in 1,404 sources**. All 42 were path claims in four pages:

- `docs/agent/findings/DOCS_MOVE_INVENTORY_2026-12-17.md` — 15 findings (lines 67-81).
- `docs/agent/findings/RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md` — 2 findings (lines 78, 99).
- `docs/agent/state/docs-move-batch-3-2026-12-17.md` — 24 findings (lines 19-41, 66-67).
- `docs/agent/team/LANDED.md` — 1 finding (line 242 at base/fix; line 257 now).

Every named file is in `AskKim/buffy`; `AskKim/buffy` `agent/MOVED_FROM_A3_5.md` has a row for each moved path, and the buffy tree has the file at the new path. No named file was renamed or deleted in A3-5 without moving to buffy.

### What was fixed

- The batch 2 inventory rows now name the 15 moved files in `AskKim/buffy` `audits/` (and `audits/legacy/code-spaghetti-audit.md` for the code spaghetti audit).
- The recap-template findings page now points at `AskKim/buffy` `agent/RECAP_TEMPLATE.md` and says the 89-line reading was the A3-5 copy before the move.
- The batch 3 state page now lists the 24 moved archive files under `AskKim/buffy` `archive/`, and its test notes say the tests use the moved old paths only as strings.
- The `LANDED.md` line for `ee585ee2b` now names `AskKim/buffy` `agent/CROSS_TALK_FINDINGS.md` and says it moved in docs batch 1.

At fix commit `65ad22596`, `npm run check:doc-claims` passed with 1,405 sources. On fresh `origin/main` `e18cb4ad2` it exits 1 with 2 findings in 1,492 sources; both are in `docs/agent/rules/COVERAGE.md` at lines 1089 and 1145, added later by `857a2c448`.

### What waits on whom

Nobody for the claims fix. The final check run, README rows, wire entry and landing are recorded in Part 2.

## PART 2 — FOR AI / DEVELOPERS

### Findings and decisions

All 42 path claims were moved files in `AskKim/buffy`. Each page now names the buffy path, or marks the A3-5 path as moved where the old path is kept as history.

| File | Findings (line — named path) | Decision and fix |
| --- | --- | --- |
| `docs/agent/findings/DOCS_MOVE_INVENTORY_2026-12-17.md` | 67 `docs/agent/AUDIT_SWEEP_2026-12-14.md`; 68 `docs/agent/DELETE_RESTORE_COUNTS_2026-12-14.md`; 69 `docs/agent/EMPTY_STATES_2026-12-14.md`; 70 `docs/agent/FIRST_TEN_MINUTES_2026-12-14.md`; 71 `docs/agent/KEEPER_ERROR_MESSAGES_2026-12-14.md`; 72 `docs/agent/OFFLINE_READINESS_2026-12-14.md`; 73 `docs/agent/REGRESSION_WALK_2026-12-14.md`; 74 `docs/agent/REGRESSION_WALK_DESKTOP_2026-12-14.md`; 75 `docs/agent/RELEASE_WALK_2026-12-14.md`; 76 `docs/agent/SAMPLE_ROW_COUNTS_2026-12-14.md`; 77 `docs/agent/TAB_ORDER_ADD_ANIMAL_2026-12-14.md`; 78 `docs/agent/TAG_WALK_2026-12-14.md`; 79 `docs/agent/V3_BAR_RECHECK_2026-12-14.md`; 80 `docs/agent/reports/AUDIT_BUILD_SCREENS.md`; 81 `docs/code-spaghetti-audit.md` | All 15 moved to `AskKim/buffy` `audits/` in batch 2, with `audits/legacy/code-spaghetti-audit.md` for line 81; the table now names those buffy paths and calls them MOVED. |
| `docs/agent/findings/RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md` | 78 `docs/agent/team/RECAP_TEMPLATE.md`; 99 `docs/agent/team/RECAP_TEMPLATE.md` | Moved to `AskKim/buffy` `agent/RECAP_TEMPLATE.md` in batch 1; line 78 keeps the 89-line reading as the former A3-5 copy, and line 99 names the moved path. |
| `docs/agent/state/docs-move-batch-3-2026-12-17.md` | 19 `docs/archive/sweep-ledger-2026-12-04.md`; 21 `docs/archive/agent/ARCHITECTURE_PASS_1.md`; 22 `docs/archive/agent/ARCHITECTURE_PASS_TEMPLATE.md`; 23 `docs/archive/agent/BROWSER_GATES_ROOTLESS.md`; 24 `docs/archive/agent/BROWSER_SCREEN_CHECKS.md`; 25 `docs/archive/agent/CLICK_THROUGH_EVIDENCE.md`; 26 `docs/archive/agent/COVERAGE_DARK_LINES.md`; 27 `docs/archive/agent/COVERAGE_POST_SPLIT_BASELINE.md`; 28 `docs/archive/agent/EDGE_CASE_SWEEP.md`; 29 `docs/archive/agent/FIRST_RUN_WALK.md`; 30 `docs/archive/agent/FIRST_TEN_MINUTES_WALK.md`; 31 `docs/archive/agent/FULL_SWEEP_PHASES.md`; 32 `docs/archive/agent/HEAVY_USE_EDGES.md`; 33 `docs/archive/agent/KEEPER_WALK_2026-12-13.md`; 34 `docs/archive/agent/LANDING_WINDOW.md`; 35 `docs/archive/agent/MERGE_INTEGRITY.md`; 36 `docs/archive/agent/MERGE_TRAIN_FACTS.md`; 37 `docs/archive/agent/NIGHT_RUN_2026-12-13.md`; 38 `docs/archive/agent/QUEUE_SURVEY.md`; 39 `docs/archive/agent/SWEEP_ALREADY_RULED_OUT.md`; 40 `docs/archive/agent/TEAMMATE_DAY_REPORT.md`; 41 `docs/archive/agent/WALK_FIRST_TIME_KEEPER.md`; 66 `docs/agent/MERGE_INTEGRITY.md`; 67 `docs/archive/sweep-ledger-2026-12-04.md` | All 24 moved to `AskKim/buffy` `archive/` in batch 3; the list now gives the buffy paths and the two test notes mark the old paths as moved strings. |
| `docs/agent/team/LANDED.md` | line 242 at base/fix, line 257 now — `docs/agent/team/CROSS_TALK_FINDINGS.md` | Moved to `AskKim/buffy` `agent/CROSS_TALK_FINDINGS.md` in batch 1; the historical landing line now names the buffy path and says it moved. |

### Fields

| Item | Value |
| --- | --- |
| Chat and plan | Chat `freebuff/5dd8d3c83eb4cd0e6a3c7e33`, branch `docs/doc-claims-after-docs-move`, no plan file; job is the docs-claims fix after the 2026-12-17 docs move to `AskKim/buffy`. |
| Done | Fixed all 42 `check:doc-claims` findings in the four pages above; added this state page and its rows in `docs/README.md` and `docs/agent/README.md`; one `chats` wire entry; `npm run check:doc-claims` PASS (1,405 sources) at fix commit `65ad22596`. |
| In flight | None. |
| Waits on whom | Nobody for the fix. |
| Files touched | `docs/agent/findings/DOCS_MOVE_INVENTORY_2026-12-17.md`, `docs/agent/findings/RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md`, `docs/agent/state/docs-move-batch-3-2026-12-17.md`, `docs/agent/team/LANDED.md`, `docs/agent/state/doc-claims-after-docs-move-2026-12-17.md`, `docs/README.md`, `docs/agent/README.md`, `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md`. |
| Checks | At fix commit `65ad22596`: `npm run check:doc-claims` PASS (1,405 sources). At fresh `origin/main` `e18cb4ad2`: `npm run check:doc-claims` fails with 2 findings in 1,492 sources in `docs/agent/rules/COVERAGE.md`; `npm run audit:docs -- --check` PASS (4,782 files, 71 READMEs, 0 findings); `npm run verify:agent-doc-links` PASS (3,777 links, 597 files, 142 fragments); `npm run verify:gates` PASS. |
| Landing | Landed in `948116b8c` (2026-12-17T14:04:50Z): queue branch merge of `75245e8cd`, which merges fix commit `65ad22596` with main `143c6d31b`. |
| Next exact step | None. |

### Not done

No file was moved or deleted to satisfy a claim; the four moved sources were already in `AskKim/buffy`. No rule wording, prompt, scorecard, deploy file, budget, ceiling or `AskKim/Pedigree` file was changed. `docs/agent/team/LANDED.md` stays on dev because the inventory left its home UNCLEAR.
