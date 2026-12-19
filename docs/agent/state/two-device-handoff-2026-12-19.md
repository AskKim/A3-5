SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — two-device handoff, 2026-12-19

**Last-Edited Timestamp:** 2026-12-19
**Job:** fresh-eyes look, Shape 13 of `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`, from Bea, 2026-12-19 03:11 CST.
**Chat / branch:** Freebuff chat, branch `freebuff/61d61a3395ed8dab67342250`.
**Base:** fresh `origin/main` at `cb8253e9b7ac0842b1e5852baf204c19c41503f3` (`cb8253e9b`) when fetched on 2026-12-19 UTC. `origin/main` moved to `4deac53332b47c7b23ad325923b48c3f82ce6dd9` (`4deac5333`) during the walk; this docs commit was fast-forwarded onto `4deac5333` before landing. The walked build is `cb8253e9b`.
**Build walked:** `npm run build` on HEAD `cb8253e9b`; `dist/` served from the repo by a local Python SPA server on the chat's reserved preview port 3023; cloud browser at 390 × 844.

## PART 1 — FOR HUMANS

Shape 13 asks for the handoff between two devices or two people: a keeper exports the workspace on device A, a second person imports that backup on a clean device B, and the file says what arrives, what is missing, and where the flow stops. This walk used the real sample workspace (Rabbit + Goat) and the real Import/Export routes on the production keeper build. **No app code changed.** Only this state page, two README rows and one wire entry changed.

### Build walked

| Item | Value |
| --- | --- |
| Commit built | `cb8253e9b7ac0842b1e5852baf204c19c41503f3` (`cb8253e9b`, fresh `origin/main` at start) |
| Command | `npm run build` (keeper, `dev: false`), exit 0 |
| `dist/build.json` | `entry: assets/index-B-C7Xrgp.js`, `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-19T09:12:47.922Z`, `commit: cb8253e9`, `dev: false` |
| Entry sha256 | `20df43d49eaef3864d12bdbcbd36ba204301dc722465bcc8b5a77715f6d3d8a6` |
| Service worker | precache 127 entries, 4586.52 KiB |
| Server | local Python SPA server on port 3023 serving the repo's `dist/`; shown with `cloud_show_dev_server(3023)` |
| Browser | cloud browser (Playwright), viewport **390 × 844** for every step |
| Device A | first browser context, fresh onboarding, sample workspace, workspace name `My Workspace` |
| Device B | clean second browser context (same origin, copied auth cookie only, no app storage), fresh onboarding, workspace named `Second Device Farm` before import |

### Exact steps walked

1. **Device A — load the sample workspace.** Fresh origin onboarding: step 1 left the farm name blank (`My Workspace`); step 2 kept Rabbit and added Goat; step 3 kept the default `Explore with a sample herd` and pressed `Finish setup`. Home showed `Sample data: 653 records across 2 species`, `Rabbit SAMPLE · 327`, `Goat SAMPLE · 326`, and `8` open tasks.
2. **Device A — open the real export routes.** Home button `Open Import/Export (Backups, Restore & Sync)` opened `/import-export/`. The page summary read `586 animals · 6 breedings`, `2 species · 13 tasks`, `Stored Photos 2 photos · 626 B`, `Local Backups 1 snapshot · 0 saved locally · 1 rolling`. A banner said `586 sample animals will be in this backup` with `Remove sample animals` and `Dismiss`; the `Leave sample animals and sample data out of backups` box was left unchecked. Encryption was left off (default).
3. **Device A — download the full backup and CSV exports.**
   - `Timestamped Full Backup (.JSON)` downloaded the full workspace backup (with photos). Saved copy used for import: exported `2026-12-19T09:15:26.584Z`.
   - `Herd (.CSV)` in `01 · System Backup` downloaded the herd roster. Feedback: `Saved pedigree-export-2026-12-19.csv to your browser's Downloads folder — 586 animal row(s) as a spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON or .ZIP backup for that.`
   - In `03 · Exporters`, scope set to `All Livestock Species (586)`: `Export Herd (.CSV)` (586 rows), `Export Litter Records Spreadsheet (.CSV)` (6 rows), `Export Task List Spreadsheet (.CSV)` (13 rows), and `Export Rabbit Breed Registry & Show Worksheets (.CSV)` (293 Rabbit rows).
4. **Device B — start clean.** New browser context, same app URL: fresh onboarding. Set the farm name to `Second Device Farm`; kept the default one species `Rabbit`; chose `Import my records`; button changed to `Finish and open Import` and opened `/import-export/`. The hub showed `0 animals · 0 breedings`, `1 species · 0 tasks`, `0 photos · 0 B`, `0 snapshots`. The banner said `Workspace ready. Choose a file or platform to import your records.`
5. **Device B — import the backup.** Pressed `Restore / Replace (.JSON / .ZIP)` and chose the Device A backup file. The `Pre-Restore Archive Inspector` showed: `JSON`, `My Workspace · Mode: Replace Current App Data`, `Animals 586 (22 active / 564 arch)`, `Photos 2 · 626 B`, `Breedings / Tasks 6 / 13`, `Shows 4`, `Integrity Checks 0 dup · 0 sex · 0 health`, species breakdown `Goat: 293 animals, 1 photo (313 B)` and `Rabbit: 293 animals, 1 photo (313 B)`, and `Current workspace (0 animals: 0 active, 0 archived) → Incoming (586 animals: 22 active, 564 archived, net +586).` The page said a full replace creates a local safety backup first. Pressed `Confirm & Replace App Data`.
6. **Device B — what the keeper sees after restore.** The hub showed `Restored JSON backup "pedigree-full-backup-2026-12-19-041454.json".`, `586 animals · 6 breedings`, `2 species · 13 tasks`, `Stored Photos 2 photos · 626 B`, `Local Backups 1 snapshot · 1 rolling`, `Backup Status Protected & Current`, `Last: Restored Dec 19, 2026, 4:20 AM (.JSON)`, and the same `586 sample animals will be in this backup` banner. Home showed `My Workspace — All Species`, `Sample data: 653 records across 2 species`, `Rabbit SAMPLE · 327`, `Goat SAMPLE · 326`, and both sample memo texts.
7. **Device B — export again for comparison.** Downloaded `Timestamped Full Backup (.JSON)` on B and compared it record by record against the Device A backup.

### Counts before and after

| Record group | Device A before export | Device B before import | Device B after restore | Arrived? |
| --- | --- | --- | --- | --- |
| Animals | 586 (Rabbit 293, Goat 293; 22 active, 564 archived) | 0 | 586 (same split; 22 active, 564 archived) | **Yes**; every animal field deep-equal, including ids, names, tattoos, parent links, status, archived flag, birth dates, `weightGrams`, genotypes, carrier lists, notes and timestamps |
| Breedings / litters | 6 (Rabbit 3, Goat 3: 2 `Bred`, 2 `Born`, 2 `Weaned`; 4 records have kindled/litter counts: 2 Born live 5 / stillborn 1, 2 Weaned live 6 / weaned 5) | 0 | 6 (same 6 records) | **Yes**; all fields deep-equal; Litter Records CSV also has 6 rows |
| Weights | 586 animal `weightGrams` values above zero; 16 `Weight Check` care logs, all with `weightGrams` above zero | 0 | Same; all care logs and animal weights deep-equal | **Yes** |
| Tasks | 13 (8 open, 5 completed; Rabbit 7, Goat 6) | 0 | 13 (same open/completed split) | **Yes**; every task field deep-equal; Task List CSV has 13 rows |
| Photos | 2 (Rabbit 1, Goat 1; 313 B each, 626 B total) | 0 | 2 (same 626 B total) | **Yes**; both `dataUrl`, thumbnail, caption, dimensions and animal links deep-equal |
| Settings | 1 workspace settings object (`workspaceName: My Workspace`, `defaultSpecies: Rabbit`, units `lbs_oz`, currency `USD`, dark theme, generations 5, calendar settings, memo fields, etc.) | Fresh onboarding: `Second Device Farm`, Rabbit only | `workspaceName: My Workspace` from backup; every user setting deep-equal **except** the two backup-history fields below | **Yes for keeper settings; two backup-history fields changed** |
| Species profiles | 2 (Rabbit, Goat; memo text, gestation 31, rebreed 28, wean 42, labels, milestones, breed examples, crossbreed settings, ear-number uniqueness) | 1 default Rabbit profile | 2 (same Rabbit and Goat profiles) | **Yes**; both profiles deep-equal, including `memoText` and `memoUpdatedAt` |
| Sample flags | 586 animals with `seed-` ids; all 586 unedited (`createdAt === updatedAt`) | 0 | 586 `seed-` ids; all 586 unedited; UI shows `SAMPLE · 327`, `SAMPLE · 326`, `Sample data: 653 records across 2 species` | **Yes**; sample identity preserved |
| Other collections | Cages 26 (Rabbit 13, Goat 13), care logs 16, shows 4 (Rabbit 2, Goat 2); all remaining collections empty | 0 | Same counts | **Yes**; every collection deep-equal |

### What arrives

- All 586 animals, all 6 breeding/litter records (including 4 with kindled litters), all 586 animal weights plus 16 weight-check care logs, all 13 tasks, both photos with their image bytes and thumbnails, both species profiles with memo notes and species rules, all 26 cages and 4 shows, and every sample record still marked as sample.
- The workspace name, default species, weight unit, theme and other user settings from the backup arrive; the onboarding name `Second Device Farm` is replaced by the backup's `My Workspace`.
- The backup record is accepted through the real `Restore / Replace` route after the Pre-Restore Inspector; no integrity warning or refusal appeared.

### What is missing or changed

- **No record, photo, task, breeding, weight, species profile or sample flag was missing.** The exported backup from Device B is deep-equal to Device A's backup for all record collections and species profiles; the workspace summary counts match exactly.
- **Backup-history settings are device-local and did not carry across.** Device A's backup contained `settings.lastBackupMeta` (the previous backup stamp) and `settings.backupReminderSnoozedUntilMs: 0`; after restore on B those two keys were absent, and B had `settings.lastRestoreMeta` instead. The keeper sees `Last: Restored Dec 19, 2026, 4:20 AM (.JSON)` and `Protected & Current`, not Device A's old `Last backup` line. This is backup bookkeeping, not herd or species data; recorded as a changed setting, not a record loss. No defect row opened.
- **The device-local workspace name is replaced, not merged.** Device B's onboarding name `Second Device Farm` was replaced by the backup's `My Workspace` in replace mode. Expected for `Restore / Replace`.

### Refusals, warnings and choices a keeper meets

- **Sample-data warning.** `586 sample animals will be in this backup` with `Remove sample animals` and `Dismiss`. It does not block export. The `Leave sample animals and sample data out of backups` checkbox is a choice; it stays unchecked by default, so sample data is included unless the keeper ticks it. The backup panel notes that raw `.SQLITE` keeps the full database even when that box is ticked.
- **Spreadsheet is not a backup.** The Herd CSV feedback says `A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON or .ZIP backup for that.` The backup panel also says only `.JSON` and `.ZIP` archives can be restored; the Exporters section says photos and archived records travel only in the ZIP or SQLite backup.
- **Encryption choice.** `Passphrase-encrypt exported .ZIP & .JSON system backups` is off by default and marked `NOT RECOMMENDED`; no passphrase was needed on either side for this walk.
- **Onboarding stops at the hub.** Choosing `Import my records` on step 3 does not open a file picker; it finishes setup and opens Import/Export. The keeper must then press `Restore / Replace (.JSON / .ZIP)` or `Merge (.JSON / .ZIP)` and choose the file.
- **Merge or replace choice.** The two native doors are `Merge (.JSON / .ZIP)` and `Restore / Replace (.JSON / .ZIP)`. This walk chose Restore / Replace on a clean 0-animal workspace. The inspector requires `Confirm & Replace App Data` (or `Cancel`), shows the current-to-incoming impact (`0 → 586 animals, net +586`), and notes a full replace creates a local safety backup first.
- **Breed Registry & Show Worksheets is one species at a time.** With `All Livestock Species (586)` selected, the button was named `Export Rabbit Breed Registry & Show Worksheets (.CSV)` and wrote 293 Rabbit rows. A Goat worksheet needs `Goat` chosen in `Export Species Scope`. This is a visible per-species chooser, not missing herd data.
- **Litter Records Spreadsheet includes active pairings.** It wrote 6 rows, one per breeding record, including the 2 `Bred` pairings with blank `Kindled_Date` and zero kit counts, alongside the 2 `Born` and 2 `Weaned` litters. This matches one-row-per-breeding-record behavior; no warning is shown.

### Defects

**None found in this handoff walk. No defect row was opened and no source or test file changed.** The two changed backup-history keys are device-local metadata cleared/added by restore, and the per-species worksheet label is visible in the UI; neither lost or altered a herd record.

### What this environment could not do

- **Not two real devices or phones.** Both profiles ran in the same headless cloud browser on the same origin: a clean second context with copied auth cookie and no app storage. There was no second phone, second computer, OS share sheet, phone Files app, AirDrop, cable, or cloud drive.
- **No real OS Downloads folder check.** Export blobs were captured in the browser and written to a temporary folder for comparison; the actual browser download/chrome and phone Files path was not inspected.
- **No Windows desktop build, installer, or Tauri shell.** This was the web keeper build served over HTTP in Chromium at 390 × 844; Android/iOS/Windows wrappers were not run.
- **Not tested:** passphrase-encrypted backup restore, Complete Archive `.ZIP` or raw `.SQLITE` restore, Merge mode into a non-empty second workspace, importing the Herd CSV back into a second profile, HerdBoss import, or real keeper photo sizes (the sample workspace has two 313 B placeholder PNGs; no large or offloaded photos).
- **Not tested:** Firefox/Safari, real two-device network transfer, or a keeper with more than two species/large photo libraries.

### Files changed

- Added this state page: `docs/agent/state/two-device-handoff-2026-12-19.md`.
- Added one row to `docs/README.md` and one row to `docs/agent/README.md`.
- Appended one wire entry with `npm run wire:append -- --author chats --chat "freebuff/61d61a3395ed8dab67342250" ...` to `docs/agent/team/wire/chats.md`, which rebuilds `docs/agent/team/wire/INDEX.md`.
- No file under `src/`, no test, gate, ceiling, budget, `release.yml`, live deploy, master prompt or `AskKim/Pedigree` was touched.

### Housekeeping

- Removed the temporary `fb61-temp/` folder holding the downloaded backup, CSVs, restored backup and preview write test; removed `/tmp/fb61-serve.py`, log and pid; stopped the local server PID on port 3023; deleted the ignored `dist/` build output; closed the temporary second browser context. The first preview tab with the Device A sample workspace is left in the chat's cloud preview browser; no repo files from the walk remain.
- Kept the chat branch `freebuff/61d61a3395ed8dab67342250` with the docs commit. No local queue branch or worktree was created; the Merge Train queue branch is remote-only and is removed by the train when it merges.
- Kept the committed state page, the two README rows and the wire entry (plus generated wire `INDEX.md`). No source, test, gate, ceiling, budget, `release.yml`, live deploy or live repo file was edited.

## PART 2 — FOR AI / DEVELOPERS

- **Export route details:** Home `Open Import/Export (Backups, Restore & Sync)` → `/import-export/` (`ImportExportHubScreen`). Section tabs: `01 · System Backup`, `02 · Imports`, `03 · Exporters`. System Backup buttons used: `Timestamped Full Backup (.JSON)` and `Herd (.CSV)` (`getByRole('button', {name:'Herd (.CSV)', exact:true})`; `Import Herd (.CSV)` and `Export Rabbit Herd (.CSV)` also match the non-exact selector). Exporters scope select id ends `-exporter-species-scope`, options `''` = `All Livestock Species (586)`, `Rabbit (293 animals)`, `Goat (293 animals)`. Exporter IDs in the catalog: `clean-csv` (`Herd`), `kindling-records-csv` (`Litter Records Spreadsheet`), `tasks-csv` (`Task List Spreadsheet`), `registry-worksheet-csv` (`Breed Registry & Show Worksheets`, `scopeMode: 'species_required'`).
- **Backup shape:** backup JSON top-level keys: `format`, `package`, `version` (5), `_schemaVersion` (6), `exportedAtIsoUtc`, `exportedAtLocal`, `workspaceSummary`, `settings`, `speciesProfiles`, `animals`, `animalPhotos`, `cages`, `breedings`, `tasks`, `careLogs`, `shows`, `feedBatches`, `feedAllocations`, `ledgerEntries`, `processingLogs`, `youthProjectBooks`, `clientContacts`, `waitlistEntries`, `animalReservations`, `woolHarvests`, `mileageLogs`, `journalEntries`, `judgeClubs`, `judgeAssignments`, `judgeExpenses`. Device A export had 586 animals, 2 photos, 26 cages, 6 breedings, 13 tasks, 16 care logs, 4 shows, 2 species profiles.
- **Deep comparison result:** Device B export (10 seconds after restore) was equal to Device A export for every collection above and `speciesProfiles`; `workspaceSummary.counts` equal. `settings` differed only by keys: A had `lastBackupMeta` and `backupReminderSnoozedUntilMs: 0`; B had `lastRestoreMeta`; `workspaceName` was `My Workspace` in both exports (A backup value), while B's pre-import value was `Second Device Farm` from onboarding. The restored export's `exportedAtIsoUtc` was `2026-12-19T09:20:59.493Z`; A's was `2026-12-19T09:15:26.584Z`.
- **CSV shapes:** System Backup `Herd (.CSV)` and Exporters `Herd` both 41 columns (header `Species,Tattoo_ID,Name,Breed,Variety,Sex,Birth_Date,Status,Archived,...`), 586 rows; `Photo_Count` was `1` on 2 rows (the two animals with photos) and `0` on 584. Litter Records CSV 12 columns (`Species,Sire,Dam,Bred_Date,Due_Date,Kindled_Date,Status,Live_Born,Stillborn,Fostered,Weaned,Notes`), 6 rows. Task List CSV 11 columns (`Species,Title,Category,Priority,Due_Date,Status,Linked_Animal,Linked_Animal_ID,Linked_Breeding_ID,Created_At,Updated_At`), 13 rows (8 Open, 5 Completed). Registry worksheet 26 columns, 293 Rabbit rows.
- **Import route details:** hidden file inputs in `HubImportsPanel` (first merge, second replace); Playwright used `filechooser` with the second hidden input via `Restore / Replace (.JSON / .ZIP)`. Inspector is a `role="region"` named `Pre-Restore Archive Inspector`; confirm button text `Confirm & Replace App Data`; feedback after restore is `Restored JSON backup "<name>".` In the clean context, hub before upload showed `0 animals · 0 breedings`, `1 species · 0 tasks`; after restore it showed `2 species · 13 tasks`, `2 photos · 626 B`.
- **Profile isolation:** `browser.newContext({viewport:{width:390,height:844}})` then `ctx.addCookies(await context.cookies())` (only the two preview auth cookies) and `page.goto(previewOrigin)`; no localStorage/IndexedDB/OPFS copied; onboarding appeared fresh. The temporary context was closed after verification.
- **Build/checks:** `npm run build` PASS on `cb8253e9b`; `dist/assets/index-B-C7Xrgp.js` sha256 `20df43d49eaef3864d12bdbcbd36ba204301dc722465bcc8b5a77715f6d3d8a6`. Docs checks run before landing: `npm run audit:docs -- --check`, `npm run verify:readmes`, `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:landing-tree` (all PASS; exact counts in the landing reply). Docs-only change; no unit test, tsc, gates or coverage rerun needed.
- **Landing:** docs commit landed through the Merge Train queue branch from `freebuff/61d61a3395ed8dab67342250`; chat branch kept.
