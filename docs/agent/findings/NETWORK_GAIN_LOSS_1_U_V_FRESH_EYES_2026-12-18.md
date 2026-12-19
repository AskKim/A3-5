SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# NETWORK-GAIN-LOSS-1-U and -V state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/network-gain-loss-1-u-v-2026-12-19.md`](../state/network-gain-loss-1-u-v-2026-12-19.md)
on fresh `origin/main` `809600553` (`80960055359c57abdcb518a871fd765cf9a275e6`), fetched on
2026-12-19. All 58 lines (3,828 bytes) were read. The page was added in `c311618e2` (parent
`218732366`) and edited in `d3b0fe9d6` (parent `b3b144e0c`); no later commit touched it. The target
page, code, workflows, plans and old wire entries were not edited; only this findings page, one row
in each README and one new `chats` wire entry are added.

**Result: 2 breaks — a cold reader can be misled in two places.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `f052c4650`).** Both breaks are fixed in [`docs/agent/state/network-gain-loss-1-u-v-2026-12-19.md`](../state/network-gain-loss-1-u-v-2026-12-19.md): line 22 now points to plan rows U and V as the live record and marks `NETWORK_FRESH_EYES_2026-12-18.md` retired and removed in `ea885b4aa`, with `docs/agent/state/findings-retirement-landed-2026-12-18.md:96` as the carrier; line 54 now names all changed paths, adding `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md`, `src/app/adminPlanRunSummary.ts`, `docs/plans/claims/workorder-network-gain-loss-1.json`, the findings page and `docs/agent/team/wire/INDEX.md`. Plan row V's garbled sentence is fixed in `docs/plans/workorder-network-gain-loss-1.yaml` (`npm run verify:plans` green). Both state README rows did not repeat either wrong claim and are unchanged. The old wire entry is left as written history and a new chats wire entry records this fix. The break count stays 2 and the read below is kept as written.

**Breaks.**

1. **Line 22 names a retired findings page as the source.** The line says the defects were
   `recorded from docs/agent/findings/NETWORK_FRESH_EYES_2026-12-18.md`, but that file is absent at
   the tip: `ea885b4aa` (2026-12-18T21:21:57Z, before fix `218732366` at 2026-12-19T02:49:00Z)
   retired and removed it with 150 other findings files. The old file at `ea885b4aa^` (59 lines,
   blob `cc03210ee6356a8feb7f851ab8a6886c45bd446b`) did list defects U and V, so the source existed
   when the fix was written, but a cold reader who follows the path finds nothing. Mark the path
   retired or name the carrier (`docs/agent/state/findings-retirement-landed-2026-12-18.md:96`).
   The same stale path is on the N/X and R state pages; those are outside this page's scope.
2. **Lines 54–55's `Scope ... only` claim is false.** The fix commit `218732366` changed seven
   paths, not only the two code files and two test files: it also changed `KNOWLEDGE_BASE.md`,
   `docs/agent/state/REMAINING_WORK.md` and `src/app/adminPlanRunSummary.ts`. Follow-up `b3b144e0c`
   also changed `KNOWLEDGE_BASE.md`; the record commit `c311618e2` changed both READMEs,
   `REMAINING_WORK.md`, the state page, `docs/plans/claims/workorder-network-gain-loss-1.json`,
   `docs/plans/workorder-network-gain-loss-1.yaml` and `adminPlanRunSummary.ts`; wire commit
   `a45f47c05` changed `docs/agent/team/wire/chats.md` and `docs/agent/team/wire/INDEX.md`; and
   `d3b0fe9d6` changed both READMEs, the state page and the plan. The scope names four files (two
   code, two test) and says `only`, so it omits all of those. The last clause (no gate, ceiling,
   budget, master prompt, `release.yml` or boot-locked file changed) is true.

**What matched.**

- **Fix and landing history.** `218732366` (2026-12-19T02:49:00Z, parent `95816bdf9`) changed the
  U/V code, two red-first tests and generated/registry files. `b3b144e0c` (03:34:31Z, parent
  `2ff8a6126`) moved the V listener and compacted the helper. `c311618e2` (02:50:47Z, parent
  `218732366`) added the state page, README rows, plan rows and claim; `a45f47c05` (02:51:30Z,
  parent `bde8b9c94`) added the wire entry and rebuilt the wire index; `d3b0fe9d6` (03:35:29Z,
  parent `b3b144e0c`) recorded the boot compaction. All five are ancestors of queue tip
  `584cd1946`, and landing merge `c9d1894b1` (2026-12-19T03:38:09Z, parents `8a644844e` and
  `584cd1946`, queue `queue-1797651380000-584cd1946`) is on `origin/main`. No gate, ceiling,
  budget, master-prompt or boot-locked file changed in any of them; `scripts/chunk-budget.json`
  still says `maxKiB` 1213.
- **U — one forecast request.** In `src/components/BreedingCalendarPanel.tsx`,
  `handleSelectLocation` and `handleSaveManualCoordinates` clear stale message/failure state and
  only call `persistWeatherConfig`; the settings-change effect is the single `fetchWeeklyWeatherForecast`
  call. The effect honors the cached forecast and `!isOnline`, sets `weatherFailed(res.source !== 'live')`
  and shows `weatherMessage`. The Retry button renders when `!isOnline || weatherFailed`; the
  failed-manual-fetch test (`shows Retry when saving manual coordinates fails to fetch the forecast
  (NETWORK-GAIN-LOSS-1-U)`) exists at `218732366` and passes at the tip. The plain sentence
  `Could not reach Open-Meteo — check your internet connection and try again.` is in
  `src/storage/weatherForecast.ts:32`.
- **V — cross-tab Manual Offline Mode.** In `src/storage/storageProtection.ts`, the hook's
  browser-listener attach block sets `window.onstorage`; a `storage` event for
  `MANUAL_OFFLINE_STORAGE_KEY` (`scopeStorageKey('pedigree_manual_offline_v1')`, line 543) calls
  `setManualOfflineMode(event.newValue === 'true')`. `setManualOfflineMode` updates
  `manualOfflineState` and `probeDetail`, posts `{ type: 'OFFLINE', on }` through
  `notifyServiceWorkerManualOffline`, and notifies connectivity listeners. At `218732366` the
  handler was module-level `window.addEventListener('storage', ... applyManualOfflineState)`; the
  page's follow-up sentence correctly names `b3b144e0c` as moving it into that block and dropping
  the shared helper.
- **Red-first tests and names.** The two U render tests on lines 35–36 and the V storage-hook test
  on lines 38–40 exist exactly in the `218732366` test files. The U tests use a stateful settings
  harness and expect `fetchForecast` called once; pre-fix handlers fetched directly while the effect
  also fetched, giving two calls. The V test dispatches a `StorageEvent` with key
  `pedigree_manual_offline_v1` and `newValue: 'true'`, then expects `manualOffline` true, effective
  online false, snapshot reason `manual_offline` and `postMessage({ type: 'OFFLINE', on: true })`;
  pre-fix code had no listener, so `manualOffline` stayed false. The extra test
  `ignores a storage event for a different key (NETWORK-GAIN-LOSS-1-V)` is also present.
- **Test counts and checks.** At `218732366` the four named suites hold 47 + 27 + 3 + 6 = 83 tests,
  matching line 44. At the tip they hold 48 + 27 + 3 + 6 = 84 (a later N/X test joined
  `storageProtection.test.ts` in `6951816db`), and a focused run of the four files on this tip
  passed all 84 tests. `npx tsc --noEmit` exited 0. The keeper boot ceiling is 1,213 KiB =
  1,242,112 B, so the recorded 1,242,072 B is 40 B under; `b3b144e0c`'s commit message and
  `d3b0fe9d6` record the same number. The historical keeper build and `verify:chunks` run were not
  replayed.
- **Plan rows U and V.** Both are `[DONE]` at `docs/plans/workorder-network-gain-loss-1.yaml:59-60`.
  Row U matches the page's fix commit, handlers/effect behavior, red-first names, 83-test count,
  tsc 0 and 390 x 844 walk. Row V matches the page's fix commit, compaction commit, boot number,
  red-first name, 83-test count, tsc 0 and walk, but its first sentence is garbled (see notes).
- **README rows and wire entry.** `docs/README.md:131` and `docs/agent/README.md:117` match the
  page summary for U and V, the red-first results, 83 tests, tsc, boot number and walk; links
  resolve. Neither repeats the retired findings path or the `Scope ... only` claim, so both are
  unchanged. The wire entry at `docs/agent/team/wire/chats.md:184-189` (`chat: NETWORK-GAIN-LOSS-1-U
  and V fix`) matches the fix, red-first result, 83 tests, tsc 0 and walk; it was written before
  the `b3b144e0c` compaction and is dated history.
- **Walk record.** No separate walk file exists; the record is lines 45–53 and the matching plan
  rows. Source contains the recorded strings (`Manual Offline — network held, work saved here.` in
  `src/App.tsx:939`, the weather failure sentence, `Retry`). The Chromium 159 / 390 x 844
  measurements, routed requests and two-tab timing could not be replayed here.

**Notes (not counted as breaks).**

- **Plan row V is garbled.** Its first sentence reads "a `storage` listener for
  `pedigree_manual_offline_v1` calls the shared the connectivity hook's browser-listener attach
  block sets `window.onstorage`, and a `storage` event for `pedigree_manual_offline_v1` calls
  `setManualOfflineMode(event.newValue === 'true')` ...". That is not a description of the code;
  the state page's V description on lines 26–30 is the correct one. The garbled wording was
  introduced by `d3b0fe9d6`. Plans were not edited.
- **Fix-commit bullet reads loose.** The `Fix commit: 218732366` bullet describes the final
  `window.onstorage` + `setManualOfflineMode` mechanism; at `218732366` the listener was
  module-level and called `applyManualOfflineState`. The next sentence names `b3b144e0c` and says
  it moved the listener into that block and dropped the helper, so the follow-up is disclosed, but
  the attribution sits under the first commit.
- **Base storage key.** `pedigree_manual_offline_v1` is the unscoped key on base `/`; on a subpath
  base such as `/A3-5/` the constant is prefixed by `scopeStorageKey`. The walk ran on the dev
  server at base `/`, so the literal key is right for that walk.
- **Later count growth.** The page's `83 tests` is the fix-tree count; the same four suites now
  hold 84 tests after the later N/X test landed.

**What could not be checked.**

- The red-first failing run on `95816bdf9` (`218732366^`), the 390 x 844 dev-server walk, and the
  historical keeper build and `verify:chunks` measurement were not replayed. The target page, code,
  workflows, plans and old wire entries were not edited.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `80960055359c57abdcb518a871fd765cf9a275e6`, fetched 2026-12-19.
Target page `docs/agent/state/network-gain-loss-1-u-v-2026-12-19.md`: 58 lines, 3,828 bytes, blob
`85f2d068dc816d729d2439bb1567965894998116`; added in `c311618e2` (2026-12-19T02:50:47Z, parent
`218732366`), edited in `d3b0fe9d6` (2026-12-19T03:35:29Z, parent `b3b144e0c`). Fix commits
`218732366` (parent `95816bdf9`) and `b3b144e0c` (parent `2ff8a6126`); landing merge `c9d1894b1`
(second parent `584cd1946`, queue `queue-1797651380000-584cd1946`).

**Checks run.** Read all 58 target lines; `git show` on `218732366`, `b3b144e0c`, `c311618e2`,
`a45f47c05`, `d3b0fe9d6`, `95816bdf9`, `ea885b4aa`, `584cd1946`, `c9d1894b1`; read
`src/components/BreedingCalendarPanel.tsx`, `src/storage/storageProtection.ts`,
`src/storage/storageNamespace.ts`, `src/engine/storage/storageNamespace.ts`, the four focused test
files, plan rows U and V, both README rows and the wire entry; counted tests at `218732366` (83) and
`origin/main` (84); focused Vitest run of the four suites (4 files, 84 tests pass); `npx tsc
--noEmit` exit 0; `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:gates` and `git diff --check` after this docs-only change.

**Break count.** 2. Both are false claims on the state page (retired source path; incomplete
`Scope ... only` file list). The U/V code, tests, walk strings, plan rows, README rows and wire
entry match apart from the garbled sentence in plan row V noted above.
