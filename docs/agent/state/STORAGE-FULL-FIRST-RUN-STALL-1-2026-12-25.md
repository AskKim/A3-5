SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# STORAGE-FULL-FIRST-RUN-STALL-1 — first-run and import full-storage refusals (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** fix `STORAGE-FULL-FIRST-RUN-STALL-1` from work order `workorder-storage-full-first-run-stall-1.yaml` (written 2026-12-25 by Nora), the defect found by the shape 8 walk. Small tier, branch `freebuff/1e1c246651d303066d95781f` on `AskKim/A3-5` base `origin/main` `25b8602df`.

**Work order placement:** the attached YAML was read whole. It was **not** placed in `AskKim/staging` `plans/` from this chat: this chat has public read access to `AskKim/staging` but no write/push access, and `staging` has no other copy of this order. The owner or a staging-capable assistant must add `workorder-storage-full-first-run-stall-1.yaml` there unchanged.

## PART 1 — FOR HUMANS

**What changed:** when `Finish setup` is refused because browser storage is full, Getting Started now stays on step 3 and shows one alert in the Add Rabbit refusal shape, with the fixed sentence `Could not save your workspace to browser storage — storage is full. Free some space, or export a backup, then try again.` and an `Open Recovery & Backups` button wired to the screen's existing `onOpenImport` hub opener. When a restore or import fails because storage is full, the import alert now says `"<file name>" could not be restored because storage is full. Nothing in your records was changed. Free some space, then try that file again.` and carries the same `Open Recovery & Backups` button (it switches the hub to the `backup` section). A genuinely bad file keeps its existing sentence. The storage banner and the `Not saved. Open the warning` short line are unchanged.

**Failing-first check:** added one test, `shows the storage-full alert and recovery door on step 3 when Finish setup is refused`, in `src/components/__tests__/gettingStarted.render.test.tsx`. Before the fix the file ran 30 tests: **1 failed / 29 passed** (`Unable to find role="alert"` on step 3). After the fix the same file passed **30/30**.

**Walk evidence (shape 8 page, merge `59c3e34f7`, build `639c1e37` / `assets/index-C-cM9W39.js`):** the first-run walk clicked `Continue` → `Continue` → `Add your first animal` → `Finish setup` under CDP origin quota at `usage + 10,000 B`, stayed on Getting Started step 3 for 30,701 ms, and saw only the full-storage banner plus `Not saved. Open the warning`; the import walk confirmed an export and saw `"pedigree-full-backup-2026-12-25-071505.json" could not be restored. Nothing in your records was changed. Try that file again, or pick another backup.` after a 463 ms refusal. The new copy replaces only the full-storage branch; the bad-file branch is untouched.

**Boot-entry lock:** `src/App.tsx` is SHA-256 locked and this job did not request changing it. A first queue attempt that added a first-run recovery bypass in `App.tsx` failed `verify:test-baseline` on `modularLayerArchitecture.test.ts` (`Boot-locked file src/App.tsx was modified unexpectedly`) and was quarantined to `failed-1798185487436-a3ca3b18f`; `App.tsx` was reverted unchanged and the fix lands without touching boot files, gates, caps or ceilings.

**Scope kept:** no change to the storage banner, engine submodule, `AGENTS.md`, a prompt, gate, cap, ceiling or deploy file; no new screen; no new keeper words; `App.tsx` unchanged. The five terms `Backup Copy`, `Animal`, `Restore to Active`, `Archived`, `Breeding Certificate` are unchanged.

### Files and lines changed (base `25b8602df`)

| File | Lines | Change |
| --- | --- | --- |
| `src/domain/onboarding.ts` | `45` | Added `GettingStartedSaveOutcome = 'saved' \| 'storage-full' \| 'failed'`. |
| `src/hooks/workspaceStore/useSpeciesDataActions.ts` | `41-42`, `550-617`, `636` | `completeGettingStartedAction` returns the outcome; its catch reports the failure as before and classifies `isStorageFullError(err)` as `'storage-full'`, otherwise `'failed'`; success returns `'saved'`. |
| `src/components/GettingStartedScreen.tsx` | `38-42`, `59-63`, `88-89`, `105-110`, `308-328`, `693-712` | `finishOnboarding` reads the outcome, keeps step 3 on refusal, sets `storageFullRefusal`; renders the fixed sentence in a `role="alert"` and the `Open Recovery & Backups` button wired to existing `onOpenImport`. |
| `src/components/hub/backupSentences.ts` | `17`, `194-207` | `describeFailedRestore` checks `isStorageFullError(cause)` first and returns the fixed import sentence; `isStorageFullRestoreSentence` identifies that sentence for the button. Bad files keep the old fallback. |
| `src/components/hub/HubImportsPanel.tsx` | `27`, `127`, `164`, `288-313` | Renders the `Open Recovery & Backups` button under the import alert only for the storage-full sentence; calls `onOpenBackupSection`. |
| `src/components/ImportExportHubScreen.tsx` | `842-846` | Passes `onOpenBackupSection` that switches the hub to the `backup` section and scrolls it into view. |
| `src/components/__tests__/gettingStarted.render.test.tsx` | `13-27`, `34-54`, `348-368` | New failing-first test and test helper wiring for the setup outcome type. |
| `KNOWLEDGE_BASE.md` | generated footprint block | Regenerated with `npm run knowledge:write` after `verify:gates` flagged the generated inventory as out of date. |

### Checks and landing

- `npx tsc --noEmit`: exit 0.
- Focused tests only: `npx vitest run src/components/__tests__/gettingStarted.render.test.tsx src/components/__tests__/importRestorePlainSentences.test.tsx src/hooks/__tests__/speciesDataActions.test.ts` — 3 files, **81/81 passed** (gettingStarted 30/30, import/restore sentences 18/18, species data actions 33/33). `modularLayerArchitecture.test.ts` 15/15 after the `App.tsx` revert. Full suite not run, as ordered.
- `npm run verify:gates -- --skip-build`: passed after `npm run knowledge:write`; `npm run verify:landing-tree` passed; `git diff --check` clean; preflight manifest check passed.
- Landing: one commit on `freebuff/1e1c246651d303066d95781f`, pushed as a valid `queue-<unix_ms>-<shortsha>` branch to the Merge Train after the boot-lock quarantine; final merge commit and train wait in seconds reported in the chat reply.
- Limitation: no new browser walk was run for this small fix; the alert/copy/button behavior is covered by the component test and the existing shape 8 walk evidence. The import storage-full branch was verified by code path (`isStorageFullError` classifies quota errors; `handleConfirmPendingRestore` already calls `writeStorageFullKnown()` on `isQuotaExceededError`), not by a new browser walk.

## PART 2 — FOR AI / DEVELOPERS

- Failure classification: `useSpeciesDataActions.completeGettingStartedAction` catches the quota error from `replaceSnapshot` and returns `'storage-full'`; `reportPersistenceFailure('finish workspace setup', err)` still runs, so the shared banner and short line remain. `GettingStartedScreen.finishOnboarding` never calls `onOpenImport` on a refused setup and does not change step state.
- Import path: `useHubBackupActions.handleConfirmPendingRestore` catches the restore error, calls `writeStorageFullKnown()` for quota errors, and passes the error to `describeFailedRestore`; `backupSentences.describeFailedRestore` branches on `isStorageFullError` before the bad-file cases. `HubImportsPanel` shows the button from `isStorageFullRestoreSentence(importError)` and `ImportExportHubScreen` switches `sectionView` to `backup`.
- `App.tsx` stays untouched and SHA-256 locked; the first-run button reuses the existing `onOpenImport` prop. The route hold for an unfinished first run is unchanged.
