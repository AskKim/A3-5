SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# TERMS-SEVEN-1 keeper wording — 2026-12-21

**Last-Edited Timestamp:** 2026-12-22

**Row:** `workorder-terms-seven-2026-12-21.yaml` rows W1–W7 in `AskKim/staging`, on `AskKim/A3-5` only. No other row, no `AskKim/Pedigree` change, no gate or ceiling raise.

**Base:** work started on fresh `origin/main` `4522b57af` and merged forward to `origin/main` `cf9dce0b8` before landing because B2/B3/B4/B5 sweep and admin viewer commits landed on overlapping files during the work. The W1–W6 commit is `6c9d7d365`; the W7/trim commit is `3aee0acbf`; final generated files are synced on the merged branch.

## PART 1 — FOR HUMANS

**What changed:** Kim's seven keeper wording calls are applied. Automatic copies are now called `Backup Copy` everywhere the keeper reads them, and the Help topic says plainly that a Backup Copy is a real backup file and a full backup export is still the one to keep. The raw SQLite button reads `Download Database` when idle and `Preparing Database...` when busy. Herd animal rows say `animal`, not `record`. `Restore to Active Herd` is `Restore to Active` on screen. The archived animal profile header reads `Archived (storage box for records)`. The printed certificate heading already read `Breeding Certificate` on main; only stale comment/doc wording was corrected.

**Scope notes:** `src/main.tsx`, `src/App.tsx`, `index.html`, `prompts/master_system_prompt.md`, `release` and both deploy/release workflows were not touched. `src/App.tsx` still holds the protected downloaded-backup action `Verify & Download Safety Backup`; it is a downloaded backup file action, not an automatic copy, and the plan forbids touching that file. Code identifiers, the Help doc id `backups-restore-and-snapshots`, storage keys, file names, backup file formats and behavior were left alone. Existing tests were updated; no new test was added.

### W1 — Backup Copy: every changed keeper sentence

Help topic (`HelpDocumentationModal.tsx`):

- Title and heading: `Backups, Restore and Snapshots` → `Backups, Restore and Backup Copies`; section heading `Snapshots` → `Backup Copies`.
- `A backup is a copy you keep. A snapshot is a fast internal rescue copy the app keeps for stability. They are not the same thing.` → `A backup is a copy you keep. A Backup Copy is a real backup file the app keeps for you inside this browser. A full backup export is still the one to keep.`
- `A snapshot is a fast internal rescue copy the app makes for stability. Keepers do not manage it. It lives inside this browser (or the app’s own storage), not in a file you keep. It can go when the browser clears its data, and erasing everything removes the rolling and internal backups with the rest.` → `A Backup Copy is a real backup file the app makes automatically for stability. It lives inside this browser (or the app’s own storage), not in a file you keep. It can go when the browser clears its data, and erasing everything removes the automatic Backup Copies with the rest.`
- `A snapshot is no substitute for a backup. Do not rely on snapshots to get records back.` → `A Backup Copy is a real backup file, but it is no substitute for a full backup export. Do not rely on Backup Copies alone to get records back. Keep a full backup export outside this browser.`
- Restore inspection: ``A safety backup of your current workspace is saved first in Local Backups, under Section 01. Restore it from there.`` → ``A Backup Copy of your current workspace is saved first in Local Backups, under Section 01. Restore it from there.``
- `On a replace, your current records are replaced by the records in the backup. The safety backup saved first stays in this browser; it is not a file you hold.` → `On a replace, your current records are replaced by the records in the backup. The Backup Copy saved first is a real backup file, but it stays in this browser; it is not a file you hold.`
- `A backup is a copy, not a promise. The app cannot keep a copy safe for you, and a snapshot is not a copy you hold.` → `A backup is a copy, not a promise. The app cannot keep a copy safe for you. A Backup Copy is a real backup file, but a full backup export is still the one to keep.`
- `Know where the safety backup lives. A replace saves a safety backup of the current workspace first, but it stays in this browser.` → `Know where the Backup Copy lives. A replace saves a Backup Copy of the current workspace first, but it stays in this browser.`
- Erase list: `...logs, diagnostics, rolling and internal backups, and the cached app build.` → `...logs, diagnostics, rolling and internal Backup Copies, and the cached app build.`

Local Backups panel and backup vault (`UnifiedBackupVaultPanel.tsx`, `backupVault.ts`, `backupStatus.ts`, `CloudAppFolderSyncPanel.tsx`, `cloudAppFolderSync.ts`, `BackupInstallShortcutsSection.tsx`, `SettingsOverviewPanel.tsx`, `StorageMemorySection.tsx`, `SpeciesEditorModal.tsx`, `SpeciesDashboardOverlays.tsx`, `FactoryResetPanel.tsx`, `HubImportsPanel.tsx`, `HubBackupPanel.tsx`, `HubHeader.tsx`, `WipedStorageRecoveryModal.tsx`, diagnostics cards, hooks, engine copy):

- Rolling fallback label: `Rolling IndexedDB Snapshot (Fallback)` → `Backup Copy (Fallback)`.
- Vault kind labels: `Monthly Auto` → `Monthly Backup Copy`; `Pre-Upgrade Safety` → `Pre-Upgrade Backup Copy`; `Manual Backup` → `Manual Backup Copy`; `Pre-Reset Safety` → `Pre-Reset Backup Copy`; `Recovery Dump` → `Recovery Backup Copy`.
- Restore notice: `A safety copy of your current workspace is saved first in Local Backups.` → `A Backup Copy of your current workspace is saved first in Local Backups.`
- Vault errors: `Could not save this backup snapshot. Try again.` → `Could not save this Backup Copy. Try again.`; `Could not restore this backup snapshot. Try again, or pick another backup.` → `Could not restore this Backup Copy. Try again, or pick another backup.`
- Panel subtitle: `...up to N monthly, N before an upgrade and N manual backups, plus N rolling safety copies...` → `...up to N monthly, N before an upgrade and N manual Backup Copies, plus N rolling Backup Copies...`; fallback branch `This browser has no local file storage; up to N IndexedDB fallback snapshot(s) are kept. Download a backup to keep a copy off this device.` → `This browser has no local file storage; up to N IndexedDB fallback Backup Copies are kept. Download a full backup export to keep a copy off this device.` Plus the panel now says `Backup Copies are real backups. Keep a full backup export too.`
- Note field: `Optional backup snapshot note` → `Optional Backup Copy note`; `Optional snapshot label (e.g. Pre-show weekend check)` → `Optional Backup Copy label (e.g. Pre-show weekend check)`.
- Empty state: `No local backups saved yet. Save a manual snapshot anytime or edit records to trigger automatic rolling & monthly snapshots.` → `No local backups saved yet. Save a manual Backup Copy anytime or edit records to trigger automatic rolling & monthly Backup Copies.`
- Delete prompts: `Delete the backup “{file}”? Your live workspace stays. This cannot be undone.` → `Delete the Backup Copy “{file}”? Your live workspace stays. This cannot be undone.`; `Delete the rolling backup from {date}? Your live workspace stays. This cannot be undone.` → `Delete the Backup Copy from {date}? Your live workspace stays. This cannot be undone.`; `Delete IndexedDB rolling backup {date}` → `Delete IndexedDB Backup Copy {date}`.
- Hub header count: `N snapshot` / `N snapshots` → `N Backup Copy` / `N Backup Copies`; Hub summary `...manage redundant local snapshots` → `...manage redundant local Backup Copies`.
- Backup reminder sentences: `Local snapshots stay in this browser. Press Complete Backup (.ZIP) below...` → `Local Backup Copies stay in this browser. Press Complete Backup (.ZIP) below...`; `Local snapshots stay in this browser. Download a complete .ZIP backup (Import/Export → Complete Backup (.ZIP))...` → `Local Backup Copies stay in this browser. Download a complete .ZIP backup (Import/Export → Complete Backup (.ZIP))...`; `Restored from local snapshot {date}` → `Restored from local Backup Copy {date}`; `Restored from a local snapshot` → `Restored from a local Backup Copy`.
- Folder sync keep options: `Keep newest 1 snapshot` → `Keep newest 1 Backup Copy`; `Keep newest 2 snapshots` → `Keep newest 2 Backup Copies`; `Keep newest 3 snapshots (Default)` → `Keep newest 3 Backup Copies (Default)`; `Keep newest 5 snapshots` → `Keep newest 5 Backup Copies`; `Keep newest 10 snapshots` → `Keep newest 10 Backup Copies`.
- Folder sync descriptions: `Stores deltas and rolling snapshots only inside this app’s hidden Google Drive AppFolder.` → `Stores deltas and rolling Backup Copies only inside this app’s hidden Google Drive AppFolder.`; `...your isolated Apps/The Free Pedigree Project folder on OneDrive.` with `rolling snapshots` → `rolling Backup Copies`.
- Settings counts: `{n} backup snapshot` / `{n} backup snapshots` → `{n} Backup Copy` / `{n} Backup Copies`; `{n} local backup snapshot` / `{n} local backup snapshots` → `{n} local Backup Copy` / `{n} local Backup Copies`; `...local backup snapshot(s)` → `...local Backup Copy/Copies`; `Counts the app's own files, copies and snapshots.` → `Counts the app's own files, copies and Backup Copies.`
- Species editor: `Save a timestamped backup first so prior snapshots are never overwritten...` → `Save a timestamped backup first so prior Backup Copies are never overwritten...`
- Species dashboard destructive cautions: `Download a timestamped safety backup first...` → `Download a timestamped full backup first...` (both species and full-reset sentences).
- Factory reset erase list: `rolling and internal backups` → `rolling and internal Backup Copies`.
- Import/merge: `...saves a safety backup first when there is something to save.` → `...saves a Backup Copy first when there is something to save.`; `A safety backup of your current workspace...` → `A Backup Copy of your current workspace...`.
- Wiped-storage recovery: `That rolling backup could not be restored.` → `That Backup Copy could not be restored.`; `N Rolling IndexedDB Snapshot` / `Snapshots Found` → `N Backup Copy` / `Copies Found`; `No local backup or rolling snapshot was found in this browser...` → `No local backup or Backup Copy was found in this browser...`; `...restore its JSON or ZIP export below, or pick a snapshot.` → `...pick a Backup Copy.`; `Restoring Rolling Snapshot...` → `Restoring Backup Copy...`; `Restore Rolling Backup ({date} · N animals)` → `Restore Backup Copy ({date} · N animals)`.
- Diagnostics and toasts: `Applied N safe repair(s) (safety snapshot saved first):` → `Applied N safe repair(s) (Backup Copy saved first):`; `A safety snapshot will be saved automatically first.` → `A Backup Copy will be saved automatically first.`; `The safety copy failed, so nothing was deleted. Export a backup first.` → `The Backup Copy failed, so nothing was deleted. Export a backup first.`; `Manual snapshot saved` → `Manual Backup Copy saved`; `Saved backup snapshot (N animals, N photos · size).` → `Saved Backup Copy (N animals, N photos · size).`; `Saved backup snapshot to rolling browser storage and the Android app backup.` → `Saved Backup Copy to rolling browser storage and the Android app backup.`; `Saved backup snapshot to rolling browser storage (local file storage is unavailable in this browser).` → `Saved Backup Copy to rolling browser storage (local file storage is unavailable in this browser).`; `Could not load that rolling backup snapshot. Try again.` → `Could not load that Backup Copy. Try again.`; `Restored rolling snapshot: ...` → `Restored Backup Copy: ...`; `Removed local IndexedDB rolling snapshot.` → `Removed local Backup Copy.`
- Backup notes stored with automatic copies: `Pre-JSON-replace safety snapshot` → `Backup Copy before JSON replace`; `Pre-archive-replace safety snapshot` → `Backup Copy before archive replace`; `Automatic pre-destructive safety snapshot` → `Automatic Backup Copy before delete`; `Pre-SQLite-import safety snapshot` → `Backup Copy before SQLite import`; `Safety snapshot before restore` → `Backup Copy before restore`; `Pre-rolling-restore safety snapshot` → `Backup Copy before restore`; `Pre-orphan-photo-prune safety snapshot` → `Backup Copy before orphan photo prune`; `Pre-photo-reoptimization safety snapshot` → `Backup Copy before photo reoptimization`; `Pre-fullres-photo-prune safety snapshot` → `Backup Copy before full-res photo prune`.
- Diagnostics capability copy: `Rolling snapshots inside IndexedDB` → `Rolling Backup Copies inside IndexedDB`; `OPFS on-device vault snapshots` → `OPFS on-device Backup Copies`; `Retaining rolling fallback snapshots inside IndexedDB instead.` → `Keeping rolling fallback Backup Copies in IndexedDB instead.`; `OPFS vault storage is unavailable, so rolling snapshots stay inside IndexedDB.` → `OPFS unavailable, so rolling Backup Copies stay in IndexedDB.`

### W2 — Download Database

- Hub raw SQLite button idle: `Download Raw .SQLITE DB` → `Download Database`; busy: `Exporting .SQLITE...` → `Preparing Database...`. The surrounding raw database sentence is unchanged.
- Help bullet: `- **Download Raw .SQLITE DB**: the raw database file...` → `- **Download Database**: the raw database file...`

### W3 — animal on the Herd list

- `Sort Herd Records` → `Sort Herd Animals`.
- `No ${speciesName} records match this filter.` → `No ${speciesName} animals match this filter.`; and `No ${speciesName} records match this filter. Change the Herd status, sex, age or breed filter above, or press Reset Herd Filters to see all ${speciesName}s.` → `No ${speciesName} animals match this filter. Change the Herd status, sex, age or breed filter above, or press Reset Herd Filters to see all ${speciesName}s.`
- Herd count `N record` / `N records` → `N animal` / `N animals`.
- Register description quote: `No rabbit records match this filter.` → `No rabbit animals match this filter.`
- No breeding, care, task, show or log record wording was touched.

### W4 — Restore to Active

- Profile button and archived hints: `Restore to Active Herd` → `Restore to Active`; `This animal is archived after a soft cull. It was marked for sale, so Restore to Active Herd moves it back to the Active herd.` → `...so Restore to Active moves it back to the Active herd.`; `This animal is archived. Restore to Active Herd moves it back to the Active herd. A deleted animal comes back without its cleared details.` → `This animal is archived. Restore to Active moves it back to the Active herd. A deleted animal comes back without its cleared details.`
- Herd bulk bar: `Restore to Active Herd` → `Restore to Active`.
- Cold Store: `Press Restore to Active Herd to bring one back.` → `Press Restore to Active to bring one back.`; button `Restore to Active Herd` → `Restore to Active`.
- Offload prompt/toast: `...then press Restore to Active Herd.` → `...then press Restore to Active.`
- Delete dialog and delete messages: `Restore to Active Herd brings the marker back without the cleared details.` → `Restore to Active brings the marker back without the cleared details.`; `Restore to Active Herd brings the row back...` → `Restore to Active brings the row back...`; `Restore to Active Herd brings it/them back...` → `Restore to Active brings it/them back...`

### W5 — Archived (storage box for records)

- Animal profile header: `· Archived (records box)` → `· Archived (storage box for records)`.

### W6 — Breeding Certificate

- The printed sheet heading already read `Breeding Certificate` on main (commit `e6a6b8e83`). This row corrected the stale comment/doc wording `Official Breeding Certificate` in `src/domain/pdf/breedingCertificatePdf.ts` and `src/domain/README.md`; no rendered wording changed.

### 390 px check

Checked as a seeded archived animal profile at 390×844 in headless Chromium against the local dev server: imported a small workspace with `Reflow Buck` archived, opened Herd → Archived → `Reflow Buck`, and measured the header line. The header reads `RFLOW01 · Rabbit · Archived · Archived (storage box for records)` and fits on one line in the 332 px header box (text right edge 347.8 px of 390 px; all text rects share y=516.625); `documentElement.scrollWidth` is 390 and `clientWidth` is 390, with no overflowing ancestor. Screenshot viewed and then removed.

### Checks run

- Focused modified test suites on the merged tree: 28 files / 660 tests pass. After the final string trims, the 5 affected files rerun 89/89 pass.
- `npm run lint` (tsc --noEmit) PASS.
- `npm run verify:gates` PASS (53 gates; after the W7 state page and index rows were written).
- `npm run verify:bundle-budget` PASS in both directions, no ceiling or budget raised: dev preview 115 chunks / 673 static edges / 134 precache entries / 4954 KiB (largest code chunk 369 KiB, `assets/index-D_MPQ0OQ.js`), boot 23 chunks / 1216 KiB; keeper 107 chunks / 627 static edges / 0 cycles / 127 precache entries / 4639 KiB (4,750,327 B, 9 B under the unchanged 4,750,336 B / 4639 KiB ceiling), largest code chunk 368 KiB (`assets/index-CQuW4C3E.js`), boot 23 chunks / 1213 KiB.
- `npm run preflight:gen`, `npm run verify:landing-tree` and `git diff --check` pass before queueing.

### What was not tested / still open

- Keeper-visible words still need Bea's read, as the plan requires; do not wait on the read before landing.
- Did not run the full test suite or the coverage floor; only the focused modified suites, lint, gates, preflight generation and bundle budget were run.
- No real phone, installed PWA, non-Chromium browser or native wrapper was tried for this copy-only change.

## PART 2 — FOR AI / DEVELOPERS

- **W1 implementation:** `UnifiedBackupVaultPanel.tsx` owns the rolling fallback label, panel copy, note field, empty state and delete prompts; `VAULT_KIND_LABELS` in `src/domain/backupVault.ts` owns the vault row kind names; `backupStatus.ts` owns the off-device reminder and restored-from labels; `HubHeader.tsx` uses `countLabel(totalVaultEntries, 'Backup Copy', 'Backup Copies')`; Help owns the explanatory Backup Copy rule while its id stays `backups-restore-and-snapshots`; diagnostics and engine capability copy use Backup Copies. Stored backup notes also use `Backup Copy` wording.
- **W2:** `HubBackupPanel.tsx` only changes the two button labels and the Help bullet; the SQLite export behavior and raw database sentence are unchanged.
- **W3:** `HerdScreen.tsx` sort label, `HerdListCard.tsx` no-match lines and count label use animal/animals only for Herd animal rows; the register description quote was updated to match.
- **W4:** all keeper-visible `Restore to Active Herd` strings in the listed profile, bulk bar, Cold Store, offload prompt, editor/delete paths and hooks are now `Restore to Active`.
- **W5:** `AnimalProfileView.tsx` header suffix is `Archived (storage box for records)`.
- **W6:** `breedingCertificatePdf.ts` already printed `Breeding Certificate`; only the file header comment and `src/domain/README.md` wording `Official Breeding Certificate` changed.
- **Tests:** only existing tests changed for the new strings (29 modified test files in the branch; no new test added). Test files with old string assertions were updated, including Help, backup panels, animal profile, herd list/filter, settings, diagnostics, hooks and engine copy tests.
- **Bundle headroom:** the keeper precache sits at 4,750,327 B of the unchanged 4,750,336 B limit (9 B headroom). Two short wording trims were used to keep the merged tree inside the ceiling: `Backup Copies are real backups. Keep a full backup export too.` and `OPFS unavailable, so rolling Backup Copies stay in IndexedDB.` Do not raise the ceiling for copy growth.
