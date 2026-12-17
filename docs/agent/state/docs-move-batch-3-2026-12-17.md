SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — docs move batch 3, 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

**Job:** DOCS-MOVE-BATCH-3-2026-12-17, the archive move batch of the docs move Kim asked for under `docs/agent/rules/WORKING_TOGETHER.md` rule 8.
**Branch:** `docs-move-batch-3-2026-12-17`, cut from fresh `origin/main` `237be19fb`.
**Scope:** docs only. No code, test, gate, prompt, deploy file, budget, ceiling, keep-off file or `AskKim/Pedigree` file changed. Nothing outside batch 3 and the shared moved map was moved or touched.

## PART 1 — FOR HUMANS

### What moved

`docs/archive/README.md` and 23 archived pages moved from `AskKim/A3-5` to `AskKim/buffy` in buffy commit `d88d2cd3831ec74ffb53e368d81bb27cdea37d2d`, keeping the same inside paths under `archive/`:

- `docs/archive/README.md` -> `archive/README.md`
- `docs/archive/sweep-ledger-2026-12-04.md` -> `archive/sweep-ledger-2026-12-04.md`
- `docs/archive/aistudio-exports/README.md` -> `archive/aistudio-exports/README.md`
- `docs/archive/agent/ARCHITECTURE_PASS_1.md` -> `archive/agent/ARCHITECTURE_PASS_1.md`
- `docs/archive/agent/ARCHITECTURE_PASS_TEMPLATE.md` -> `archive/agent/ARCHITECTURE_PASS_TEMPLATE.md`
- `docs/archive/agent/BROWSER_GATES_ROOTLESS.md` -> `archive/agent/BROWSER_GATES_ROOTLESS.md`
- `docs/archive/agent/BROWSER_SCREEN_CHECKS.md` -> `archive/agent/BROWSER_SCREEN_CHECKS.md`
- `docs/archive/agent/CLICK_THROUGH_EVIDENCE.md` -> `archive/agent/CLICK_THROUGH_EVIDENCE.md`
- `docs/archive/agent/COVERAGE_DARK_LINES.md` -> `archive/agent/COVERAGE_DARK_LINES.md`
- `docs/archive/agent/COVERAGE_POST_SPLIT_BASELINE.md` -> `archive/agent/COVERAGE_POST_SPLIT_BASELINE.md`
- `docs/archive/agent/EDGE_CASE_SWEEP.md` -> `archive/agent/EDGE_CASE_SWEEP.md`
- `docs/archive/agent/FIRST_RUN_WALK.md` -> `archive/agent/FIRST_RUN_WALK.md`
- `docs/archive/agent/FIRST_TEN_MINUTES_WALK.md` -> `archive/agent/FIRST_TEN_MINUTES_WALK.md`
- `docs/archive/agent/FULL_SWEEP_PHASES.md` -> `archive/agent/FULL_SWEEP_PHASES.md`
- `docs/archive/agent/HEAVY_USE_EDGES.md` -> `archive/agent/HEAVY_USE_EDGES.md`
- `docs/archive/agent/KEEPER_WALK_2026-12-13.md` -> `archive/agent/KEEPER_WALK_2026-12-13.md`
- `docs/archive/agent/LANDING_WINDOW.md` -> `archive/agent/LANDING_WINDOW.md`
- `docs/archive/agent/MERGE_INTEGRITY.md` -> `archive/agent/MERGE_INTEGRITY.md`
- `docs/archive/agent/MERGE_TRAIN_FACTS.md` -> `archive/agent/MERGE_TRAIN_FACTS.md`
- `docs/archive/agent/NIGHT_RUN_2026-12-13.md` -> `archive/agent/NIGHT_RUN_2026-12-13.md`
- `docs/archive/agent/QUEUE_SURVEY.md` -> `archive/agent/QUEUE_SURVEY.md`
- `docs/archive/agent/SWEEP_ALREADY_RULED_OUT.md` -> `archive/agent/SWEEP_ALREADY_RULED_OUT.md`
- `docs/archive/agent/TEAMMATE_DAY_REPORT.md` -> `archive/agent/TEAMMATE_DAY_REPORT.md`
- `docs/archive/agent/WALK_FIRST_TIME_KEEPER.md` -> `archive/agent/WALK_FIRST_TIME_KEEPER.md`

The moved map `agent/MOVED_FROM_A3_5.md` in `AskKim/buffy` has a row for each file. The buffy `archive/README.md` keeps the map and adds a note on the four pages that stay in A3-5.

### What stayed in `docs/archive/`

Four archive files stay in `AskKim/A3-5` because a rule, a check or a poll reads them there, or they are outside the batch 3 MOVE table:

- `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` — poll page and rule pointers.
- `docs/archive/agent/PR_REVIEW_27_AND_31.md` — `verify:human-register` reads its two anchors.
- `docs/archive/ai-studio-qa-run-a.md` — protected prompt pointer.
- `docs/archive/antigravity-qa-run-a.md` — protected prompt pointer.

### Pointers rewired

- `docs/README.md` — removed the two moved-file rows, rewrote the Archive section to name the buffy map, added this state page row.
- `docs/agent/README.md` — added this state page row.
- `docs/agent/rules/ARCHITECTURE_PASS.md`, `BROWSER_EVIDENCE.md`, `COVERAGE.md`, `FULL_SWEEP_RUNBOOK.md`, `SWEEP_RULED_OUT_AND_PHASES.md`, `LANDING.md`, `FRIEND_TEST_KIT.md`, `START_HERE.md`
- `docs/agent/reports/WALK_FINDINGS.md`
- `docs/agent/state/FRIEND_READY_FLOOR.md`, `REMAINING_WORK.md`, `decision-rows-close-open-2026-12-16.md`, `decision-rows-supersede-2026-12-15.md`, `fix-kit-double-count-2026-12-14.md`
- `scripts/README.md`
- `docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md` — one `bo` wire entry added with `npm run wire:append`.

### Tests checked, left unchanged

- `src/domain/__tests__/skipTable.test.ts` uses `docs/agent/MERGE_INTEGRITY.md` only as a string inside a fixture page; it reads no file.
- `src/domain/__tests__/coldStoreGlossary.test.ts` passes `docs/archive/sweep-ledger-2026-12-04.md` to `isColdStoreScanned`; the check is a path-prefix string test and reads no file. `docs/archive/` still exists for the four files that stay.

## PART 2 — FOR AI / DEVELOPERS

### Buffy commit

`d88d2cd3831ec74ffb53e368d81bb27cdea37d2d` on `AskKim/buffy` `main`, author `Bo (Buffy B)` <AskKim@users.noreply.github.com>: adds the 24 files under `archive/`, adds batch 3 rows to `agent/MOVED_FROM_A3_5.md`, and lists `archive/` in `README.md`.

### Files changed in A3-5

- deleted the 24 files under `docs/archive/` listed above.
- updated the pointer files listed in Part 1.
- added `docs/agent/state/docs-move-batch-3-2026-12-17.md`.

### Checks

Run on the tree before landing:

- `npm run audit:docs -- --check`
- `npm run verify:agent-doc-links`
- `npm run verify:wire`
- `npm run verify:wire-index`
- `npm run verify:gates`
- `npx vitest run src/domain/__tests__/skipTable.test.ts src/domain/__tests__/coldStoreGlossary.test.ts`

### Not done

Batch 2's files and map rows were not touched. The four archive files that stay, the `UNCLEAR` calls and the `AskKim/Misc` staging folders were not moved.
