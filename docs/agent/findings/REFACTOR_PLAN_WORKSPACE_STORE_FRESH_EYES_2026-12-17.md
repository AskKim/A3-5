SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Workspace store refactor plan fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/REFACTOR_PLAN_WORKSPACE_STORE.md`](../rules/REFACTOR_PLAN_WORKSPACE_STORE.md)
on fresh `origin/main` `4aa4db85bd0102988a074e781cf5f87f0940c27f` (`4aa4db85b`), fetched during the read.
The source page is blob `e3be39e2faf91fb1f2138bd9994a226801bbd35a`: 143 lines (109 non-blank), 8,391 B.
All 143 lines were read word for word. Every path, file name, count, command, gate, state, quoted
wording and pointer was checked against the current tree and git history. The source page was not
edited; docs only.

**Result: 10 breaks.**

| Lines | What the page says | What the tree shows | Proposed wording |
| --- | --- | --- | --- |
| 6, 70-75, 91-93 | "Plan only. No code changed. Measured on `main` at `107338f3`, 2026-12-12", followed by sections recording Cut 1 done and the `pdfExporter.ts` split. | Cut 1 landed in `da87032e8` (2026-12-12T22:48:35Z) and the PDF split in `b39fc44d6` (2026-12-12T23:04:21Z), both after `107338f3` (2026-12-12T22:27:46Z). The current tree at this read is `4aa4db85b`, and later changes moved the counts below. This is a plan and status record, not plan-only. | "Plan and status record. Started on `main` at `107338f3` (2026-12-12); Cut 1 landed in `da87032e8` and the PDF split in `b39fc44d6`. Current tree at this read: `4aa4db85b` (2026-12-17)." |
| 10, 18-29, 47-51, 67-68, 79-89 | File is 1,605 lines; hook runs 165-1,601; body is 1,436 lines. State/refs 165-319, persistence 320-440, wiring 441-1365, banner 1357-1365, public surface 1366-1601 (236 lines, about 200 keys). Cut table ranges 1195-1312, 459-617, 655-695/831-931, 1120-1194, 1366-1601. Body after Cut 1 is 1,419. Three cuts bring 1,436 to roughly 1,130. | The 107338f3 figures were true at that commit, but the current file is 1,630 lines (`wc -l`); the hook runs 174-1,627 and the body is 1,453 lines. Section headers are now Store shell 176, persistence 349, banner rule 1374-1380, public surface 1383, return literal 1413-1626 (214 lines, 207 keys). Cut section headers are now backups/restores/wipe 1232-1332, species/settings 689/867/921, sync 1157-1231; routing starts at 493. Body 1,419 was true at `da87032e8`; the body is now 1,453 (+34 after the split). The 1,436-to-1,130 estimate predates Cut 1's actual 17-line gain and later additions. | Refresh all line and count values from the current tree (or label each measurement with its commit): file 1,630 lines, hook 174-1,627, body 1,453, return literal 1413-1626 (214 lines, 207 keys), and current section spans. Re-estimate the remaining cuts from 1,453. |
| 43-54, 70-89 | The cut table still lists Cut 1 as worth making: "Backups, restores and wipe → a `useBackupSliceWiring` beside `backupImportController`", and gives the order `1 → 2 → 4 → 3`. Later the page says Cut 1 is done in `useBackupRestoreSlice.ts`, and that "routing looks the better first cut now". | `useBackupRestoreSlice.ts` exists and wires `useSyncActions` and `useBackupFileTransfers` once; `useWorkspaceStore.ts` calls it once at line 1291. `useBackupSliceWiring` does not exist. The table and order still describe the pre-cut plan and disagree with the done section. | Mark Cut 1 done in the table, name `useBackupRestoreSlice.ts`, and remove it from the order: "Remaining order: 2 → 4 → 3; routing is the next cut." |
| 37-39 | The boundary test means "no inline block over 80 lines... It passes today, so nothing in the body is over 80 lines", while naming `sliceCorePorts`, `enqueueStoreMutation`, `recordOutboxOps`, `reportPersistenceFailure` as required inline. | `storeSliceBoundary.test.ts` sets `MAX_INLINE_LINES = 80` but exempts `sliceCorePorts` from the ceiling (`BOUNDARY_BLOCKS = new Set(['sliceCorePorts'])`). It scans only `useEffect`/`useMemo`/`useCallback` hook blocks, not the 214-line final return literal. The required list has all four names, and the focused test passes (2 tests); `sliceCorePorts` is lines 823-846 (24 lines). | "No hook block (`useEffect`/`useMemo`/`useCallback`) over 80 lines, except `sliceCorePorts`. The test requires `sliceCorePorts`, `enqueueStoreMutation`, `recordOutboxOps` and `reportPersistenceFailure` to stay inline; it does not scan the final return literal." |
| 94-105 | "The printed work sits in five files under `src/domain/pdf/`" with lines 1,121 / 339 / 265 / 209 / 298; "the only shared code that had to travel is `createPedigreePageOps`". | `src/domain/pdf/` has eight files, not five: `pedigreePdf.ts` 1,123, `breedingCertificatePdf.ts` 367, `petBirthCertificatePdf.ts` 280, `htmlDocumentPdf.ts` 209, `blankPedigreePdf.ts` 315, plus helpers `pdfDocument.ts` 48, `pdfPrimitives.ts` 256 and `printPageFill.ts` 106. `pdfDocument.ts`, `pdfPrimitives.ts` and `printPageFill.ts` are imported across the printers, and `pdfExporter.ts` also re-exports from `./pdfPrintability`. `createPedigreePageOps` is shared by both certificates and the pedigree, but it is not the only shared code. | Update the table to all eight files with current line counts, and say shared code includes `createPedigreePageOps` plus the helpers `pdfDocument.ts`, `pdfPrimitives.ts` and `printPageFill.ts`. |
| 107-112 | The three SHA-256 digests captured before the split and "the same three passed after it": `4ca5e3c5…` pedigree, `9fed222c…` certificate, `e3fe88f7…` roster. | The test passes now, but its current expected digests are `f6b9d400…` pedigree, `23a3659d…` certificate and `e3fe88f7…` roster. Its comments at lines 128-134 say the certificate digest moved on purpose with PRINT-SHRINK/PRINT-FILL and the pedigree digest moved with the document depth rule; roster is unchanged. The page's three were the split-time digests (`b39fc44d6`). | "At the split the digests were `4ca5e3c5…` pedigree, `9fed222c…` certificate and `e3fe88f7…` roster. Later deliberate print changes moved the certificate to `23a3659d…` and the pedigree to `f6b9d400…`; the roster is still `e3fe88f7…`. The test guards all three." |
| 114-115 | "`npm run verify` exit 0 with **604 of 604 test files**, build exit 0, every chunk budget held, ceiling 4,488 unmoved." | 604 of 604 was true at `b39fc44d6` (git tree has 604 test files there). The current tree has 803 `*.test.ts(x)`/`*.spec.ts(x)` files under `src/`, so the count is stale. `scripts/chunk-budget.json` still has `precacheKiB: 4488`, and `npm run verify` still exists in `package.json`. | Qualify the result as the split commit's run: "At `b39fc44d6`, `npm run verify` exited 0 with 604 of 604 test files, build exit 0, chunk budgets held and ceiling 4,488. The current tree has 803 test files; re-run `npm run verify` before quoting a current count." |
| 117-120 | "The 13 files over 2,000 lines..." and "the finding... named 10 screens and 3 domain files". | The table has 11 rows, not 13: 8 screen files and 3 domain files (`SettingsAndSyncScreen`, `ImportExportHubScreen`, `JudgeNotebookScreen`, `DevelopmentScreen`, `ClientCrmScreen`, `FeedLedgerScreen`, `PedigreeScreen`, `BreedingScreen`; `rationales.ts`, `models.ts`, `geneticsEngine.ts`). | "The finding named 13 files (10 screens and 3 domain files); the 11 files checked below are..." (or add the two missing rows from the original finding). |
| 122-134 | "Today" counts: SettingsAndSync 362, ImportExportHub 788, JudgeNotebook 897, Development 764, ClientCrm 853, FeedLedger 175, Pedigree 57, Breeding 447, rationales gone, models 24, geneticsEngine 60. | Current `wc -l`: SettingsAndSync 357, ImportExportHub 863, JudgeNotebook 897 (match), Development 757, ClientCrm 704, FeedLedger 175 (match), Pedigree 57 (match), Breeding 468, `rationales.ts` absent (match), models 25, geneticsEngine 52. Seven rows drifted. | Refresh the "Today" column to the current line counts; keep `JudgeNotebookScreen`, `FeedLedgerScreen`, `PedigreeScreen` and `rationales.ts` unchanged. |
| 136-141 | "The real list over 2,000 lines today is **two files**: `src/domain/pdfExporter.ts` — 2,098 lines... and `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx` — 2,004 lines." | Across tracked `src/` and `scripts/` files, the only file over 2,000 lines is `componentsBindingBacklogResiduals.test.tsx` at 2,113 lines. `pdfExporter.ts` is now 56 lines, as the page's own split section says; it has already been split. | "The only tracked source file over 2,000 lines today is `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx` — 2,113 lines of tests. `pdfExporter.ts` is already a 56-line entry after the split." |

### Fix status — 2026-12-17

All 10 breaks were still present on fresh `origin/main` `2258499e5` when the fix started; none was
moot. Each was fixed in the source page in commit `ca3da373b`
(`ca3da373b0fdb479ab3647e6ed4b6bc0c3065e02`). The source page is now blob
`5758496541d643a3876f9b9b4ca4ff08a1375c4c`: 158 lines (123 non-blank), 9,583 B. No app code, copy,
gate, script, test or other rules page changed.

| Break | Lines in the read | Status | Evidence |
| --- | --- | --- | --- |
| 1 | 6 | Fixed in `ca3da373b` | Header is `Plan and status record`; records `107338f3`, Cut 1 `da87032e8`, PDF split `b39fc44d6`, and on `main` at `2258499e5` says row W1 of `docs/plans/workorder-spaghetti-shape-residuals.yaml` is `[TODO]` and waits on `decision-w1-store-split`. |
| 2 | 10, 18-29, 47-51, 67-68, 79-89 | Fixed in `ca3da373b` | Re-measured on `2258499e5`: file 1,630 lines, hook 174-1,627, body 1,453, return 1413-1626 (214 lines, 207 keys); section spans 174-348, 349-474, 475-1373, 1374-1380 and 1413-1626; Cut 1 table adds body now 1,453 (+34 since the cut); remaining cuts estimated from 1,453 (roughly 1,088). |
| 3 | 43-54, 70-89 | Fixed in `ca3da373b` | Cut table row 1 is marked **Done** and names `useBackupRestoreSlice.ts`; order is now `Remaining order: 2 → 4 → 3; routing is the next cut.` |
| 4 | 37-39 | Fixed in `ca3da373b` | Bullet says no hook block over 80 lines except `sliceCorePorts`, requires all four inline names, and says the test does not scan the final return literal; focused boundary test passes (2 tests). |
| 5 | 94-105 | Fixed in `ca3da373b` | PDF table has eight files with counts 1,123 / 367 / 280 / 209 / 315 / 48 / 256 / 106; shared sentence names `createPedigreePageOps` plus `pdfDocument.ts`, `pdfPrimitives.ts` and `printPageFill.ts`, and notes the `./pdfPrintability` re-export. |
| 6 | 107-112 | Fixed in `ca3da373b` | Keeps split-time digests `4ca5e3c5…`, `9fed222c…`, `e3fe88f7…`; records later moves to `23a3659d…` certificate (PRINT-SHRINK/PRINT-FILL) and `f6b9d400…` pedigree (document depth rule); focused byte test passes (1 test). |
| 7 | 114-115 | Fixed in `ca3da373b` | Qualifies `npm run verify` at `b39fc44d6` (604 of 604 test files, ceiling 4,488) and says current tree at `2258499e5` has 803 test files; re-run before quoting a current count. |
| 8 | 117-120 | Fixed in `ca3da373b` | Intro now names 13 files (10 screens and 3 domain files) and says the 11 files checked below are under the line on `2258499e5`. |
| 9 | 122-134 | Fixed in `ca3da373b` | Today column refreshed on `2258499e5`: 357, 863, 897, 757, 704, 175, 57, 468, gone, 25, 52; matching rows kept. |
| 10 | 136-141 | Fixed in `ca3da373b` | List is now one file: `componentsBindingBacklogResiduals.test.tsx` 2,113 lines; notes `pdfExporter.ts` is already a 56-line entry after the split. |

Focused tests passed on `2258499e5`: 3 files, 6 tests. Standing checks ran on this branch after this
edit; results are in the landing report.

### What matched

- Shape and history: SPDX lines 1-2, title, PART 1 and PART 2 are present; 143 lines, 109 non-blank,
  8,391 B; blob `e3be39e2faf91fb1f2138bd9994a226801bbd35a`; created in `2d73d20d1` on 2026-12-12
  22:34:38 UTC and last changed in `ad82a13d3` on 2026-12-14 (docs sort). The page names neither
  `AskKim/Misc` nor `AskKim/staging`, so the bridge repo rename leaves no stale reference.
- Seams already cut: all named files exist under `src/hooks/workspaceStore/`: `slicePorts.ts`,
  `storeFacades.ts`, `entityCrudController.ts`, `backupImportController.ts`, `restoreOrchestrator.ts`,
  `backupReminder.ts`, `deepLinkRouteNotice.ts`, `startupSchemaNotice.ts`, and six
  `collection*Actions.ts` files. `useBackupRestoreSlice.ts` also exists.
- Contract test: `storeContract.test.ts` reads `storeContract.keys.json` (207 keys); it catches dropped
  or renamed returned keys, lets an added key pass only when the snapshot is updated in the same
  commit, and passes today (3 tests). The path and warning match lines 40-41 and 58-59.
- Cut 1 details: `useBackupRestoreSlice.ts` wires `useSyncActions` and `useBackupFileTransfers` once,
  keeps the `scheduleBackgroundCloudSyncRef` hand-off effect, and the store calls the slice once.
  `storeContract.keys.json` did not move in `da87032e8`; body 1,419 was true at that commit.
- Named tests and boot lock: `restoreOrchestrator.test.ts`, `sqliteRestoreAndBootRouting.test.tsx`,
  `workspaceShellEffects.test.tsx`, `deepLinkRouteNotice.test.ts`, `storeFacades.test.ts` (under
  `src/hooks/workspaceStore/__tests__/`) and `workspaceStoreIntegration.test.tsx` exist. The boot-entry
  lock in `src/domain/bootEntryLocks.ts` covers `src/main.tsx`, `src/App.tsx` and `index.html`, not
  `useWorkspaceStore.ts`, as line 63 says.
- `pdfExporter.ts` is a 56-line re-export entry; `createPedigreePageOps` is exported from
  `pedigreePdf.ts` and imported by both certificate printers. `pdfExporterByteIdentity.test.ts`
  freezes the clock with `vi.setSystemTime`, uses `Generated` and `Issued` dates, takes no random
  source, and passes today (1 test); its expected-digest keys name pedigree, certificate and roster.
- `npm run verify` exists and `scripts/chunk-budget.json` still sets the precache ceiling to 4,488 KiB.
  The focused boundary, contract and PDF byte-identity tests passed (3 files, 6 tests).

### Notes (not counted as breaks)

- The page's 1,605-line / 1,436-body figures and the "Today" counts in the 2,000-line section were
  measured at `107338f3`; the PDF split and Cut 1 sections were written after `da87032e8` and
  `b39fc44d6`. They are historical measurements now, not current-tree counts (breaks 2, 7 and 9).
- `useBackupRestoreSlice.ts` is the actual Cut 1 file; the table's `useBackupSliceWiring` looks like the
  original planned name (break 3).
- `storeSliceBoundary.test.ts` currently measures 24 lines for `sliceCorePorts` (lines 823-846), so the
  80-line hook ceiling is not currently breached; the wording is still wrong because the test exempts
  that block and ignores the return literal (break 4).
- I did not re-run the full `npm run verify` (which builds and runs the full suite); the findings page
  records the current test-file count and focused test results only.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `4aa4db85bd0102988a074e781cf5f87f0940c27f` (`4aa4db85b`), fetched
during the read. `docs/agent/rules/REFACTOR_PLAN_WORKSPACE_STORE.md` is blob
`e3be39e2faf91fb1f2138bd9994a226801bbd35a`, 143 lines (109 non-blank), 8,391 B; created in
`2d73d20d1` on 2026-12-12 22:34:38 UTC, last changed in `ad82a13d3` on 2026-12-14 16:24:35 UTC.
Source page not edited; docs only.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `cloud_git fetch`; `git rev-parse HEAD`; `git hash-object`; `wc -l -c`, non-blank count on source | tip `4aa4db85bd0102988a074e781cf5f87f0940c27f`; source blob `e3be39e2faf91fb1f2138bd9994a226801bbd35a`; 143 lines, 109 non-blank, 8,391 B |
| `git log --follow --format='%h %cI %s' -- docs/agent/rules/REFACTOR_PLAN_WORKSPACE_STORE.md` | created `2d73d20d1` 2026-12-12T22:34:38Z; Cut 1 `da87032e8` 2026-12-12T22:48:35Z; PDF split `b39fc44d6` 2026-12-12T23:04:21Z; last changed `ad82a13d3` 2026-12-14T16:24:35Z (docs sort) |
| `wc -l src/hooks/useWorkspaceStore.ts`; `node` hook/return scan; `wc -l` section headers | 1,630 lines; hook 174-1,627; body 1,453; return 1413-1626 (214 lines, 207 keys); headers at 176, 349, 1374-1380, 1383, 1232, 1157, 867, 689 |
| `git show` on `107338f3`, `da87032e8`, `b39fc44d6`, `4aa4db85b` for store and test files | store at 107338f3: 1,605 lines, hook 165-1601, body 1,436; after Cut 1: 1,587 lines, hook 164-1583, body 1,419; at b39: 604 test files; current tree: 803 test files |
| `npx vitest run src/hooks/__tests__/storeSliceBoundary.test.ts src/hooks/__tests__/storeContract.test.ts src/domain/__tests__/pdfExporterByteIdentity.test.ts` | exit 0; 3 files, 6 tests passed |
| `rg`/`wc -l` on `src/hooks/workspaceStore/`, `src/domain/pdf/`, `src/domain/pdfExporter.ts` | all named seam files exist; `useBackupSliceWiring` absent; `useBackupRestoreSlice.ts` calls both hooks once; 8 PDF files under `src/domain/pdf/`: 1,123, 367, 280, 209, 315, 48, 256, 106; `pdfExporter.ts` 56 |
| `nl -ba` / `rg` on `pdfExporterByteIdentity.test.ts`, `storeSliceBoundary.test.ts`, `storeContract.test.ts`, `bootEntryLocks.ts` | current digests `f6b9d400…`, `23a3659d…`, `e3fe88f7…`; comments at 128-134 explain moves; boundary test exempts `sliceCorePorts`, scans hook blocks only; 4 required inline names; boot lock covers `main.tsx`, `App.tsx`, `index.html` |
| `wc -l` and `find` on the named screen/domain files; tracked `src`/`scripts` >2,000 lines | Settings 357, ImportExport 863, Judge 897, Development 757, ClientCrm 704, FeedLedger 175, Pedigree 57, Breeding 468, models 25, geneticsEngine 52, rationales absent; only `componentsBindingBacklogResiduals.test.tsx` 2,113 over 2,000 |
| `scripts/chunk-budget.json`; `package.json` scripts | `precacheKiB: 4488`; `verify` script exists |
| `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check` | run on this branch after writing and before landing; results in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-6 | SPDX header, title, plan-only and measurement line | header/shape match; break 1 at line 6 (plan only / measurement basis); `107338f3` exists and is dated 2026-12-12 |
| 8-12 | PART 1 summary, body size, two tests, "tidying, not repair" | break 2 at lines 10 (body stale); part shape and two-test claim match |
| 14-29 | PART 2 heading, What the file is, five things and line spans | break 2 at lines 18-29; the five things and counts are stale against the current store |
| 31-41 | Seam list, boundary test, contract test | break 4 at 37-39; all named seam files exist; contract test matches and passes; boundary test's exemption and scanner scope are misstated |
| 43-54 | Cuts table, Cut 1-5, order, return-literal rule | breaks 2, 3 and 5 at line ranges/name/order; `useBackupSliceWiring` absent, Cut 1 done in `useBackupRestoreSlice.ts`, current ranges shifted; return literal still contract-bound to snapshot |
| 56-63 | What could break: contract, hook order, boot path and lock | matches; named tests exist; boot lock covers entry files only |
| 65-68 | What it buys: 1,436 to ~1,130 and five named wiring modules | break 2; body now 1,453 and Cut 1's actual gain was 17; estimate stale |
| 70-89 | Cut 1 done section, table 1,436/1,419/17, dependency literals, next cuts | break 1 at 70-75 (date/status context), break 2 at 79-89 (current body), break 3 at 43-54/88-89 (table/order); wires once, effect deps and keys snapshot match history; 1,419 was true at `da87032e8` |
| 91-105 | PDF split entry, five-file table, shared-code sentence | break 5 at 94-105; `pdfExporter.ts` is 56 lines and `createPedigreePageOps` import claim matches, but eight PDF files and shared helpers contradict the table |
| 107-112 | Byte comparison test, frozen clock, digests and naming | break 6 at 110-112; test, frozen clock and `Generated`/`Issued` wording match; current digests differ for certificate and pedigree, roster unchanged |
| 114-115 | `npm run verify` result, 604 test files, build, budgets, 4,488 ceiling | break 7 at 114-115; 604 true at `b39fc44d6`, current 803 test files; ceiling 4,488 matches; full verify not re-run |
| 117-120 | 13-file heading and 10-screens/3-domain finding | break 8 at 117-120; table has 11 rows (8 screens + 3 domain) |
| 122-134 | The 11-row "Today" table | break 9 at 122-134; seven counts drifted; JudgeNotebook 897, FeedLedger 175, Pedigree 57 and rationales gone match |
| 136-143 | Real >2,000 list, `componentsBindingBacklogResiduals` and closing sentence | break 10 at 136-141; only `componentsBindingBacklogResiduals.test.tsx` is over 2,000 (2,113 lines), `pdfExporter.ts` is 56; no contradiction found for "no screen file is mostly data or a type table" |

**Checks for this findings page.** On this branch before landing: `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check`; exit codes and counts are in the landing
report. No source-page edit, code or copy change.
