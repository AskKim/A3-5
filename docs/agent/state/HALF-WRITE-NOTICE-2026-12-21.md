SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Half-write notice — one keeper line after a cut-off save, import or ZIP backup — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

**Job:** `HALF-WRITE-NOTICE-1`, `AskKim/staging` `plans/workorder-half-write-notice.yaml`, proof base `docs/agent/state/HALF-WRITE-2026-12-21.md`. The file header still says "Plan only; do not build yet" while the row's `next_action` says start now. No stronger plan-only sign exists in the file or proof page, so `next_action` was taken as the current word and the row was built.

**Version stamp:** dev main `0.1.0-alpha.4`; live `/pedigree` is `0.1.0-alpha.3` at `baadeb2`. Base for this run: fresh `origin/main` `9c7d15eb4`, later merged with `origin/main` `826c6b3aa`.

## PART 1 — FOR HUMANS

After a tab closes during a save, an import or Complete Backup (.ZIP) and the app comes back in the old state, the next boot now shows one plain line on the existing global status banner (`role="status"`, existing Dismiss button). The line says the last action did not finish, nothing was changed, and where to try again. The pending mark is read and removed once on boot. When the new state is present, nothing shows. The line stays until Dismiss; a later reload never repeats it. No modal, route, new button or `App.tsx` edit was added.

### What changed

- `src/domain/interruptedActionNotice.ts` (new): the three exact sentences once in `INTERRUPTED_ACTION_NOTICES` (`save`, `import`, `backup`) and `isInterruptedActionNotice(message)` for an exact match only.
- `src/hooks/workspaceStore/pendingKeeperAction.ts` (new): `localStorage` key from `scopeStorageKey('pedigree.pendingKeeperAction.v1')`; `beginPendingKeeperAction`, `clearPendingKeeperAction`, `readInterruptedActionNotice`, `backupSignature`; every storage access wrapped in try/catch so blocked storage never breaks a save, import, backup or boot.
- `src/hooks/workspaceStore/useAnimalsCrud.ts`: save marks before `adapter.saveAnimal`, clears in `finally`; validation and conflict returns set no mark.
- `src/components/external-importer/useExternalImporterBindings.tsx`: an open preview marks `import` and clears on preview clear/unmount; the mark covers review, photo optimisation and merge.
- `src/hooks/workspaceStore/useBackupFileTransfers.ts`: `applyPlatformImportPreview` marks before `replaceSnapshot` and clears in `finally`.
- `src/components/hub/useHubBackupActions.ts`: `handleDownloadCompleteZip` marks before the worker build, awaits `recordBackupExport`, clears in `finally`; other backup/export buttons untouched.
- `src/hooks/workspaceStore/useStartupHydration.ts`: reads the mark once against the pre-promotion snapshot, gives the line priority over landing notices, clears on recovered/wiped boot, and overwrites no schema, corruption or error notice.
- `src/hooks/workspaceStore/useWorkspaceShellEffects.ts`: skips the 5-second auto-clear for the three exact interrupted sentences only.
- Tests: new `src/hooks/__tests__/interruptedActionNotice.test.ts` and `src/hooks/__tests__/interruptedActionStartup.test.tsx`; extensions in `animalsCrud.test.ts`, `platformImportApply.test.tsx`, `externalImporterHookResiduals.test.tsx`, `backupExportSurfaces.render.test.tsx`, `workspaceShellEffects.test.tsx`.
- Docs generated for the two new modules: `src/domain/README.md`, `src/hooks/workspaceStore/README.md`, `docs/knowledge/02-frontend.md` (66→67 modules), `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md`.

### Checks

| Check | Exit | Result |
| --- | --- | --- |
| Red-first `interruptedActionNotice.test.ts` before module existed | 1 | Failed with `Cannot find module '../../domain/interruptedActionNotice'` |
| `npx tsc --noEmit` | 0 | Pass |
| Focused tests: 7 files (`interruptedActionNotice`, `animalsCrud`, `platformImportApply`, `externalImporterHookResiduals`, `backupExportSurfaces.render`, `interruptedActionStartup`, `workspaceShellEffects`) | 0 | 7 files, 100 tests pass |
| `npm run verify:gates` (final) | 0 | All 52 gates pass (coverage floor not run by this half) |
| `npm run build` | 0 | `dist/build.json`: entry `assets/index-Faaij2Gt.js`, `appVersion 0.1.0-alpha.4`, `builtAt 2026-12-21T15:51:40.657Z`, commit `c22610a2`, precache 127 entries / 4619.83 KiB |
| `git diff --check` | 0 | Pass |

Earlier gate failures fixed before landing: missing README rows for the two new modules, `MODULES.md`, `EXTRACTION_INVENTORY.md`, knowledge chapter count, stale `AGENT_READING_MAP.md`, and three uncommented silent catches in `pendingKeeperAction.ts`.

### Browser walk at 390 × 844

Keeper build `assets/index-Faaij2Gt.js` (dev main `0.1.0-alpha.4`, commit `c22610a2`), cloud Chromium in the cloud preview browser, one viewport 390 × 844 unless noted. All three actions used the real controls. Cuts stalled the real write so the tab closed before commit.

| Cut | What was seen on reopen in the old state | Line once | Dismiss / reload | Other screens before Dismiss |
| --- | --- | --- | --- | --- |
| Save an edited animal (`Cinnamon Hollow Ember` → `Cinnamon Hollow Ember Edited`, `Saving Rabbit...`, OPFS writable `close` held, real tab closed) | `/herd/` showed the same 11 active animals and the old name; banner showed exactly `Your last save did not finish. Nothing was changed. Open Herd and save again.` with `Dismiss`; mark removed | Yes | Still shown after 5.5 s; Dismiss cleared it; reload showed no line | Home and Import / Export SPA navigation kept the line |
| Import review open (`willow-lane-rabbits.csv` staged in the external importer, `Merge 5 Animals Into This App` on screen, real tab closed) | `/import-export/` kept 293 animals; banner showed exactly `Your last import did not finish. Nothing was changed. Open Import / Export and import the file again.`; mark removed | Yes | Dismiss cleared it; reload showed no line | Home and Import / Export SPA navigation kept the line |
| Complete Backup (.ZIP) mid-write (`Building Backup (.ZIP)...`, worker `postMessage` held so the worker could not finish, real tab closed) | `/import-export/` showed no new backup; banner showed exactly `Your last backup did not finish. Nothing was changed. Open Import / Export and download the backup again.`; mark removed | Yes | Dismiss cleared it; reload showed no line | Herd, Home and Import / Export SPA navigation all kept the line (all `role="status"` text checked) |

A normal completed Complete Backup (.ZIP) in the same session wrote a new last-backup record (`Last: Dec 21, 2026, 10:59 AM (.ZIP)`) and reopened with no line and no mark, as the new-state rule requires.

### Look at the changed banner

- **390 × 844:** the line wraps above the `Dismiss` button inside the existing green status banner; no sideways scroll (`document.scrollWidth` 390, `innerWidth` 390). Screenshot reviewed.
- **1280 × 900:** the line sits on one row with `Dismiss` at the right; no sideways scroll (`scrollWidth` 1270). Screenshot reviewed.

### Not tested

- Encrypted Complete Backup (.ZIP) branch in the browser; code path has the same mark/await/finally, tests cover the unencrypted branch.
- Mid-merge cut in the browser; unit tests cover the `replaceSnapshot` mark and rejection cleanup.
- Installed PWA, Firefox, Safari, WebView, live `/pedigree` (`0.1.0-alpha.3` at `baadeb2`).
- Browser console logs were not captured in this walk; every check above is from the page DOM and screenshots.

## PART 2 — FOR AI / DEVELOPERS

- **Constraint check:** only the three shape 30 actions are wired. No JSON/SQLite/photos-only backup, CSV export, calendar import or restore hook changed. No `as any`, no `App.tsx` edit, no gate, budget, ceiling, release or `AskKim/Pedigree` change. The three exact strings exist once in `INTERRUPTED_ACTION_NOTICES`.
- **Mark shape:** `{ v: 1, action: 'save' | 'import', startedAtIso, beforeFingerprint }` from `computeBackupContentFingerprint(snapshot)`, or `{ v: 1, action: 'backup', startedAtIso, beforeBackupSignature }` from `backupSignature(readStoredLastBackupMeta())` (`exportedAtIso|fileName`). Malformed JSON, wrong version, unknown action or non-string fields are removed and return null. A readable mark is removed in `finally` before returning, on both old and new state.
- **Boot order:** the mark is read right after `const loaded = result.snapshot`, before `promoteAgedKits`; `recovered` and wiped-storage boots clear it and show no interrupted line; the interrupted line outranks `landing.statusMessage` and `unavailableRouteNotice`; `startupSchemaNotice`, `corruptionNotice`, `errorMessage` and `wipedRecoveryContext` are untouched.
- **Banner:** reused existing `role="status"` banner and Dismiss (`aria-label "Dismiss save notice"`); `useWorkspaceShellEffects` skips the 5 s timer only for the three exact sentences.
- **Landing:** fix commits `06ceb4c5d`, `d188a6799` (merge origin/main), `7a7bd9488`, `c22610a25`; landing merge hash and wait recorded on the wire entry and below after the Merge Train run.
