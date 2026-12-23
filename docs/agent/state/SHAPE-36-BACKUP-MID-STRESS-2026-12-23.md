SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — backup taken in the middle of a stress run (SHAPE-36-BACKUP-MID-STRESS-2026-12-23), 2026-12-23

**Last-Edited Timestamp:** 2026-12-23

**Job:** idle shape 36 look job from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "a backup taken in the middle of a stress run. Done when the file is whole and imports back with the same counts." Docs only: no app source, copy, test, gate, cap, ceiling, prompt, `AGENTS.md`, work-order, staging or `AskKim/Pedigree` change.

**Base:** `AskKim/A3-5` `origin/main` `c8cf8ef13732b78f8d0c037521d1b5bf6b1f0ea0`; this chat's branch `freebuff/4edddb07aeeae51af6b9f1af`.

**Build stamp (walk):** keeper build from `npm run build` (exit 0) on the merged tree, served from built `dist/` at base `/`: entry `assets/index-BW6uZR4v.js`, 378,656 B; `appVersion` `0.1.0-alpha.4`; `dist/build.json` `builtAt` `2026-12-23T12:22:03.606Z`, `commit` `c8cf8ef1`, `dev` false; PWA precache 126 entries / 4,653.62 KiB.

**Browser and server:** Playwright headless Chromium 1255, 1360 × 950, fresh persistent profiles; loopback static server `127.0.0.1:4391` serving `dist/` at base `/`. Header engine line: `Engine: Local SQLite (WASM + IndexedDB)`. Not a phone, installed PWA, Firefox or Safari.

**Result:** **MET** — the `.vault.zip` written by `Save a backup` while the stress run was moving is whole (`unzip -t` OK, `zipfile.testzip()` `None`, sole entry `vault-backup.json` readable JSON), and the same file restored into a clean profile with identical counts and identical records for every table. No defect found, no app code changed.

**Merge timing:** the walk ran before the landing merge; `origin/main` `c8cf8ef13` was the walked merge base.

## PART 1 — FOR HUMANS

### Result in one line

`Save a backup` was pressed on the Herd banner at `2026-12-23T12:37:47.056Z` while the stress loop was inside iteration 2 and the queued CSV import was still in flight. It reported `Saved Backup Copy (17 animals, 15 photos · 449.0 KB).`; the 459,751-byte zip opened, its sole entry `vault-backup.json` read cleanly, and restoring the same file in a clean profile gave **17 animals (17 active, 0 archived), 15 photos, 26 parent links (13 Sire + 13 Dam, 2 unique parents), 1 species, 1 task** — every count identical on both sides.

### Setup and stress run (real keeper controls)

1. Fresh profile `Shape 36 Stress Farm`: Getting Started, workspace name `Shape 36 Stress Farm`, Rabbit only, `getting-started-mode=empty`, `Finish setup`. Starting Hub header: `All Records 0 animals · 0 breedings`, `1 species · 1 task` (the app's own `Tidy app data` task).
2. **Baseline herd big enough to matter:** 14 animals, 12 photos, 24 parent links — `Baseline Buck 01` (`BUCK-01`, Male) and `Baseline Doe 01` (`DOE-01`, Female), then `Baseline Kit 01`–`12` (`KIT-01`–`12`, each with one 480 × 360 PNG photo and both parents selected). The Add Rabbit dialog exposed the parent fields as native selects; each kit was saved with `Sire (Buck) = Baseline Buck 01` and `Dam (Doe) = Baseline Doe 01`.
3. **Queued import staged in Tab C (`/import-export/` → `02 · Imports`):** exported the app's 41-column `Herd (.CSV)` from `01 · System Backup` (`shape-36-stress-farm-export-2026-12-23.csv`, 3,406 B), built a one-row 41-column import CSV for `Import Runner` (`IMP-001`, Female, Sire `Baseline Buck 01`, Dam `Baseline Doe 01`), loaded it through `Import Herd (.CSV)`; the review showed `Merge 1 Animal Into This App` and wrote nothing until pressed.
4. **Stress loop in Tab A (`/herd/`), kept moving:** each iteration added a new rabbit with photo (`Stress Run 01`, `Stress Run 02`, …; `SR-01`, `SR-02`, …; alternating Doe/Buck) and then edited a baseline kit through `Open <name>` → `Edit` → rename `Baseline Kit NN` to `Baseline Kit NN RunM`, adding a second photo through the edit dialog on odd iterations, then `Save Rabbit` → `Back`. No app state injected; clicks, typing, selects and file inputs only.
5. **Import queued during the run:** after 2 adds + 1 edit, Tab C pressed `Merge 1 Animal Into This App` at `2026-12-23T12:37:46.863Z`; the import button showed `Merging Into Local SQLite...` and the import finished 256 ms after its click (`12:37:47.119Z`).
6. **Backup pressed while the run was moving:** Tab B (`/herd/`) pressed the visible `Save a backup` button (App.tsx Herd banner, note `Banner 1-click save`) at `2026-12-23T12:37:47.056Z`, **251 ms after the import click** and while Tab A was mid-edit on iteration 2 (`Baseline Kit 02 -> Baseline Kit 02 Run2`; 2 adds + 1 edit + 3 photos already done). The button showed `Saving...`; the app reported at `12:37:47.392Z` (336 ms after click): **`Saved Backup Copy (17 animals, 15 photos · 449.0 KB).`**
7. **Run did not stop at the backup:** the loop continued on Tab A while the backup wrote/reported and for 2.5 s after; it reached iteration 4 (`adds 4, edits 4, photosAdded 6`) before being stopped. Final original workspace from the run's own actions: 19 animals (14 baseline + 4 added + 1 queued import) and 18 photos (12 baseline + 6 added). The mid-stress backup captured the earlier cut: **17 animals, 15 photos**.

### Backup file and wholeness checks

| Item | Value |
| --- | --- |
| OPFS file | `/backups/manual-vault-202612231237469-5074bc.vault.zip` |
| Size | **459,751 B** (`449.0 KB` as shown) |
| File SHA-256 | `da9d0671992842c1c368c9dc4f2fcdf10cafcd2a1518e5baff42808fc2c50399` |
| `unzip -t` | `testing: vault-backup.json OK`; `No errors detected in compressed data` (exit 0) |
| Entries | **1** — `vault-backup.json`, uncompressed 628,038 B, compressed 459,619 B; no 0-byte entries |
| Python `zipfile` | opens; `testzip()` returns `None`; entry decodes UTF-8 and parses as JSON |
| Envelope | `format pedigree-vault-backup`, `vaultKind manual`, `_schemaVersion 6`, `createdByAppVersion pedigree-v6`, `createdAtIso 2026-12-23T12:37:46.961Z`, `note "Banner 1-click save"`, checksum `bd30ea71dc60707daab8797f723f055dfa9bcb7a22dac54a86d283c79c9f58ef` |
| App's own checksum/row check | restore path uses `verifyRowCounts: true` and `verifyChecksum: true` (`src/hooks/workspaceStore/useOpfsVaultActions.ts:189-193`) and completed successfully |

### Clean-profile restore of the same file

A fresh persistent profile `Shape 36 Clean Restore` was onboarded Rabbit/empty. The file picker in `Restore / Replace (.JSON / .ZIP)` refuses local vault backups with: `"manual-vault-202612231237469-5074bc.vault.zip" is a local backup. Restore it from Local Backups in Import/Export, not from this file picker. Nothing in your records was changed.` So the exact same `.vault.zip` bytes were placed in that clean profile's OPFS `/backups/<same name>` and restored through the app's Local Backups UI: `/import-export/` → `01 · System Backup` → `Local Backups (2)` → `Restore Manual Backup Copy ...` → `Confirm Restore`. The app reported:

**`Restored 17 animals (17 active, 0 archived) & 15 photos from local backup.`**

After restore, Herd showed `Active (17)`, `Archived (0)`; clicking `Save a backup` in the clean profile reported **`Saved Backup Copy (17 animals, 15 photos · 449.0 KB).`** (same animals/photos/size string; the clean profile's own backup file is 459,786 B because envelope timestamps/note differ). Its snapshot is the clean-side truth used below.

### Counts on both sides

| Count | Original backup snapshot (mid-stress) | Clean profile after restoring same file | Difference |
| --- | --- | --- | --- |
| Animals (all / active / archived) | **17** / 17 / 0 | **17** / 17 / 0 | none |
| Names | `Baseline Buck 01`, `Baseline Doe 01`, `Baseline Kit 01 Run1`, `Baseline Kit 02 Run2`, `Baseline Kit 03`…`12`, `Import Runner`, `Stress Run 01`, `Stress Run 02` | same 17 names, same IDs and same order | none |
| Ancestors / parent links | **26** (13 Sire + 13 Dam; 2 unique parents) | **26** (13 Sire + 13 Dam; 2 unique parents) | none |
| Photos (`animalPhotos`) | **15** (327,591 stored bytes) | **15** (327,591 stored bytes; identical IDs and fields) | none |
| Species (`speciesProfiles`) | **1** (Rabbit) | **1** (Rabbit) | none |
| Tasks | **1** (`Tidy app data`) | **1** (`Tidy app data`) | none |
| Breedings | 0 | 0 | none |
| Care logs | 0 | 0 | none |
| Shows | 0 | 0 | none |
| Cages | 0 | 0 | none |
| Feed lots / Feed logs | 0 / 0 | 0 / 0 | none |
| Ledger | 0 | 0 | none |
| Processing logs | 0 | 0 | none |
| 4-H / FFA books | 0 | 0 | none |
| Client contacts / Waitlist / Reservations | 0 / 0 / 0 | 0 / 0 / 0 | none |
| Wool harvests / Mileage / Journal | 0 / 0 / 0 | 0 / 0 / 0 | none |
| Judge clubs / Assignments / Expenses | 0 / 0 / 0 | 0 / 0 / 0 | none |

Every record table has the same length and the same set of IDs and fields (animals, photos, tasks, species: ID sets/order and all record fields equal). The only snapshot difference is profile metadata in `settings.lastRestoreMeta` (`restoredAtIso 2026-12-23T12:37:54.592Z` in the restored profile) and the clean profile's later backup envelope timestamps/note; no record moved, disappeared or doubled.

### Defects and source anchors

**No defect.** The app called the backup saved and the zip tool opened it; both `unzip -t` and Python `zipfile.testzip()` found no bad entry, and every entry inside was readable. Since counts did not differ, there are no missing/doubled records to name; the backup writer path for reference is:

- Button + action: `src/components/HomeSpeciesScreen.tsx:150-169` and Herd banner button `src/App.tsx:1276-1292` → `saveManualOpfsVaultBackup` in `src/hooks/workspaceStore/useOpfsVaultActions.ts:312-316`.
- Backup read/hydration/write: `src/hooks/workspaceStore/useOpfsVaultActions.ts:112-163` (`saveManualOpfsVaultBackupAction`, `beginDatabaseWrite()` at line 118, snapshot hydration at line 121, `saveOpfsVaultBackup` call at lines 127-130, success toast at lines 150-156).
- Zip build/write: `src/storage/opfsNamespaceAndCanary.ts:508-596` (`saveOpfsVaultBackup`), compressed branch `src/storage/opfsNamespaceAndCanary.ts:551-555` calls `serializeCompressedVaultBackupZip` then `writeFileToOpfsDir` at line 553; zip serializer `src/domain/backupVault.ts:372-388`.

**Earlier page note:** the folder `docs/agent/state/SHAPE-36-BACKUP-MID-STRESS-2026-12-23/` keeps screenshots from an earlier `Complete Backup (.ZIP)` walk on base `9e4082854`; this page records this chat's `Save a backup` `.vault.zip` walk on base `c8cf8ef13`.

## PART 2 — FOR AI / DEVELOPERS

- **Walk method:** fresh persistent Chromium profiles, keeper build `dist/` served by a Node loopback static server on `127.0.0.1:4391` at `/`. One context for original profile (`Shape 36 Stress Farm`), pages: Tab A `/herd/` writer, Tab B `/herd/` backup button, Tab C `/import-export/` import. Onboarding selectors: `.gs-name-input` fill, `Continue`, `Continue`, `input[name="getting-started-mode"][value="empty"]`, `Finish setup`. Add: click `Add Rabbit`, fill `input[id$="-name"]` and `input[id$="-tattoo"]`, click sex button `Buck`/`Doe`, select native `[id$="-sire"]` / `[id$="-dam"]` options containing the parent name, `setInputFiles` on dialog `input[type="file"][accept="image/*"]`, wait for `Staged 1 photo`, click `Save Rabbit`, wait dialog detached. Edit: click `Open <name>`, click `Edit` (desktop label; mobile uses `Edit Details`), change `input[id$="-name"]`, optionally attach a photo, `Save Rabbit`, click `Back`, wait `Open <new name>`.
- **PNG fixtures:** 30 distinct 480 × 360 RGB PNGs generated in script (about 500 KB each; app resized to WebP and stored about 16–24 KB each). Baseline used photos 01–12; stress iterations used others; 15 photos stored in the backup, 327,591 B decoded/stored sum.
- **Import:** `Herd (.CSV)` export captured with `page.waitForEvent('download')`; 41 headers; one-row import CSV built from the first exported row with Species `Rabbit`, Tattoo_ID `IMP-001`, Name `Import Runner`, Sex `Female`, Status `Active`, Archived `No`, Sire/Dam names and tattoos `Baseline Buck 01`/`BUCK-01`, `Baseline Doe 01`/`DOE-01`; loaded through hidden `input[type="file"][accept=".csv,text/csv"]`; merge button `Merge 1 Animal Into This App`. Import toast/feedback in Tab C: `Import worked: 1 animal added from Herd (.CSV).`; Hub showed `17 animals · 0 breedings`, `15 photos · 319.9 KB`. It was clicked 251 ms before the backup button and finished 63 ms after the backup click (before the backup report); the backup snapshot included `Import Runner`, so the import row is not lost and not doubled.
- **Backup press:** Tab B `button:visible` text `Save a backup` (App.tsx Herd banner); click at `12:37:47.056Z`; button showed `Saving...`; wait for text `/Saved Backup Copy/`; exact toast `Saved Backup Copy (17 animals, 15 photos · 449.0 KB).`; total 336 ms. At press, loopState showed `iterations 2, adds 2, edits 1, photosAdded 3, lastAction edit:Baseline Kit 02->Baseline Kit 02 Run2`; after report the loop was still going and reached `adds 4, edits 4, photosAdded 6`.
- **File extraction:** read OPFS via `navigator.storage.getDirectory()` → `backups` directory; sorted `.vault.zip` files by `lastModified`; chose `manual-vault-202612231237469-5074bc.vault.zip` (459,751 B; the monthly file from onboarding was 2,044 B). Checks: `unzip -t`, `unzip -l`, Python `zipfile.ZipFile(...).testzip()`, read sole entry `vault-backup.json` (628,038 B), parse JSON envelope and snapshot.
- **Clean restore method:** fresh persistent profile `Shape 36 Clean Restore`; copied the **exact same bytes** into OPFS `/backups/manual-vault-202612231237469-5074bc.vault.zip` (the file picker refuses local vault backups by design; message names `Local Backups`); opened `/import-export/`, clicked tab `01 · System Backup`, waited for `Restore Manual Backup Copy` button (readVaultIndex self-heals from `/backups/*.zip`), clicked it, click `Confirm Restore`; waited for text `/Restored .* from local backup/`; exact toast `Restored 17 animals (17 active, 0 archived) & 15 photos from local backup.` Clean-side truth obtained by pressing `Save a backup` in clean profile (`Saved Backup Copy (17 animals, 15 photos · 449.0 KB).`, 459,786 B) and parsing its `vault-backup.json`; compared every `snapshot` collection length and IDs/fields with original backup snapshot. `animals`, `animalPhotos`, `tasks`, `speciesProfiles` ID sets/order and record fields equal; all other collections 0 on both sides; `settings.lastRestoreMeta` only profile metadata difference.
- **Source anchors (read, not changed):** banner button `src/App.tsx:1276-1292`; Home banner `src/components/HomeSpeciesScreen.tsx:150-169`; action `src/hooks/workspaceStore/useOpfsVaultActions.ts:112-163`; zip writer `src/storage/opfsNamespaceAndCanary.ts:508-596` (compressed path lines 551-555); zip serializer `src/domain/backupVault.ts:372-388`; restore path `src/hooks/workspaceStore/useOpfsVaultActions.ts:170-219` (`verifyRowCounts`/`verifyChecksum`).
- **Limits:** one desktop-class headless Chromium viewport (1360 × 950), loopback static server, fresh persistent profiles, synthetic 480 × 360 PNG fixtures, one queued CSV import, local backup moved into clean profile OPFS `/backups` (no OS-level file-copy UI path), restore into an empty clean profile only; not a phone, installed PWA, real network or multiple simultaneous backups. No screenshots captured for this walk; earlier walk screenshots remain in the page's folder.
- **Docs only:** this page, its rows in `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`, and the `chats` wire entry. No `src/`, `scripts/`, test, gate, cap, ceiling, prompt, `AGENTS.md`, work-order, staging or Pedigree change.

### Checks

| Check | Exit | Result |
| --- | --- | --- |
| `npm run build` (keeper build on merged tree) | 0 | PASS; `dist/build.json` stamp above; PWA precache 126 entries / 4,653.62 KiB |
| `unzip -t` on backup `.vault.zip` | 0 | PASS — `vault-backup.json OK`, no errors |
| Python `zipfile` + JSON read | 0 | PASS — `testzip()` None, one readable entry `vault-backup.json` 628,038 B |
| Clean-profile restore | 0 | PASS — `Restored 17 animals (17 active, 0 archived) & 15 photos from local backup.` |
| `npm run verify:wire` | 0 | PASS after the chats wire append |
| Unit tests / typecheck / browser suite | — | Not run: docs only, no source, test, gate, cap, ceiling or deploy file changed; the walk used the keeper build above |
