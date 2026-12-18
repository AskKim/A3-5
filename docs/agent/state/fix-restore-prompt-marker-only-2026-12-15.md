SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — the restore prompt no longer claims a stale marker proves prior use

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

This is the state page for the 2026-12-15 follow-up to the cleared-storage prompt. Another agent can
pick it up from this page alone.

- **Which chat and plan.** The chat that owns this working copy, on its own branch
  `freebuff/f6e1b03d26c55a9dc75e563c`. There is no `docs/plans/` file: the job came as a direct
  request, so the request is the plan. The goal is the Chat Box entry of 2026-12-13 22:32 and
  `STALE_RECORD_COUNT_PROMPT.md` — retired 2026-12-18; see docs/agent/state/fix-restore-prompt-stale-count.md and docs/agent/state/fix-restore-prompt-marker-only-2026-12-15.md.
- **What was wrong.** With the browser's own site data cleared and only the prior-use marker left in
  localStorage, the app showed **"Browser Storage Cleared — Restore Your Herd?"** and **"evidence of
  prior use was detected for Your Workspace"** while the database held 0 rows and OPFS held no
  backup. The count had already been fixed on 2026-12-14 (commit `1be8715ff`), but the heading, the
  prior-use claim and the workspace name still came from the stale marker.
- **What changed.** When the only evidence is the prior-use marker and no backup, cold bundle or
  non-empty rolling snapshot exists, the card now says **"Could Not Find Your Herd"** and **"No herd
  records or backup were found in this browser. Upload an exported backup file, or choose how to
  start below."** It keeps the upload, start-over and sample-data buttons. It makes no "storage
  cleared" claim, no prior-use claim, names no workspace from the marker and prints no count.
- **What a keeper sees in each case.**
  - **Stale marker only** (empty database, no backups): the plain **"Could Not Find Your Herd"** card,
    no "Browser Storage Cleared", no "evidence of prior use", no workspace name and no record count.
    Upload fallback and both reset doors stay available.
  - **Real cleared database with a backup, rolling snapshot or cold bundle**: the clear **"Browser
    Storage Cleared — Restore Your Herd?"** prompt, with the workspace and record count taken from
    the backup or snapshot, and the matching restore button.
  - **Corrupted SQLite database**: **"Local Database Corrupted — Choose a Recovery Option"**, unchanged.
  - **Fresh install or full delete with no marker**: no prompt, unchanged.
- **What is in flight.** The fix is committed on the branch and not queued: `origin/main` tip
  `cc52f53d7` is red in the Deploy to GitHub Pages run 49459519459, job `build`, step **Run domain
  unit tests**.
- **What waits on whom.** Nothing waits on Kim for the code. A green `main` tip is needed before the
  branch can queue through the Merge Train. The visual check of the new marker-only card was done on
  the desktop preview at 1280x960; a phone-width look is still optional.
- **The next exact step.** When `origin/main` is green, merge it if it has moved, run
  `npm run wire:index` if the wire collided, then `npm run land`. If a later run wants the phone-width
  look, open the preview with only `localStorage['pedigree.priorUseSentinel.v1']` set and no backups,
  then check the card at 390 wide.

## PART 2 — FOR AI / DEVELOPERS

**Chat and plan.** Chat branch `freebuff/f6e1b03d26c55a9dc75e563c`. No `docs/plans/` file: the job
arrived as a direct request. The finding page is
`docs/agent/findings/STALE_RECORD_COUNT_PROMPT.md`; the broader dialog map is
`docs/agent/findings/STORAGE_CLEARED_DIALOG.md`.

**Which store each fact is read from.**

- **Database appears empty:** the primary SQLite image is missing, empty or unreadable. It lives in
  OPFS `/db/pedigree_master.sqlite` when OPFS is available, otherwise in IndexedDB
  `pedigree_local_db` -> `sqlite_files` -> `pedigree_master.sqlite`. The adapter
  (`src/storage/webSqliteAdapter.ts`, `tryDetectWipedStorage`) calls
  `detectReturningUserWipedStorage()` after the primary check finds no rows or no image.
- **Prior-use marker:** localStorage key `pedigree.priorUseSentinel.v1` (scoped by base path). It is
  read by `readPriorUseSentinel()` in `src/storage/opfsStorage.ts` and written by
  `markPriorUseSentinelFromSnapshot()`. It records `workspaceName`, `animalCount`, `nonTestingCount`
  and `lastSeenIso`. It outlives selective clearing of the browser stores.
- **Count and backup evidence:** OPFS `/backups` via `listOpfsVaultBackups()`, OPFS `/cold` via
  `listOpfsColdBundles()`, and IndexedDB `pedigree_rolling_backups` via
  `listRollingSnapshotBackups()` / `loadRollingSnapshotBackup()`. The prior-record count is only
  `context.latestOpfsBackup.animalCount` or `nonEmptyRollingBackups[0].animalCount`; the marker never
  supplies it (fixed 2026-12-14 in `1be8715ff`).

**Done.**

- `src/components/WipedStorageRecoveryModal.tsx` — added `hasRecoverableBackup` and `isMarkerOnly`
  (`!isCorruptedSqlite && context.reason === 'sentinel' && !hasRecoverableBackup`). The marker-only
  branch renders the plain heading/body above and keeps all existing buttons. The real backup,
  rolling, cold-store, corruption and fresh-start paths are unchanged.
- `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx` — replaced the old marker-only
  case with `does not claim the herd was cleared or count records when only the old marker survived`.
  It asserts the plain line, no "Browser Storage Cleared", no "prior use", no workspace name,
  no count, and that the upload and empty-start buttons remain. Red first (the old card rendered the
  cleared-storage heading); green after. The file is 26/26 passing, including the real vault backup
  case that still shows "12 prior records".
- `docs/agent/findings/STALE_RECORD_COUNT_PROMPT.md` — updated to the measure: count fixed
  2026-12-14, marker-only claim fixed 2026-12-15.
- `docs/agent/findings/STORAGE_CLEARED_DIALOG.md` — updated the dialog wording and marker-only proof.
- `docs/screenshots/wiped-prompt-stale-marker-before.png` and
  `docs/screenshots/wiped-prompt-stale-marker-after.png` — cloud-browser proof at the preview origin
  with only the marker left, 0 `sqlite_files` rows and no backup.
- `docs/agent/state/fix-restore-prompt-marker-only-2026-12-15.md` — this page.

**Deliberately not changed.** `detectReturningUserWipedStorage` still returns
`reason: 'sentinel'` for a marker-only origin so the card can offer upload and reset. The marker-only
card keeps the existing "No OPFS /backups or rolling IndexedDB snapshot..." panel and its buttons. A
real backup remains detected as `opfs_backups`, `rolling_backups` or `opfs_cold_store` and keeps the
restore route. No new module or dependency. No `prompts/`, scorecard, deploy, budget or keep-off file
was touched, and nothing was pushed to `AskKim/Pedigree` or its `release` branch.

**Proof.** Red first: focused test failed (`getByText(/could not find your herd/i)` missing; 1 failed,
25 skipped). Green after: seven suites / 113 tests passed (tier A recovery, import-restore plain
sentences, modal backlog residuals, OPFS vault corruption, opfs storage, web SQLite recovery, wiped
storage fresh start); `npx tsc --noEmit` exit 0; `npm run build` exit 0; `npm run verify:chunks`
PASS; `npm run verify:gates` PASS. Browser check on the dev preview after fix: dialog text exactly
`Could Not Find Your Herd` / `No herd records or backup were found in this browser. Upload an
exported backup file, or choose how to start below.`; stores showed `sqlite_files` 0 rows, no OPFS
backup directory entries and the marker still at `animalCount: 20000`.

**Branch state.** Commit `de7e475bb` holds the fix, test, docs, wire entry and screenshots; merge
`ef04666cf` brings `origin/main` `5976bf302` into the branch and resolves the `bo.md` / `INDEX.md`
wire collision with both entries kept and `npm run wire:index` rebuilt. The merged branch passed the
seven suites / 113 tests, `npx tsc --noEmit` exit 0, `npm run build` exit 0, `npm run verify:chunks`
PASS and `npm run verify:gates` PASS. It was not queued because `origin/main` tip `cc52f53d7` is red
at the deploy job's **Run domain unit tests** step (run 49459519459, job 152252916006).

**Waits on whom.** Nothing for the code. Optional later: phone-width look at the marker-only card.
The branch needs a green `main` tip before it can land through the Merge Train.
