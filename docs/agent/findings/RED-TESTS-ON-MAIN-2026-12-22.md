SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Red tests on `origin/main` — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22

## PART 1 — FOR HUMANS

**Job:** classify and fix red `npm test` failures on fresh `origin/main` `550e4ff4786bb4c235a03fafde8deeafecfbc494`; main moved during the work and was merged forward at `c735b53844715dc7e115dda9e1bb9382e1055b8a`.
**Result:** baseline 9 failing files / 12 failing tests; after fixes and the owner's fixture decision, **0 failing files / 0 failing tests**. `verify:gates` was green before and stayed green; these tests were outside the gates.

## PART 2 — FOR AI / DEVELOPERS

## Baseline failures and classification

| Failing file and test | First assertion | Class | Fix or owner note |
| --- | --- | --- | --- |
| `src/domain/__tests__/alpha3ModularWiring.test.ts` — enforces one-way layer imports, zero cross-feature imports, and zero domain terms across @engine primitives/storage/bridge and all @features/* | `ENOENT` scanning `src/features` | Missing module or moved file | Framework dirs now `packages/engine/src/features` (and `.../engine`); test reads `ENGINE_DIR` / `FEATURES_DIR`, skips test files in the walk. |
| `src/domain/__tests__/alpha3ModularWiring.test.ts` — verifies @engine/primitives pure helpers and android-wrapper Gradle/XML parameterization | expected Gradle text to contain `minSdk = 26` | Stale test | Gradle reads wrapper properties; test checks `android-wrapper/wrapper.properties` (`pedigree.wrapper.minSdk=26`) and computed diagnostics clip label. |
| `src/domain/__tests__/releaseReadiness.test.ts` — keeps v0.1.0-alpha.4 synchronized across package.json, version.json, upgradeGate, Android Gradle & Fastlane | expected `undefined` to be `'0.1.0-alpha.4'` | Stale test | Version now lives in `android-wrapper/wrapper.properties`; test checks `pedigree.wrapper.versionName` and Gradle's `wrapperVersionName`. |
| `src/hooks/__tests__/storeReplayGate.test.ts` — replays the keeper flows with the recorded writes and persisted snapshot | snapshot diff: expected `deliveryMode: "offline_ics"`, received `"google_calendar"` | Stale fixture (owner decision) | Owner confirmed the code is right: `DEFAULT_CALENDAR_SYNC_SETTINGS.deliveryMode = 'google_calendar'` after `b2611b2ed` (B3), and `calendarExport.test.ts` checks that default plus the `offline_ics` override. Changed only `deliveryMode` in `storeReplay.fixtures.json` to `google_calendar`; added a comment in `storeReplayGate.test.ts` that B3 moved the default and `offline_ics` is now opt-in. All other snapshot bytes stayed the same. **Passes.** |
| `scripts/lib/__tests__/architectureTables.test.ts` — module-cycles > finds cycles through relative, alias and index imports and sorts the lines | expected 3 cycles to equal 4 | Missing module or moved file | Cycle fixture still imported `src/engine`; moved to `packages/engine/src/engine` (and `packages/engine/src/features`). |
| `src/app/__tests__/engineExtractionReport.test.ts` — charts every @engine package exactly once | `ENOENT` scanning `src/engine` | Broken code (script) | `scripts/lib/extraction-packages.ts` still scanned `src/<layer>`; now uses `frameworkRoot(layer)` / `frameworkDir(layer)`. |
| `src/app/__tests__/engineExtractionReport.test.ts` — charts every @features package exactly once | `ENOENT` scanning `src/features` | Broken code (script) | Same `scripts/lib/extraction-packages.ts` path fix; test fixture paths updated. |
| `src/domain/__tests__/duplicateCodeSingletons.test.ts` — keeps one implementation for each of the eighteen fixed groups | `ENOENT` opening `src/engine/render/htmlDocument.ts` | Missing module or moved file | File now at `packages/engine/src/engine/render/htmlDocument.ts`; test path updated. |
| `src/domain/__tests__/moduleCatalog.test.ts` — splits live workspace src/ files with zero content-specific names in framework modules | expected 9 to be greater than 40 | Broken code (script) | `scripts/list-modules.ts` walked only `src/`; now walks framework dirs, normalizes the prefix, and `MODULES.md` was regenerated. Test scan updated to match. |
| `src/domain/__tests__/windowsShellExtras.test.ts` — WIN-EXTRAS-1 Settings exposes the start minimized toggle | `ENOENT` opening `src/engine/bridge/desktopSandboxClient.ts` | Missing module or moved file | File now at `packages/engine/src/engine/bridge/desktopSandboxClient.ts`; test path updated. |
| `src/domain/__tests__/windowsShellExtras.test.ts` — WIN-BACKUP-1 failed backups show on the next launch and folders open from Settings | `ENOENT` opening `src/engine/bridge/desktopSandboxClient.ts` | Missing module or moved file | Same moved bridge path. |
| `src/domain/__tests__/windowsShellPhase1.test.ts` — WIN-CSP-VERSION-1 tauri.conf.json sets a real CSP and keeps the global API only for Back | `ENOENT` opening `src/engine/bridge/desktopBridgeAdapter.ts` | Missing module or moved file | File now at `packages/engine/src/engine/bridge/desktopBridgeAdapter.ts`; test path updated. |

`src/utils/__tests__/googleCalendarOAuth.test.ts` and `src/app/__tests__/googleCalendarOAuth.test.ts` both pass (34 tests); the absent `src/utils/googleCalendarClient.ts` was not a current failure.

## Failures from main commits merged during the work

| Failing file and test | First assertion | Class | Fix |
| --- | --- | --- | --- |
| `src/components/__tests__/reportsJournalBench.render.test.tsx` — ReportsScreen > downloads the active report as a CSV file | expected CSV to contain `ID`, received `Ear Number,Name,…` | Stale test | `f05f42459` (HANDOFF-B-B5) deliberately changed the rabbit identifier label to `Ear Number`; test now checks `Ear Number,Name`. |
| `src/components/__tests__/importExportHubBackupRestore.render.test.tsx` — restore preview and commit > brings the restore result into view after confirm | expected `scrolled.some(el => el.contains(status))` to be true | Stale test (flaky selector) | `583ddf99c` added the scroll test; `findByRole('status')` could pick another hub status before the result card. Test now waits for `findByLabelText('Restore result')`. |

## Checks and commits

- `npm ci` — exit 0.
- Fresh `origin/main` `550e4ff47`: `npm test` — exit 1, 155.67 s, 9 failing files / 12 failing tests.
- Fix commit `a37d98b88fa94b9d73ba0f8752911f5180ab05b3`; merged `origin/main` `c735b5384`: branch merge `dace3b94d004904bf87f67bc422db84bcb699b1b`; follow-up test fix `1c6bcda5d1a3e539a4b6487dce5217a82539ed97`.
- After baseline fixes on the pre-merge branch: `npm test` — exit 1, 125.61 s, 1 failing file / 1 failing test (`storeReplayGate.test.ts`).
- Merged branch at `1c6bcda5d`: `npm test` — exit 1, 154.17 s, 1 failing file / 1 failing test (`storeReplayGate.test.ts`); 835 files / 9128 tests passed, 1 skipped.
- Merged branch at `4d4cd80a8`: `npm run verify:coverage` — exit 1, 194 s, only `storeReplayGate.test.ts` failing (1 failed test, 9128 passed, 1 skipped); coverage 94.67% statements, 85.89% branches, 93.04% functions, 95.95% lines.
- Focused fixed test files: 73/73 pass; the two follow-up render files: 75/75 pass.
- `npx tsc --noEmit` — exit 0.
- `npm run verify:gates` — exit 0.
- `npm run verify:modules`, `verify:inventory`, `verify:knowledge-base`, `verify:agent-config`, `audit:docs -- --check`, `verify:landing-tree`, `git diff --check` — exit 0.
- Owner follow-up on fresh main `c3124f053`: changed only `deliveryMode` in `src/hooks/__tests__/storeReplay.fixtures.json` (`offline_ics` -> `google_calendar`) and added the B3 note in `storeReplayGate.test.ts`; focused replay — exit 0 (1/1 pass); no other snapshot field changed.
- Final branch `npm test` — exit 0, 139.19 s, 836 files passed, 9130 tests passed, 0 failed, 1 skipped.
- Final branch `npm run verify:coverage` — exit 0, 180 s, 0 failed; coverage 94.67% statements, 85.88% branches, 93.05% functions, 95.95% lines.
- Final branch `npx tsc --noEmit` — exit 0; `npm run verify:gates` — exit 0; `verify:live-docs`, `audit:docs -- --check`, `verify:agent-config`, `verify:agent-doc-links`, `verify:agent-index`, `verify:landing-tree`, `git diff --check` — exit 0.
- Remaining failures: none.
