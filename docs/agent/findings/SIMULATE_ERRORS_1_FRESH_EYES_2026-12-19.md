SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# SIMULATE_ERRORS_1 state page fresh-eyes read — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/simulate-errors-1-2026-12-19.md`](../state/simulate-errors-1-2026-12-19.md)
on fresh `origin/main` `4deac53332b47c7b23ad325923b48c3f82ce6dd9` (`4deac5333`), fetched
2026-12-19. All 98 lines (85 non-blank, 971 words, 7,225 bytes, blob
`ecdbab5de32884fec1c126e7a68b65dc3d142ee1`) were read. Each of the eight fault tiles, every seam
and recovery route it names, the marker, log tag, reload rule, Admin door and keeper omission,
listed files, tests and counts were checked against the A3-5 tree, git history and a fresh keeper
build. The source state page was not edited; only this findings page, one findings row in each
README, one `chats` wire entry and the rebuilt wire index are added.

**Result: 3 breaks.**

| # | Lines | What the page says | What the tree has now | Proof |
| ---: | --- | --- | --- | --- |
| 1 | 52–55 | `src/components/SimulateErrorsPage.tsx` “has no runtime imports: React, `CrashErrorBoundary` and the diagnostics hook arrive as props”. | The file has a static **runtime** import of four values from `../app/simulatedFaults` — `activateSimulatedFault`, `configureSimulatedFaultServices`, `getActiveSimulatedFaults` and `subscribeSimulatedFaults` (plus a type import deferred to types). Only React, `CrashErrorBoundary` and the diagnostics hook arrive as props; the module's own header comment repeats the same stale “NO runtime imports” sentence. The keeper build still folds the whole page/registry out because the registry is imported only by the page chunk. | `src/components/SimulateErrorsPage.tsx:18-21,24-32`; `src/app/simulatedFaults.ts:47,203,233,237`. |
| 2 | 32–37 | Boot error / panic screen shows “Reload App, Try Recovering Screen, Purge Caches & Safe Reset and Logs Only”; Unhandled render error shows “Retry Developer Panel, Back to Settings, All Species Home and Download Crash Logs”. | The real boundary buttons carry a `(.TXT)` suffix: `Logs Only (.TXT)` and `Download Crash Logs (.TXT)` (the export-busy state is `Exporting Logs...`). The other six named labels match. The tile wording in `SimulateErrorsPage.tsx:124,133` has the same shortened names, so the page copied the shortened wording rather than the boundary labels. | `src/components/CrashErrorBoundary.tsx:493`; `src/components/DevelopmentErrorBoundary.tsx:183`; `src/components/SimulateErrorsPage.tsx:124,133`. |
| 3 | 48–69 | **Files:** lists the feature files, including two separate bullets for `src/app/simulatedFaults.ts`. | The list repeats `src/app/simulatedFaults.ts` twice (lines 49–51 and 61–62 with different descriptions) and omits `vite.config.ts`, which the same feature changed in `bbbf856de` for the `__PEDIGREE_ADMIN_STATUS__` define and the `assets/SimulateErrorsPage-*.js` precache ignore, and which the page itself cites at lines 54–55 and 59–60. Every listed path exists and its description otherwise matches; the duplicate is one file, not two. | `git show --stat bbbf856de -- vite.config.ts` (4 lines changed); `vite.config.ts:653,724-727`; target page lines 48–69. |

### Claims checked

| # | Page line(s) | Claim checked | Result at tip |
| ---: | --- | --- | --- |
| 1 | 1–8 | Page title `ADMIN-ERROR-BUTTONS-1`, Last-Edited Timestamp 2026-12-19, page size and identity. | Match: 98 lines, 85 non-blank, 971 words, 7,225 bytes, blob `ecdbab5de32884fec1c126e7a68b65dc3d142ee1`; last edited by `fb03e8641`; unchanged at `4deac5333`. |
| 2 | 4, 46–47 | Commit identity and landing: page written in the same turn as feature `fb03e8641`, merge `5a874a228`, landed through the Merge Train. | `bbbf856de` (WIP) added the page and `fb03e8641` (`feat(admin): add Simulate errors page and fault seams`, 2026-12-19 08:55:16 UTC) changed it; `fb03e8641` and `bbbf856de` are ancestors of merge `5a874a228`, which is an ancestor of `4deac5333`. Feature commits touched 16/17 source/docs paths; no workflow or live repo. |
| 3 | 10–13 | Page sits in Admin room, shares the Admin status split with Storage Stress and Lost & Found, appears in Admin on dev preview builds only, is Admin-only and absent from a keeper build; only keeper trace is the lazy stub line. | Match: shared `AdminToolCard` doors for Lost & Found, Storage Stress and Simulate errors at `AdminScreen.tsx:482-501`; only door is `AdminScreen.tsx:495-501` with in-place branch at `:237-249`; no route/module id. `vite.config.ts:653` sets `__PEDIGREE_ADMIN_STATUS__` from `devPreview`; `routes/admin.tsx:24-33` ternary folds to `Promise.resolve(null)` in keeper. Fresh keeper `npm run build` at current tip emitted 107 chunks; only `dist/assets/index-D-ACQCAm.js` contains `Simulate errors is not available in this build.` (the lazy stub line; it also names `e.SimulateErrorsPage` in the same line), with zero matches for `simulatedFaults`, `SIMULATED FAULT ACTIVE` or `__PEDIGREE_SIMULATED_FAULTS__` and no page chunk. `verify:dev-preview-admin` PASS. |
| 4 | 15–16 | Page has eight tiles. | Match: 8 entries in `FAULT_TILES` (`SimulateErrorsPage.tsx:55-136`) with the eight listed titles and the eight ids in `simulatedFaults.ts:18-26`; render test has 12 tests and the list test checks all eight titles. |
| 5 | 18–19 | Save did not hold: `writeDatabaseBytes` refuses before bytes are written, says the save did not hold; recovery route Back Up Now and Import/Export. | Match: `databaseStore.ts:285-302` calls `bridge.saveFault` before `beginDatabaseWrite` and `writeDatabaseBytesNow`; `simulatedFaults.ts:96-104` throws a `DatabaseSaveError`-named Error with `The save did not hold: simulated IndexedDB write failure. Your last saved records are kept.`; tile recovery names Back Up Now and Import/Export (`SimulateErrorsPage.tsx:73-80`) and result actions include both; render test lines 122–139 passes. |
| 6 | 20–21 | Storage full: same seam throws `QuotaExceededError`; red `role="alert"` banner says “Export a backup now”; recovery route Back Up Now and Import/Export. | Match: `simulatedFaults.ts:105-113` sets `QuotaExceededError` with code 22; `SimulateErrorsPage.tsx:278-287` renders `role="alert"` with `The device is full, so the last save did not reach storage. Export a backup now.`; recovery text and actions at `:55-80`; test lines 141–154 passes. |
| 7 | 22–24 | ArrayBuffer allocation failure: seam throws `RangeError`; recovery route Back Up Now and Import/Export, with memory-pressure message. | Match: `simulatedFaults.ts:114-119` throws `RangeError('ArrayBuffer allocation failed: simulated buffer overrun / out of memory.')`; recovery text at `SimulateErrorsPage.tsx:82-90`; test lines 156–168 passes. |
| 8 | 25–26 | OCR failure: `scanPedigreeDocumentFile` returns the manual-entry result with a simulated OCR error instead of reading the page; recovery route Import/Export manual slot entry. | Match by source and test: `pedigreeOcrScanner.ts:432-479` returns `status: 'offline_manual'`, one `Manual 3-Generation Entry` page with empty slots and a `SIMULATED OCR failure.` warning plus `errorMessage`, before any OCR starts; the OCR panel is in the Import/Export hub (`ImportExportHubScreen.tsx` / `HubImportsPanel`) and offers `Blank 3-Gen Entry` manual entry (`PedigreeOcrScannerPanel.tsx:418-426,466-471`). Test lines 170–182 passes. The result sets `previewBlob: null`, but the page does not claim a preview is kept. |
| 9 | 27–29 | Offline: connectivity seam reports offline, browser `offline` event wakes connectivity hooks; Admin and Back Up Now still work; reload clears fault. | Match: `storageProtection.ts:668-678` reads `simulatedOffline` from the bridge and makes `navigatorOnline` false; `simulatedFaults.ts:133-139,207,225` dispatches `window` `offline`/`online` events; `storageProtection.ts:870-871,881-882` adds browser/hook listeners. Tile recovery and result text `SimulateErrorsPage.tsx:100-108,148`; test lines 184–200 passes; reload clearing is covered by the fresh-module test and the module has no persistence. |
| 10 | 30–31 | Update-check failure: `checkForPwaUpdateNow` returns `unavailable` without fetching `version.json` or `status.json`; Developer shows the unavailable probe. | Match: `pwaUpdateManager.ts:507-527` returns `'unavailable'` in the guarded seam before `fetchUpgradeGateDecision`; Developer's `Check Release Manifest Now` handler sets `Update probe finished with status "<res>".` (`RuntimeSyncWorkspace.tsx:384`) and the test stubs fetch and asserts it is not called (`simulateErrorsPage.render.test.tsx:202-216`). Note the seam sits after the `pinned` policy early return, so a pinned check returns `pinned`; the page's claim matches the normal/default check path. |
| 11 | 32–34 | Boot error / panic screen: real `CrashErrorBoundary` catches simulated boot panic and shows its recovery screen with Reload App, Try Recovering Screen, Purge Caches & Safe Reset and Logs Only. | The boundary and panic path match: `SimulateErrorsPage.tsx:188-203` arms the fault and throws inside the passed `CrashErrorBoundary`; test lines 218–232 finds the real crash heading and recovery buttons. The last button label is `Logs Only (.TXT)`, not `Logs Only` — **Break 2**. |
| 12 | 35–37 | Unhandled render error: caught by route's `DevelopmentErrorBoundary`, showing Retry Developer Panel, Back to Settings, All Species Home and Download Crash Logs. | The route wraps `AdminScreen` in `DevelopmentErrorBoundary` (`routes/admin.tsx:38-56`), and `SimulateErrorsPage.tsx:194-205` throws on the render-error tile; test lines 234–257 catches it and finds four buttons. The download label is `Download Crash Logs (.TXT)`, not `Download Crash Logs` — **Break 2**. |
| 13 | 39–42 | Nothing writes real corruption or changes a keeper record; while active, bottom bar says SIMULATED FAULT ACTIVE and carries one Stop all simulations button; every fault writes a SIMULATED diagnostic entry; faults live only in memory and reload clears every one. | Match: save faults throw before any write; offline/update/OCR seams only return or read the bridge; boot/render use real boundaries (the boundary's boot-crash guard can write its separate session crash timestamp, but no simulated fault or keeper record is persisted). Marker is fixed at `bottom: 12px` with label `SIMULATED FAULT ACTIVE: ...`, one button `Stop all simulations` and click handler (`simulatedFaults.ts:141-195`); activation logs `SIMULATED <id>: ...` through `logSimulated` (`:87-94,203-208`); active set lives only in module memory and fresh module load clears it (`:44-80,250-256`). Tests lines 137–139, 153–154, 167–168, 181–182, 196–200, 215–216, 218–232, 234–257, 259–295 pass. |
| 14 | 48–69 | Every listed file exists and matches its description: `simulatedFaults.ts`, `SimulateErrorsPage.tsx`, `AdminScreen.tsx`, `routes/admin.tsx`, the four seam files, `virtualModules.d.ts` and the three tests. | All listed paths exist. Descriptions match for `simulatedFaults.ts` (in-memory set, SIMULATED logging, bridge, marker/Stop all, `saveFault`), `AdminScreen.tsx` (`AdminToolCard` door + in-place branch, route hands page/boundary/diagnostics), `routes/admin.tsx` (guarded loader), the four seam hooks and `virtualModules.d.ts` (`declare const __PEDIGREE_ADMIN_STATUS__: 'active' | 'hidden'`), and the tests. The “no runtime imports” description is false — **Break 1**; the list repeats `simulatedFaults.ts` and omits `vite.config.ts` — **Break 3**. |
| 15 | 63–68 | Seam hooks in `databaseStore.ts`, `storageProtection.ts`, `pwaUpdateManager.ts`, `pedigreeOcrScanner.ts`; each inside compile-time Admin/test guard `__PEDIGREE_ADMIN_STATUS__ === 'active' || import.meta.env.MODE === 'test'`; Vite folds block out of keeper; bridge read from `globalThis`; no seam imports simulation module. | Match: guards at `databaseStore.ts:285-299`, `storageProtection.ts:667-678`, `pwaUpdateManager.ts:514-528`, `pedigreeOcrScanner.ts:432-480` (each with the `typeof __PEDIGREE_ADMIN_STATUS__ === 'string' &&` prefix, same condition); each reads `globalThis.__PEDIGREE_SIMULATED_FAULTS__`; `git grep simulatedFaults` finds no seam import and keeper build has zero bridge strings. |
| 16 | 70–75 | Tests: hiding suite checks Admin route omission, single importer, no route/module id; seam suite checks each real seam refusing/manual entry/offline/unavailable and Stop all restoring; render suite checks Admin door, all eight tiles/recovery wording, real boundaries, SIMULATED entries, one Stop all button, reload clearing. | Match: `simulateErrorsHiding.test.ts` has 3 tests covering Admin route omission, single importer and no route/module id; `simulatedFaultSeams.test.ts` has 4 tests covering save did not hold, storage full, ArrayBuffer, OCR manual entry, offline, update unavailable and Stop all; `simulateErrorsPage.render.test.tsx` has 12 tests covering the listed Admin door, tile titles/recovery routes, storage alert, boundaries, diagnostics, marker/one button and reload clearing. |
| 17 | 76–78 | Red-first: before page/registry existed, the two new suites failed — hiding suite found no importer of `./SimulateErrorsPage` (expected `AdminScreen.tsx`) and render suite failed to resolve `../SimulateErrorsPage`; passed after implementation. | Not replayable from the repo's commit history: `simulateErrorsHiding.test.ts`, `simulatedFaultSeams.test.ts`, `simulateErrorsPage.render.test.tsx`, the page and the registry were all added together in WIP `bbbf856de` (with final edits in `fb03e8641`), and no commit records an earlier test-only red state. The current three suites and render suite pass. No contradiction found. |
| 18 | 79–83, 91 | Budgets/gates unchanged; final `verify:bundle-budget` passes both directions with dev preview 115 chunks / 674 edges / 134 precache entries / 4954 KiB / boot 25 chunks / 1217 KiB and keeper 107 chunks / 628 edges / 127 entries / 4589 KiB / boot 25 chunks / 1213 KiB; simulation code absent from keeper `dist/assets`. | Match at `4deac5333`: `verify:bundle-budget --reuse-keeper-dist` PASS both directions with exactly those measured counts (keeper 107 chunks / 628 edges / 127 entries / 4589 KiB / boot 25 chunks / 1213 KiB; dev preview 115 chunks / 674 edges / 134 entries / 4954 KiB / boot 25 chunks / 1217 KiB). `chunk-budget.json`, gate scripts and `release.yml` are untouched by `bbbf856de`/`fb03e8641`; fresh keeper build confirms no simulation page/registry chunk and only the lazy stub line. |
| 19 | 85–92 | Checks: red-first two suites, `npx tsc --noEmit`, focused suites including `adminScreen.render`, `verify:layers`, `verify:a11y-targets`, `verify:bundle-budget`, and hidden-omission/gates/audit-docs/landing-tree recorded after final run. | Current-tree checks replayed here: focused four suites PASS (3 files / 19 tests plus `adminScreen.render.test.tsx` 11 tests = 30 tests); `verify:layers`, `verify:a11y-targets`, `verify:hidden-omission` (16 hidden screens absent, 127/133 keeper entries, 107/112 keeper chunks, 4589 KiB keeper precache), `verify:dev-preview-admin`, `audit:docs -- --check`, `verify:agent-doc-links`, `verify:readmes`, `verify:wire`, `verify:wire-index`, `verify:landing-tree` PASS; keeper `npm run build` PASS. Historical red-first, old tsc and old gates run were not replayed. |
| 20 | 94–98 | Housekeeping: temporary `/tmp/sim-*` logs, temporary queue branch, scratch/browser artifacts removed; kept feature code, seams, tests, README rows, state page, wire entry, regenerated inventory/knowledge files and final commit. | Historical cleanup cannot be reconstructed from the tree, but `bbbf856de` and `fb03e8641` contain no scratch/screenshot/claim file; feature code, tests, README state rows (`docs/README.md:158`, `docs/agent/README.md:126`), state page, wire entry and generated inventory/knowledge files are committed; no source page edit was made by this read. |

### Not replayed from the repo

- The historical red-first run, historical `npx tsc --noEmit`, and the old final gates/audit run on the
  feature branch were not replayed; only the current tip's tests, keeper build, budget, hidden omission
  and docs checks were run.
- The source state page's claim about the original job's `/tmp` and queue-branch cleanup cannot be
  reconstructed from the tree.
- This read did not run a browser walk; the browser-facing labels and paths were checked against the
  rendered component sources and tests.
- The source state page uses `Logs Only` / `Download Crash Logs` in its prose without backticks, but
  the page is a recovery-route claim, so the missing `(.TXT)` suffix is counted as a break rather than
  treated as an abbreviation.
- No source state page, code, workflow, gate, ceiling, budget, prompt or live repo file was edited by
  this read.

## PART 2 — FOR AI / DEVELOPERS

- **Basis:** fresh `origin/main` fetched and fast-forwarded at
  `4deac53332b47c7b23ad325923b48c3f82ce6dd9` (`4deac5333`). The target state page has two commits:
  `bbbf856de` (WIP, 2026-12-19 08:21:55 UTC) and `fb03e8641`
  (`feat(admin): add Simulate errors page and fault seams`, 2026-12-19 08:55:16 UTC). Both are
  ancestors of `5a874a228`, the feature landing merge, and of `4deac5333`. Page metadata at tip: 98
  lines, 85 non-blank, 971 words, 7,225 bytes, blob
  `ecdbab5de32884fec1c126e7a68b65dc3d142ee1`.
- **Commit footprint of target job:** `bbbf856de` changed 17 docs/source/test paths (including
  `docs/agent/state/simulate-errors-1-2026-12-19.md`, `src/app/simulatedFaults.ts`,
  `src/components/SimulateErrorsPage.tsx`, `AdminScreen.tsx`, seam hooks, tests,
  `src/virtualModules.d.ts`, `vite.config.ts`, README rows); `fb03e8641` changed 16 paths (including
  generated inventory/knowledge files, `KNOWLEDGE_BASE.md`, `MODULES.md`, route wiring, docs and
  source/test refinements). No gate, ceiling, budget, `release.yml`, master prompt or live repo file
  was changed by those commits.
- **Break 1 — runtime-import claim:** `src/components/SimulateErrorsPage.tsx:26-32` is a static value
  import from `../app/simulatedFaults` (`activateSimulatedFault`, `configureSimulatedFaultServices`,
  `getActiveSimulatedFaults`, `subscribeSimulatedFaults`). The page lines 52–55 claim the module has
  no runtime imports; the module's own header comments at lines 18–21 repeat the same stale claim.
  The file only treats React, `CrashErrorBoundary` and `getDiagnosticsPort` as props, which is true;
  the registry import is real runtime code. The lazy chunk is still safe to omit because that registry
  is imported only by this page (`git grep simulatedFaults` shows the only source importer is
  `SimulateErrorsPage.tsx`, and keeper build emits no simulation chunk).
- **Break 2 — recovery button labels:** page lines 33–34/36–37 say `Logs Only` and `Download Crash
  Logs`; the actual buttons are `Logs Only (.TXT)` at `CrashErrorBoundary.tsx:493` and
  `Download Crash Logs (.TXT)` at `DevelopmentErrorBoundary.tsx:183`. The tile text at
  `SimulateErrorsPage.tsx:124,133` carries the same shortened names. Other labels in those two
  recovery routes match: `Reload App` `CrashErrorBoundary.tsx:389`, `Try Recovering Screen` `:378`,
  `Purge Caches & Safe Reset` `:405`; `Retry Developer Panel`
  `DevelopmentErrorBoundary.tsx:155`, `Back to Settings` `:164`, `All Species Home` `:173`.
- **Break 3 — Files list:** page lines 48–69 list `src/app/simulatedFaults.ts` twice (first as
  in-memory registry/bridge/marker, then as `saveFault` bridge helper) and never list
  `vite.config.ts`, although `bbbf856de` changed it by 4 lines (`__PEDIGREE_ADMIN_STATUS__` define
  at `:653` and `assets/SimulateErrorsPage-*.js` precache ignore at `:727`), and the page itself names
  `vite.config.ts` in the `SimulateErrorsPage.tsx` and route bullets. Every listed path exists; the
  duplicate is the same file, not a second module.
- **Other verified claims:**
  - Keeper build at `4deac5333` (`npm run build`, 107 assets) has no `simulatedFaults`,
    `SIMULATED FAULT ACTIVE` or `__PEDIGREE_SIMULATED_FAULTS__` string in `dist/assets`; the only
    matching file is the entry chunk `assets/index-D-ACQCAm.js`, which contains the lazy stub line
    `Simulate errors is not available in this build.` and `e.SimulateErrorsPage` in the same lazy
    callback. `verify:hidden-omission` PASS (16 hidden screens absent, 127/133 keeper entries,
    107/112 keeper chunks, 4589 KiB keeper precache) and `verify:dev-preview-admin` PASS.
  - `verify:bundle-budget --reuse-keeper-dist` PASS both directions with the page's exact counts:
    keeper 107 chunks / 628 edges / 127 entries / 4589 KiB / boot 25 chunks / 1213 KiB; dev preview
    115 chunks / 674 edges / 134 entries / 4954 KiB / boot 25 chunks / 1217 KiB.
  - Focused suites pass at the tip: `simulateErrorsHiding.test.ts` (3), `simulatedFaultSeams.test.ts`
    (4), `simulateErrorsPage.render.test.tsx` (12), `adminScreen.render.test.tsx` (11) = 30 tests.
  - The other page claims checked in the table (tiles, seams, marker/Stop all, logging, reload,
    Admin door, tests and docs checks) match the tree; see the claims table and the current docs
    checks in the landing run.
- **What changed in this read:** only this findings page, one findings row in `docs/README.md`, one
  findings row in `docs/agent/README.md`, one `chats` wire entry and the rebuilt
  `docs/agent/team/wire/INDEX.md`; the target state page and all existing content were left alone.
