SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — walk rows 2 and 4 at current tip, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** Freebuff (this chat)
**Branch:** `docs/walk-rows-2-and-4-at-tip-2026-12-15`
**Base:** fresh `origin/main` at `12be65e18040092903272bd3ec2e7942f0e0c253` (`12be65e18`), fetched 2026-12-16
**Page updated:** [`../TAG_READINESS_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/TAG_READINESS_2026-12-14.md)
**Screenshots:** [`../../screenshots/walk-rows-2-and-4-at-tip-2026-12-15/`](../../screenshots/walk-rows-2-and-4-at-tip-2026-12-15/)

## PART 1 — FOR HUMANS

This is the walk of the two rows left open by the release walk: **row 2, a messy spreadsheet no
longer breaks the import**, and **row 4, CSV out writes a real file**. It was run on the built app
at **390 × 844** and **1280 × 900**, served locally with `vite preview` (not the dev server).

- **Row 2:** a messy 602 B spreadsheet **PASSES on its own** at both widths. The review listed the
  header and value problems, the receipt counted five new animals, and the herd held the correct
  five animals afterwards. A separate stray-quote file was refused with a plain sentence, and a
  stale restore refusal cleared when the CSV was picked.
- **Row 2 has one real defect, reported OPEN and not fixed:** when the good messy file is dropped
  **together with a zero-byte file**, the external importer refuses the whole drop, stages nothing
  and leaves the herd empty. IMP-622 was supposed to skip the empty file and import the others.
- **Row 4: PASS** at both widths. The export downloaded a real 41-column, 4-row CSV of 1,127 B,
  opened cleanly with a CSV parser, and re-imported into a clean workspace as 4 new animals with
  nothing left out.
- **No app code was changed.** No deploy, workflow, gate, ceiling, budget or decision file was
  touched, and no keeper data was used. Row 9 was not walked (in hand in another chat).

### Build walked

| Item | Value |
| --- | --- |
| Commit built | `12be65e18040092903272bd3ec2e7942f0e0c253` (`12be65e18`, fresh `origin/main`) |
| Command | `npm run build` in keeper direction (base `/`) |
| `dist/build.json` | `entry: assets/index-UH7OnEiy.js`, `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-16T02:27:59.165Z`, `commit: 12be65e1`, `dev: false` |
| Entry file and bytes | `assets/index-UH7OnEiy.js`, **379,555 B** |
| `verify:chunks` | PASS — 107 chunks, 629 static edges, largest code chunk 371 KiB, precache 128 entries / 4,390 KiB, boot 25 chunks / 1,212 KiB; warning names 28 hidden modules |
| Server | `npx vite preview --port 3025 --host 127.0.0.1 --strictPort --bypass-lock` at `http://127.0.0.1:3025/`; served HTML referenced `assets/index-UH7OnEiy.js` |
| Browser | Playwright Chromium 159 on Linux, fresh context per run, `serviceWorkers: 'block'`, viewports 390 × 844 and 1280 × 900 |
| Console/page errors | `[]` on every run |

### Row 2 — messy spreadsheet at both widths

The messy file was a scratch fixture, not committed: `walk24-messy-herd.csv`, **602 B**, UTF-8
byte-order mark, Windows `\r\n` line endings, nine columns, with header
`  ANIMAL  NAME , ear  tag , Breed, SEX, DOB, Weight, Weight Unit, Notes, favourite 🥕` and seven
data rows. The rows covered:

- an unquoted inch mark in a note (`5" pipe`) — IMP-621;
- a tag-only row (no name, tag `BR-2`) — IMP-625;
- a row naming nobody (no name or tag) — IMP-623;
- a long row with one extra cell on line 5 (`Long Row`, tag `BR-3`) — IMP-624;
- an impossible date `2023-02-30` and weight `-1` (both left unset, with a warning);
- a second tag-only row sharing ear tag `BR-1` (duplicate tag warning);
- a quoted note with a comma and doubled quote;
- US and European dates and text weights (`7 lb 4 oz`, `7.4`).

| Width | Review | Receipt | Herd after |
| --- | --- | --- | --- |
| 390×844 | `Staged Files (1):` — `walk24-messy-herd.csv (602 B)`; `Animals & Ancestors 5`, `Breedings / Litters 0`, `Weights & Care Logs 4`, `Matched Photos 0`; `Isolated Species Detected: Rabbit`; `We matched 8 of 9 columns — map the remaining 1`; `Not imported: favourite 🥕.`; `6 rows · 9 columns: 8 mapped, 1 not imported`; `favourite 🥕` `Unmapped` `Samples: carrot · hay`; conflict banner `Conflict Review Notice (Import Allowed Without Data Loss)` / `Detected 2 record(s) with duplicate ID/tattoo.`; four warnings (below); `Merge 5 Animals Into This App` enabled. | `Came in: 5 animal rows from a 6-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals added: 5.` / `Left out: 1 row — no animal name or ear tag, so it was skipped.` Toast: `Import worked: 5 animals and 4 weights added from Spreadsheet & JSON Pedigree Importer.` | Hub `5 animals · 0 breedings`, `1 species · 0 chores`; Herd `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Adults (5)`, `Needs Attention (2)`, `Conflicts (2)`, `Viewing 1–5 of 5`. Five animals present; `Long Row` / `BR-3` absent. |
| 1280×900 | Identical words and counts. | Identical receipt, toast and status. | Identical counts and five animals. |

**Preview warnings (same at both widths):**

1. `In "walk24-messy-herd.csv", row 5 has 10 cells but the header has 9, so the row was not imported — check for a comma that is not inside quotes.`
2. `In "walk24-messy-herd.csv", 1 rows named no animal and were skipped.`
3. `In "walk24-messy-herd.csv", 1 birth date could not be read and was left blank, and 1 more could be day or month first and was read month first.`
4. `3 animals have the ear tag BR-1, so all were kept — check which one you meant.`

**Status banner (same receipt counts plus the warnings):**

`Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (0 parent links), 4 weights
saved on the animals, 0 breedings, 0 care journal entries.` followed by the four warnings and
`Import completed with 2 record(s) needing review (2 with duplicate ID/tattoo). Profiles & pedigrees
were flagged for attention.` A second banner read `Import Conflict Alert (2 flagged records)` with
`Locate Conflicted Animals` and `Dismiss`.

**Herd checked afterwards (same at both widths, all five opened):**

| Herd row | Name / tag / sex / breed / DOB | Weight | Notes | Verdict |
| --- | --- | --- | --- | --- |
| 1 | `BR-1` / `BR-1` / Buck / New Zealand Red / DOB Mar 3, 2024 | `6 lb 0 oz` | `shared ear tag` | Kept; duplicate tagged `BR-1`; no name, named after tag as IMP-625. |
| 2 | `BR-2` / `BR-2` / Buck / New Zealand Red / DOB Dec 31, 2023 | `7 lb 6 oz` | `tag only row` | Tag-only row named `BR-2`; European date read correctly. |
| 3 | `Bramble Jr` / `BR-1` / Doe / New Zealand Red / DOB Apr 1, 2024 | `7 lb 4 oz` | `5" pipe` | Inch mark kept; US date read as 1 April; weight text read. |
| 4 | `Clover` / `CL-2` / Doe / New Zealand Red / DOB Jan 1, 2025 | `5 lb 0 oz` | `quoted, comma and "doubled" quote` | Quoted comma and doubled quote kept inside the note. |
| 5 | `Daisy` / `BR-4` / Doe / New Zealand Red / DOB Unset | `Unweighed` | `bad date and negative weight` | Impossible date blanked, `-1` weight left unset. |

The herd had `Needs Attention (2)` and `Conflicts (2)` from the two `BR-1` records; the first open
record stated `Same Rabbit ear tattoo / id “BR-1” matches: Bramble Jr (Doe)`, and Bramble Jr's
record stated `Same Rabbit ear tattoo / id “BR-1” matches: BR-1 (Buck)`. The refused row 5 was not
present and no shifted record was invented from it.

**Receipt wording note:** the fixture has **seven** data rows. The preview strip and receipt count
the parsed table as `6 rows` and `Left out: 1 row`, and the refused line 5 is named in the preview
warning and status banner instead. The receipt's `Came in: 5` and `New animals added: 5` match the
five animals actually in the herd.

### OPEN defect — zero-byte file beside a good file refuses the whole drop (IMP-622)

**Severity:** held as a real defect for row 2. No code fix was made in this docs-only pass.

**Reproduction (observed at 390 × 844 and 1280 × 900):**

1. Start a fresh empty workspace and open **Import / Export Hub → 02 · Imports**.
2. In the **External Platform Importer** (`#external-platform-importer`), select **both**
   `walk24-messy-herd.csv` (602 B) and `walk24-blank.csv` (**0 B**) in one pick.
3. Observed: the panel shows only
   `File "walk24-blank.csv" is empty (0 bytes) and cannot be imported.`
   No `Staged Files`, no preview, no `Merge` button. Herd stays `Active (0)` / `Does (0)`.
4. Picking `walk24-messy-herd.csv` alone stages it and offers `Merge 5 Animals Into This App`, so
   the good file itself is valid.

**Expected from `CSV_IMPORT_EDGE_CASES.md` — retired 2026-12-18; see docs/agent/state/fix-csv-import-four-defects.md and the
IMP-622 check:** the zero-byte file is skipped by name and the other file imports, with a warning
such as `Skipped the empty file "walk24-blank.csv", and 1 other file did import.`

**Code path seen while writing this page (not changed):**
`handleStageFiles` in `src/components/external-importer/useExternalImporterBindings.tsx` (around
line 355) calls `validateUploadFileSize` for each picked file; `validateUploadFileSize` in
`src/engine/primitives/sanitization.ts` (around line 87) returns the empty-file error for
`byteSize === 0`, and `handleStageFiles` returns before staging. That bypasses the `onEmptyFile`
sink in `src/engine/codecs/archiveAndCsvUtils.ts` (around line 326) and the IMP-622 warning in
`src/domain/importers/csvPedigreeImporter.ts` (around line 705). The findings page's fix holds in
the reader tests, but the browser picker still refuses the whole drop.

**Screenshots:** `row2-390-empty-plus-messy-refused.png`, `row2-1280-empty-plus-messy-refused.png`.

### Stray quote and stale restore refusal at both widths

- **Stray unclosed quote** (`walk24-stray-quote.csv`, 27 B, `Name,Notes` then
  `"Bramble,opened`): staged as `Staged Files (1):` / `Animals & Ancestors 0`; preview says
  `Could not read "walk24-stray-quote.csv" as a table. Check that it is a spreadsheet with a header
  row, then try again.` The button reads `Merge 0 Animals Into This App` and is disabled; Herd stays
  `Active (0)`. No crash. Note: this review sentence does not name row 2; the findings page says the
  low-level reader names the row, and the preview catch gives the generic sentence. Under the job
  rule — a refusal with a plain sentence is a pass — this is a pass.
- **IMP-619 stale restore refusal:** at both widths, picking a 9-byte non-ZIP file named
  `walk24-bad.zip` through the restore door showed
  `"walk24-bad.zip" could not be opened as a backup archive. Check that it is a complete .ZIP
  backup, or pick another backup. Nothing in your records was changed.` Then picking
  `walk24-messy-herd.csv` for the spreadsheet importer cleared that alert; the preview showed
  `Merge 5 Animals Into This App` and only the conflict notice remained. 0 console/page errors.

### Row 4 — CSV export and re-import at both widths

Source workspace: fresh empty workspace, `walk24-mixed-herd.csv` (391 B; 5 data rows: four animals
plus one species-only row) imported through the external importer. Receipt:
`Came in: 4 animal rows from a 5-row file.` / `Already in your herd: 0 matched existing animals.` /
`New animals added: 4.` / `Left out: 1 row — no animal name or ear tag, so it was skipped.`

Pressed **01 · System Backup → `Herd Records Spreadsheet (.CSV)`** at both widths. Both downloads
were named **`walk-herd-export-2026-12-16.csv`** and were byte-for-byte the same size:

| Width | File | Bytes | Columns | Data rows | Encoding / line ends | Opens? |
| --- | --- | ---: | ---: | ---: | --- | --- |
| 390×844 | `walk-herd-export-2026-12-16.csv` | **1,127 B** | **41** | **4** | UTF-8 BOM, CRLF | Yes — opened with Python `csv.reader`; header + 4 rows |
| 1280×900 | `walk-herd-export-2026-12-16.csv` | **1,127 B** | **41** | **4** | UTF-8 BOM, CRLF | Yes — same header and 4 rows |

Download feedback (same at both widths):
`Saved walk-herd-export-2026-12-16.csv to your browser's Downloads folder — 4 animal row(s) as a
spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON or
.ZIP backup for that.`

Header columns (41): `Species,Tattoo_ID,Name,Breed,Variety,Sex,Birth_Date,Status,Archived,Sire,
Sire_Tattoo_ID,Dam,Dam_Tattoo_ID,Weight,Weight_Grams,Genotype,Rufus_Intensity,
Confirmed_Carrier_Of,Suspected_Carrier_Of,Cleared_Carrier_Of,Lineage_Potential_Carriers,
Registration_No,Grand_Champion_No,Show_Legs,Cage_Location,Breeder,Owner,Photo_Count,
Primary_Photo_File,Needs_Attention,Notes,Updated_At_UTC,Ownership,Culled,Cull_Date,Cull_Reason,
Sold_Date,Sale_Price,Buyer,Deceased_Date,Death_Cause`.

The four exported rows were `Copper Creek Crimson Clover` (`NZR-202`, Doe), `Copper Creek
Firestorm` (`NZR-201`, Buck), `V3 Birch` (`V3B-4`, Buck) and `V3 Fable` (`V3F-3`, Doe). Each file
existed, had 1,127 bytes, and opened in the CSV parser with 41 cells in the header and 4 data rows
of 41 cells each.

**Re-import into a clean workspace (both widths):** the downloaded file was picked with
**02 · Imports → Import Herd Roster (.CSV)** in a fresh context reading
`0 animals · 0 breedings` / `1 species · 0 chores`. Review showed `Staged Files (1):`,
`File #1` / `(1.1 KB)`, `Animals & Ancestors 4`, `Weights & Care Logs 4`,
`Isolated Species Detected: Rabbit`, and `Merge 4 Animals Into This App` enabled. After merge:

- Receipt: `Came in: 4 animal rows from a 4-row file.` / `Already in your herd: 0 matched existing
  animals.` / `New animals added: 4.` / `Left out: 0 rows — every row had an animal name or ear
  tag.`
- Toast: `Import worked: 4 animals and 4 weights added from Spreadsheet & JSON Pedigree Importer.`
- Hub: `4 animals · 0 breedings`, `1 species · 0 chores`.
- Herd: `Active (4)`, `Archived (0)`, `Bucks (2)`, `Does (2)`, `Adults (4)`, `Viewing 1–4 of 4`,
  with rows `Copper Creek Crimson Clover` (`NZR-202`, Doe, 8 lb 4 oz), `Copper Creek Firestorm`
  (`NZR-201`, Buck, 9 lb 1 oz), `V3 Birch` (`V3B-4`, Buck, 5 lb 6 oz) and `V3 Fable` (`V3F-3`,
  Doe, 5 lb 2 oz).

**Compared with the 2026-12-15 reading** (V3 bar reproof:
`pedigree-export-2026-12-15.csv`, **1,079 B**, **41 columns**, **4 rows**):

| Reading | 2026-12-15 | 2026-12-16 at `12be65e18` | Same? |
| --- | ---: | ---: | --- |
| Columns | 41 | 41 | Yes |
| Data rows | 4 | 4 | Yes |
| Bytes | 1,079 B | 1,127 B | No — **+48 B** |

The row and column counts match the older proof. The **+48 B** comes from the fresh 4-animal
fixture having different DOB, weight and note values and current `Updated_At_UTC` timestamps than
the 2026-12-15 scratch fixture; the filename prefix is `walk-herd` (not `pedigree`) because this
workspace's organization is `Walk Herd`, not the default. The 41-column export format and the
re-import result are unchanged.

## PART 2 — FOR AI / DEVELOPERS

- **Method:** local production build on fresh `origin/main` `12be65e18`; `npm run build` followed
  by `vite preview` on port 3025. Playwright scripts ran under
  `LD_LIBRARY_PATH=$HOME/.local/pw-libs/usr/lib/x86_64-linux-gnu node /tmp/<script>.mjs`, each with
  fresh context, `serviceWorkers: 'block'`, `pageerror` and console `error` listeners. Every
  recorded run ended `ERRORS []`. SPA navigation was used after the first load so the app's
  crash-loop guard was not triggered by repeated full reloads.
- **Scratch inputs (in `/tmp`, not committed):**
  - `/tmp/walk24-messy-herd.csv` — 602 B, BOM + CRLF, 9 columns, 7 data rows.
  - `/tmp/walk24-blank.csv` — 0 B.
  - `/tmp/walk24-stray-quote.csv` — 27 B, header + unclosed quoted cell.
  - `/tmp/walk24-bad.zip` — 9 B, plain text `not a zip`.
  - `/tmp/walk24-mixed-herd.csv` — 391 B, 5 data rows (4 animals + species-only row), columns
    `Name,Tattoo,Species,Sex,Breed,DOB,Weight,Notes`.
  - Downloaded CSVs were saved under `/tmp/walk24-downloads/{390,1280}/` and parsed with Python's
    `csv.reader`; `walk-herd-export-2026-12-16.csv` was 1,127 B at both widths.
- **Selectors and flow:**
  - Onboarding: `input[autocomplete="organization"]` ← `Walk Herd`; `Continue` steps; empty mode
    `input[name="getting-started-mode"][value="empty"]`; `Finish setup`; then `Import / Export Hub`
    at `/import-export/`.
  - Row 2: external file input `#external-platform-importer input[type=file]` (first input);
    `walk24-messy-herd.csv` + `walk24-blank.csv` together; screenshot at alert; stray quote alone;
    clear staged; messy alone; merge button `/Merge \d+ Animals/i`; receipt
    `[aria-label="Import receipt"]`; Herd nav and row buttons in
    `[aria-label="Rabbit herd list"]`, detail back `button[data-back-control]`.
  - Row 4: export `Herd Records Spreadsheet (.CSV)` via `page.waitForEvent('download')`; clean
    context via native roster `Import Herd Roster (.CSV)` with `page.waitForEvent('filechooser')`;
    merge 4; receipt and Herd checked.
  - IMP-619: restore file input `input[type=file][accept*=".json,.zip"]` (second input) with
    `walk24-bad.zip`; alert read; then external CSV pick; alert cleared; merge 5.
- **Why the defect reproduces in the browser but not the IMP-622 tests:** `handleStageFiles` in
  `src/components/external-importer/useExternalImporterBindings.tsx` checks
  `validateUploadFileSize` before `UniversalPedigreeImporter.parse`; `validateUploadFileSize` in
  `src/engine/primitives/sanitization.ts` rejects `byteSize === 0`. The IMP-622 fix changed
  `extractVirtualEntries` / `parseTablePedigreeFiles` (`onEmptyFile` sink), which the reader tests
  exercise directly, but the picker never reaches that code for a zero-byte file.
- **Build and bundle numbers:** `dist/build.json` = `{"entry":"assets/index-UH7OnEiy.js",
  "appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T02:27:59.165Z","commit":"12be65e1",
  "dev":false}`; entry 379,555 B. `verify:chunks` PASS: 107 chunks, 629 static edges, 0 distinct
  cycles, largest code chunk 371 KiB, precache 128 entries / 4,390 KiB, boot 25 chunks / 1,212 KiB;
  warning names 28 hidden modules. No ceilings changed.
- **Change set:** docs and screenshots only — this page,
  `docs/agent/TAG_READINESS_2026-12-14.md` rows 2 and 4 only, `docs/README.md`,
  `docs/agent/README.md`, and 29 PNGs under
  `docs/screenshots/walk-rows-2-and-4-at-tip-2026-12-15/`. No source, test, deploy, workflow,
  gate, ceiling, budget or decision row changed. Tags/rows 1, 3, 5, 6, 7, 8, 9, 10, 11 and C11 were
  not touched. Row 9 was not walked.

### Screenshot files

All under `docs/screenshots/walk-rows-2-and-4-at-tip-2026-12-15/`, viewport captures (not full
page), 29 files:

- Row 2, 390×844: `row2-390-empty-plus-messy-refused.png`,
  `row2-390-stray-quote-refused.png`, `row2-390-stale-restore-cleared.png`,
  `row2-390-messy-review.png`, `row2-390-messy-review-bottom.png`,
  `row2-390-messy-receipt.png`, `row2-390-herd-after.png`, `row2-390-herd-list.png`,
  `row2-390-detail-bramble.png`.
- Row 2, 1280×900: `row2-1280-empty-plus-messy-refused.png`,
  `row2-1280-stray-quote-refused.png`, `row2-1280-stale-restore-cleared.png`,
  `row2-1280-messy-review.png`, `row2-1280-messy-review-bottom.png`,
  `row2-1280-messy-receipt.png`, `row2-1280-herd-after.png`, `row2-1280-herd-list.png`,
  `row2-1280-detail-bramble.png`.
- Row 4, 390×844: `row4-390-export.png`, `row4-390-export-toast.png`,
  `row4-390-reimport-review.png`, `row4-390-reimport-review-bottom.png`,
  `row4-390-reimport-receipt.png`, `row4-390-herd-after-reimport.png`.
- Row 4, 1280×900: `row4-1280-export.png`, `row4-1280-reimport-review.png`,
  `row4-1280-reimport-review-bottom.png`, `row4-1280-reimport-receipt.png`,
  `row4-1280-herd-after-reimport.png`.

### What is not proven / left open

- **OPEN:** IMP-622 picker defect described above; no fix made in this pass.
- **Not proven:** real phone/device behavior (no device claimed); row 9 two-tab paths (not walked
  here, in hand elsewhere); >10,000-row or 50 MB CSV limits; a real `.xlsx` refusal; keeper data
  (scratch fixtures only).
- **Docs-only gates** are recorded in the final handoff; no full test suite was run because no code
  changed.
