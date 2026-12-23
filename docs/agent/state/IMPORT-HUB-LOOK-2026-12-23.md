SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Import / Export hub look job (IMPORT-HUB-LOOK-1) (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** `IMPORT-HUB-LOOK-1` (read-only look job; no work order claimed).
**Base:** fresh `AskKim/A3-5` `origin/main` `a117584e4` (`a117584e43a2e3a1c73be73f1224065e690b87b8`). Branch `freebuff/25a4ea0338392027f034aa09`. No code, test, gate, cap, ceiling, deploy file, keeper-facing word, `prompts/master_system_prompt.md`, `AGENTS.md` or `AskKim/Pedigree` changed.
**Build:** keeper `npm run build`; `dist/build.json` → `commit: a117584e`, `entry: assets/index-Dtn7uwzn.js`, `builtAt: 2026-12-23T00:22:06.056Z`, `dev: false`; precache `125 entries (4647.02 KiB)`. The walk ran on commit `a117584e` before merge `0f14d1981`.
**Browser:** Playwright 1.65.2 Chromium headless, keeper `dist/` served at `http://127.0.0.1:3008`, service workers blocked. Two fresh contexts: 390 × 844 touch (DPR 2) and 1280 × 900 (DPR 1). Each finished Getting Started with the Rabbit sample workspace (293 animals: 11 active / 282 archived; 3 breedings; 8 tasks; 1 photo), then opened `?route=importExport`. Rendered theme was the dark workspace theme. Console errors: 0 at 390, 0 at 1280. Page width: `scrollWidth 390 / innerWidth 390` and `1280 / 1280` (no sideways scroll).

## PART 1 — FOR HUMANS

### Findings a chat can fix (copy only; no behavior change)

Each finding names the screen, the visible word, and the code line.

1. **System Backup section contradicts 2A about SQLite restore.** Screen: `01 · System Backup`, first paragraph (`src/components/hub/HubBackupPanel.tsx:201-202`): `Only .JSON and .ZIP backups can be restored.` Screen: `02 · Imports` → `2A · Native Restore & Herd CSV` (`src/components/hub/HubImportsPanel.tsx:310-315`) says it inspects native `.JSON`, `.ZIP`, or raw `.SQLITE` backups, and the door `Replace Workspace (.SQLITE)` (`HubImportsPanel.tsx:443-446`) restores a raw SQLite file. A keeper is told the file type offered 1,800 px lower cannot be restored. Fix the sentence in 01 (name raw `.SQLITE` restore, or say CSV cannot be restored); no handler change.
2. **“Protect exported backups” promises more than the code does.** Screen: `01 · System Backup`, checkbox `Protect exported backups with a passphrase` (`HubBackupPanel.tsx:282`) with helper `Write down this passphrase — it is never stored in browser memory or backups. Leave unchecked for unencrypted exports.` (`:324`). The `Download Database` button (`:465-478`) calls `handleDownloadSqlite` (`src/components/hub/useHubBackupActions.ts:509-529`), which exports raw `.sqlite` bytes with no passphrase check, no encryption branch and no warning; the checkbox stays enabled and the button text does not change. Same for `Herd (.CSV)` (not a backup) and the verified pre-upgrade backup. Fix words so the passphrase clearly applies only to `.JSON` / `.ZIP` backups (and say raw `.SQLITE` is never encrypted). Encrypting SQLite is a behavior change and needs a person's decision (below).
3. **Passphrase memory words contradict each other.** Screen: `01 · System Backup`, encryption field placeholder `Enter export passphrase (min 8 chars — kept in memory only)` (`HubBackupPanel.tsx:302`) vs helper `it is never stored in browser memory or backups.` (`:324`). The value lives in React state in browser memory while the screen is open. Fix one wording, e.g. placeholder `kept in memory only for this screen` and helper `never written to a backup file`.
4. **Local Backups restore notice promises a safety copy unconditionally.** Screen: `01 · System Backup` → Local Backups, after pressing `Restore` on a backup row, the notice reads `Restoring replaces all records on this device with the backup. It does not merge. A Backup Copy of your current workspace is saved first in Local Backups.` (`src/components/UnifiedBackupVaultPanel.tsx:40-42`, shown at `:414` and `:517`). The handler `runDestructiveRestore` saves that safety copy only when `currentSnapshot && !wipedRecoveryDetected && hasWorkspaceDataToProtect(currentSnapshot)` (`src/hooks/workspaceStore/restoreOrchestrator.ts:122-127`). On an empty workspace it does not save one. The import preview already guards the same sentence with `hasWorkspaceDataToProtect(snapshot)` (`HubImportsPanel.tsx:781-782`); the local notice does not. Fix words to say “when there are records to save” (or hide the sentence when there are none). Restore confirm was cancelled, not run.
5. **Tidy adds a task when the screen opens, before the keeper agrees.** Screen: `01 · System Backup` → Tidy, card text `Tidy removes finished chores older than 12 months and task reminder entries that point … Nothing is removed until you agree.` (`src/components/hub/TidyPanel.tsx:134-136`). On mount the effect at `TidyPanel.tsx:68-78` saves a new `Tidy app data` task, and on both widths the top toast read `Task Tidy app data saved. Next due 2027-04-23.` with `Dismiss` (e.g. 44 × 44 at 390, 42 × 24 at 1280). The card never says opening the screen adds a chore; it only talks about removals, which is true. Fix the card or modal words to say a four-month reminder chore is added when this screen opens (whether the auto-add should happen is a person's decision below). The empty-plan dialog text `Nothing old to remove. Tidy sets the four-month reminder chore.` (`TidyPanel.tsx:162`) shows the word “sets” but only after pressing `Tidy`.
6. **Calendar modal says nothing is written, but its own buttons write.** Screen: `02 · Imports` → `Review a Calendar (.ICS) File` dialog. Intro: `Nothing is written to your records here: this is the review of what matched.` (`src/components/CalendarImportModal.tsx:669`) and footer `Creating pairings from these rows is the next step; this review writes nothing.` (`:1092`). The same dialog has `Create N pairing(s)` (`:1054-1064`, calls `onCreateBreedings` at `:542-547`) and `Clear outdated and overdue tasks` (`:759-786`, calls `onDeleteTasks`/`onDeleteTask` after its own confirm at `:766-786`). The hub intro `The review writes nothing on its own` is accurate; the dialog sentences are broader than the code. Fix them, e.g. “Nothing is written until you press Create or Clear.” No behavior change.
7. **Hub top strip reads “Last: No copy saved off this device yet”.** Screen: top of hub, Backup Status strip, small line under the status (`src/components/hub/HubHeader.tsx:205`): `Last: ${backupStatus.lastExportLabel}`, while `lastExportLabel` is already `No copy saved off this device yet` when no backup exists (`src/domain/backupStatus.ts:448-452`). Result visible on both widths: `Last: No copy saved off this device yet`. Fix only the template (for example, show `lastExportLabel` alone when there is no backup date). No behavior change.
8. **Minor: exporters intro says photos and archived records travel only “in the ZIP or SQLite backup”.** Screen: `03 · Exporters`, intro (`src/components/importExport/ExportersSection.tsx:120-123`): `A spreadsheet is not a backup: photos and archived records travel only in the ZIP or SQLite backup.` The section also contains `Export Rabbit Handover Pack (.ZIP)`, which is a `.ZIP` but not a backup; the sentence can be read as including it. Say “only in Complete Backup (.ZIP) or the raw SQLite backup”. No handler change.

### Needs a person's decision (not a chat copy fix)

1. **“Download Database” vs “Database Only (.JSON, Skip Photos)”.** Both buttons are in System Backup and sit next to each other at 1280 (`HubBackupPanel.tsx:416` and `:478`): one writes a `.JSON` backup without photos, the other writes a raw `.sqlite` file. The label `Download Database` does not say backup or `.SQLITE`, and the section's own sentence says only `.JSON`/`.ZIP` can be restored (finding 1). The label came from the recent terms wording pass; whether to rename it `Download Raw Database (.SQLITE)` (or similar) is Kim's wording call.
2. **Should raw `.SQLITE` download honour the passphrase?** Today it ignores it and downloads unencrypted (finding 2). Chat can fix the words; encrypting the SQLite export (or disabling the button while a passphrase is typed) is a behavior change and needs an owner decision.
3. **Should opening the hub write the `Tidy app data` task automatically?** The effect at `TidyPanel.tsx:68-78` is deliberate (“so the tidy is a chore, not a silent job”), but it writes to Tasks on arrival before any click and the first-time hub view pops the toast. Chat can fix the words; whether to keep auto-add or wait for a press is a behavior decision.
4. **Desktop pointer-fine controls under 44 px.** At 1280 the top nav links are 30 px tall, `Settings` 99 × 38, top `Dismiss` 42 × 24, local-backup `Restore`/`Download` 86/97 × 40, trash 40 × 40, selects 36–40, exporters 38–40, and `Shortcuts (?)` 82 × 24. This matches the existing `TAP-TARGETS-1` note that the 44 px floor is touch-only; no chat change recommended unless the owner wants desktop 44 px too.

### First-time keeper: which door does what

- **Old records come in through `02 · Imports`.** A whole backup goes through `Merge (.JSON / .ZIP)` (keeps current records, replaces a match only when the file copy is newer) or `Restore / Replace (.JSON / .ZIP)` / `Replace Workspace (.SQLITE)` (replaces everything on this device). 2B `Import from a file` takes the 15-column starter template and other programs' spreadsheets. 2A `Import Herd (.CSV)` takes this app's own 41-column CSV. The section headings `2A · Native Restore & Herd CSV` and `Merge adds new records and keeps what you already have; … Restore replaces all records on this device with the backup` (`HubImportsPanel.tsx:494-497`) make the difference clear; the weak spot is System Backup telling the keeper `.SQLITE` cannot be restored (finding 1).
- **A whole backup goes out through `01 · System Backup`.** `Complete Backup (.ZIP)` and `Timestamped Full Backup (.JSON)` are named plainly in the section intro; `Photos Folder Backup (1) (.ZIP)` is for photos; `Verified Pre-Upgrade Backup` is for before an update. `Database Only (.JSON, Skip Photos)` and `Herd (.CSV)` say what they leave out. The weak spot is `Download Database` (decision 1).
- **One animal goes out through `03 · Exporters (Non-Native Formats)` → `Animal Transfer File` card.** The card description says `one animal`, and the subject select sits directly above the button `Export Animal Transfer File (.JSON)`. It works: pressing it in the sample produced `my-workspace-nzr-104-transfer-2026-12-23.json` and the status `Prepared the animal transfer file (my-workspace-nzr-104-transfer-2026-12-23.json) for Cinnamon Hollow Ember.` It is far down the page (near the bottom of section 03 at both widths) and the button label itself does not say “one animal”; a first-time keeper scanning buttons can miss it, but the card text and subject picker explain it.

### What a keeper sees while a file is read, and on failure

- **While reading:** picking a JSON backup (real or broken) at Merge, Restore/Replace or Replace SQLite shows the busy line `Inspecting backup contents before writing to database...`; at 20× CPU throttle this was captured in the DOM before the preview/failure replaced it. The 390 `390-inspecting-backup.webp` file shows the preview region (the status line was already gone by the capture), so the reading words above come from the DOM text, not the image.
- **Good file at Merge:** the `Backup check` card appears before anything is written, with the file name, `JSON`, workspace/target labels, `Confirm & Merge Into App Data` and `Cancel`, counts (`Animals 293 (11 active / 282 archived)`, `Photos 1 · 313 B`, `Breedings / Tasks 3 / 8`, `Shows 2`, `Record checks Duplicate tattoos: 0 / Parent sex mismatch: 0 / Health issues: 0`, `Species in this backup file Rabbit: 293 animals, 1 photo (313 B)`) and `What adding will change Will add 0 new animals & 0 new photos, while matching 293 existing animals and 1 photo: …`. Cancel closed it without writing.
- **Broken JSON at Merge and at Restore/Replace:** picking `broken-look.json` (half a backup) produced the error alert `"broken-look.json" is only half a backup: it starts like one and stops partway. Nothing in your records was changed. Try that file again, or pick another backup.` at both 390 and 1280, with no preview/confirm shown.
- **Backup export feedback:** `Timestamped Full Backup (.JSON)` saved a real file and showed `Saved pedigree-full-backup-…json to your browser's Downloads folder (293 animals, 1 embedded photo).`; `Herd (.CSV)` showed `Saved pedigree-export-2026-12-23.csv to your browser's Downloads folder — 293 animal row(s) as a spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON or .ZIP backup for that.`; `Export Rabbit Herd (.CSV)` showed `Exported 293 Rabbit animal record(s) to pedigree-rabbit-export-2026-12-23.csv with resolved parent names & tattoos.`
- **Starter template feedback:** `Download Starter CSV Template` saved a 626-byte `free-pedigree-starter-template.csv` and showed `Downloaded free-pedigree-starter-template.csv with all 15 columns and 3 example animals. Your browser saved it in your Downloads folder. The example animals are real records; delete them before you import. Fill it out in Excel or Google Sheets, then upload it from this screen.`

### Controls at 390 × 844, in screen order

“Fits at 390” means the control lies inside the 390 px width with no clip and no overlap; `wraps` means its label takes two lines. Total 60 controls (including app chrome and the transient save toast).

| # | Exact visible word / name | Size (px) | Fits at 390 |
| --- | --- | --- | --- |
| 1 | Skip to main content | 44 × 44 | offscreen (−1, −1), focus only |
| 2 | The Free Pedigree Project (brand link) | 140.5 × 44 | yes |
| 3 | Settings | 91 × 44 | yes |
| 4 | Dismiss (save notice toast, transient on arrival) | 44 × 44 | yes |
| 5 | Back to Settings | 162 × 44 | yes |
| 6 | All Sections (tab; subtext Full unified view) | 158 × 50.5 | yes |
| 7 | 01 · System Backup (tab; subtext Files & local backups) | 158 × 50.5 | yes |
| 8 | 02 · Imports (tab; subtext Native first) | 158 × 50.5 | yes |
| 9 | 03 · Exporters (tab; subtext Open formats) | 158 × 50.5 | yes |
| 10 | Remove sample data | 156 × 44 | yes |
| 11 | Dismiss (sample-data nudge) | 58 × 44 | yes |
| 12 | checkbox Protect exported backups with a passphrase | 13 × 13 (label 294 × 48) | yes |
| 13 | checkbox Leave sample animals and sample data out of backups | 13 × 13 (label 324 × 80) | yes |
| 14 | Complete Backup (.ZIP) | 324 × 44 | yes |
| 15 | Timestamped Full Backup (.JSON) | 324 × 44 | yes |
| 16 | Database Only (.JSON, Skip Photos) | 324 × 44 | yes |
| 17 | Herd (.CSV) | 324 × 44 | yes |
| 18 | Photos Folder Backup (1) (.ZIP) | 324 × 44 | yes |
| 19 | Download Database | 324 × 44 | yes |
| 20 | Verified Pre-Upgrade Backup | 324 × 44 | yes |
| 21 | Tidy | 54 × 44 | yes |
| 22 | Offloaded animals (0) | 172 × 44 | yes |
| 23 | Connect Backup Folder | 168 × 44 | yes |
| 24 | Optional Backup Copy note (text field) | 324 × 44 | yes |
| 25 | Save Local Backup Now | 324 × 44 | yes |
| 26 | Download (local backup row, file `monthly-2026-12-…vault.zip`) | 97 × 44 | yes |
| 27 | Restore (local backup row) | 86 × 44 | yes |
| 28 | Delete backup icon (aria name `Delete backup monthly-…vault.zip`) | 44 × 44 | yes |
| 29 | Restore (Backup Copy (Fallback) row 1) | 86 × 44 | yes |
| 30 | Delete IndexedDB Backup Copy icon (row 1) | 44 × 44 | yes |
| 31 | Restore (Backup Copy (Fallback) row 2) | 86 × 44 | yes |
| 32 | Delete IndexedDB Backup Copy icon (row 2) | 44 × 44 | yes |
| 33 | Merge (.JSON / .ZIP) | 324 × 44 | yes |
| 34 | Restore / Replace (.JSON / .ZIP) | 324 × 44 | yes |
| 35 | Replace Workspace (.SQLITE) | 324 × 44 | yes |
| 36 | Import Herd (.CSV) | 324 × 44 | yes |
| 37 | Spreadsheet or backup file (select) | 316 × 44 | yes |
| 38 | Rabbit (default species field) | 264 × 44 | yes |
| 39 | Open species list | 44 × 44 | yes |
| 40 | All dates (no limit) (date window select) | 290 × 44 | yes |
| 41 | Choose files to import | 180 × 44 | yes |
| 42 | Download Starter CSV Template | 236 × 44 | yes |
| 43 | Review a Calendar (.ICS) File | 213 × 44 | yes |
| 44 | All Livestock Species (293) (export species scope select) | 294 × 44 | yes |
| 45 | 3 Generations (Standard 1-Page) (pedigree depth select) | 294 × 44 | yes |
| 46 | Export Rabbit Herd (.CSV) | 290 × 44 | yes |
| 47 | Export Rabbit Litter Records Spreadsheet (.CSV) | 290 × 50 | yes, wraps |
| 48 | Export Rabbit Task List Spreadsheet (.CSV) | 290 × 50 | yes, wraps |
| 49 | Export Rabbit Handover Pack (.ZIP) | 290 × 44 | yes |
| 50 | Subject animal select (Cinnamon Hollow Ember · Copper Creek Blaze · Rabbit) | 290 × 44 | yes |
| 51 | Export Formal Pedigree (.HTM) | 290 × 44 | yes |
| 52 | Export Rabbit Tasks & Breeding Calendar (.ICS) | 290 × 50 | yes, wraps |
| 53 | Subject animal select (Cinnamon Hollow Ember · Rabbit) | 290 × 44 | yes |
| 54 | Export Animal Transfer File (.JSON) | 290 × 44 | yes |
| 55 | Export Rabbit Breed Registry & Show Worksheets (.CSV) | 290 × 50 | yes, wraps |
| 56 | All Species (bottom nav) | 78 × 55 | yes |
| 57 | Dashboard (bottom nav) | 78 × 55 | yes |
| 58 | Herd (bottom nav) | 78 × 55 | yes |
| 59 | Breeding Record (bottom nav) | 78 × 55 | yes |
| 60 | Pedigree (bottom nav) | 78 × 55 | yes |

Dialogs opened from the hub at 390 (not counted in the 60): Tidy dialog `Tidy now` 79 × 44, `Cancel` 70 × 44; Offloaded animals modal close 44 × 44, checkbox 13 × 13; Local backup Restore confirm `Confirm Restore` 111 × 44, `Cancel` 60 × 44; Delete confirm `Yes, delete` 80 × 44, `Keep` 50 × 44; encryption field show/hide 44 × 44; species list has 12 options and a 44 × 44 trigger; Calendar dialog `Close` 59 × 44, `Clear outdated and overdue tasks` 220 × 44, `Choose calendar file` 140 × 44 (at the bottom of the scrollable dialog, below the first 844 px). All dialog buttons measured at least 44 px high at 390.

### Controls at 1280 × 900, in screen order

Total 64 controls. All fit; no horizontal scroll.

| # | Exact visible word / name | Size (px) |
| --- | --- | --- |
| 1 | Skip to main content | 1 × 1 (offscreen) |
| 2 | The Free Pedigree Project (brand link) | 163.3 × 44 |
| 3 | All Species (top nav link) | 71 × 30 |
| 4 | Dashboard (top nav link) | 73 × 30 |
| 5 | Herd (top nav link) | 33 × 30 |
| 6 | Bench (top nav link) | 43 × 30 |
| 7 | Breeding Record (top nav link) | 113 × 30 |
| 8 | Pedigree (top nav link) | 62 × 30 |
| 9 | Memo (top nav link) | 43 × 30 |
| 10 | Keyboard shortcuts help (icon) | 44 × 44 |
| 11 | Settings | 99 × 38 |
| 12 | Dismiss (save notice toast) | 42 × 24 |
| 13 | Back to Settings | 162 × 44 |
| 14 | All Sections | 230 × 50.5 |
| 15 | 01 · System Backup | 230 × 50.5 |
| 16 | 02 · Imports | 230 × 50.5 |
| 17 | 03 · Exporters | 230 × 50.5 |
| 18 | Remove sample data | 156 × 36 |
| 19 | Dismiss (sample-data nudge) | 58 × 36 |
| 20 | checkbox Protect exported backups with a passphrase | 13 × 13 |
| 21 | checkbox Leave sample animals out of backups | 13 × 13 |
| 22 | Complete Backup (.ZIP) | 387.3 × 44 |
| 23 | Timestamped Full Backup (.JSON) | 387.3 × 44 |
| 24 | Database Only (.JSON, Skip Photos) | 387.3 × 44 |
| 25 | Herd (.CSV) | 387.3 × 44 |
| 26 | Photos Folder Backup (1) (.ZIP) | 387.3 × 44 |
| 27 | Download Database | 387.3 × 44 |
| 28 | Verified Pre-Upgrade Backup | 387.3 × 44 |
| 29 | Tidy | 54 × 44 |
| 30 | Offloaded animals (0) | 172 × 40 |
| 31 | Connect Backup Folder | 168 × 36 |
| 32 | Optional Backup Copy note | 985 × 42 |
| 33 | Save Local Backup Now | 189 × 42 |
| 34 | Download (local backup row) | 97 × 40 |
| 35 | Restore (local backup row) | 86 × 40 |
| 36 | Delete backup icon | 40 × 40 |
| 37 | Restore (fallback row 1) | 86 × 40 |
| 38 | Delete IndexedDB Backup Copy icon | 40 × 40 |
| 39 | Restore (fallback row 2) | 86 × 40 |
| 40 | Delete IndexedDB Backup Copy icon | 40 × 40 |
| 41 | Merge (.JSON / .ZIP) | 586 × 44 |
| 42 | Restore / Replace (.JSON / .ZIP) | 586 × 44 |
| 43 | Replace Workspace (.SQLITE) | 586 × 44 |
| 44 | Import Herd (.CSV) | 586 × 64.5 |
| 45 | Spreadsheet or backup file (select) | 585 × 40 |
| 46 | Rabbit (default species field) | 533 × 44 |
| 47 | Open species list | 44 × 44 |
| 48 | All dates (no limit) (date window select) | 1156 × 36 |
| 49 | Choose files to import | 180 × 42 |
| 50 | Download Starter CSV Template | 236 × 42 |
| 51 | Review a Calendar (.ICS) File | 213 × 44 |
| 52 | All Livestock Species (293) (select) | 376 × 40 |
| 53 | 3 Generations (Standard 1-Page) (select) | 376 × 40 |
| 54 | Export Rabbit Herd (.CSV) | 549 × 40 |
| 55 | Export Rabbit Litter Records Spreadsheet (.CSV) | 549 × 40 |
| 56 | Export Rabbit Task List Spreadsheet (.CSV) | 549 × 40 |
| 57 | Export Rabbit Handover Pack (.ZIP) | 549 × 40 |
| 58 | Subject animal select | 549 × 38 |
| 59 | Export Formal Pedigree (.HTM) | 549 × 40 |
| 60 | Export Rabbit Tasks & Breeding Calendar (.ICS) | 549 × 40 |
| 61 | Subject animal select | 549 × 38 |
| 62 | Export Animal Transfer File (.JSON) | 549 × 40 |
| 63 | Export Rabbit Breed Registry & Show Worksheets (.CSV) | 549 × 40 |
| 64 | Shortcuts (?) (fixed bottom-right) | 82 × 24 |

### Tap targets, clip, overlap, contrast

- **Under about 44 px at 390:** none of the 60 controls is under 44 px in its tappable box except the two form checkboxes, 13 × 13 px, inside labels 294 × 48 and 324 × 80; dialog buttons are all at least 44 px high. The Offloaded animals modal checkbox is 13 × 13 inside its label row. At 1280 (pointer-fine, no touch) many controls are 24–42 px tall (see table); `Shortcuts (?)` is 82 × 24; this is the known pointer-fine behaviour noted by `TAP-TARGETS-1`.
- **Clipped or overlapped:** none found on the hub at either width. Buttons that reach 50 px at 390 wrap to two lines cleanly (`Litter Records`, `Task List`, `Tasks & Breeding Calendar`, `Breed Registry`). No mid-word break, no off-screen control except the skip link. The only off-screen positioning seen was the closed native file chooser. The Calendar dialog at 390 continues below the first screen (its action button must be reached by scrolling) and the fixed bottom nav bar sits over the bottom edge of the dimmed page behind the dialog.
- **Contrast:** 0 visible text or control failed 4.5:1 in the rendered dark theme at either width. Lowest text ratio measured 4.54 for the 10 px bold terracotta `Not needed for most keepers` on its tint; next 5.98; muted paragraph text 6.3; button labels minimum 7.42; placeholders 5.08 (`rgb(132,136,127)` on `rgb(15,22,17)`). No grey-on-grey visible. No disabled backup control was present in this sample state (SQLite available, one photo), so disabled opacity styles were not measured.

### Promises in words checked against code

| Action (visible words) | What the words promise | Code checked | Verdict |
| --- | --- | --- | --- |
| `Merge (.JSON / .ZIP)` + `Confirm & Merge Into App Data` | Adds new records, keeps current; a matching record replaced only when the file copy is newer; preview first | `mergeByIdAndTimestamp` uses strict `(inc.updatedAt \|\| '') > (existing.updatedAt \|\| '')` (`src/domain/syncAndExports.ts:48-75`); preview showed 0 new / 0 photos / 293 matched and Cancel wrote nothing | matches |
| `Restore / Replace (.JSON / .ZIP)` | Replaces all records on this device; does not merge; safety Backup Copy saved first when there is data; preview first | `backupImportController.ts:144-146` + `hasWorkspaceDataToProtect`; preview sentence is conditional (`HubImportsPanel.tsx:781-782`); not confirmed | matches in preview; preview not run on empty workspace |
| `Replace Workspace (.SQLITE)` | `This replaces everything on this device. It cannot merge two herds.` | SQLite import replaces workspace, saves safety copy when `hasWorkspaceDataToProtect` (`useBackupFileTransfers.ts:160-165`); broken/other file error path shared with Restore | matches; section 01 sentence contradicts (finding 1) |
| `Import Herd (.CSV)` (2A) | Takes only this app's 41-column Herd CSV; 15-column and other spreadsheets go to 2B | 2A handler refuses non-41-column files with the 2B sentence (pinned by `STARTER-TEMPLATE-2A-1` walk) | matches |
| `Complete Backup (.ZIP)` | Whole workspace backup including photos and archived records; includes species memos | ZIP export path includes records, photos, cold store, memos; not downloaded in this walk | matches by code; not clicked |
| `Timestamped Full Backup (.JSON)` | Full backup with photos and archived records | Clicked; saved JSON; feedback `293 animals, 1 embedded photo`; backup status records export | matches |
| `Database Only (.JSON, Skip Photos)` | JSON backup without photo data | `skipPhotos` path strips photo data; label and section note say so | matches; label clarity noted (decision 1) |
| `Herd (.CSV)` | Roster CSV, not a backup, cannot restore | Clicked; feedback says `A CSV opens in any spreadsheet app but cannot restore the workspace` | matches |
| `Photos Folder Backup (1) (.ZIP)` | ZIP of photos for a folder; disabled when no photos | Disabled when `totalArchivePhotos === 0`; includes cold-store photos; not clicked | matches; not clicked |
| `Download Database` | Section says download raw `.SQLITE`; placed under the “Protect exported backups with a passphrase” checkbox | `handleDownloadSqlite` (`useHubBackupActions.ts:509-529`) exports raw SQLite, records export, no passphrase branch/error; checkbox ignored | **overpromises encryption (finding 2)**; opacity of label noted (decision 1) |
| `Verified Pre-Upgrade Backup` | Writes a verified pre-upgrade backup before updating | Handler creates verified backup download + mirror and reports feedback; not clicked | code matches; not clicked |
| `Tidy` | Removes stale completed chores and reminder ids, keeps animals/breedings/logs/photos/open chores/recent chores/backups; “Nothing is removed until you agree” | `src/domain/workspaceTidy.ts:74-112` removes only old completed tasks and stale `ignoredTaskIds`; removal waits for `Tidy now`; **but** opening the screen already saved the `Tidy app data` task (`TidyPanel.tsx:68-78`) | removal promise matches; addition is silent in the words (finding 5) |
| `Offloaded animals (0)` | Keeps offloaded animals in this browser; lets the keeper restore or delete them | Modal lists offloaded animals; sample had none; checkbox toggles setting | matches; not destructive |
| `Connect Backup Folder` | Connects a backup folder and copies old backups there before removal | Opens directory picker; not clicked (OS folder picker); code path only | not exercised |
| `Save Local Backup Now` | Saves a manual Backup Copy with the optional note | Local backups list showed the new `monthly-…vault.zip` after auto-backed-up restore sample; save path writes vault file; not clicked to add another | code matches; not clicked |
| Local `Restore` → `Confirm Restore` | Replaces all records with the backup; does not merge; a Backup Copy of current workspace is saved first | `runDestructiveRestore` saves safety copy only when `hasWorkspaceDataToProtect` (`restoreOrchestrator.ts:122-127`); confirm cancelled | **overpromises on empty workspace (finding 4)** |
| Local Delete → `Yes, delete` | `Delete the Backup Copy “…”? Your live workspace stays. This cannot be undone.` | `ConfirmDeletePrompt`; delete path; cancelled | matches; cancelled |
| `Import from a file` (2B) + `Choose files to import` | Review before merge; starter template and other programs' files | External import stage/preview; template download notice read; import not run in this walk | matches from prior template walk + code |
| `Download Starter CSV Template` | Downloads 15-column, 3-example-animal CSV; examples are real records, delete before import | Clicked; 626 B file; notice matches | matches |
| `Review a Calendar (.ICS) File` | Hub intro: `The review writes nothing on its own.` Dialog: `Nothing is written to your records here` | Dialog's `Create N pairings` calls `onCreateBreedings`; `Clear outdated and overdue tasks` calls `onDeleteTasks` after confirm (`CalendarImportModal.tsx:542-547`, `:759-786`) | hub sentence matches; **dialog sentence overbroad (finding 6)** |
| `Export Rabbit Herd (.CSV)` | Exports herd CSV | Clicked; 293 rows exported; feedback matches | matches |
| `Export Animal Transfer File (.JSON)` | One animal transfer file for the chosen subject | Clicked; file `my-workspace-nzr-104-transfer-2026-12-23.json` prepared for Cinnamon Hollow Ember; single-animal handler throws if no subject (`useHubImportActions.ts:310-380`) | matches |

### Screenshots

All 32 WebP files are in `docs/agent/state/import-hub-look-2026-12-23/` beside this page (converted from PNG at WebP quality 80; old PNGs deleted).

- 390: `390-hub-full.webp`, `390-hub-top.webp`, `390-section-backup.webp`, `390-section-imports.webp`, `390-section-exporters.webp`, `390-tidy-open.webp`, `390-offloaded-modal.webp`, `390-calendar-modal.webp`, `390-local-backup-restore-confirm.webp`, `390-local-backup-delete-confirm.webp`, `390-encrypt-open.webp`, `390-species-list-open.webp`, `390-merge-broken-failure.webp`, `390-inspecting-backup.webp`, `390-merge-preview.webp`, `390-starter-template-notice.webp`
- 1280: `1280-hub-full.webp`, `1280-hub-top.webp`, `1280-section-backup.webp`, `1280-section-imports.webp`, `1280-section-exporters.webp`, `1280-tidy-open.webp`, `1280-offloaded-modal.webp`, `1280-calendar-modal.webp`, `1280-local-backup-restore-confirm.webp`, `1280-local-backup-delete-confirm.webp`, `1280-encrypt-open.webp`, `1280-species-list-open.webp`, `1280-merge-broken-failure.webp`, `1280-inspecting-backup.webp`, `1280-merge-preview.webp`, `1280-starter-template-notice.webp`

![Hub at 390 full page](./import-hub-look-2026-12-23/390-hub-full.webp)
![Hub at 1280 full page](./import-hub-look-2026-12-23/1280-hub-full.webp)
![Broken backup failure at 390](./import-hub-look-2026-12-23/390-merge-broken-failure.webp)
![Backup preview at 390](./import-hub-look-2026-12-23/390-merge-preview.webp)
![Local backup restore notice at 390](./import-hub-look-2026-12-23/390-local-backup-restore-confirm.webp)

## PART 2 — FOR AI / DEVELOPERS

- **Scope:** hub route `importExport` only; no source, test, gate, cap, ceiling, deploy file, keeper-facing word, prompt, `AGENTS.md` or `AskKim/Pedigree` change. No restore, merge, delete, Tidy, or Replace was confirmed. Safe file-chooser opens were cancelled; one broken JSON was picked at Merge and at Restore/Replace; one real JSON backup was downloaded and picked at Merge (preview then Cancel). Save Local Backup, Delete, Tidy now, Confirm Restore, Confirm & Replace/Merge were not pressed.
- **Message strings:** failure sentences live in `src/components/hub/backupSentences.ts`; broken-file text observed: `"broken-look.json" is only half a backup: it starts like one and stops partway. Nothing in your records was changed. Try that file again, or pick another backup.`
- **Line references for findings:** `HubBackupPanel.tsx:201-202` (SQLite contradiction), `:282`/`:324`/`:465-478` vs `useHubBackupActions.ts:509-529` (encryption vs SQLite), `:302` vs `:324` (memory wording), `UnifiedBackupVaultPanel.tsx:40-42`/`:414`/`:517` vs `restoreOrchestrator.ts:122-127` (unconditional safety copy), `TidyPanel.tsx:68-78`/`:134-136` vs observed toast `Task Tidy app data saved. Next due 2027-04-23.`, `CalendarImportModal.tsx:669`/`:1092` vs `:542-547`/`:759-786`, `HubHeader.tsx:205` + `backupStatus.ts:448-452`, `ExportersSection.tsx:120-123`.
- **Checks:** `npm run verify:gates` — result recorded on the landing commit by the wire entry; `npm run verify:landing-tree` — PASS on the landing commit; `npm run build` — PASS before the walk (precache 125 entries / 4647.02 KiB, no ceiling changed). No unit test was added or changed.
- **Landing:** docs-only landing through the Merge Train; commit/merge and index rows recorded in `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`, and the 2026-12-23 `chats` wire entry.
