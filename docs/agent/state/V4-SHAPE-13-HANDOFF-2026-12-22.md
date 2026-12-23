SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — SHAPE-13-HANDOFF-1: two-device handoff walk (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `SHAPE-13-HANDOFF-1` — idle work shape 13 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Handoff between two devices or two people. Done when the file says what arrives, what is missing, and where it stops." Look job only: no app code, no test, no ceiling, no plan status changed.
**Base:** fresh `AskKim/A3-5` `origin/main` `26ba4a3c6981ec7b19de760b3bca95a1d353af42` (`26ba4a3c`), read 2026-12-22.
**Build stamp (keeper build, base `/`):** `assets/index-B47DhEmj.js`, `commit: 26ba4a3c`, `builtAt: 2026-12-22T16:23:52.091Z`, `appVersion: 0.1.0-alpha.4`, `dev: false`. `npm run build` precache: 125 entries / 4,638.53 KiB. Served from a copy of `dist/` at `http://127.0.0.1:3011/`. The walk ran on commit `26ba4a3c` before merge `f396b4223`.
**Browser:** headless Chromium 159 (`chromium_headless_shell-1255`) at **390 × 844** and **1280 × 900**, fresh persistent browser profile (separate user-data folder) for each device and each path; 0 console errors and 0 page errors at both widths.

## PART 1 — FOR HUMANS

### Three answers in three lines

- **What arrives:** `Complete Backup (.ZIP)` and `Timestamped Full Backup (.JSON)` bring the whole workspace to an empty Device B: 4 animals (3 active, 1 archived), both parent links, notes, registration numbers, the 1 photo, the 1 breeding, both tasks, the 1 care log and the workspace name. `Herd (.CSV)` brings 4 animals with all basic fields, notes, owner and registration, 4 weights, both parent links (remapped), and the archived animal in the Archived list; ids are new.
- **What is missing:** ZIP and JSON miss nothing the keeper can see (ZIP corrects the photo's stored-bytes number from 561 B to 560 B; one internal `settings.backupReminderSnoozedUntilMs` key is absent). CSV does not bring the photo (`Photo_Count 1` and `Primary_Photo_File photo.png` are in the file but B has 0 photos), the breeding, the care log, the linked task `Give fresh hay`, or any memo; the workspace name stays B's own.
- **Where it stops:** ZIP and JSON do not stop anywhere; B confirmed restore and landed on a matching hub, herd and animal page. CSV does not stop either, but its receipt hides what it left behind: it reads `4 new animals (2 parent links), 4 weights saved on the animals, 0 breedings, 0 care journal entries.` and never says the photo, the task or the breeding note did not arrive.

### Device A (sender): the herd built for the walk

Fresh empty Rabbit workspace, farm name **Willow Farm**:

| Record | What Device A held |
| --- | --- |
| Animals (4) | `Alder Buck` (`AB-001`, `ARBA-1001`, Buck, Mini Rex — Castor, born 2023-03-10, Active, 8 lb 5 oz, owner Willow Farm, note `Sire buck. Calm and healthy.`); `Willow Doe` (`WD-002`, `ARBA-1002`, Doe, same breed, born 2023-05-15, Active, 7 lb 5 oz, note `Dam doe. Good mother.`); `Maple Kit` (`MK-003`, `ARBA-1003`, Doe, born 2024-01-01, Active, 3 lb 0 oz, sire Alder Buck, dam Willow Doe, 1 photo 561 B, note `Kit with one photo. Registered ARBA-1003.`); `Old Birch` (`OB-004`, `ARBA-0999`, Buck, born 2020-02-01, **Archived**, 7 lb 0 oz, note `Archived elder kept for pedigree.`) |
| Breeding (1) | `Willow Doe × Alder Buck · Bred`, bred 2026-11-20, due 2026-12-21, note `Spring litter planned.` (task scheduling unchecked) |
| Task (1 + app chore) | `Give fresh hay`, due 2026-12-22, Care, linked to `Maple Kit`; the app's own repeating `Tidy app data` chore appeared when Import/Export was opened, so Tasks shows 2 open |
| Care log (1) | `8-week weight check`, 2024-06-01, Weight Check, 3 lb 0 oz (1361 g), note `Healthy kit weight check.`, on `Maple Kit` |
| Memo | None typed (species memo empty) |

Exports on Device A at 390 × 844 (same files and byte sizes at 1280 × 900):

| Export | File | Size | Notice Device A saw |
| --- | --- | ---: | --- |
| Complete Backup (.ZIP) | `pedigree-archive-2026-12-22-163343.zip` | 6,434 B | `Saved pedigree-archive-2026-12-22-163343.zip to your browser's Downloads folder (4 animals · 1 photo file · 6.3 KB).` |
| Timestamped Full Backup (.JSON) | `pedigree-full-backup-2026-12-22-163345.json` | 15,168 B | `Saved pedigree-full-backup-2026-12-22-163345.json to your browser's Downloads folder (4 animals, 1 embedded photo).` |
| Herd (.CSV) | `willow-farm-export-2026-12-22.csv` | 1,326 B | `Saved willow-farm-export-2026-12-22.csv to your browser's Downloads folder — 4 animal row(s) as a spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON or .ZIP backup for that.` |

The ZIP held 5 files: `photos/Rabbit/MK-003_Maple-Kit/01-cover-photo.webp` (560 B), `pedigree-backup.json` (12,850 B), `records/animals.csv` (1,326 B), `photos/manifest.json` (1,594 B) and `README.txt` (957 B).

### Path 1 — Complete Backup (.ZIP): Device A → empty Device B

Fresh Device B profile, farm name **Buyer Farm**, Rabbit only, empty workspace. On Import/Export the hub read `0 animals · 0 breedings`, `0 photos · 0 B`.

1. **Backup check (both widths, identical words):**
   `Backup check: pedigree-archive-2026-12-22-163343.zip | ZIP | Willow Farm · Replace all data in this app | Animals 4 (3 active / 1 archived) | Photos 1 · 560 B | Breedings / Tasks 1 / 2 | Shows No shows | Record checks Duplicate tattoos: 0 Parent sex mismatch: 0 Health issues: 0 | Current workspace (0 animals: 0 active, 0 archived) → Incoming (4 animals: 3 active, 1 archived, 4 more animals). A Backup Copy of your current workspace is saved first in Local Backups, under Section 01.`
2. **After `Confirm & Replace App Data`:** `Restored 4 animals (3 active, 1 archived) & 1 photo from ZIP backup.` and the result card `Restored archive "pedigree-archive-2026-12-22-163343.zip" — 4 animals (3 active, 1 archived) and 1 photo.`
3. **What arrived whole:** all 4 animals with the same ids, sire/dam links, notes, registration numbers and `ownerName`; 1 photo (1×1, same image bytes and photo id); 1 breeding (`Willow Doe × Alder Buck · Bred`, note `Spring litter planned.`); 2 tasks (`Give fresh hay` still linked to `Maple Kit`, plus `Tidy app data`); 1 care log (`8-week weight check` 3 lb 0 oz, note `Healthy kit weight check.`); settings `Willow Farm`. Herd reads `Active (3)`, `Archived (1)`; the Archived filter lists `Old Birch`. Hub reads `4 animals · 1 breeding`, `1 species · 2 tasks`, `1 photo · 560 B`.
4. **What is missing or changed:** nothing keeper-visible. Only `animalPhotos[].storedBytes` reads 560 instead of 561 (the image is the same) and one internal settings key `backupReminderSnoozedUntilMs` (value `0` on A) is absent on B.
5. **Where B stops:** nowhere. Every step completed and the restore result, hub counts, herd list, Archived list, animal page, breeding ledger and Tasks list match A.

### Path 2 — Timestamped Full Backup (.JSON): Device A → empty Device B

Fresh Device B profile, farm name **Friend Farm**, Rabbit only, empty workspace.

1. **Backup check:** `Backup check: pedigree-full-backup-2026-12-22-163345.json | JSON | Willow Farm · Replace all data in this app | Animals 4 (3 active / 1 archived) | Photos 1 · 561 B | Breedings / Tasks 1 / 2 | Shows No shows | Record checks Duplicate tattoos: 0 Parent sex mismatch: 0 Health issues: 0 | Current workspace (0 animals: 0 active, 0 archived) → Incoming (4 animals: 3 active, 1 archived, 4 more animals). A Backup Copy of your current workspace is saved first in Local Backups, under Section 01.`
2. **After `Confirm & Replace App Data`:** `Restored 4 animals (3 active, 1 archived) & 1 photo from JSON backup.` and `Restored JSON backup "pedigree-full-backup-2026-12-22-163345.json" — 4 animals (3 active, 1 archived) and 1 photo.`
3. **What arrived whole:** the same set as the ZIP path, including the photo at 561 B and the original ids; hub reads `4 animals · 1 breeding`, `1 species · 2 tasks`, `1 photo · 561 B`; herd `Active (3)`, `Archived (1)` with `Old Birch` in the Archived list; `Maple Kit` shows 1 photo, both parents, the care log and the note.
4. **What is missing or changed:** nothing keeper-visible. The only field diff between A's JSON and a fresh JSON export from B is `settings.backupReminderSnoozedUntilMs` (`0` → absent).
5. **Where B stops:** nowhere.

### Path 3 — Herd (.CSV): Device A → empty Device B through `Import Herd (.CSV)`

Fresh Device B profile, farm name **Csv Farm**, Rabbit only, empty workspace.

1. **Review panel (2B external importer) after choosing the CSV at `Import Herd (.CSV)`.** Both widths showed: `This file is the app's own herd roster export. Use Merge 4 Animals Into This App below; the column list is still here if you want to check it.`, `View 41 columns`, `Active and archived animals: 4 animals · 3 active · 1 archived`, `Review Active / Archived (4 animals)`, `View file details and column names (1 table)`, and the button `Merge 4 Animals Into This App`.
2. **After `Merge 4 Animals Into This App`:**
   - Toast: `Herd (.CSV) import complete: 4 new animals (2 parent links), 4 weights saved on the animals, 0 breedings, 0 care journal entries.`
   - Import receipt: `Import receipt — Herd (.CSV) | Came in: 4 animal rows from a 4-row file. | Already in your herd: 0 matched existing animals. | New animals added: 4. | Left out: 0 rows — every row had an animal name or ear tag.`
   - Hub after: `4 animals · 0 breedings`, `1 species · 1 task`, `0 photos · 0 B`; workspace name stays `Csv Farm`.
3. **Columns that survived (filled values in this fixture):** `Species`; `Tattoo_ID` (Ear Number); `Name`; `Breed`; `Variety`; `Sex`; `Birth_Date`; `Status` and `Archived` (Old Birch is `Archived`, `archived: true`, and sits in the `Archived (1)` list as `Old Birch · OB-004 · Buck · Mini Rex — Castor · Archived`); `Sire`, `Sire_Tattoo_ID`, `Dam`, `Dam_Tattoo_ID` (Maple Kit's 2 parent links are remapped to the new ids of Alder Buck and Willow Doe); `Weight` and `Weight_Grams` (all 4 weights: 8 lb 5 oz, 7 lb 5 oz, 3 lb 0 oz, 7 lb 0 oz); `Registration_No` (`ARBA-1001/1002/1003/0999`); `Owner` (`Willow Farm`); `Ownership` (`Owned`); `Notes` (all 4 notes arrive, shown as `Memo Pad: …` on the animal page); `Updated_At_UTC` kept on the imported records.
4. **Columns that are lost:** `Photo_Count` (`1` for Maple Kit) and `Primary_Photo_File` (`photo.png`) do not produce a photo — Device B has 0 photos and `Maple Kit` reads `Animal Photos (0)`. Not in the CSV at all, so lost: the 1 breeding (`Willow Doe × Alder Buck`, note `Spring litter planned.`), the 1 care log (`8-week weight check`), the task `Give fresh hay` (B's Tasks shows only B's own `Tidy app data` chore) and any species memo. Animal ids change to `univ-rabbit-*`; `Created` timestamps are new.
5. **Columns left untested in this fixture (blank in A's export, so no value to lose):** `Genotype`, `Rufus_Intensity`, `Confirmed_Carrier_Of`, `Suspected_Carrier_Of`, `Cleared_Carrier_Of`, `Lineage_Potential_Carriers`, `Grand_Champion_No`, `Show_Legs`, `Cage_Location`, `Breeder`, `Needs_Attention` (all `No`/`0`/blank), `Culled`, `Cull_Date`, `Cull_Reason`, `Sold_Date`, `Sale_Price`, `Buyer`, `Deceased_Date`, `Death_Cause`.
6. **What Device B sees for photos, notes and archived animals:** photos `0` everywhere (`Stored Photos 0 photos · 0 B`; Maple Kit `Animal Photos (0)`); notes all present (`Memo Pad: Kit with one photo. Registered ARBA-1003.`); archived animal present in the Archived filter and absent from Active (`Active (3)`, `Archived (1)`).
7. **Where B stops:** it does not stop — the import completes and the buttons work. But the receipt and the review panel never name the missing photo, the missing task or the missing breeding, and `View 41 columns` still lists the photo columns, so a keeper who treats the CSV as the handoff copy cannot tell what stayed behind until they open Maple Kit and find 0 photos. The receipt says `0 breedings` and `0 care journal entries`, which is true but does not say those were in A's workspace.

### Screenshots (all under `handoff-shape13-2026-12-22/`)

Every mismatch and stop named above has a screenshot at both widths. All 66 files are listed with their width:

| File | Width | Shows |
| --- | --- | --- |
| `01-a-maple-before-390.webp` / `01-a-maple-before-1280.webp` | 390 × 844 / 1280 × 900 | A: Maple Kit with 1 photo, 2 parents, before the care log |
| `02-a-maple-care-390.webp` / `02-a-maple-care-1280.webp` | 390 × 844 / 1280 × 900 | A: Maple Kit after the care log (`1 entry`) |
| `03-a-breeding-390.webp` / `03-a-breeding-1280.webp` | 390 × 844 / 1280 × 900 | A: `Willow Doe × Alder Buck · Bred` with note |
| `04-a-tasks-390.webp` / `04-a-tasks-1280.webp` | 390 × 844 / 1280 × 900 | A: Tasks `Give fresh hay` linked to Maple Kit |
| `05-a-herd-390.webp` / `05-a-herd-1280.webp` | 390 × 844 / 1280 × 900 | A: Herd `Active (3)`, `Archived (1)` |
| `06-a-hub-390.webp` / `06-a-hub-1280.webp` | 390 × 844 / 1280 × 900 | A: Import/Export hub counts before export |
| `07-a-zip-saved-390.webp` / `07-a-zip-saved-1280.webp` | 390 × 844 / 1280 × 900 | A: ZIP saved notice `4 animals · 1 photo file · 6.3 KB` |
| `07-a-json-saved-390.webp` / `07-a-json-saved-1280.webp` | 390 × 844 / 1280 × 900 | A: JSON saved notice `4 animals, 1 embedded photo` |
| `07-a-csv-saved-390.webp` / `07-a-csv-saved-1280.webp` | 390 × 844 / 1280 × 900 | A: CSV saved notice `4 animal row(s)` |
| `10-b-zip-preview-390.webp` / `10-b-zip-preview-1280.webp` | 390 × 844 / 1280 × 900 | B: ZIP Backup check preview (4 / 3 active / 1 archived, 1 photo · 560 B) |
| `11-b-zip-result-390.webp` / `11-b-zip-result-1280.webp` | 390 × 844 / 1280 × 900 | B: ZIP restored card and hub counts |
| `12-b-zip-hub-390.webp` / `12-b-zip-hub-1280.webp` | 390 × 844 / 1280 × 900 | B: hub `4 animals · 1 breeding`, `1 photo · 560 B` |
| `13-b-zip-herd-390.webp` / `13-b-zip-herd-1280.webp` | 390 × 844 / 1280 × 900 | B: Herd `Active (3)`, `Archived (1)` |
| `14-b-zip-archived-390.webp` / `14-b-zip-archived-1280.webp` | 390 × 844 / 1280 × 900 | B: Archived filter shows Old Birch |
| `15-b-zip-maple-390.webp` / `15-b-zip-maple-1280.webp` | 390 × 844 / 1280 × 900 | B: Maple Kit with 1 photo, 2 parents, notes |
| `16-b-zip-breeding-390.webp` / `16-b-zip-breeding-1280.webp` | 390 × 844 / 1280 × 900 | B: breeding ledger with the pairing |
| `17-b-zip-tasks-390.webp` / `17-b-zip-tasks-1280.webp` | 390 × 844 / 1280 × 900 | B: Tasks `Give fresh hay` linked to Maple Kit + Tidy chore |
| `10-b-json-preview-390.webp` / `10-b-json-preview-1280.webp` | 390 × 844 / 1280 × 900 | B: JSON Backup check preview (1 photo · 561 B) |
| `11-b-json-result-390.webp` / `11-b-json-result-1280.webp` | 390 × 844 / 1280 × 900 | B: JSON restored card and hub counts |
| `12-b-json-hub-390.webp` / `12-b-json-hub-1280.webp` | 390 × 844 / 1280 × 900 | B: hub `4 animals · 1 breeding`, `1 photo · 561 B` |
| `13-b-json-herd-390.webp` / `13-b-json-herd-1280.webp` | 390 × 844 / 1280 × 900 | B: Herd `Active (3)`, `Archived (1)` |
| `14-b-json-archived-390.webp` / `14-b-json-archived-1280.webp` | 390 × 844 / 1280 × 900 | B: Archived filter shows Old Birch |
| `15-b-json-maple-390.webp` / `15-b-json-maple-1280.webp` | 390 × 844 / 1280 × 900 | B: Maple Kit with 1 photo, 2 parents, notes |
| `16-b-json-breeding-390.webp` / `16-b-json-breeding-1280.webp` | 390 × 844 / 1280 × 900 | B: breeding ledger with the pairing |
| `17-b-json-tasks-390.webp` / `17-b-json-tasks-1280.webp` | 390 × 844 / 1280 × 900 | B: Tasks `Give fresh hay` linked to Maple Kit + Tidy chore |
| `20-b-csv-review-390.webp` / `20-b-csv-review-1280.webp` | 390 × 844 / 1280 × 900 | B: CSV review panel `4 animals · 3 active · 1 archived`, Merge button |
| `21-b-csv-receipt-390.webp` / `21-b-csv-receipt-1280.webp` | 390 × 844 / 1280 × 900 | B: CSV import receipt `4 new animals`, `0 breedings, 0 care journal entries` |
| `22-b-csv-herd-390.webp` / `22-b-csv-herd-1280.webp` | 390 × 844 / 1280 × 900 | B: Herd after CSV `Active (3)`, `Archived (1)` |
| `23-b-csv-archived-390.webp` / `23-b-csv-archived-1280.webp` | 390 × 844 / 1280 × 900 | B: Archived filter shows Old Birch after CSV |
| `24-b-csv-maple-390.webp` / `24-b-csv-maple-1280.webp` | 390 × 844 / 1280 × 900 | B: Maple Kit after CSV, `Animal Photos (0)` and `+ Add Photos` |
| `25-b-csv-breeding-390.webp` / `25-b-csv-breeding-1280.webp` | 390 × 844 / 1280 × 900 | B: breeding ledger empty (`0` records) |
| `26-b-csv-tasks-390.webp` / `26-b-csv-tasks-1280.webp` | 390 × 844 / 1280 × 900 | B: Tasks shows only B's `Tidy app data` |
| `27-b-csv-hub-390.webp` / `27-b-csv-hub-1280.webp` | 390 × 844 / 1280 × 900 | B: hub `4 animals · 0 breedings`, `0 photos · 0 B` |

Key frames, embedded:

![390 × 844: B ZIP Backup check preview with 4 animals and 1 photo 560 B](handoff-shape13-2026-12-22/10-b-zip-preview-390.webp)

![390 × 844: B ZIP restore result card and hub counts](handoff-shape13-2026-12-22/11-b-zip-result-390.webp)

![390 × 844: B Maple Kit after CSV with Animal Photos (0)](handoff-shape13-2026-12-22/24-b-csv-maple-390.webp)

![390 × 844: B CSV import receipt](handoff-shape13-2026-12-22/21-b-csv-receipt-390.webp)

![390 × 844: B Archived filter after CSV shows Old Birch](handoff-shape13-2026-12-22/23-b-csv-archived-390.webp)

![1280 × 900: B Maple Kit after ZIP restore with 1 photo and both parents](handoff-shape13-2026-12-22/15-b-zip-maple-1280.webp)

### Next job this walk revealed

Next job: a fix job — make the Herd (.CSV) import receipt and review name what stays behind (the photo, tasks, breeding, care log and memo) instead of showing `Photo_Count` and `Primary_Photo_File` as if they arrive, so a friend who imports their own herd knows to use `.JSON` or `.ZIP` for a whole handoff.

## PART 2 — FOR AI / DEVELOPERS

- **Build and method:** `git fetch` showed `origin/main` at `26ba4a3c6981ec7b19de760b3bca95a1d353af42`; `git submodule update --init --recursive` checked out `packages/engine` `99f8df2c`; `npm run build` (base `/`) produced `dist/build.json` = `{ entry: assets/index-B47DhEmj.js, appVersion: 0.1.0-alpha.4, builtAt: 2026-12-22T16:23:52.091Z, commit: 26ba4a3c, dev: false }`. `dist/` was copied to `/tmp/serve13` and served with SPA fallback at `http://127.0.0.1:3011/`. Each device/path ran in its own `chromium.launchPersistentContext` temp profile with viewport 390 × 844 or 1280 × 900. All fixture changes and exports went through the real UI controls (Add Rabbit dialog, `Log weight or care`, `Log Rabbit Breeding`, `Add Task`, `Complete Backup (.ZIP)`, `Timestamped Full Backup (.JSON)`, `Herd (.CSV)`, `Restore / Replace (.JSON / .ZIP)`, `Confirm & Replace App Data`, `Import Herd (.CSV)`, `Merge 4 Animals Into This App`). No scripted storage writes.
- **Fixture IDs:** A animals `4a4979ad…` (Alder), `105f6bbd…` (Willow), `79c2001c…` (Maple), `7d28049e…` (Old Birch); A breeding `2184d370…`; A care log `7d4ae54f…`; A photo `d5229ecd…` (dataUrl 771 chars, storedBytes 561). B CSV gave `univ-rabbit-144yr2s`, `univ-rabbit-xsvgdd`, `univ-rabbit-midga5`, `univ-rabbit-i2dkmd`; parent ids remapped on Maple Kit.
- **Field-level comparison:** after each B run, Device B exported its own `Timestamped Full Backup (.JSON)` through the hub; each export was compared in Node against A's JSON, matching arrays by `id` and ignoring `exportedAtIsoUtc`, `exportedAtLocal`, `settings.lastRestoreMeta`, `settings.lastBackupMeta` and `settings.updatedAt`.
  - **A vs B ZIP:** 2 differences: `animalPhotos/<id>/storedBytes` 561 → 560 (base64 dataUrl length identical at 771, image unchanged; same benign correction seen in `ZIP_SQLITE_RESTORE_ROUND_TRIP_2026-12-21.md`), and `settings/backupReminderSnoozedUntilMs` 0 → absent. Everything else identical: 4 animals, 1 photo, 1 breeding, 2 tasks, 1 care log, 1 species profile, settings.
  - **A vs B JSON:** 1 difference: `settings/backupReminderSnoozedUntilMs` 0 → absent. Everything else identical.
  - **A vs B CSV:** 27 differences: 4 new animal ids (ids only; fields match except `createdAt`), photo list `1 → 0`, breeding list `1 → 0`, care log list `1 → 0`, tasks `2 → 1` (only B's own `Tidy app data`; the linked `Give fresh hay` and A's `Tidy app data` are gone), `settings.workspaceName` `Willow Farm → Csv Farm`, setup/species timestamps and B's fresh Tidy task id. Filled animal fields all match: Species, Tattoo (Ear Number), Name, Breed, Variety, Sex (`Male`/`Female` internally, displayed Buck/Doe), `birthDateIso`, `status`, `archived`, `registrationNumber`, `ownerName`, `ownershipType`, `notes`, `weightGrams`, `sireId`/`damId` (remapped), `updatedAt`.
- **Paths / anchors:** export buttons `HubBackupPanel.tsx` (`Complete Backup (.ZIP)`, `Timestamped Full Backup (.JSON)`, `Herd (.CSV)`) → `useHubBackupActions.ts`; restore door `HubImportsPanel.tsx` `Restore / Replace (.JSON / .ZIP)` (hidden replace input) → `parseWorkspaceBackupJsonWithStamp` / `parseBackupArchiveInput` → `Confirm & Replace App Data` → `RestoreResultCard`; CSV 2A door `Import Herd (.CSV)` stages into the external importer panel (`ImportExportHubScreen.tsx`, `external-importer/useExternalImporterBindings.tsx`), commit button `ImportCommitSection.tsx` (`Merge 4 Animals Into The App`-style plural), receipt `ExternalImporterPanel.tsx` (`Import receipt — Herd (.CSV)`), toast `Herd (.CSV) import complete: …`; CSV writer header/output `src/domain/csvExport.ts` (41 columns, `Tattoo_ID`, `Photo_Count`, `Primary_Photo_File`).
- **Limits:** one synthetic 1×1 PNG photo (561 B) used; species memo was empty, so memo travel was not exercised; shows, cages, feed, genetics and other hidden modules were off in the keeper build; encryption passphrase, `Photos Folder Backup (.ZIP)`, `Database Only`, `.SQLITE`, Animal Transfer File and offline mode were not walked; native share sheet not available in headless Chromium; no second physical device — Device B was a fresh browser profile on the same built app. Screenshot `20-b-csv-review-*` shows the importer review area scrolled to the merge button, not the top of the hub.
- **No code change.** No source file, test, ceiling, budget, plan status or rule page changed. New files: this page and its 66 screenshots; modified: `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt` rows/line, and the `chats` wire entry.
- **Checks:** docs-only change. `npm run verify:gates` (after `npm run rules:load`), `npm run verify:agent-index`, `npm run verify:live-docs`, `npm run verify:landing-tree`, `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` — results recorded in the landing reply; `verify:coverage` skipped (docs-only).
