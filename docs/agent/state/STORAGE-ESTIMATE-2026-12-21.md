SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Storage full state and estimate truth on Settings — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

**Row:** `STORAGE-FULL-ESTIMATE-MISMATCH-1`, the defect named by W1 (`docs/agent/state/STORAGE-FULL-2026-12-21.md`), on `AskKim/A3-5` only. One landing; no other row, no walk re-opened, no `AskKim/Pedigree` change.

**Base:** fresh `origin/main` from `AskKim/A3-5`, `9c415782f` (`9c415782f` after fast-forward from `14d4831e2`). Keeper build `npm run build` on that tree: `dist/build.json` = `entry assets/index-092aXQNd.js`, `appVersion 0.1.0-alpha.4`, `builtAt 2026-12-21T20:55:47.356Z`, `commit 9c415782`, `dev false`; `verify:chunks` = 107 chunks / 627 static edges / 0 cycles, 127 precache entries / 4626 KiB, boot 23 chunks / 1213 KiB with no ceiling raised.

## PART 1 — FOR HUMANS

**Root cause:** the app already had a full-storage state, but it lived only in the in-memory `errorMessage` that drives the top banner. Settings built its storage summary only from `storageStatus.percentUsed` (the browser estimate) and printed `N% of browser space`, so it never knew a write was refused and presented a growing browser quota as known free space. Reload lost the refusal state, and backup/import catch paths did not mark it.

**Wording before and after:**

| State | Before | After |
| --- | --- | --- |
| Settings summary, low browser estimate | `0.1% of browser space · 0 photos · 1280px · Crisp & Lean` | `about 0.1% of the space this browser reports · 0 photos · 1280px · Crisp & Lean` |
| Settings summary, full state known | Old percentage phrase even after refusal | `Storage is full. Export a backup or free some space. · 0 photos · 1280px · Crisp & Lean` |
| Settings second line, full state known | None | `The browser's reported space can be higher than what it lets this app write.` |
| Top banner, full state known | `This app's storage in this browser is full. Free some space, or export a backup first.` | Same existing banner, now seeded from the persisted marker on boot and reused unchanged. |

**Marker:** one small scoped localStorage key `scopeStorageKey('sf')` read and written through `getSafeLocalStorage()` inside try/catch. Written on a save/import/backup quota or refusal catch; cleared on the next successful save notice or import commit; read on boot so Settings and the banner agree after reload. Blocked storage never throws. There is no separate full-state notion: the marker only makes the existing refusal state durable.

**Browser look (screenshot-free note):** cloud preview Chromium 158, keeper build `assets/index-092aXQNd.js`, at 390 × 844 and 1280 × 900, no horizontal overflow (`docScrollW` 380 at 390, 1270 at 1280).
- Estimate state at both widths: `about 0.1% of the space this browser reports · 1 photo · 1280px · Crisp & Lean`. The summary element measured 286 px wide (left 33, right 319) at 390 and 515 px (left 49, right 564) at 1280; `scrollWidth` equalled `clientWidth`.
- Full state at both widths (marker set in localStorage, reload): banner showed the existing full sentence; summary showed `Storage is full. Export a backup or free some space. · 1 photo · 1280px · Crisp & Lean`; the plain second line showed `The browser's reported space can be higher than what it lets this app write.` The summary measured 286 px (left 33, right 319) at 390 and 523 px (left 49, right 572) at 1280; the note line had the same box; no overflow. Old `% of browser space` text was absent in both states.

**Red-first test name before the fix:** `storage estimate truth on Settings > shows the known full sentence instead of a low browser estimate after a refusal` (also failed: `pins the estimate wording with an estimate value`). Run on clean base before code changes; test file `src/components/__tests__/storageEstimateTruth.render.test.tsx`.

**Checks:**
- Focused tests: 4 files / 65 tests pass (`storageEstimateTruth.render.test.tsx`, `healthAndSettingsPanels.render.test.tsx`, `persistenceFailureReporting.test.tsx`, `settingsAndSyncScreenFlows.render.test.tsx`).
- `npm run verify:gates` PASS (53 gates; coverage floor is not part of this command).
- `npm run build` PASS; `npm run verify:chunks` PASS on fresh `origin/main` `9c415782f`: boot 23 chunks / 1213 KiB, precache 127 / 4626 KiB, 107 chunks / 627 edges / 0 cycles; no ceiling raised.
- `npm run knowledge:write` regenerated `KNOWLEDGE_BASE.md`.

**What was not tested:**
- The full state was seeded in browser localStorage (key `sf`) for the Settings/banner look; the real ~748 MiB OPFS fill and refusal from W1 was not repeated. The store quota-refusal marker path is covered by the focused test with a real `QuotaExceededError` from a stubbed adapter save; backup/import catch paths are covered by the same `isQuotaExceededError` guard but were not individually browser-walked.
- No real phone, installed PWA, Firefox, Safari or WebView; cloud preview is desktop Chromium not a phone.
- Live banner update from a backup quota refusal without reload was not browser-walked; boot reads the persisted marker so Settings and the banner agree after reload.
- Did not run the full test suite or coverage floor; only the focused tests and the gates/build/chunks checks above.

## PART 2 — FOR AI / DEVELOPERS

- **Persistence helpers:** `src/storage/storageProtection.ts` exports `STORAGE_FULL_BANNER_MESSAGE`, `STORAGE_FULL_MARKER_KEY = scopeStorageKey('sf')`, `readStorageFullKnown()`, `writeStorageFullKnown()` and `clearStorageFullKnown()`, all localStorage access in try/catch via `getSafeLocalStorage()`. No listener/bus was added; boot reads the marker and the existing `errorMessage` banner state is reused.
- **Store wiring:** `src/hooks/useWorkspaceStore.ts` seeds `errorMessage` from `readStorageFullKnown()` and in `reportPersistenceFailure` marks full (`writeStorageFullKnown()`) on `isQuotaExceededError`, setting the existing banner sentence. `src/app/localSaveNotice.ts` clears the marker on successful save notices; `useBackupFileTransfers.ts`, `collectionBackupImportActions.ts` and `restoreOrchestrator.ts` clear it after successful import/restore commits. `src/components/hub/useHubBackupActions.ts` marks full in backup/restore catch blocks when `isQuotaExceededError(err)`.
- **Settings:** `src/components/settings-sync/useSettingsSyncBindings.tsx` computes `storageFullKnown = readStorageFullKnown()` and chooses the full sentence or `about ${percentUsed}% of the space this browser reports`; `settingsSyncTypes.tsx` owns the Settings summary/note strings; `src/components/settings-sync/StorageMemorySection.tsx` renders the note line only when full is known. No `of browser space` phrase remains in keeper-visible source.
- **Boot budget:** adding helpers to the boot closure first crossed the 1213 KiB keeper roof; the helpers were compacted (no new listener bus, direct safe-storage access, short scoped key) to land at 1213 KiB with no ceiling or budget change. No boot budget, precache, gate, ceiling, release file, master prompt or `AskKim/Pedigree` file changed.
- **Files changed:** `src/storage/storageProtection.ts`, `src/app/localSaveNotice.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useBackupFileTransfers.ts`, `src/hooks/workspaceStore/collectionBackupImportActions.ts`, `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/components/hub/useHubBackupActions.ts`, `src/components/settings-sync/useSettingsSyncBindings.tsx`, `src/components/settings-sync/StorageMemorySection.tsx`, `src/components/settings-sync/settingsSyncTypes.tsx`, `src/components/__tests__/healthAndSettingsPanels.render.test.tsx`, new `src/components/__tests__/storageEstimateTruth.render.test.tsx`, regenerated `KNOWLEDGE_BASE.md`, this page plus index rows and wire entry.
