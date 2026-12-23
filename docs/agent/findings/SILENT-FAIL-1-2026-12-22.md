SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# SILENT-FAIL-1, 2026-12-22: keeper actions that failed with a false or missing word

**Order:** SILENT-FAIL-1
**Last-Edited Timestamp:** 2026-12-22
**Base:** `origin/main` `5162f5659` from `AskKim/A3-5`, merged forward before each row; row 1 landed in merge `277a49a3c`, row 2 in merge `2afdf9340`, row 3 in merge `99262390b`.
**Build walked:** local keeper build, `npx vite build` (default base `/`), served by `vite preview` on port 3000 through the chat preview host, Chromium in the chat browser. Every after-check was run at 390x844; the row 1 before capture came from the browser tab at its default 1024-wide viewport and is marked as such.
**How storage failure was produced:** after seeding the Rabbit sample workspace, the browser tab's storage quota for the origin was capped with CDP `Storage.overrideQuotaForOrigin` to `usage + 1000` bytes. Under that cap the app showed the global banner `This app's storage in this browser is full. Free some space, or export a backup first.` and the inline `SaveFailureNotice` `Not saved. Open the warning`; SQLite/IndexedDB writes failed. The cap was lifted before any reload that checked whether a value came back.

## PART 1 — FOR HUMANS

### Row 1 — Tidy app data said the reminder was in Tasks when the save failed

- **What the keeper saw (before the fix):** in `/import-export/` section 01, with storage full and no `Tidy app data` task in Tasks (`5 open · 2 done`), tap `Tidy`, then `Tidy now`. The panel answered:
  `Cleanup ran and found nothing to remove. Tidy app data is in Tasks, due Apr 22, 2027.`
  The storage banner still said storage was full, and Tasks still showed `5 open · 2 done` with no `Tidy app data` task. Screenshot: [01-tidy-quota-full-before-1024.webp](./silent-fail-1-2026-12-22/screens/01-tidy-quota-full-before-1024.webp).
- **Code path:** `TidyPanel.runTidy` called `await onSaveTask(reminder)` and ignored the `false` result from `saveTask`; the same function awaited `onDeleteTasks`, which called `deleteTasksAction` in `src/hooks/workspaceStore/useTaskCalendarActions.ts`. That action caught every failure, called `reportPersistenceFailure`, and resolved `void`, so the panel could not tell a failed delete from a successful one either. It then always built the `Tidy app data is in Tasks, due …` success line.
- **Fix:** `deleteTasksAction` now resolves `Promise<boolean>` (`true` on success, `false` after reporting); `TidyPanel.runTidy` reads the results of `onDeleteTasks`, `onUpdateSettings` and `onSaveTask` and, on `false`, shows an actionable error instead of a success status; host prop types accept the boolean result (`TidyPanel.tsx`, `HubBackupPanel.tsx`, `TasksScreen.tsx`, `CalendarImportModal.tsx`). Red-first tests in `src/components/__tests__/tidyPanel.render.test.tsx` failed first (2 failed, 3 passed) and pass after the fix (5 passed).
- **After the fix (390x844, new build):** the same quota-full run showed `Could not add the Tidy app data reminder to Tasks. Free some space, then try again.` in the panel's alert style, with no success line. Screenshot: [02-tidy-quota-full-after-390.webp](./silent-fail-1-2026-12-22/screens/02-tidy-quota-full-after-390.webp).
- **Landed:** commit `108f83c6f` in merge `277a49a3c`.

### Row 2 — Clear outdated and overdue tasks said it cleared when the delete failed

- **What the keeper saw (before the fix):** in `/tasks/` with storage full, `5 open · 2 done`, and `Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover` overdue on Dec 20, 2026, tap `Clear outdated and overdue tasks`, then `Clear 1 task`. The screen showed `Cleared 1 overdue task.` while the same task stayed at the top of the list, the storage banner said storage was full, and the row said `Not saved. Open the warning`.
- **Code path:** `TasksScreen.clearOverdueTasks` had a `catch` that showed `Could not clear all overdue tasks. Try again.`, but the bulk action `onDeleteTasks` never rejected: `deleteTasksAction` caught the adapter error, called `reportPersistenceFailure`, and resolved. The success line `Cleared ${label}.` was therefore unconditional and the catch was dead code.
- **Fix:** `clearOverdueTasks` now checks the boolean result and throws into its own failure branch when `deleteTasksAction` reports `false`; `onDeleteTasks` is typed `Promise<boolean | void> | void`. Red-first test added in `src/components/__tests__/tasksScreen.render.test.tsx`; it failed before the change and the file passes after (26 tests).
- **After the fix (390x844, new build):** the same quota-full clear showed `Could not clear all overdue tasks. Try again.`, the overdue task stayed listed under it, and no `Cleared` line appeared. Screenshot: [03-tasks-clear-overdue-after-390.webp](./silent-fail-1-2026-12-22/screens/03-tasks-clear-overdue-after-390.webp).
- **Landed:** commit `da900e9ec` in merge `2afdf9340`.

### Row 3 — Settings said "Preferences saved successfully." for a write that failed

- **What the keeper saw (before the fix):** in `/settings/` with storage full, open `Farm & Breeder Identity`, change `Farm / Rabbitry Name` from `My Workspace` to `Quota Test Farm 2`, then move focus away. The screen showed the green toast `Preferences saved successfully.` while the top banner said storage was full. After lifting the cap and reloading, the field showed `Quota Test Farm` (the earlier value), so `Quota Test Farm 2` had never been saved.
- **Code path:** `src/components/settingsScreenStoreProps.ts` wired `onUpdateSettings` as `(patch, options) => { void store.updateSettings(patch, options); }`, discarding the `Promise<boolean>` that `updateSettingsAction` resolves. In `src/components/settings-sync/useSettingsSyncBindings.tsx`, `savePreferencePatch`, `handleSavePreferences`, `handleUploadBreederLogo` and `handleClearBreederLogo` called `triggerSavedFeedback(...)` without checking the result, so every blur, unit toggle or logo change confirmed success even when the write failed.
- **Fix:** `onUpdateSettings` now returns the store's promise and its prop type allows `Promise<boolean> | void`; `reportSaveResult` awaits a returned promise and shows an alert (`Preferences were not saved. Free some space, then try again.`) when the result is `false` or the promise rejects, and shows the saved toast only on success or when a host returns no promise; logo upload and remove check `false` with their own error line. `SettingsOverviewPanel` renders the new alert with a dismiss button. Red-first test in `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx` failed before the change; the file passes after (54 tests).
- **After the fix (390x844, new build):** the same blur under the quota cap showed `Preferences were not saved. Free some space, then try again.` in a dismissible alert and no `Preferences saved successfully.` toast; the inline `Not saved. Open the warning` also stayed. Reloading with the cap lifted showed `Quota Test Farm`, not `Quota Test Farm 3`. Screenshot: [04-settings-save-failed-after-390.webp](./silent-fail-1-2026-12-22/screens/04-settings-save-failed-after-390.webp).
- **Landed:** commit `eb524833a` in merge `99262390b`.

### What I did not see, and rows dropped

- **Species editor "Download Timestamped <Species> Backup" (dropped).** The button in `SpeciesEditorModal` calls `onDownloadTimestampedBackup(initialObjectName)` without awaiting it, and `exportTimestampedSpeciesBackupAction` has no `try/catch`, so a failed export looked like a silent failure in code. In the browser I created an empty `Cattle` species, opened `Edit Cattle Schedule, Weight Unit & Milestones` → `Remove Empty Species`, capped the quota, and tapped `Download Timestamped Cattle Backup`. The first click showed no message and no download, but a later click produced the ZIP download `pedigree-cattle-pre-remove-species-2026-12-22-064342.zip` with no unhandled rejection recorded. I could not make the export fail on screen, so this row was dropped.
- **Local Backup Copies delete (dropped).** Under the same quota cap, deleting a rolling Backup Copy and an OPFS monthly Backup Copy both succeeded with `Removed local Backup Copy.` / `Removed backup from this browser.` and the list count dropped by one each time. No failure was seen, so it was dropped.
- **Not seen:** no console errors or `unhandledrejection` events were recorded during the three after-checks; the quota cap did not break startup, navigation, or the sample workspace.
- **Not checked:** real disk-full conditions in a physical browser profile; only the CDP quota cap was used. The rows were not re-walked on a phone device, only at the 390x844 viewport. The `Tidy` delete-failure branch was covered by a component test, not by a browser tap that made deleting fail independently of the reminder save.

### Owner notes

1. **Tidy reminder auto-add.** Opening Import/Export still adds the `Tidy app data` chore on mount without asking. Row 1 only makes a failed save honest; whether the chore should be offered as a tick box instead of auto-added is an owner call.
2. **Partial Tidy failure wording.** When old chores are deleted but the reminder save then fails, the new alert names only the failed reminder save (`Could not add the Tidy app data reminder to Tasks…`). If the owner wants the two halves reported separately, that copy is an owner decision.
3. **Two failure notices on Settings.** After row 3 a failed preference save shows both the new `Preferences were not saved. Free some space, then try again.` alert and the existing `SaveFailureNotice` line plus the global storage banner. They agree; whether to keep both is a copy/layout call.
4. **Untested trigger path in code.** `SpeciesMigrationModal` and the species remove confirm close on a swallowed migration failure while the global banner still appears; the banner gives the message, so it was not counted as silent. `UnifiedBackupVaultPanel` still calls `void onDeleteOpfsBackup(...)` / `void onDeleteRollingBackup(...)`; deletes worked in the browser, so the uncaught promise path remains untested.

## PART 2 — FOR AI / DEVELOPERS

- **Walked on:** `origin/main` `5162f5659` at the start (merged forward before each row); local keeper build served on port 3000 through the chat preview host; Chromium via the chat browser's Playwright session. Row 1 after-check build was the post-commit keeper build; rows 2 and 3 each rebuilt before their browser check.
- **Screenshot directory:** `docs/agent/findings/silent-fail-1-2026-12-22/screens/` — `01` is the row 1 before capture at 1024x693; `02`, `03`, `04` are 390x844 after captures.
- **Code changes:** row 1: `src/hooks/workspaceStore/useTaskCalendarActions.ts`, `src/components/hub/TidyPanel.tsx`, `src/components/hub/HubBackupPanel.tsx`, `src/components/TasksScreen.tsx`, `src/components/CalendarImportModal.tsx`, `src/components/__tests__/tidyPanel.render.test.tsx`; row 2: `src/components/TasksScreen.tsx`, `src/components/__tests__/tasksScreen.render.test.tsx`; row 3: `src/components/settingsScreenStoreProps.ts`, `src/components/settings-sync/settingsSyncTypes.tsx`, `src/components/settings-sync/useSettingsSyncBindings.tsx`, `src/components/settings-sync/SettingsOverviewPanel.tsx`, `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`. `KNOWLEDGE_BASE.md` was regenerated for line counts after each row and after merging `main`.
- **Checks per row:** red-first focused test failed before the fix and passed after; `npx tsc --noEmit`, `npm run build`, `npm run knowledge:write` and `npm run verify:gates` passed before each landing; `origin/main` merged before queueing; each landing pushed as a `queue-*` branch and checked with `git merge-base --is-ancestor`.
- **Untouched:** `prompts/master_system_prompt.md`, budget/ceiling files, deploy files, `AskKim/Pedigree`, register file, and other chats' named areas were not edited.
