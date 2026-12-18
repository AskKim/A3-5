SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A new keeper's first ten minutes — import flow, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Idle job 7 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): *A new keeper's first ten minutes: import, add, breed, weigh, print, export. Done when the file lists every point where a keeper would stop and ask a question.*

This page holds **only the import flow**. One job row per chat is the owner's rule, so add, breed, weigh, print and export are not walked here.

**Tier A, look-and-record. I changed no code and no copy. No gate, ceiling, budget, test or count moved.** Any fix a finding suggests is a separate job.

### How I walked

On the production keeper build at **390 × 844** in the preview browser, from a fresh workspace with **no animals**: Getting Started (Rabbit, blank name) → `Import my records` → the Import / Export Hub → `Download Starter CSV Template` → selected that exact downloaded file (`free-pedigree-starter-template.csv`, 626 B, 3 example rows) in the External Platform Importer → reviewed the preview and column mapping → `Merge 3 Animals Into Workspace` → Herd and the Oakridge Thunder record to see what was written. I did nothing else. The 11 screenshots are in [`docs/agent/state/new-keeper-first-ten-minutes-2026-12-15/`](../state/new-keeper-first-ten-minutes-2026-12-15/); each finding names its screenshot.

### The stopping points, worst first

**1. The app's own sample file writes three example animals into the real herd, and the only warning is cut off on screen.** *(Flow steps 6–8: after the file is picked, in the preview, and on the final button.)*
- **Exact words on screen:** the download notice says `Downloaded free-pedigree-starter-template.csv with standard columns (Name, Ear_ID, Sex, DOB, Breed, Variety, Weight, Sire_ID, Dam_ID, Reg_No, GC_No) and 3 linked sample rows. Fill it out in Excel or Google Sheets, then upload it using Universal Pedigree / Spreadsheets.` The preview shows `free-pedigree-starter-template.csv` · `3 rows · 15/15 mapped`; the Notes row shows `Matched` and `Samples: Example sire row (overwrite or delete before fin · Example dam row (overwrite or delete before fina · Example offspring referencing Sire_ID OR-101 and`. The button says `Merge 3 Animals Into Workspace`. After the tap: `Import receipt — Spreadsheet & JSON Pedigree Importer`, `Rows added: 3 · Rows matched: 0 · Rows skipped: 0`, `Import worked: 3 animals and 3 weights added from Spreadsheet & JSON Pedigree Importer.` Herd shows `Active (3)` with `Oakridge Clover OR-102`, `Oakridge Thunder OR-101`, `Oakridge Willow OR-205`; the record says `Notes: Example sire row (overwrite or delete before final import)`.
- **What a novice would guess:** the "3 linked sample rows" are examples the app will ignore, or that it will ask before keeping them. Or that uploading the file as-is is a safe way to try the import, because the notice says to fill it out and upload it and never says to delete the sample rows first.
- **What is actually true:** all three rows are saved as normal Active animals in the real herd, with the example sentence as the animal's Notes, `Grand Champion #GC-881 (3 legs)`, `Registration / GC REG-1042 · GC-881`, and the two parent links (Willow's sire and dam are Thunder and Clover). Nothing marks them as sample or test data, and nothing on that screen offers an undo. The only "delete before final import" warning sits inside the CSV's Notes column; the preview cuts that sample value at about 48 characters, so `before final import` never shows on screen.
- **Screenshots:** [06-column-mapping.png](../state/new-keeper-first-ten-minutes-2026-12-15/06-column-mapping.png) · [07-merge-button.png](../state/new-keeper-first-ten-minutes-2026-12-15/07-merge-button.png) · [08-after-merge.png](../state/new-keeper-first-ten-minutes-2026-12-15/08-after-merge.png) · [09-herd-after-import.png](../state/new-keeper-first-ten-minutes-2026-12-15/09-herd-after-import.png) · [11-animal-record-notes.png](../state/new-keeper-first-ten-minutes-2026-12-15/11-animal-record-notes.png)

**2. `Merge (.JSON / .ZIP)` or `Restore / Replace (.JSON / .ZIP)`: no default and no plain answer.** *(Flow step 2.)*
- **Exact words on screen:** `Inspect and restore native .JSON, .ZIP (Complete or Photos-Only), or raw .SQLITE backups. Import the app’s own Herd Records Spreadsheet (.CSV) here; other programs’ spreadsheets go in 2B below.` Buttons: `Merge (.JSON / .ZIP)` and `Restore / Replace (.JSON / .ZIP)`. Small print: `Photos-Only (.ZIP) archives hydrate cleanly onto matching animals in Merge mode without overwriting existing herd records. Full Replaces automatically create a local safety backup first.`
- **What a novice would guess:** "Merge" means only photos or combining, and "Restore / Replace" might wipe the herd; `hydrate` and `Full Replaces` mean nothing; which one do I press for a backup file? There is no "recommended" mark and nothing here says what Merge does to an animal already in the herd.
- **What is actually true:** Merge opens a Pre-Restore Inspector and then `Confirm & Merge Into Workspace`; its preview says a matched record is replaced only when the file copy is newer, otherwise the copy already here stays. Replace opens a Replace Impact Summary, promises `A safety backup of your current workspace is saved first.` and asks `Confirm & Replace Workspace Data`. The screen says none of this until after a file is picked, and does not say either is safe on an empty workspace. (Read from `HubImportsPanel.tsx` and its preview copy; this walk did not open the backup path.)
- **Screenshot:** [02-imports-2a-2b.png](../state/new-keeper-first-ten-minutes-2026-12-15/02-imports-2a-2b.png)

**3. Two CSV doors and three names for one reader.** *(Flow steps 2–4.)*
- **Exact words on screen:** 2A heading `2A · Native Restore, Merge & Herd Roster CSV`; `Import Herd Roster (.CSV) reads the Herd Records Spreadsheet this app writes in 01 · System Backup. It opens in the review panel below before anything is written. Kintracs, ZooEasy, Hutch, Everbreed, CattleMax and other programs’ spreadsheets stay in 2B below.` 2B heading `2B · OTHER PLATFORM SPREADSHEETS & JSON`; `Other programs’ spreadsheets and JSON pedigrees. The app’s own Herd Records Spreadsheet (.CSV) is imported in 2A above.` Panel: `External Platform Importer`, `Other platforms · CSV · JSON`; `Imports other programs’ spreadsheets — Kintracs / ZooEasy / Hutch / Everbreed / CattleMax multi-generation CSV/TSV/pipe files (UTF-8, UTF-16, or Windows-1252) — and generic JSON pedigrees. For the app’s own Herd Records Spreadsheet (.CSV), use Import Herd Roster (.CSV) in 2A above.` `Source Platform` shows `Spreadsheet & JSON Pedigree Importer`; `Default Species (Pick from list or type custom)` shows `Rabbit`; the file button is `Select CSV / JSON / .ZIP File(s)`. The download notice says `upload it using Universal Pedigree / Spreadsheets.`
- **What a novice would guess:** the app's own CSV must go through the 2A button, and my file from Excel or Google Sheets is an "other program" file for 2B; which button imports the starter template? Is `Spreadsheet & JSON Pedigree Importer` the source platform for an Excel file? Does `Default Species` override the species in my file? None of Kintracs, ZooEasy, Hutch, Everbreed, CattleMax, `CSV/TSV/pipe`, `UTF-16`, `Windows-1252`, `generic JSON pedigrees` or `WebP-optimized` is a word a new keeper knows.
- **What is actually true:** 2A's `Import Herd Roster (.CSV)` hands the file to the same spreadsheet reader in 2B (`nativeCsvSeed` in `ImportExportHubScreen.tsx`; read from source, not clicked in this walk), so both CSV buttons open the same review panel; the starter template downloads from 2B. The notice's `Universal Pedigree / Spreadsheets` is a hardcoded name in `useExternalImporterBindings.tsx:643`; nothing on screen is called that. `Default Species` is the fallback for a row with no Species value; the file's `Species` column (`Rabbit`) wins, and the preview shows `Isolated Species Detected: Rabbit`.
- **Screenshots:** [02-imports-2a-2b.png](../state/new-keeper-first-ten-minutes-2026-12-15/02-imports-2a-2b.png) · [03-importer-download-button.png](../state/new-keeper-first-ten-minutes-2026-12-15/03-importer-download-button.png)

**4. `Download Starter CSV Template` only downloads a file; the screen does not say where it went or how to bring it back.** *(Flow steps 3–4.)*
- **Exact words on screen:** button `Download Starter CSV Template`; after the tap, the same notice quoted in finding 1. It lists 11 of the 15 columns (`Name` through `GC_No`); `Species`, `Genotype`, `Legs` and `Notes` are in the file but not in the notice. The only next button on screen is `Select CSV / JSON / .ZIP File(s)`; the notice names `Universal Pedigree / Spreadsheets`.
- **What a novice would guess:** the tap imports the file or opens a picker; the file is inside the app now; the next button is called `Universal Pedigree / Spreadsheets`; or the job is done.
- **What is actually true:** it downloads `free-pedigree-starter-template.csv` (626 B) to the browser's Downloads folder and nothing is staged or imported. At 390 px no path is shown; on a phone the file is in Files → Downloads. The keeper must leave the app, fill it out, come back, tap `Select CSV / JSON / .ZIP File(s)` and pick the file from Downloads. The file has all 15 columns: `Name, Ear_ID, Sex, DOB, Breed, Variety, Weight, Sire_ID, Dam_ID, Reg_No, GC_No, Species, Genotype, Legs, Notes`.
- **Screenshots:** [03-importer-download-button.png](../state/new-keeper-first-ten-minutes-2026-12-15/03-importer-download-button.png) · [04-starter-template-downloaded-notice.png](../state/new-keeper-first-ten-minutes-2026-12-15/04-starter-template-downloaded-notice.png)

**5. `Merge 3 Animals Into Workspace` writes the herd in one tap; the receipt's words are unexplained and no receipt path leads to the animals.** *(Flow steps 7–8.)*
- **Exact words on screen:** button `Merge 3 Animals Into Workspace`; after the tap `Import receipt — Spreadsheet & JSON Pedigree Importer`, `Rows added: 3 · Rows matched: 0 · Rows skipped: 0`, `Close Receipt`; status `Spreadsheet & JSON Pedigree Importer import complete: 3 new animals (2 parent links), 3 weights saved on the animals, 0 breedings, 0 care journal entries.` and `Import worked: 3 animals and 3 weights added from Spreadsheet & JSON Pedigree Importer.`
- **What a novice would guess:** "Merge" is a preview step or asks a confirmation question or can be undone; `Rows matched: 0` and `Rows skipped: 0` mean nothing was merged or something was skipped; and where do I go to see the animals?
- **What is actually true:** one click commits immediately; there is no confirmation dialog and the preview is cleared. `Rows matched` is the number of existing workspace animals matched by ID or tattoo (0 in an empty herd). `Rows skipped` is the number of rows in an animal table that named no animal and were left behind by the reader (0 here). The receipt has no button to open the herd; the way there is the top `Herd` link. The animals are in Herd under `Active (3)`.
- **Screenshots:** [07-merge-button.png](../state/new-keeper-first-ten-minutes-2026-12-15/07-merge-button.png) · [08-after-merge.png](../state/new-keeper-first-ten-minutes-2026-12-15/08-after-merge.png) · [09-herd-after-import.png](../state/new-keeper-first-ten-minutes-2026-12-15/09-herd-after-import.png)

**6. `Weights & Care Logs 3` becomes `Weights & Care Journal (0 entries)`: the weights arrive on the animal, not in the journal.** *(Flow steps 5–9.)*
- **Exact words on screen:** preview card `Weights & Care Logs`, `3`, `0 care logs · 0 scheduled chores`; status `3 weights saved on the animals ... 0 care journal entries` and `3 weights added from Spreadsheet & JSON Pedigree Importer.` The record shows `Weight` `9 lb 4 oz`, then `Weights & Care Journal (0 entries)`, `Log Weight / Care`, `No care or weight entries yet. Use Log Weight / Care above to add the first entry.`
- **What a novice would guess:** the import will bring three care-log entries, or the journal should show them after import; `No care or weight entries yet` makes a keeper think the weights did not arrive.
- **What is actually true:** each weight is saved in the animal's own `Weight` field (Thunder 9 lb 4 oz, Clover 8 lb 12 oz, Willow 6 lb 8 oz); no care-log rows are added, so the journal stays empty. The preview card's big number is the count of animals with a weight, and its own sub-line says `0 care logs`.
- **Screenshots:** [05-staged-file-preview-top.png](../state/new-keeper-first-ten-minutes-2026-12-15/05-staged-file-preview-top.png) · [10-animal-record-oakridge-thunder.png](../state/new-keeper-first-ten-minutes-2026-12-15/10-animal-record-oakridge-thunder.png) · [11-animal-record-notes.png](../state/new-keeper-first-ten-minutes-2026-12-15/11-animal-record-notes.png)

**7. Getting Started: `Import my records` says `HerdBoss` and `another file`; the default card is the sample herd.** *(Flow step 1.)*
- **Exact words on screen:** `Choose how to start`; `Explore with a sample herd` / `RECOMMENDED` / `293 demo animals · 327 demo records across 1 species.`; `Add your first animal`; `Import my records` / `Finish setup and open Import / Export to bring in a backup, a HerdBoss export or another file.` The button reads `Finish setup` while the sample card is selected and `Finish and open Import` once `Import my records` is selected.
- **What a novice would guess:** `Import my records` opens a file picker now; `HerdBoss` is something I must have; is my spreadsheet "another file"? The big recommended card may be the safe default, and a keeper who does not read carefully loads 293 demo animals.
- **What is actually true:** selecting `Import my records` saves an empty Rabbit workspace (0 animals) and opens the Import / Export Hub at the Imports section, with the banner `Workspace ready. Choose a file or platform to import your records.` Nothing is imported yet and no file picker opens. The sample card would load 293 demo animals instead.
- **Screenshot:** [01-getting-started-step3.png](../state/new-keeper-first-ten-minutes-2026-12-15/01-getting-started-step3.png)

**8. Column mapping: 15 raw headers, `Matched` badges and a long option list; "Adjust any column mapping" reads like required work.** *(Flow step 6.)*
- **Exact words on screen:** `We matched all 15 spreadsheet columns`; `Adjust any column mapping below before merging. Sample cell values are shown for each header.`; `free-pedigree-starter-template.csv`, `3 rows · 15/15 mapped`. Headers: `Name`, `Ear_ID`, `Sex`, `DOB`, `Breed`, `Variety`, `Weight`, `Sire_ID`, `Dam_ID`, `Reg_No`, `GC_No`, `Species`, `Genotype`, `Legs`, `Notes`; badge `Matched`. Selects show `Animal Name`, `Ear ID / Tattoo / Tag`, `Sex / Gender`, `Birth Date (DOB)`, `Breed`, `Variety / Color`, `Weight`, `Sire (Father / Buck)`, `Dam (Mother / Doe)`, `Registration No.`, `Grand Champion No.`, `Species`, `Genotype / Color Code`, `Show Legs`, `Notes / Comments`; first option `-- Ignore / Do not import --`; other options include `Paternal Grandsire (PGS)`, `Rufus Intensity`, `Confirmed Carrier Of`.
- **What a novice would guess:** I must check or set each of the 15; `Ear_ID`, `DOB`, `GC_No`, `Genotype`, `Legs`, `Sire_ID`, `Dam_ID` and `Matched` are unknown words; does `Sire` mean something different from `Buck`; is `-- Ignore / Do not import --` the current state?
- **What is actually true:** all 15 columns are already mapped and the keeper can leave every dropdown as it is; the current value is the field name, not Ignore. `Matched` is the app's automatic match. The `Samples:` line for Notes is cut off before the warning words `before final import` (see finding 1).
- **Screenshot:** [06-column-mapping.png](../state/new-keeper-first-ten-minutes-2026-12-15/06-column-mapping.png)

**9. The download notice stays above the import receipt, telling the keeper to upload after the import is done.** *(Flow step 8.)*
- **Exact words on screen:** after the import, above the receipt: `Downloaded free-pedigree-starter-template.csv ... Fill it out in Excel or Google Sheets, then upload it using Universal Pedigree / Spreadsheets.` followed by `Import receipt — Spreadsheet & JSON Pedigree Importer` and `Rows added: 3 ...`
- **What a novice would guess:** my upload did not go through, or I still have to fill out and upload the template.
- **What is actually true:** the notice is the download confirmation and the import never clears it; it stays until the page is reloaded or the template is downloaded again. Nothing is wrong with the import: the receipt and Herd show 3 animals.
- **Screenshot:** [08-after-merge.png](../state/new-keeper-first-ten-minutes-2026-12-15/08-after-merge.png)

**10. `Inspect ZIP Manifest & Detected Columns (1 tables)` on a CSV file.** *(Flow step 7.)*
- **Exact words on screen:** the button above the commit button: `Inspect ZIP Manifest & Detected Columns (1 tables)`.
- **What a novice would guess:** I uploaded the wrong file; why does it talk about a ZIP; do I need a ZIP? `1 tables` reads oddly.
- **What is actually true:** it is an optional collapsible diagnostics panel; a CSV produces `1` detected table and no ZIP is involved. Opening it shows the header summary and `Copy QA Schema Report`. The wording does not change for a CSV. (Button read on screen; panel read from source; not opened in this walk.)
- **Screenshot:** [07-merge-button.png](../state/new-keeper-first-ten-minutes-2026-12-15/07-merge-button.png)

**11. `Isolated Species Detected: Rabbit` and `Herd Lifecycle Classification: 3 Active · 0 Non-Active / Archived`.** *(Flow step 5.)*
- **Exact words on screen:** `Isolated Species Detected: Rabbit`; `Herd Lifecycle Classification: 3 Active · 0 Non-Active / Archived`; `Deceased, sold, retired, or ancestor-only records are automatically tagged as Archived (retained for pedigrees, excluded from active workspace tasks).`; button `Review Active / Archived (3)`.
- **What a novice would guess:** "isolated species" sounds like the rabbit data is separated or in quarantine; "lifecycle classification" sounds like a choice or a warning that my 3 animals may be archived; `ancestor-only` is unknown.
- **What is actually true:** no choice is needed. The three rows have no deceased, sold, retired or archived flag, so all three import Active; `Isolated Species Detected: Rabbit` names the species the reader found in the file. `Review Active / Archived (3)` is an optional list of the three names. (The review button was not opened in this walk.)
- **Screenshot:** [06-column-mapping.png](../state/new-keeper-first-ten-minutes-2026-12-15/06-column-mapping.png)

### Same stopping points in the order a keeper meets them

1. Getting Started Step 3 → finding 7.
2. Import / Export Hub, 2A and 2B → findings 2 and 3.
3. `Download Starter CSV Template` → findings 4 and 3.
4. Finding the file in Downloads and editing it → finding 4.
5. Picking the file: staged tray, count cards, species and lifecycle → findings 6 and 11.
6. Column mapping → findings 8 and 1.
7. `Inspect ZIP Manifest...` and the commit button → findings 10, 5 and 1.
8. After the tap: receipt, status and notice → findings 5, 9 and 1.
9. Herd and the animal record → findings 6 and 1.

### What this page does not do

- It fixes nothing and chooses no wording. Every fix is a separate job.
- It does not walk job 7's other five flows: add, breed, weigh, print, export.
- It does not judge the backup Merge / Restore path, the Inspect panel, the Active / Archived review list or hidden modules; those were only read in source and not opened.
- It does not prove a real phone or a real screen reader. See Part 2.

## PART 2 — FOR AI / DEVELOPERS

### Build and method

- **Branch and base:** `freebuff/936a42ff61eb9e4debc40194`, `HEAD` `9f03f3e96`. That merge has `origin/main` `7c8ccdfcd` as its first parent; the only other commits are the docs-only `docs/phone-notes-2026-12-15` queue parent `82d8e53e8`. Keeper build, base `/`.
- **Build:** `npm run build`, exit 0. `dist/build.json`: `commit: 9f03f3e9`, `entry: assets/index--tRr0QeW.js`, `builtAt: 2026-12-15T19:03:30.247Z`, `appVersion: 0.1.0-alpha.3`. Vite PWA precache: 129 entries / 4321.25 KiB.
- **Server:** a static copy of `dist/` on `0.0.0.0:3022` (python `http.server`; the published pages are prerendered directories), behind the chat preview host `pv-936a42ff61eb-agent37-3d81407f-d88d-4b49-86ef-432189fc1b4c.freebuff.site`. The ticketed browser tab was driven with Playwright at viewport **390 × 844**.
- **What the browser reported:** the cloud browser's own user agent read `Chrome 158 · Windows · Chromium`, and the app showed its `Desktop & Laptop Class` / `~16 GB browser RAM` card. This is a 390 px layout in a desktop browser, not mobile emulation or a real phone.
- **Fresh workspace:** a fresh preview-browser profile. Getting Started Step 1 left the name blank (`My Workspace`); Step 2 left only `Rabbit` ticked; Step 3 chose `Import my records`. The Hub showed `Workspace Records 0 animals · 0 breedings`, `1 species · 0 chores`. After import, Herd showed `Active (3)` and `Viewing 1–3 of 3`.
- **File:** the exact file downloaded by `Download Starter CSV Template`: `free-pedigree-starter-template.csv`, 626 B, UTF-8 BOM, 15 columns, 3 rows, uploaded unchanged. The downloaded copy and the working-copy parse are not committed; only screenshots are.
- **Console / network:** only the two tunnel-caused errors named in `FREEBUFF.md` §4.1 — `manifest.webmanifest → 403` on first load and the `static.cloudflareinsights.com/beacon.min.js` CSP block. No app console error; every app asset answered 200.

### Finding-to-source map

- **Finding 7 (Getting Started):** `src/components/GettingStartedScreen.tsx:482-500` (`Import my records`, `HerdBoss`), `:541-544` (`Finish and open Import`), `:260` (`if (chosenMode === 'import') onOpenImport()`); `src/App.tsx:917-919` (`completeGettingStarted`, `openImportExportHub("imports")`).
- **Findings 2 and 3 (2A / 2B and CSV doors):** `src/components/hub/HubImportsPanel.tsx:242-252` (2A heading and description), `:331-366` (Merge / Restore buttons), `:401` (`Import Herd Roster (.CSV)`), `:409-413` (Herd Roster CSV paragraph), `:425-427` (`Photos-Only ... hydrate ... Full Replaces`), `:712-718` (2B heading and copy), `:744` (`nativeCsvSeed` passed to `ExternalImporterPanel`); `src/components/ImportExportHubScreen.tsx:543-560` (`handleNativeCsvFilePicked` → `nativeCsvSeed`, so the 2A CSV button seeds the 2B reader); `src/domain/importers/csvPedigreeImporter.ts:642` (`name: 'Spreadsheet & JSON Pedigree Importer'`), `:785` (the Kintracs / ZooEasy / Hutch / Everbreed / CattleMax sentence); `src/components/ExternalImporterPanel.tsx:5` (HerdBoss).
- **Findings 1, 4 and 9 (template, notice, commit):** `src/domain/importers/csvStarterTemplate.ts:20-34` (15 headers), `:81,98,115` (the three `Example ...` notes; 81 and 98 say `(overwrite or delete before final import)`); `src/components/external-importer/useExternalImporterBindings.tsx:642-644` (`template.headers.slice(0, 11)` and the hardcoded `Universal Pedigree / Spreadsheets` version), `:650-736` (`handleCommit` runs straight from the click and does not clear `templateNotice`), `:705-714` (receipt counts), `:133-141` (`countSkippedImportRows`); `src/components/external-importer/ImportCommitSection.tsx:118-133` (the commit button; no confirmation dialog); `src/components/ExternalImporterPanel.tsx:43-68` (receipt); `src/components/ImportExportHubScreen.tsx:541` (`Import worked` feedback); `src/components/hub/HubImportsPanel.tsx:85-102` (`describeImportApplied`).
- **Finding 6 (weights vs care journal):** `src/components/external-importer/ImportPreviewSection.tsx:94-104` (`Weights & Care Logs`; the number is animals with `weightGrams > 0`, the sub-line is `care logs`); `src/components/herd/HerdCareJournal.tsx:465` (empty journal sentence).
- **Finding 8 (mapping):** `src/components/external-importer/ImportMappingSection.tsx:99-102` (`We matched all 15 ...`), `:185-201` (`Samples:` line), `:217-232` (selects and `-- Ignore / Do not import --`); `src/domain/importers/csvColumnMapper.ts:466` (`sanitizeSingleLineText(raw, 48)` cuts the sample value).
- **Finding 10 (ZIP Manifest wording):** `src/components/external-importer/ImportCommitSection.tsx:52` (`Inspect ZIP Manifest &amp; Detected Columns`).
- **Finding 11 (species and lifecycle):** `src/components/external-importer/ImportPreviewSection.tsx:122` (`Isolated Species Detected`); `src/components/external-importer/ImportReviewSection.tsx:82-88` (lifecycle heading and note), `:101-106` (`Review Active / Archived`).

### Screenshots (all at 390 × 844, keeper build)

Under [`docs/agent/state/new-keeper-first-ten-minutes-2026-12-15/`](../state/new-keeper-first-ten-minutes-2026-12-15/):

- `01-getting-started-step3.png` — Step 3 `Choose how to start`, the three cards and `Finish setup`.
- `02-imports-2a-2b.png` — the Hub at the Imports section: 2A and the top of 2B.
- `03-importer-download-button.png` — 2B `External Platform Importer` with `Select CSV / JSON / .ZIP File(s)` and `Download Starter CSV Template`.
- `04-starter-template-downloaded-notice.png` — after the download: the green notice under the buttons and no staged file.
- `05-staged-file-preview-top.png` — after picking the file: staged tray and the four preview count cards.
- `06-column-mapping.png` — `Isolated Species Detected: Rabbit`, the 15-column mapping card with `Matched` badges and truncated Notes samples, and the lifecycle card.
- `07-merge-button.png` — the `Inspect ZIP Manifest...` row and `Merge 3 Animals Into Workspace`.
- `08-after-merge.png` — receipt and lingering download notice after the import; preview gone.
- `09-herd-after-import.png` — Herd `Active (3)` with the three Oakridge animals.
- `10-animal-record-oakridge-thunder.png` — the record top: `Weight 9 lb 4 oz`, `Registration / GC REG-1042 · GC-881`, `Show Legs / GC 3`.
- `11-animal-record-notes.png` — `Weights & Care Journal (0 entries)`, the empty-journal sentence, `Grand Champion #GC-881 (3 legs)`, and `Notes: Example sire row (overwrite or delete before final import)`.

### Limits

- Only the import flow was walked; job 7's other five flows (add, breed, weigh, print, export) are not done.
- One viewport (390 × 844) in one cloud browser tab whose user agent was desktop Chrome on Windows; no 1280 walk, no real phone, no touch-emulated layout, no screen reader, no offline or network-cut pass, no hidden modules.
- The backup Merge / Restore path was not opened; its post-pick behaviour is from source and preview copy. The Inspect panel, the `Review Active / Archived (3)` list and the `Source Platform` list were not opened.
- The sample template was uploaded unchanged by design. A keeper's own filled-out file was not tested.
- No code, copy, gate, ceiling, budget, test or count changed. The files are this page, 11 screenshots, the `docs/README.md` row and the `bo` wire entry.
