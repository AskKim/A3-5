SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# First ten minutes fresh-eyes read — 2026-12-21

**Last-Edited Timestamp:** 2026-12-22
**Job:** Fresh-eyes read of `docs/agent/state/FIRST-TEN-MINUTES-2026-12-21.md` on fresh `origin/main` `3850d31f95facd5d093c271bb672cd896a91d3f0`; fix round on 2026-12-22 rewrote the 20 broken quotes and labels in that page to current source and marked unproven counts/build entry `not in the files`, keeping steps and HOLD wording. No source, test, plan row, ceiling or other state page changed.
**Base:** first read fetched `origin/main` printed `3850d31f95facd5d093c271bb672cd896a91d3f0` (`3850d31f9`); fix round fetched `44b9675694ca5b8d7af15c79ed96c9c656b82759` (`44b967569`). The page walk base remains `dffa93d129a0b1fbf9fb26badadbfb6b075b8fab` (`dffa93d12`), merged `294cea41c`; only docs index rows and `docs/agent/state/LISTBOX-ONE-TAB-1-2026-12-21.md` moved between `992d2160e` and `3850d31f9`.

## PART 1 — FOR HUMANS

**Short answer: the walk page has 111 checkable claims. 96 HOLD, 0 BREAK and 15 unproven.**

The walk page is a good record of the four-rabbit loop. The 20 break rows from the first read were fixed in this landing: every stale quote now matches current source, and the open starter-template rejection is described as still open with the sentence the keeper now sees.

- **Starter template rejection is still open (worst stop 1).** The walk page now says the 15-column starter is still refused at 2A and quotes `"keeper-herd.csv" belongs in section 2B below if it is the 15-column starter template or another program's spreadsheet. Import Herd (.CSV) in 2A takes only the 41-column Herd export this app writes in 01 · System Backup. Nothing in your records were changed.` (`ImportExportHubScreen.tsx:569`). The 2A door still rejects it because `isHerdRosterCsvText` accepts only the 41-column roster header (`csvExport.ts:159-160`).
- **Backup wording now matches current copy.** The walk page quotes `Local Backup Copies stay in this browser.` (`backupStatus.ts:405-407`), `Backup Copies` (`HubHeader.tsx:178-185`), `Monthly Backup Copy` and `Backup Copy (Fallback)`, `No copy saved off this device yet`, and `Off-device backup recommended`.
- **CSV receipt and smaller labels now match.** The walk page quotes the toast `Herd (.CSV) import complete: ...` (`useBackupFileTransfers.ts:342-352`, sentence format at `syncAndExports.ts:466-472`) and hub feedback `Import worked: ... added from Herd (.CSV).` (`HubImportsPanel.tsx:139-156`), the new 2A paragraph, Tasks empty state, `Remove sample data`, `Bred`, Bench `Add Rabbit` / `Quick Add Rabbit` / `Entry date`, and `Download Database`.
- **What still holds.** All named screens and routes exist; the Getting Started labels, sample herd numbers (`293 animals · 327 records`), 15-column starter and 41-column roster, 2B review labels, weight conversion (`8.6` -> `8 lb 6 oz`), animal/breeding/pedigree/memo/bench/restore labels, the 01/03/Help copy fixes, and the live SQLite engine line all match current source.

**Screenshots:** no committed screenshot set exists for this walk. `git ls-files docs/screenshots` has 5 PNGs in two other folders and none for the first-ten-minutes walk; the page itself says `temporary screenshots removed` (line 123). Every step therefore rests on the page's prose observations only, not on a named screenshot. The table in Part 2 says, for each of the 24 stops, whether the current component still shows the quoted labels.

The 15 unproven claims are the walk-only outputs that have no committed fixture, CSV, ZIP, raw log or screenshot: the exact build entry, the exact walk counts and timestamps, the restored memo/task/care contents, and the historical test/bundle pass numbers from the copy-fix rows. The walk page now says `not in the files` beside those counts and the build entry.

## PART 2 — FOR AI / DEVELOPERS

### Evidence basis

- **Routes/screens named:** Getting Started is mounted by `src/App.tsx:78,647-651` from `src/components/routes/home.tsx:22-26`; Home, Dashboard, Herd, Bench, Breeding, Tasks, Pedigree, Memo and Import/Export are all in `ROUTES`/`ROUTE_VIEWS` at `src/components/routes/index.tsx:74-133`. Animal record is the Herd route (`src/components/routes/herd.tsx:16-55`).
- **Walk screenshots:** none committed. `find docs/screenshots` and `git ls-files docs/screenshots` show only `a11y-names-2026-12-21/` and `a11y-p2-desktop-targets-2026-12-21/`; no first-ten-minutes folder or file exists. Page line 123 states temporary screenshots were removed.
- **Current source drift:** first read used tree `3850d31f9`; fix round checked current `origin/main` `44b967569`; all cited source lines match there.
- **Known copy-fix commits checked:** `a386841a3` changed `backupStatus.ts`, `HubHeader.tsx`, tests, `humanAttentionRegister.ts` and docs/index; `02e09b121` changed `HubBackupPanel.tsx` and docs/index/`KNOWLEDGE_BASE.md`. Neither touched `src/App.tsx`, gates, ceilings or prompts.

### Screenshot and current-component check by stop

| Stop | Screenshot it rests on | Current component still shows the quoted labels/state? |
| --- | --- | --- |
| 1. Getting Started Step 1 | None — prose only | Yes — device line, `Details`, `Been here before?`, `Keep My Workspace`, Name helper hold (`C28`-`C30`). |
| 2. Getting Started Step 2 | None — prose only | Yes — text, `Keep Rabbit`, `293 animals · 327 records`, `1 of 11` hold (`C31`-`C33`). |
| 3. Getting Started Step 3 | None — prose only | Yes — default sample/recommended and import option labels hold (`C34`-`C35`). |
| 4. Import/Export top | None — prose only | Yes — engine line and intro paragraph hold (`C36`-`C37`). |
| 5. 2A and 2B | None — prose only | Yes — 2A/2B headings, current 2A paragraph and controls hold (`C20`, `C38`-`C39`). |
| 6. 2A starter file alert | None — prose only | Yes — page states 2A still refuses it and quotes the current sentence with file and line (`C09`-`C10`). |
| 7. Starter download notice | None — prose only | Yes — notice, 15 columns, 3 examples and filename hold (`C40`-`C41`). |
| 8. 2B review panel | None — prose only | Yes for labels/format; exact observed counts are unproven (`C42`-`C45`). |
| 9. Hub/01 backup status | None — prose only | Yes — current status words, Backup Copies and vault kind labels hold (`C46`-`C52`). |
| 10. Home | None — prose only | Yes — current banner and buttons hold (`C53`-`C54`). |
| 11. Herd | None — prose only | Yes — current app banner copy; COI row format holds with unproven values (`C55`-`C56`). |
| 12. Animal record | None — prose only | Yes for labels/formats; initial weight value is unproven (`C57`-`C61`). |
| 13. Log weight or care | None — prose only | Yes — form labels, placeholders and 8.6 conversion hold (`C62`-`C63`). |
| 14. Tasks | None — prose only | Yes — current empty state and toolbar labels hold (`C64`-`C65`). |
| 15. Dashboard Rabbit Hub | None — prose only | Yes — current `Remove sample data` label and other labels/formats hold (`C66`-`C71`). |
| 16. Breeding Record | None — prose only | Yes — current `Bred` option and other labels hold (`C72`-`C73`). |
| 17. Pedigree | None — prose only | Yes for labels/formats; observed counts are unproven (`C74`-`C76`). |
| 18. Memo | None — prose only | Yes — intro, `Saved`, `Formatted View`, 50,000-char footer hold (`C77`). |
| 19. Bench | None — prose only | Yes — current `Add Rabbit` / `Quick Add Rabbit` / `Entry date` labels hold; observed values unproven (`C78`-`C81`). |
| 20. 03 Exporters / 01 buttons | None — prose only | Yes — current 03/01 copy holds and `Download Database` is current; historical `Complete Archive` stays only as history (`C82`-`C84`). |
| 21. Two CSVs | None — prose only | Yes — exporter card, 15 vs 41 columns and filename format hold (`C85`-`C86`). |
| 22. 01 extra controls | None — prose only | Yes — offloaded/sync/connect labels hold (`C87`). |
| 23. Restore check | None — prose only | Yes for labels/copy; observed card values are unproven (`C88`-`C89`). |
| 24. CSV back in | None — prose only | Yes — review/mapping labels and current receipt hold (`C90`-`C92`). |

### Claims and verdicts

| ID | Page lines | Claim | Verdict | Evidence |
| --- | --- | --- | --- | --- |
| `C01` | 9, 123, 124 | Named base commits exist (`dffa93d12`, `294cea41c`, `458682476`, `96b4869a6`, `41205d421`, `c9bf15e9e`, `e6a6b8e83`). | HOLD | `git cat-file -t` returned `commit` for every named hash. |
| `C02` | 9-12, 116 | Original walk landing was read-only; no app code/copy/test/gate/ceiling/prompt changed by the walk commit. | HOLD | `git show --stat 15c4506d6` lists only the state page and the three docs index files. |
| `C03` | 10, 116 | Build was dev preview base `/A3-5/`, entry `assets/index-Dmu4SGBA.js` (page marks it not in the files), served on port 3000, Chromium Playwright 390 × 844, fresh empty storage. | unproven | No build output, raw run log or screenshot is committed; `vite` exists in `package.json` but the historical entry hash is not in the tree; page now marks the entry not in the files. |
| `C04` | 16-20, 111 | Full loop ran end to end; ZIP restore brought back animals, task, weight entry and note whole. | unproven | No committed temporary ZIP/CSV, screenshot or raw output; page says temp files removed. |
| `C05` | 18, 111 | Restore receipt format `Restored 4 animals (4 active, 0 archived) & 0 photos from ZIP backup.` | HOLD | `collectionBackupImportActions.ts:192` formats `Restored ... & N photo(s) from ... backup.`; `helpers.ts:655-660` formats `N animals (N active, N archived)`. |
| `C06` | 18, 28, 32, 36-41, 112 | CSV is a roster-only round trip by design: 4 animals/links/weights return, tasks/care logs do not. | HOLD | `csvExport.ts:100-142` has no task/care/weight-log columns; `platformImportApply.test.tsx:421-478` covers roster columns only. |
| `C07` | 28, 36, 111-112 | Exact CSV round-trip counts were `4 animals`, `4 parent links`, `4 weights`, `0 tasks`, `0 care journal entries`; page marks these counts not in the files. | unproven | No keeper CSV or raw run output is committed; the design supports the shape, not the observed counts; page marks them not in the files. |
| `C08` | 20, 74, 76, 109 | Typing `8.6` in `lb + oz (10.5)` saved and showed `8 lb 6 oz`. | HOLD | `weightInput.ts:38,134-143` parses `8.6` as 8 lb 6 oz; `helpers.ts:974-993` formats `8 lb 6 oz`. |
| `C09` | 26, 59, 119 | 2A starter-template alert now says `"keeper-herd.csv" belongs in section 2B below if it is the 15-column starter template or another program's spreadsheet. Import Herd (.CSV) in 2A takes only the 41-column Herd export this app writes in 01 · System Backup. Nothing in your records were changed.` | HOLD | Fix landed: page lines 26, 59 and 119 quote `ImportExportHubScreen.tsx:569` with the file and line; the starter template is still refused (`C10`). |
| `C10` | 26, 59, 119, 127 | 2A still rejects the 15-column starter template and the next job remains open. | HOLD | `csvExport.ts:159-160` accepts only the 41-column header; rejection path is `ImportExportHubScreen.tsx:560-572`. |
| `C11` | 27, 68-69, 120, 123 | Current backup words are `No copy saved off this device yet`, `Off-device backup recommended`, `Backup Copies`, `Monthly Backup Copy` and `Backup Copy (Fallback)`. | HOLD | Fix landed: page lines 27, 68-69, 120 and 123 quote the current strings (`backupStatus.ts:469,513`; `HubHeader.tsx:178-205`; `backupVault.ts:77`; `UnifiedBackupVaultPanel.tsx:40`); old words remain only in the labelled old-to-new mapping at line 123. |
| `C12` | 68-69, 123 | Backup status watches saved/restored files only, separate from local snapshot counts. | HOLD | `backupStatus.ts:450-469` reads `LastBackupMeta`/restore state; local counts come from `HubHeader.tsx:178-185` and `UnifiedBackupVaultPanel.tsx:152-156`. |
| `C13` | 27, 68, 123 | New copy says `No copy saved off this device yet` and `Off-device backup recommended`. | HOLD | `backupStatus.ts:469,483,513`; `HubHeader.tsx:199-205`. |
| `C14` | 27, 68, 123 | Current detail copy says `Local Backup Copies stay in this browser.` | HOLD | Fix landed: page lines 27 and 123 match `backupStatus.ts:404-407`. |
| `C15` | 28, 36, 101, 112 | Current CSV receipt is toast `Herd (.CSV) import complete: ...` and hub feedback `Import worked: ... added from Herd (.CSV).` | HOLD | Fix landed: page lines 28, 101, 108 and 112 quote `syncAndExports.ts:466-472` and `HubImportsPanel.tsx:139-156`; observed counts marked not in the files. |
| `C16` | 32, 122 | `Herd (.CSV)` is animals only by design: 41-column roster, current weight only, no task/care/weight-log rows; whole workspace comes from ZIP/JSON/SQLITE. | HOLD | `csvExport.ts:100-142,163-166`; `HelpDocumentationModal.tsx:105-120`; `backupArchive.ts:545-546`. |
| `C17` | 36, 43, 122 | 01 header now says Herd CSV is not a backup and cannot be restored; button title says not restorable. | HOLD | `HubBackupPanel.tsx:195-199,429`. |
| `C18` | 36, 122 | Before the fix, 01 called the CSV a `self-contained system backup file` and `the same records in a spreadsheet`. | HOLD | Historical text exists at `dffa93d12:src/components/hub/HubBackupPanel.tsx:185-187`. |
| `C19` | 37, 43 | Help Backups quotes match and those Help lines already matched at the walk base. | HOLD | Current `HelpDocumentationModal.tsx:105-120`; `git show dffa93d12:...HelpDocumentationModal.tsx` lines 101-116 have the same Complete/Database/Herd/CSV statements. |
| `C20` | 38, 57, 122 | Import screen 2A says `Import Herd (.CSV) reads only the 41-column Herd (.CSV)...` and names the 15-column starter direction in 2B. | HOLD | Fix landed: page lines 38 and 57 quote the full rendered `HubImportsPanel.tsx:525-533` text. |
| `C21` | 32, 38, 63, 101 | Review `Weights and care` carries `N care logs · N scheduled tasks`; source comment says a spreadsheet weight adds no care row. | HOLD | `ImportPreviewSection.tsx:130-137` (comment lines 131-132). |
| `C22` | 39, 43, 93, 121 | 03 intro now says `A spreadsheet is not a backup... use Complete Backup (.ZIP) in Backup.` | HOLD | `ExportersSection.tsx:119-123`. |
| `C23` | 39, 43, 93, 121, 124 | Before fix, 03 said `Complete Archive (.ZIP)`; `Complete Archive` is gone from current UI. | HOLD | Historical text at `dffa93d12:src/components/importExport/ExportersSection.tsx:123`; current UI has no `Complete Archive` string. |
| `C24` | 40 | `HERD_ROSTER_CSV_HEADERS` has 41 columns from `Species` to `Death_Cause`, including `Weight`/`Weight_Grams`; no task/care/weight-log columns; `exportAnimalsCsv` is documented as a CSV of animal records. | HOLD | `csvExport.ts:100-142,163-166`; node probe printed `roster headers 41`. |
| `C25` | 40 | ZIP README lists `pedigree-backup.json` as the full database and `records/animals.csv` as the spreadsheet roster. | HOLD | `backupArchive.ts:545-546` (current line adds cold-store wording after the quoted prefix). |
| `C26` | 40-41 | Round-trip tests named `csvSelfExportRoundTrip.test.ts` and `platformImportApply.test.tsx` check the roster columns. | HOLD | Both files exist; `platformImportApply.test.tsx:421` has `CSV-ROUNDTRIP-1: the app's own roster export imported back whole`; `csvSelfExportRoundTrip.test.ts:179-196` covers all 41 headers. |
| `C27` | 43, 56 | Over-promising 01 header was fixed; Help/button title still say CSV cannot be restored/not restorable; 2A reads the app's own roster. | HOLD | `HubBackupPanel.tsx:195-199,429`; `HelpDocumentationModal.tsx:110,120`; `HubImportsPanel.tsx:525-535`; historical old header `dffa93d12` lines 185-187. |
| `C28` | 49-50 | Step 1 shows `Desktop or laptop · plenty of room for large herds` with `Details`. | HOLD | `DeviceCapabilityCard.tsx:238,280`. |
| `C29` | 49-50 | Step 1 shows `Been here before?`, `Keep My Workspace`, `Name` and `Leave this blank to keep My Workspace.` | HOLD | `GettingStartedScreen.tsx:257,426-431,460-470`; `onboarding.ts:139` sets default name. |
| `C30` | 49-51 | Getting Started screen is mounted on a fresh workspace. | HOLD | `App.tsx:78,647-651`; `routes/home.tsx:22-26`. |
| `C31` | 51-52 | Step 2 shows the pick-species sentence and `Keep Rabbit`. | HOLD | `GettingStartedScreen.tsx:259,493-495`. |
| `C32` | 51-52 | Step 2 shows `Sample herd: 293 animals · 327 records`. | HOLD | `GettingStartedScreen.tsx:166-184,503-506`; node probe of `buildSampleDataForSpecies('Rabbit')` returned 293 animals and 327 records (feed module hidden). |
| `C33` | 51-52 | Step 2 shows `1 of 11 selected. At least one species is required.` | HOLD | `GettingStartedScreen.tsx:510`; node probe printed 11 predefined species profiles. |
| `C34` | 53-54 | Step 3 defaults to `Explore with a sample herd`, marked `Recommended`, with `Finish with sample herd`. | HOLD | `GettingStartedScreen.tsx:254-262,543-560` (CSS uppercases `Recommended`). |
| `C35` | 53-54 | Step 3 offers `Import my records` / description, then button changes to `Finish and open Import`. | HOLD | `GettingStartedScreen.tsx:617-625,670-673`. |
| `C36` | 55-56 | Step 4 first line is `Offline-First Local Ownership · Engine: Local SQLite (WASM + IndexedDB)`. | HOLD | `HubHeader.tsx:123`; `webSqliteAdapter.ts:208` returns that engine name while SQLite is active (fallback is `Local IndexedDB Store`). |
| `C37` | 55-56 | Step 4 intro paragraph matches `Collaborate across multiple devices... export open formats.` | HOLD | `HubHeader.tsx:131-134`. |
| `C38` | 57-58 | Step 5 shows `2A · Native Restore, Merge & Herd CSV`, `Import Herd (.CSV)` and `Download Starter CSV Template`. | HOLD | `HubImportsPanel.tsx:328,493`; `ArchiveStagingSection.tsx:42`. |
| `C39` | 57-58 | Step 5 2B shows `2B · Other Platform Spreadsheets & JSON`, `Import from a file`, `CSV, JSON or ZIP`, another `Download Starter CSV Template` and `Choose files to import`. | HOLD | `HubImportsPanel.tsx:899-900`; `ExternalImporterHeader.tsx:28`; `csvPedigreeImporter.ts:831`; `ArchiveStagingSection.tsx:42,85`. |
| `C40` | 61-62 | Step 7 notice matches `Downloaded free-pedigree-starter-template.csv with all 15 columns and 3 example animals... upload it from this screen.` | HOLD | `useExternalImporterBindings.tsx:233`; `csvStarterTemplate.ts:18-19`. |
| `C41` | 61-62 | Step 7 starter template is `free-pedigree-starter-template.csv`, 15 columns, 3 example animals. | HOLD | `csvStarterTemplate.ts:21-37` (15 headers), `:68-120` (3 rows), `:127-130` (Rabbit filename). |
| `C42` | 63-64 | Step 8 shows `File type / Spreadsheet or backup file` and `Default Species (Pick from list or type custom)`. | HOLD | `PlatformSpeciesSelector.tsx:55,90`; `csvPedigreeImporter.ts:692`. |
| `C43` | 63-64 | Step 8 shows `All 15 columns are mapped.` and `Add Another File (#2)`. | HOLD | `ImportMappingSection.tsx:108-112`; `ArchiveStagingSection.tsx:88` (one staged file -> `#2`). |
| `C44` | 63-64 | Step 8 shows `Weights and care / N care logs · N scheduled tasks`. | HOLD | `ImportPreviewSection.tsx:130-137`. |
| `C45` | 63-64 | Step 8 showed `4` weights, `0 care logs`, `0 scheduled tasks` for the four-rabbit file; page marks these counts not in the files. | unproven | No `keeper-herd.csv` or raw preview output is committed; temp files removed; page marks them not in the files. |
| `C46` | 68, 120 | Hub shows `Local Backups 2 Backup Copies` beside `1 saved locally · 1 rolling`. | HOLD | Fix landed: page lines 68, 120 and 123 quote `HubHeader.tsx:178-185`. |
| `C47` | 68-69, 120 | Hub shows `Backup Status / Off-device backup recommended / Last: No copy saved off this device yet`. | HOLD | Fix landed: page lines 68-69 and 120 quote `HubHeader.tsx:198-205` and `backupStatus.ts:469`. |
| `C48` | 68-69, 120 | 01 shows `No copy saved off this device yet` and `Last backup: No copy saved off this device yet`. | HOLD | Fix landed: page lines 68-69 and 120 quote `HubBackupPanel.tsx:233-242` and `backupStatus.ts:469,513`. |
| `C49` | 68, 120 | 01 shows a `Local Backups (4)` heading/list. | HOLD | `UnifiedBackupVaultPanel.tsx:150-156` renders `Local Backups ({totalEntries})`. |
| `C50` | 68, 120 | 01 lists a `Monthly Backup Copy` local backup and `Backup Copy (Fallback)` entries. | HOLD | Fix landed: page lines 68, 120 and 123 quote `backupVault.ts:77` and `UnifiedBackupVaultPanel.tsx:40`. |
| `C51` | 68, 120 | Monthly detail line format `Local backup · v6 · 4 animals · 0 photos · 2.2 KB · Scheduled 30-day automatic backup`. | HOLD | `UnifiedBackupVaultPanel.tsx:401-406` renders `Local backup · vN · ... · bytes · note`; monthly note exists at `useIdleMaintenance.ts:113`. Exact date/bytes are unproven (`C96`). |
| `C52` | 68, 120 | After download, status showed `Protected & Current` and `Last: ... (.ZIP)`. | HOLD | `HubHeader.tsx:200,205`; `backupStatus.ts:465-466` formats date/time plus `(.ZIP)`; exact timestamp unproven (`C96`). |
| `C53` | 70-71 | Home banner says `No copy saved off this device yet`. | HOLD | Fix landed: page line 70 quotes `HomeSpeciesScreen.tsx:452-456` and `backupStatus.ts:513`. |
| `C54` | 70-71 | Home banner buttons are `Save a backup`, `Open Backups`, `Remind me in 24 hours`; device notice repeats. | HOLD | `HomeSpeciesScreen.tsx:468,477,486`; `DeviceCapabilityCard.tsx:238,280`. |
| `C55` | 72-73 | Herd app banner says `No copy saved off this device yet` with the current detail sentence. | HOLD | Fix landed: page line 72 quotes the app-level banner `App.tsx:1241-1255` with `backupStatus.ts:407,513`; COI rows hold. |
| `C56` | 72-73 | Herd list rows show `COI 0.0% · 2/14` / `COI 0.0% · 0/14`. | HOLD | `HerdListCard.tsx:392-393` renders `COI ${coiPercent.toFixed(1)}% · ${known}/14`; observed values are unproven. |
| `C57` | 74-75 | Animal record shows `Breeder: Not recorded · Owner: Not recorded` and `Wright COI`. | HOLD | `AnimalProfileView.tsx:632-634,828`. |
| `C58` | 74-75 | Animal record shows `0.00% (Outcross)` and `0/14 3-gen ancestors named (0%) · incomplete pedigree`. | HOLD | `AnimalProfileView.tsx:833-840`; observed values unproven. |
| `C59` | 74-75 | Animal record shows `Show Legs / GC / 2 legs / 2 legs to GC`. | HOLD | `AnimalProfileView.tsx:855`; `showResults.ts:437,451` produce `N legs to GC`; observed leg count unproven. |
| `C60` | 74-75 | Animal record shows `Weights & Care Journal (0 entries)` and `No care or weight entries yet. Use Log weight or care above to add the first entry.` | HOLD | `HerdCareJournal.tsx:202,606`; shows module is hidden by default (`moduleHiderIds.ts:201`). |
| `C61` | 74-75 | Top of animal record showed `Weight / 8 lb 4 oz`. | unproven | `AnimalProfileView.tsx:821-824` and `helpers.ts:974-993` support the label/format; no committed fixture proves the initial 8 lb 4 oz value. |
| `C62` | 76-77 | Step 13 form shows `Care or weight log entry type` (default `Weight Check`), weight placeholder `e.g. 10.5 or 10#5 (10 lb 5 oz)`, unit `lb + oz (10.5)`, `Short note (optional)` and its placeholder. | HOLD | `HerdCareJournal.tsx:276,338,373-376`; `HerdScreen.tsx:691`; `weightInput.ts:38`; `WeightUnitSelect.tsx:27`. |
| `C63` | 76-77 | Step 13 saving `8.6` changes the weight to `8 lb 6 oz`. | HOLD | `weightInput.ts:134-143`; `helpers.ts:974-993`; `HerdCareJournal.tsx:363`. |
| `C64` | 78-79 | Tasks empty state says `No tasks yet — press Add Task above to add one.` | HOLD | Fix landed: page line 78 quotes `TasksScreen.tsx:568-570`. |
| `C65` | 78-79 | Tasks toolbar shows `Breeding Tick Sheet`, `Print task list` and `Clear outdated and overdue tasks`. | HOLD | `BreedingTickSheetPrintButton.tsx:94`; `TasksPrintButton.tsx:66`; `TasksScreen.tsx:463` (disabled when no outdated tasks at :460). |
| `C66` | 80-81 | Dashboard strip says `Rabbit Herd / 4 (4 active)`. | HOLD | `SpeciesPulseStrip.tsx:99-102` renders `${species} Herd` plus `${animals.length} (${activeHerdCount} active)`; observed 4/4 state unproven. |
| `C67` | 80-81 | Dashboard shows `Delete All Rabbit Records (6)`. | HOLD | `SpeciesDashboardOverlays.tsx:400` renders `Delete All ${species} Records (${totalRecordCount})`; exact count 6 unproven without a fixture. |
| `C68` | 80-81 | Dashboard shows `Clear Non-Testing Data (4 rabbits, 1 task, 1 care log)`. | HOLD | `SpeciesDashboardOverlays.tsx:389`; `speciesRecordBreakdown.ts:20-52` emits `N rabbits, N tasks, N care logs`; observed counts unproven. |
| `C69` | 80-81 | Dashboard shows `Backup Rabbit (.ZIP)` and `Add sample data`. | HOLD | `SpeciesDashboardOverlays.tsx:329,458`. |
| `C70` | 80-81 | Dashboard shows `Remove sample data (unavailable: no sample records)`. | HOLD | Fix landed: page line 80 matches `SpeciesDashboardOverlays.tsx:315-317`. |
| `C71` | 80-81 | Dashboard note says `Only empty species can be fully removed. Delete or migrate all 6 Rabbit records first if you want to remove this species.` | HOLD | `SpeciesDashboardOverlays.tsx:416-417` dynamic template; exact 6 count unproven. |
| `C72` | 82-83 | Step 16 intro says `Pick a Buck and a Doe, or type a new name, to log the pairing and schedule tasks.`; both parents show `Or type a new name`; preview says `Schedule tasks` / `To preview the tasks, pick a Buck and a Doe.`, with `Initial Status` label. | HOLD | `PairingLoggerSection.tsx:212-217,286,340,403,506,127`; `genetics` is hidden by default (`moduleHiderIds.ts:197`, `:760-764`), so the `geneticsOn` variant is off. |
| `C73` | 82-83 | Initial Status offers `Bred`, `Planned pairing`, `Pregnancy check / confirmed pregnant`. | HOLD | Fix landed: page line 82 quotes `PairingLoggerSection.tsx:413-419`. |
| `C74` | 84-85 | Pedigree shows `Inbreeding (COI): 0.00% (Outcross) · Known 3-Gen: 2/14 (14%)`. | HOLD | `PedigreeControlsPanel.tsx:165-175` dynamic format; observed values unproven. |
| `C75` | 84-85 | Pedigree shows `Not eligible for ARBA show registration yet — 2/14 Gen 1–3 ancestors named` and the `Type Sire... blocks nothing else...` sentence. | HOLD | `PedigreeControlsPanel.tsx:433-442`; observed 2/14 unproven. |
| `C76` | 84-85 | Pedigree shows `13 things to fix in the 3-gen tree`, `Target 4-Gen (showing 3-Gen)`, the long `Set an animal's own parents...` direction, `Edit Subject Fields`, `Dim Unique`, `Fit`, `100%`. | HOLD | `PedigreeCanvas.tsx:482-484,543-545,562-564,575,592`; `PedigreeControlsPanel.tsx:409,480`; observed 13 and zoom state unproven. |
| `C77` | 86-87 | Memo shows `Permanent local scratch pad for rabbit notes... Saved automatically on this device.`, `Saved`, `Formatted View`, `0 / 50,000 chars · Plain text only (scripts disabled)`. | HOLD | `SpeciesMemoScreen.tsx:283-284,343,360,615-616`; `speciesMemo.ts:23` sets 50,000. |
| `C78` | 88-89 | Bench shows `QUICK UPDATES` (CSS uppercase), intro, `Herd Group`, `All Active Stock (fed and cared for)`, `Quick Jump / Filter`, `Bench Queue: 4 animals`, `Same Wt`, `Save & Stay`, `Save & Next Animal`, `Working on ... · #1 of 4`, `Current: 5 lb 0 oz`. | HOLD | `BenchScreen.tsx:524,537,615,623,634,761,840-843,996,1017,1294,1316`; observed queue values unproven. |
| `C79` | 88-89 | Bench shows `Add Rabbit` (header button; opens `Quick Add Rabbit`). | HOLD | Fix landed: page line 88 quotes `BenchScreen.tsx:549` and `BenchQuickAddModal.tsx:256`. |
| `C80` | 88-89 | Bench shows `Entry date`. | HOLD | Fix landed: page line 88 quotes `BenchScreen.tsx:556`. |
| `C81` | 88-89 | Bench showed `Bench Queue: 4 animals`, `Working on Maple Hill Clover · #1 of 4`, `Current: 5 lb 0 oz`; page marks these values not in the files. | unproven | Formatters at `BenchScreen.tsx:761-762,840-843,996` support the shapes; no fixture/raw output proves those values; page marks them not in the files. |
| `C82` | 93-94 | 03 intro says `use Complete Backup (.ZIP) in Backup.` | HOLD | Fix landed: page line 93 quotes `ExportersSection.tsx:119-123`; historical `Complete Archive` stays only at lines 39, 121 and 124. |
| `C83` | 93-94 | 01 shows `Complete Backup (.ZIP)`, `Timestamped Full Backup (.JSON)`, `Database Only (.JSON, Skip Photos)`, `Herd (.CSV)`, `Photos Folder Backup (0) (.ZIP)`. | HOLD | `HubBackupPanel.tsx:389,404,420,436,460`; `binder-export` is hidden by default (`moduleHiderIds.ts:157`), so the button text is `Complete Backup (.ZIP)`. |
| `C84` | 93-94, 121 | 01 shows `Download Database`. | HOLD | Fix landed: page lines 94 and 121 quote `HubBackupPanel.tsx:482`. |
| `C85` | 95-96 | 01 has `Herd (.CSV)`; 03 card shows `Export Rabbit Herd (.CSV)`, `Excel / Google Sheets / LibreOffice`, `.CSV`, the RFC-4180 description and `Schema: Species · ID`. | HOLD | `HubBackupPanel.tsx:436`; `exporters/registry.ts:98-108`; `ExportersSection.tsx:248-272`; `exporterLabels.ts:39-44`. |
| `C86` | 95-96 | Starter template has 15 columns; downloaded `Herd (.CSV)` had 41 columns and filename `willow-creek-rabbitry-export-2026-12-21.csv`. | HOLD | `csvStarterTemplate.ts:21-37`; `csvExport.ts:100-142`; `csvExport.ts:79-93` and `useHubBackupActions.ts:797-800` build `${workspaceSlug}-export-${date}.csv`; actual file bytes unproven (`C96`). |
| `C87` | 97-98 | 01 shows `Offloaded animals (0)`, `Sync folder for extra backups`, `Connect Backup Folder`. | HOLD | `UnifiedBackupVaultPanel.tsx:171,220,325`; count 0 unproven. |
| `C88` | 99-100 | Step 23 offers `Merge (.JSON / .ZIP)` and `Restore / Replace (.JSON / .ZIP)`; check card shows `Replace all data in this app`, `What replacing will change`, current/incoming comparison and `Confirm & Replace App Data` / `Cancel`. | HOLD | `HubImportsPanel.tsx:417,438,544-546,635-651,705,790-823`; merge confirmation is at :706. |
| `C89` | 99-100 | Restore check showed `Willow Creek Rabbitry`, current `0 animals`, incoming `4 animals` and `4 more animals`; page marks these counts not in the files. | unproven | Card formatting at `HubImportsPanel.tsx:647-651,795-808` matches; no walk ZIP/fixture or screenshot preserves those values; page marks them not in the files. |
| `C90` | 101-102 | Step 24 review shows `Herd Review`, `This app's own CSV`, `Animals & Ancestors`, `Weights and care`, and `All 41 columns are accounted for: 38 mapped, 3 rebuilt by the app.` | HOLD | `ExternalImporterHeader.tsx:28,31`; `ImportPreviewSection.tsx:105-137`; `ImportMappingSection.tsx:110-112`; derived-column count covered by `csvColumnMapper.ts:428` and tests. |
| `C91` | 101-102 | Hub line shows `1 species · 0 tasks` and CSV import adds no care journal entries. | HOLD | `HubHeader.tsx:156-158`; CSV headers have no task/care rows (`csvExport.ts:100-142`). |
| `C92` | 101-102 | CSV re-import showed `4 new animals`, `4 parent links`, `4 weights`, `0 tasks`, `0 care journal entries`; page marks these counts not in the files. | unproven | No exported CSV or raw run output retained; design supports the shape (`C06`), exact counts unproven; page marks them not in the files. |
| `C93` | 108 | Result table Bring herd in shows `Active (4)` and says all weights/4 parent links present. | HOLD | `HerdScreen.tsx:1462` renders `Active (${activeCount})`; observed state unproven. |
| `C94` | 109 | Result table Use for day shows `Weights & Care Journal (1 entry)`, `1 open · 0 done`, `Open Tasks / 1`. | HOLD | `HerdCareJournal.tsx:190-203`; `TasksScreen.tsx:414`; `SpeciesPulseStrip.tsx:128-131`; observed day state unproven. |
| `C95` | 110 | Result table filenames and status: `pedigree-archive-2026-12-21-032008.zip`, `willow-creek-rabbitry-export-2026-12-21.csv`, `Protected & Current`. | HOLD | `useHubBackupActions.ts:359-360`; `syncAndExports.ts:1034-1036`; `csvExport.ts:79-93`; `HubHeader.tsx:200`. |
| `C96` | 110 | ZIP was 4,452 B, CSV 1,316 B, and backup time was `3:20 AM`; restored timestamp matched; page marks these sizes not in the files. | unproven | No files or raw output committed; temp files removed (page line 117); page marks them not in the files. |
| `C97` | 111 | ZIP restore brought back the task, care log and `Memo Pad: Foundation doe`. | unproven | No restored workspace fixture or screenshot committed; restore format holds at `C05`. |
| `C98` | 117, 123 | Temporary walk files were removed; no walk screenshot is committed. | HOLD | `git ls-files docs/screenshots` has 5 files in two unrelated folders; no `first-ten`/`keeper-herd`/`first-ten-backup` file is tracked. |
| `C99` | 16, 118 | Exact loop identity: workspace `Willow Creek Rabbitry`, Rabbit only, four named rabbits with tags/sex, weight `8.6`, task `Weigh Juniper` due 2026-12-21 category Care linked to Juniper. | unproven | No committed fixture/CSV/raw output; page line 117 says files removed. |
| `C100` | 119 | ORIGIN split: 2B `Choose files to import` mapped all 15 columns; re-importing 41-column CSV showed `This file is the app's own herd roster export.`, `38 mapped, 3 rebuilt` (`Lineage_Potential_Carriers, Photo_Count, Primary_Photo_File`), and returned `0 tasks`/`0 care journal entries`. | HOLD | `ArchiveStagingSection.tsx:85`; `ImportMappingSection.tsx:111,154`; `csvColumnMapper.ts:428`; `csvExport.ts:100-142`; the stale old 2A alert is `C09`. |
| `C101` | 123 | Simple old-to-new backup mappings hold: `No backup file saved yet`/`Never backed up` -> `No copy saved off this device yet`; `Backup Recommended` -> `Off-device backup recommended`; default/branch detail and HubHeader null fallback -> `No copy saved off this device yet`. | HOLD | New strings at `backupStatus.ts:469,483,490-491,513`; `HubHeader.tsx:201,205`; old UI strings absent from `src/`. |
| `C102` | 123 | Elsewhere and hub details quote `Local Backup Copies stay in this browser. Download...` / `Local Backup Copies stay in this browser. Press...`. | HOLD | Fix landed: page line 123 right sides match `backupStatus.ts:404-407`. |
| `C103` | 123-124 | Backup copy-fix scope: copy only in `backupStatus.ts` and `HubHeader.tsx` (plus tests/register/page/index); no banner timing/count/`src/App.tsx`/gate/ceiling/prompt change. | HOLD | `git show --stat a386841a3` lists only those source/test/docs files; `backupStatus.ts:450-515` keeps the same state branches. |
| `C104` | 123 | Post-fix 390 × 844 look quotes `2 Backup Copies`, `Monthly Backup Copy`, `Backup Copy (Fallback)` and `Local Backup Copies stay in this browser.` | HOLD | Fix landed: page line 123 matches `HubHeader.tsx:178-185`, `backupVault.ts:77`, `UnifiedBackupVaultPanel.tsx:40` and `backupStatus.ts:404-407`. |
| `C105` | 123 | Post-fix look used fresh workspace `Copy Check Farm` with `Copy Check Doe`, measured `docW 380` / `winW 390`, no clipped words; Settings showed the same reminder; page marks fixture/measurements not in the files. | unproven | No screenshot/raw measurement committed; temp screenshots removed; current Settings renders `backupStatus.headline`/detail (`SettingsOverviewPanel.tsx:374-380`) but the fixture/measurement cannot be rechecked; page marks them not in the files. |
| `C106` | 123-124 | Copy-fix checks passed: 49 focused tests, lint, gates, bundle-budget, specific entry/KiB numbers, 390 × 844 no-overflow read; page marks these check numbers not in the files. | unproven | No raw test or bundle output is committed; historical pass claims were not rerun in this read; page marks them not in the files. |
| `C107` | 124 | 01 CSV copy fix: current header says CSV is not a backup/cannot be restored, 03 uses `Complete Backup (.ZIP)`, old phrases absent; commit touched only HubBackupPanel plus docs/index/KNOWLEDGE_BASE. | HOLD | `HubBackupPanel.tsx:195-199`; `ExportersSection.tsx:119-123`; `git show --stat 02e09b121`; old phrases absent from UI source. |
| `C108` | 124 | 01 copy-fix 390 × 844 read (`docW 380`/`winW 390`), lint/gates/bundle-budget pass and 134/4919/127/4607 KiB numbers; page marks measurements and check numbers not in the files. | unproven | No committed raw build/bundle output; current read did not rebuild or remeasure; page marks them not in the files. |
| `C109` | 126 | Named check commands exist: `npm run knowledge:write`, `verify:gates`, `verify:landing-tree`, `git diff --check`, `node prompts/preflight/uni/scripts/gen-preflight.mjs`, `npm run preflight:lint`. | HOLD | `package.json` defines the scripts; `prompts/preflight/uni/scripts/gen-preflight.mjs` exists. |
| `C110` | 126 | Historical walk check runs all passed; no coverage run/live deploy. | unproven | No committed raw output records those historical command results; not rerun at the walk. |
| `C111` | 127 | Next job: starter template rejection in 2A/2B is still open; 03 dead name, 01 CSV over-promise and backup status contradiction are fixed. | HOLD | 2A rejection remains (`ImportExportHubScreen.tsx:560-572`, `csvExport.ts:159-160`); 01/03/backup copy fixes are present in current source (`C17`, `C22`, `C13`). |

### Counts

- Total claims: **111**
- HOLD: **96**
- BREAK: **0**
- unproven: **15** — `C03`, `C04`, `C07`, `C45`, `C61`, `C81`, `C89`, `C92`, `C96`, `C97`, `C99`, `C105`, `C106`, `C108`, `C110`

### NEXT

- **NEXT** — starter-template rejection: the walk page now says 2A still refuses the 15-column starter template and quotes the current `belongs in section 2B below...` sentence with `ImportExportHubScreen.tsx:569`; `isHerdRosterCsvText` still accepts only the 41-column roster header (`csvExport.ts:159-160`). Fix in a later code round.

### Commands run on `3850d31f9`

| Command | Exit code | Result |
| --- | --- | --- |
| `git fetch origin +refs/heads/main:refs/remotes/origin/main` and `git rev-parse origin/main` | 0 | Printed `3850d31f95facd5d093c271bb672cd896a91d3f0`; fast-forwarded this branch from `992d2160e` to that tip. |
| `npm run rules:load` | 0 | Loaded binding rules and wrote the session receipt. |
| `npm run verify:live-docs` | 0 | Passed with the findings page and three index rows in place. |
| `npm run verify:docs` | 0 | Passed. |
| `npm run audit:docs -- --check` | 0 | Passed. |
| `npm run verify:agent-doc-links` | 0 | Passed. |
| `npm run verify:gates` | 0 | Passed. |
| `npm run verify:landing-tree` | 0 | Passed. |
| `node prompts/preflight/uni/scripts/gen-preflight.mjs` | 0 | Manifest valid; generated files in sync. |
| `npm run preflight:lint` | 0 | Passed. |
| `git diff --check` | 0 | Clean. |
