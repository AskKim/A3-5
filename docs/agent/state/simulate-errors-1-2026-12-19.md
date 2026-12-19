SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `ADMIN-ERROR-BUTTONS-1`

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Admin now has a **Simulate errors** page inside the Admin room, owned by the same Admin status
split as Storage Stress and Lost & Found. It appears in Admin on dev preview builds only. A
keeper build stubs `AdminScreen` and leaves the page, its registry and its wording out of the
bundle; the app has no route to it.

The page has eight tiles. Each tile says in plain words what will happen and which recovery route
to look for:

1. **Save did not hold (IndexedDB write failure)** — `writeDatabaseBytes` refuses before any bytes
   are written and says the save did not hold; recovery route: **Back Up Now** and **Import/Export**.
2. **Storage full** — the same save seam throws `QuotaExceededError`; the real red storage warning
   banner says “Export a backup now”; recovery route: **Back Up Now** and **Import/Export**.
3. **ArrayBuffer allocation failure (memory)** — the save seam throws a `RangeError` for a failed
   ArrayBuffer allocation; recovery route: **Back Up Now** and **Import/Export**, with the
   memory-pressure message.
4. **OCR failure** — `scanPedigreeDocumentFile` returns the manual-entry result with a simulated
   OCR error instead of reading the page; recovery route: **Import/Export** manual slot entry.
5. **Offline** — the connectivity seam reports offline and the browser `offline` event wakes the
   connectivity hooks; recovery route: **Admin** and **Back Up Now** still work, and reload clears
   the fault.
6. **Update-check failure** — `checkForPwaUpdateNow` returns `unavailable` without fetching
   `version.json` or `status.json`; recovery route: **Developer** shows the unavailable probe.
7. **Boot error / panic screen** — the real `CrashErrorBoundary` catches a simulated boot panic and
   shows its recovery screen with Reload App, Try Recovering Screen, Purge Caches & Safe Reset and
   Logs Only.
8. **Unhandled render error** — a simulated render throw is caught by the route’s
   `DevelopmentErrorBoundary`, showing Retry Developer Panel, Back to Settings, All Species Home
   and Download Crash Logs.

Nothing writes real corruption or changes a keeper record. While any simulation is active a bar
at the bottom of the screen says **SIMULATED FAULT ACTIVE** and carries the one **Stop all
simulations** button; every simulated fault writes a `SIMULATED` entry to the live diagnostic log.
Faults live only in memory, so a reload clears every one of them.

## PART 2 — FOR AI / DEVELOPERS

- **Work order:** `ADMIN-ERROR-BUTTONS-1` from Kim via Bea, 2026-12-19 01:42 CST. Work only in
  `AskKim/A3-5` on fresh `origin/main`; landed through the Merge Train.
- **Files:**
  - `src/app/simulatedFaults.ts` — in-memory fault set, `SIMULATED` diagnostic logging through the
    diagnostics port, global seam bridge `__PEDIGREE_SIMULATED_FAULTS__`, and the DOM marker with
    the single Stop all simulations button. No `localStorage`/`sessionStorage` writes.
  - `src/components/SimulateErrorsPage.tsx` — the eight tiles, result panel with recovery-route
    buttons, and the real crash/error-boundary throws. It arms faults through the registry only
    and does not import the storage, OCR or update modules, so Admin gains no chunk.
  - `src/components/AdminScreen.tsx` — one Admin tools door and in-place page branch.
  - Seam hooks: `src/storage/databaseStore.ts` (save did not hold, storage full, ArrayBuffer),
    `src/storage/storageProtection.ts` (offline), `src/storage/pwaUpdateManager.ts` (update-check),
    `src/storage/pedigreeOcrScanner.ts` (OCR). Each hook is inside a compile-time Admin/test guard
    (`__PEDIGREE_ADMIN_STATUS__ === 'active' || import.meta.env.MODE === 'test'`) and Vite folds
    the block out of a keeper build; the bridge is read from `globalThis`, so no seam imports the
    simulation module.
  - `src/virtualModules.d.ts` — ambient declaration for `__PEDIGREE_ADMIN_STATUS__`.
  - Tests: `src/app/__tests__/simulateErrorsHiding.test.ts` (Admin route omission, single importer,
    no route/module id), `src/app/__tests__/simulatedFaultSeams.test.ts` (each real seam refuses,
    returns manual entry, reports offline or returns unavailable, and Stop all restores it), and
    `src/components/__tests__/simulateErrorsPage.render.test.tsx` (Admin door, all eight tiles and
    recovery wording, real crash/error boundaries, SIMULATED diagnostic entries, one Stop all
    button, reload clearing).
- **Red-first:** before the page or registry existed, the two new suites failed: the hiding suite
  found no importer of `./SimulateErrorsPage` (expected `src/components/AdminScreen.tsx`) and the
  render suite failed to resolve `../SimulateErrorsPage`. After implementation they passed.
- **Budgets unchanged:** no gate, ceiling, budget, `release.yml`, master prompt or live repo file
  was edited. Keeper build has 107 chunks, 627 static edges, 25 boot chunks / 1213 KiB, precache
  127 entries; the simulation code is absent from `dist/assets` in the keeper build.

## Checks

- Red first: `npx vitest run src/app/__tests__/simulateErrorsHiding.test.ts src/components/__tests__/simulateErrorsPage.render.test.tsx` — failed before implementation (2 files failed, page module unresolved and importer assertion empty).
- `npx tsc --noEmit` — PASS.
- Focused suites (`simulateErrorsHiding`, `simulatedFaultSeams`, `simulateErrorsPage.render`, `adminScreen.render`) — PASS.
- `npm run verify:layers`, `npm run verify:a11y-targets` — PASS.
- Keeper `npm run build` + `npm run verify:chunks` — PASS (107 chunks, 627 static edges, boot 25 chunks / 1213 KiB, precache 127 entries / 4588 KiB); no `SIMULATED`/simulation code in keeper `dist/assets`.
- `npm run verify:hidden-omission`, `npm run verify:bundle-budget` (both directions), `npm run verify:gates`, `npm run audit:docs -- --check`, `npm run verify:landing-tree` — recorded after the final run in the job report.

## Housekeeping

- **Removed:** temporary logs under `/tmp/sim-*`, the temporary queue branch after landing, and any scratch/browser artifacts; no scratch, screenshot or claim file is committed.
- **Kept:** the feature code, seam hooks, port, tests, README rows, this state page, wire entry, generated `KNOWLEDGE_BASE.md` if changed, and the final commit.
- **Why:** only durable feature and proof files stay; logs, queue branches and screenshots are disposable.
