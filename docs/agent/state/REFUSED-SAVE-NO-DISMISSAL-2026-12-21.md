SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# REFUSED-SAVE-NO-DISMISSAL — a refused save must not report a dismissal — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

**The defect.** On the All Species Home screen, the due / overdue task alert has **Ignore Permanently**
and **Clear Alert**. Each one called the settings save, and the save helper caught a refusal and
returned without an error. The action then showed a success toast anyway: `Dismissed 1 task
alert(s) permanently.` or `Cleared alert for current Rabbit overdue tasks.` Nothing was saved.

**What the keeper sees now.** If the settings save refuses, **Ignore Permanently** and **Clear
Alert** show the existing refusal banner: `Could not save workspace preferences. Nothing was saved;
try again.` No dismissal or cleared words appear, and the due-task alert stays on the card.

**Shared toast path.** `togglePinSpeciesLanding` had the same pattern (a pin toast after a refused
settings save) and is fixed by the same change. The refusal reason is the existing store message;
no new wording was added.

**Not touched:** `prompts/master_system_prompt.md`, the scorecard, `release.yml`,
`deploy-pages.yml`, the live repo `AskKim/Pedigree`, and every ceiling or budget.

**Screen proof on a keeper build at 390x844:**
- Fresh build entry `assets/index-PAJTt4dS.js`, seeded with the Rabbit sample workspace (1 species,
  327 records) so the card showed `1 Due / Overdue Task`.
- Made the OPFS database write refuse (`FileSystemFileHandle.createWritable` and
  `createSyncAccessHandle` rejected while the refusal flag was on), then pressed **Ignore
  Permanently**.
- The screen showed the banner `Could not save workspace preferences. Nothing was saved; try
  again.` with **Open Recovery & Backups** and **Dismiss**. The text `Dismissed` was absent, and the
  due-task alert was still on the card.
- Pressed **Clear Alert** with the same refused write. The screen showed the same refusal banner,
  `Cleared` was absent, and the alert stayed.
- A first attempt patched IndexedDB `put` only; that refused the outbox write, not the database
  save, so the dismissal still saved. The tab was reset and the OPFS write was refused instead. That
  first attempt showed the earlier defect honestly (`Dismissed 1 task alert(s) permanently.` with a
  `Could not queue this edit for other devices` alert).

## PART 2 — FOR AI / DEVELOPERS

**Base.** Fresh `origin/main` `3e6497aad`, merged with `origin/main` `6e24a0696` before landing.
Landed through the Merge Train as merge `769f06f1dc252d8e843884088591e3d7e439600f` (queue
`queue-1797868020008-4dc2e423a`, commit `4dc2e423a`, 2026-12-21 15:47:51 UTC).

**Root cause.** `updateSettingsInternalAction` in `src/hooks/workspaceStore/useSettingsActions.ts`
caught every save error and called `reportPersistenceFailure`, then resolved `void`. Its callers
awaited it and then called `notify(...)`, so a refusal still ran the success toast (`notify` also
clears `errorMessage`).

**Source changes.**
- `src/hooks/workspaceStore/useSettingsActions.ts` — `updateSettingsInternalAction` returns
  `Promise<boolean>`: `false` when there is no snapshot or the save fails, `true` only after the
  save, outbox record and snapshot update succeed. `updateSettingsAction` returns the same result.
  `togglePinSpeciesLandingAction` calls `notify` only when the result is `true`.
- `src/hooks/workspaceStore/useAlertDismissals.ts` — `AlertDismissalDeps.updateSettingsInternal`
  returns `Promise<boolean>`; `ignoreTaskAlertsPermanentlyAction` and `clearTaskAlertGroupAction`
  call `notify` only when it returns `true`. The hook now builds one `useMemo` ports bundle instead
  of three inline objects, which keeps boot bytes below the baseline.
- `src/hooks/workspaceStore/useBackupReminderActions.ts`, `useSpeciesProfileWrites.ts`,
  `useSpeciesOrdering.ts` — dependency type updated to `Promise<boolean>` for the shared helper.
- Test fakes in `alertDismissals.test.ts`, `careAndBreedingWritesResiduals.test.ts`,
  `backupReminderActions.test.ts`, `speciesProfileWrites.test.ts`,
  `speciesSelectorsAndOrderingResiduals.test.ts`, `speciesOrdering.test.ts`,
  `backupTransfersResiduals.test.ts`, `settingsActions.test.ts`, `herdRegistry.render.test.tsx` and
  `support/herdStoreStub.ts` updated to return `true` (or `boolean`).

**Red-first test.** New `src/hooks/__tests__/alertDismissalRefusal.test.tsx` boots the real
`useWorkspaceStore` with `adapter.saveSettings` throwing `write blocked`, renders
`HomeSpeciesScreen` wired like `src/components/routes/home.tsx`, and presses **Ignore Permanently**
and **Clear Alert**.
- Before the fix, 2 tests failed: `statusMessage` was `Dismissed 1 task alert(s) permanently.` and
  `Cleared alert for current Rabbit overdue tasks.`
- After the fix, both pass: no dismissal/cleared text, and `errorMessage` is `Could not save
  workspace preferences. Nothing was saved; try again.`

**Focused tests.** 10 files / 178 tests pass: `alertDismissalRefusal.test.tsx`,
`alertDismissals.test.ts`, `settingsActions.test.ts`,
`careAndBreedingWritesResiduals.test.ts`, `backupReminderActions.test.ts`,
`speciesProfileWrites.test.ts`, `speciesSelectorsAndOrderingResiduals.test.ts`,
`speciesOrdering.test.ts`, `backupTransfersResiduals.test.ts`,
`herdRegistry.render.test.tsx`.

**Checks.** `npx tsc --noEmit` PASS; `npm run verify:gates` PASS (every gate in that half);
`npm run verify:bundle-budget` PASS for both dev preview and keeper; `verify:chunks` PASS. Coverage,
`preflight:lint` and `gen-preflight` were not run locally; the Merge Train runs
`preflight:lint` and `gen-preflight` on the merged tree.

**Keeper boot bytes (base `/`, measured from `dist/assets` with `readBootClosure`, cap 1,242,112 B
= 1213 KiB, ceiling unchanged).**
- Fresh `origin/main` `3e6497aad` before this change: **1,241,372 B** (740 B headroom), entry
  `index-DgG6_TsJ.js`.
- After this change: **1,241,278 B** (834 B headroom), entry `index-PAJTt4dS.js` — **94 B less**
  than the base, still the same 23 boot chunks. No ceiling, budget, chunk list or gate moved.
