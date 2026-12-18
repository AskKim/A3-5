SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Coverage fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/COVERAGE.md`](../rules/COVERAGE.md) on fresh
`origin/main` `065561290`. The page is 1,294 lines (1,081 non-blank), 102,052 bytes, last changed in
`a2fe26cb8` (2026-12-17 10:15:02 UTC). All of it was read in three parts: lines 1-557, 558-957 and
958-1294. Every named path, file, command, gate, count, state, row, quoted wording and pointer to
another page was checked against the current tree, the archived source pages in `AskKim/buffy`, and
git history. The source page was not edited; no code or copy changed.

**Result: 10 breaks.**

**Fix status (2026-12-17, commit `857a2c448`):** all 10 breaks are fixed in
[`docs/agent/rules/COVERAGE.md`](../rules/COVERAGE.md) in `857a2c448`; none was moot and none is left
open. The read below is kept as written. Only `docs/agent/rules/COVERAGE.md` changed in the fix
commit; no app code, copy or other rules page changed. The fix added 19 lines, so current line
numbers in the source page have shifted from the read below.

**Fix status by break (2026-12-17, commit `857a2c448`, fresh `origin/main` `6b10d1784`).**

| Break | Lines | Status | Commit |
| --- | --- | --- | --- |
| 1 | 568, 651, 804, 972, 1071, 1096, 1127, 1269; 22 | fixed | `857a2c448` |
| 2 | 377 | fixed | `857a2c448` |
| 3 | 724 | fixed | `857a2c448` |
| 4 | 1141 | fixed | `857a2c448` |
| 5 | 269 | fixed | `857a2c448` |
| 6 | 63, 77-78, 89-101 | fixed | `857a2c448` |
| 7 | 404 | fixed | `857a2c448` |
| 8 | 121, 233, 399-403 | fixed | `857a2c448` |
| 9 | 122, 140-141, 211-215, 263-264 (examples) | fixed | `857a2c448` |
| 10 | 26 | fixed | `857a2c448` |

- Break 1: the eight Part 2 rows now point at `docs/agent/COVERAGE_DARK_LINES.md`, matching the
  archived source page.
- Break 2: the target-list paragraph now says the file was at `e9745a18^` and was removed with the
  plan in `e9745a18`.
- Break 3: the Evans importer row is marked historical and names `2782073b4`.
- Break 4: the native shard paragraph names
  `src/domain/__tests__/preflightReleaseSweepFreshness.test.ts` and the move commit `37ea2cd1e`.
- Break 5: the `herdBossSecondaryAndPhotos.ts` row now points at line 891 of
  `pedigreeImportEngine.ts`.
- Break 6: the re-measure snippet now lists the four files under `src/domain/genetics/`, and a dated
  note records the 52-line facade, `e8d842fbf`, `d429f39ae` and the 2026-12-03 rows.
- Break 7: the facade sentence now says 52 lines, with 60 lines at the 2026-12-10 measurement.
- Break 8 and break 9: a dated note gives the current route counts and test behaviour and the
  current line numbers for the named examples, while the 2026-12-03, 2026-12-10 and 2026-12-11 rows
  stay as the records of those dates.
- Break 10: the Part 1 summary row now includes the residual unreachable arms recorded by the later
  coverage children (2026-12-10 to 2026-12-13).
- Checks after the fix: `npm run audit:docs -- --check` PASS; `npm run verify:agent-doc-links` PASS;
  `git diff --check` PASS.

| # | Line(s) | What the page says | What the current tree shows | Proposed wording |
| --- | --- | --- | --- | --- |
| 1 | 568, 651, 804, 972, 1071, 1096, 1127, 1269; 22 | Eight Part 2 rows cite `COVERAGE_POST_SPLIT_BASELINE.md` as the source of unreachable arms; line 22 says every fact from both source pages is kept verbatim and nothing was summarised. | The archived `archive/agent/COVERAGE_POST_SPLIT_BASELINE.md` in `AskKim/buffy` has `docs/agent/COVERAGE_DARK_LINES.md` on those eight lines. The arms are Part 1 rows (for example lines 122-141, 211-215, 263-264), not Part 2 rows. | Restore `COVERAGE_DARK_LINES.md` (or "Part 1") on those eight rows, so line 22 stays true. |
| 2 | 377 | The per-file target lists live in `docs/plans/handoff-coverage-post-split.yaml` under `targets:`. | That file was deleted in `e9745a18` (2026-12-10). Its `targets:` block exists only at `git show e9745a18^:docs/plans/handoff-coverage-post-split.yaml`; it is not in the `AskKim/buffy` archive (only the two coverage archive pages are there). | Say the target list was in that file at `e9745a18^` and was removed with the plan in `e9745a18`. |
| 3 | 724 | Row D4 names `domain/importers/evansPedigreeImporter.ts`. | The file was removed in `2782073b4` (2026-12-16, `refactor(importers): remove hidden Evans .HTM pedigree reader`). No such path exists now. | Mark the row historical and note the removal commit. |
| 4 | 1141 | `preflightReleaseSweepFreshness` moved to `src/native/releaseSweepFreshness.test.ts`. | No file or symbol named `preflightReleaseSweepFreshness` exists. The old suite was `src/domain/__tests__/preflightReleaseSweepFreshness.test.ts`; it moved in `37ea2cd1e` (2026-12-10). | Name the old path and the move commit. |
| 5 | 269 | `pedigreeImportCore.ts` line 789 is the same map shape as the `pedigreeImportEngine.ts` guard. | The current file is `src/domain/importers/pedigreeImportEngine.ts`; `if (!inc) continue` is at line 891. Line 257 already notes the rename. | Update the file name and line, or add a dated note. |
| 6 | 63, 77-78, 89-101 | The re-measure snippet and the closed/unreachable rows target `src/domain/geneticsEngine.ts` lines 306-2165. | The file is now a 52-line re-export facade. The logic was split into `src/domain/genetics/` in `e8d842fbf` (2026-12-05) and slimmed in `d429f39ae` (2026-12-13). The old line numbers (306, 1069, 1575-2165) do not exist. | Keep the rows as the 2026-12-03 record, add a dated note that the file is now a 52-line facade, and point the re-measure snippet at `src/domain/genetics/`. |
| 7 | 404 | `geneticsEngine.ts` is a "60-line re-export module". | `wc -l src/domain/geneticsEngine.ts` is 52. It was 60 at `5e853b24`; `d429f39ae` changed it. | "52-line re-export module (60 lines at the 2026-12-10 measurement)". |
| 8 | 121, 233, 399-403 | `src/components/routes/` is 27 files (index, types, 25 route modules); the route-table suite does not mount 22 descriptors, mounts three routes and does three representative renders. | The folder has 29 files: `index.tsx`, `types.ts` and 27 route modules (`calendar.tsx` and `e-legs.tsx` were added in `0fa9a5623` and `7f847dece` on 2026-12-10). `ROUTES` and `ROUTE_VIEWS` have 27 routes (`routeTable.test.tsx:87` asserts 27). The suite explicitly mounts six routes (`hider-helper`, `suggestions`, `prompts`, `calendar`, `e-legs`, `tasks`, lines 171-242) and its heading sweep renders all 27 (lines 119-155). | Update to the current counts and test behaviour, or date the 2026-12-03/11 rows. |
| 9 | 122, 140-141, 211-215, 263-264 (examples) | Unreachable-arm rows give line numbers and counts from the measurement tips. | `ShellModals.tsx` has five `<Suspense>` blocks at 123, 165, 202, 227 and 310, not four at 109-188 plus 213. `usePedigreeScreenBindings.tsx` declares `FounderAndHeritabilityPanel` at 56 (not 87), cleans up `pendingPinchFrame` at 926 (not 929), and has `if (!sl) continue` at 1036 (not 1061). `HerdScreen.tsx` has `lazyNamedRoute` declarations at 135-151 (not 162-174) and cancelled guards at 458, 514, 562 and 626 (not 468, 527, 589). `pedigreeImportEngine.ts` has the guards at 614 and 891 (not 546 and 785). `SpeciesDashboardScreen.tsx` has the guards at 367, 647 and 649 (not 431, 518, 705/707). | Add a dated note that line numbers are as measured at the named tip, and update the examples or point to current lines. |
| 10 | 26 | The Part 1 summary table says Part 1 holds the closed lines, the ten unreachable lines and the re-measurement snippet. | Part 1 also holds the residual-arm sections added 2026-12-10 to 2026-12-13: third components child, second and third store-hooks children, repo-wide sweep children, storage/engine rows and third repo-wide sweep (lines 125-278). | Add "plus the residual unreachable arms recorded by the later coverage children (2026-12-10 to 2026-12-13)". |

### What matched

- All named scripts in Part 1 exist under `scripts/*.ts`; the named test suites exist; `coverage:native` and `coverage:scripts` exist in `package.json`.
- `src/native/releaseSweepFreshness.test.ts` has the 60 s child cap, the spawn-failed report and the version pins.
- `src/domain/bootEntryLocks.ts` locks `src/main.tsx`, `src/App.tsx` and `index.html`.
- Named commits exist: `1b8e1fee`, `5e853b24`, `2bec8394`, `e9745a18`, `6917b6a1`, `96380afe`, `6e0c7422`, `8fbebb85`, `d46aaaa5`, `ffa939a3` and `2782073b4`. `8fbebb85` deletes both `handoff-coverage-gaps` files as claimed.
- The two archive pages in `AskKim/buffy` return HTTP 200: `archive/agent/COVERAGE_DARK_LINES.md` and `archive/agent/COVERAGE_POST_SPLIT_BASELINE.md`. The page has no `AskKim/Misc` reference; its `AskKim/buffy` links resolve.
- `src/domain/importers/registry.ts:39` quote exists; `SchedulerGantt.tsx` lines 311, 334, 461-462 and 509 still match; `WoolHarvestPanel.tsx` has `min="0"`; `getClearedProofLongLabel` has no caller; `prompts/preflight/uni/scripts/preflight-state.mjs` exists; `/import/`, `/export/`, `/upload/` and `/old/` exist; the absence of `docs/plans/claims/handoff-coverage-gaps.json` is intentional proof.
- Archive comparison: the dark archive is missing 0 lines; the baseline archive is missing 8 lines, which are the eight wrong pointers in break 1.
- Historical percentages and counts in Part 2 are dated snapshots. The full coverage suite was not rerun.

### Notes

- The source page was not edited. This findings page and the two README index rows are the only changes.
- Line numbers in this page refer to `docs/agent/rules/COVERAGE.md` at `065561290`.
- The `AskKim/staging` rename does not affect this page: it names `AskKim/buffy`, not `AskKim/Misc` or `AskKim/staging`.
- Limits: the full coverage run was not repeated; historical percentages were not recomputed; every named path, command, gate, count, row, quote and pointer was checked.

## PART 2 — FOR AI / DEVELOPERS

**Basis:** `origin/main` `065561290` (fetched 2026-12-17). `docs/agent/rules/COVERAGE.md` is unchanged since `a2fe26cb8` (2026-12-17 10:15:02 UTC). Read in three parts: 1-557, 558-957, 958-1294.

### Commands and probes

| Probe | Result |
| --- | --- |
| `git fetch origin main`; `git rev-parse --short=9 FETCH_HEAD` | `065561290` |
| `git log -1 --format='%h %ci %s' FETCH_HEAD -- docs/agent/rules/COVERAGE.md` | `a2fe26cb8 2026-12-17 10:15:02 +0000 docs(docs-move): move docs-move batch 3 archive to AskKim/buffy` |
| `wc -l -c docs/agent/rules/COVERAGE.md`; `grep -cve '^[[:space:]]*$'` | 1,294 lines; 102,052 bytes; 1,081 non-blank |
| `git show -s --format='%h %ci %s'` on named commits | All exist; dates and subjects match the page |
| `git show e9745a18^:docs/plans/handoff-coverage-post-split.yaml` | `targets:` exists only at that parent commit |
| `git show --stat 2782073b4`; `git show --stat 37ea2cd1e` | Evans importer removed; freshness suite moved to `src/native/` |
| `curl -sI` on `raw.githubusercontent.com/AskKim/buffy/main/archive/agent/COVERAGE_DARK_LINES.md` and `.../COVERAGE_POST_SPLIT_BASELINE.md` | Both HTTP 200 |
| `grep -n` on `src/components/ShellModals.tsx`, `src/components/HerdScreen.tsx`, `src/components/pedigree/usePedigreeScreenBindings.tsx`, `src/domain/importers/pedigreeImportEngine.ts`, `src/components/SpeciesDashboardScreen.tsx` | Current line numbers and counts in break 9 |
| `find src/components/routes -maxdepth 1 -type f`; `grep -n 'toHaveLength(27)' src/components/__tests__/routeTable.test.tsx`; `grep -n "renderRoute('" ...` | 29 files; 27 routes; six explicit mounts; heading sweep renders all 27 |
| `wc -l src/domain/geneticsEngine.ts`; `ls src/domain/genetics` | 52 lines; `alleleInference.ts`, `genotypeParsing.ts`, `pairingSimulation.ts`, `speciesSpecs.ts` |
| `npm run audit:docs -- --check`; `npm run verify:agent-doc-links`; `git diff --check` | Run after this page and the README rows were added |

### Line-by-line coverage

| Lines | Section | Result |
| --- | --- | --- |
| 1-22 | Title, merge note, source table, verbatim claim | Break 1 (line 22); break 10 (line 26) |
| 23-40 | Contents, where the two disagree, archive pointers | Matched |
| 41-55 | Part 1 heading, intro, re-measure intro | Matched |
| 56-68 | Re-measure snippet | Break 6 |
| 69-80 | Closed-by-tests table | Break 6 for the two `geneticsEngine.ts` rows; storage and PWA rows matched |
| 81-105 | Unreachable-by-design intro and `geneticsEngine.ts` table | Break 6 |
| 106-125 | Boot-locked files, scripts CLI, route descriptors and shell dialogs | Break 8 (121); break 9 (122); boot locks matched |
| 126-278 | Residual arms sections (components, store-hooks, repo-wide sweeps, storage/engine) | Break 9 examples; break 10 summary omission |
| 281-302 | Part 2 heading, intro, figures | Matched |
| 303-379 | Whole repo, per layer, remainder folders, target-list pointer | Break 2 (377) |
| 380-409 | Fresh-eyes audit corrections | Break 7 (404); break 8 (399-403) |
| 410-485 | Biggest uncovered pots, non-targets, suite health | Matched |
| 486-572 | Components child, store-hooks child, second store-hooks child | Break 1 (568) |
| 573-653 | Third store-hooks child | Break 1 (651) |
| 654-810 | Second repo-wide sweep child, rows D1-D8, D2/D3 pairs | Break 3 (724); break 1 (804) |
| 811-974 | First repo-wide sweep child, rows C1-C8 | Break 1 (972) |
| 975-1097 | Storage, domain, app-shell and scripts children | Break 1 (1071, 1096) |
| 1098-1135 | Third components child | Break 1 (1127) |
| 1136-1153 | Native app shard | Break 4 (1141) |
| 1154-1236 | Ratchet and re-measure recipe | Matched |
| 1237-1276 | Second components child | Break 1 (1269) |
| 1277-1294 | Coverage handoff sequence | Matched |
