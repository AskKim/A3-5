SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Messy data in, clean data out — import walk

Build walked: production keeper build **92d3d2d12 / index-XKlrBaXX.js**, `builtAt`
`2026-12-29T12:25:09.574Z` (`dist/build.json`, `dev false`). The stamp applies to every row
below.

Walk date: 2026-12-29. Shape 9. Farm `Oakridge Warren`, Rabbit only, fresh empty workspace
before each file. Files were staged through the 2B hidden input
(`accept=".csv,.tsv,.txt,.json,.zip"`, `Spreadsheet or backup file`, default species `Rabbit`,
date window `All dates (no limit)`), previewed, merged, and the Herd list and Animal screens read.
One file per outside format the 2B screen names was walked end to end: CSV, TSV, text, JSON and
ZIP.

## PART 1 — FOR HUMANS

### Numbered rows

1. **Duplicates — `duplicates.csv` (clean).**
   - **Put in:** header plus six rows: `Dup Exact` / `D-001` twice (rows 2 and 3); `Case Animal` /
     `C-001` then `case animal` / `c-001` (rows 4 and 5); `Space Animal` / `S-001` then the same
     values with a trailing space on `Space Animal` and `S-001` (rows 6 and 7).
   - **App said:** preview `Active and archived animals: 3 animals · 3 active · 0 archived`;
     `1 duplicate row was dropped for ear tag D-001.`, `1 duplicate row was dropped for ear tag
     c-001.`, `1 duplicate row was dropped for ear tag S-001.` Import message: `3 new animals
     (0 parent links), 3 weights saved on the animals` and the same three duplicate warnings.
   - **Came out:** Herd list: `Case Animal` / `C-001`, `Dup Exact` / `D-001`, `Space Animal` /
     `S-001`. First-row casing kept; no duplicate animal. A second check (`same-ear-different-name.csv`,
     two names on ear tag `SH-001`) previewed 2 animals with `Two animals have the ear tag SH-001,
     so both were kept — check which one you meant.` No wrong data.

2. **Blanks — `blanks-required.csv` (clean).**
   - **Put in:** header plus row 2 with a blank name and ear tag `B-001`; row 3 with name `No Tag`
     and a blank ear tag.
   - **App said:** preview `2 animals · 2 active · 0 archived`; `The file had no name for 1
     animal(s), so the ear tag was used.` Import message: `2 new animals` with the same warning.
   - **Came out:** Herd list: `B-001` / `B-001` and `No Tag` with no ear number shown. No wrong
     data.

3. **Blanks — `empty-row.csv` (clean).**
   - **Put in:** header; row 2 `Before Empty` / `E-001`; row 3 `,,,,,,,,`; row 4 `After Empty` /
     `E-002`.
   - **App said:** preview `2 animals`; `In "empty-row.csv", 1 row named no animal and was
     skipped.` Import message: `2 new animals` with the same warning.
   - **Came out:** Herd list: `After Empty` / `E-002` and `Before Empty` / `E-001`. No wrong data.

4. **Blanks — `header-only.csv` (clean).**
   - **Put in:** the 9-column header line only.
   - **App said:** `Spreadsheet "header-only.csv" has no rows. Pick a file with animals.`;
     `Animals & Ancestors 0`; `Merge 0 Animals Into This App` was disabled.
   - **Came out:** no animal written. Clean refusal.

5. **Blanks — `no-header.csv` (safe refusal; caveat recorded).**
   - **Put in:** two Rabbit rows and no header line: row 1 `No Header One,N-001,Doe,...`; row 2
     `No Header Two,N-002,Buck,...`.
   - **App said:** `We matched 1 of 9 columns — map the remaining 8`; `Not imported: No Header One,
     N-001, 2024-01-02, Holland Lop, Chestnut, 4 lb 0 oz, Rabbit, 0.`; `no-header.csv 1 row · 9
     columns: 1 mapped, 8 not imported`; `No Name or ID column in no-header.csv. Add one, or skip
     the file.`; `Merge 0 Animals Into This App` was disabled.
   - **Came out:** no animal written. The app treats row 1 as column headings, and the preview does
     not say in words that the first animal was used as the heading row; it shows row 1's values
     under `Not imported:` and lists the file as `1 row`. Add a header and re-upload, or skip.
     Not counted as wrong data because the merge is blocked and the missing Name/ID is stated.

6. **Mixed dates — `mixed-dates.csv` (clean).**
   - **Put in:** header plus `2024-01-02` (`MD-001`), `01/02/2024` (`MD-002`), `2 Jan 2024`
     (`MD-003`), and `2024-02-31` (`MD-004`).
   - **App said:** preview and import message: `In "mixed-dates.csv", 1 birth date could not be
     read and was left blank, and 1 more could be day or month first and was read month first.
     Check the birth dates in Edit.`; `4 new animals`.
   - **Came out:** Animal screens: `MD-001` `Birth Date Jan 2, 2024`; `MD-002` `Birth Date Jan 2,
     2024`; `MD-003` `Birth Date Jan 2, 2024`; `MD-004` `Birth Date Unset`. No wrong data.

7. **Wrong types — `wrong-types.csv` row 2, words in weight (clean).**
   - **Put in:** `Words Weight` / `WT-001`, Weight `heavy`.
   - **App said:** `2 weight value(s) were not numbers and were set to 0.` (count shared with row 3);
     import message `2 weights saved` on the 4-row file.
   - **Came out:** Herd list `Words Weight` / `WT-001`, `Unweighed`. No wrong data.

8. **Wrong types — `wrong-types.csv` row 3, negative weight — defect `MESSY9-2` (wrong message; data
   clean).**
   - **Put in:** `Negative Weight` / `WT-002`, Weight `-5 lb 0 oz`.
   - **App said:** the same shared warning: `2 weight value(s) were not numbers and were set to 0.`
     There is no separate line saying the value was negative; the count lumps row 2's word `heavy`
     with row 3's negative number.
   - **Came out:** Herd list `Negative Weight` / `WT-002`, `Unweighed`. The rejection is safe, but
     `-5 lb 0 oz` is a negative number, not `not numbers`; a keeper with a minus sign is told the
     cell is not a number. **Fix:** count negative weights separately and say so (or say `not a
     usable weight`). No wrong data saved.

9. **Wrong types — `wrong-types.csv` row 4, decimal where an integer is expected (clean).**
   - **Put in:** `Decimal Legs` / `WT-003`, Legs `1.5`.
   - **App said:** `1 legs value(s) were not a small whole number and were set to 0.`; import
     message `4 new animals`.
   - **Came out:** Herd list `Decimal Legs` / `WT-003`, `4 lb 0 oz`; Animal screen `Show Legs / GC
     0 legs`. No wrong data.

10. **Wrong types — `wrong-types.csv` row 5 and `photo-text-bundle.zip` row 2, photo column holding
    text — defect `MESSY9-1` (wrong data).**
    - **Put in:** `wrong-types.csv` row 5: `Photo Text` / `WT-004`, `Photo_Count` `two`,
      `Primary_Photo_File` `cat.jpg`. Stronger bundle: `photo-text-bundle.zip` containing
      `rabbits.csv` row 2 `Photo Text,ZP-100,Doe,2024-01-02,Holland Lop,Chestnut,4 lb 0 oz,Rabbit,0,two,cat.png`
      and an actual `cat.png` image inside the ZIP.
    - **App said (CSV):** `Photos matched 0`; `No photos in this file`; warnings only for the two
      weights and the legs value. **App said (bundle):** `Photos matched 0`; `No photos in this
      file`; `1 photo(s) in "photo-text-bundle.zip" carry no ear tag the herd knows and were left in
      the ZIP.`; `Merge 1 Animal Into This App` (no photo count in the button). Import message: `1
      new animal`, `0 optimized photos`, plus the same no-ear-tag sentence.
    - **Came out:** Animal `ZP-100`: `Animal Photos (0)` / `No photos yet...`. The photo count `two`
      was silently set to 0, so `Primary_Photo_File` `cat.png` was never registered; the real
      `cat.png` in the ZIP was then treated as a photo with no matching ear tag even though the
      CSV named it and the animal's ear tag is `ZP-100`. **Control:** `photo-num-bundle.zip` with
      the same ZIP and image but `Photo_Count` `1` previewed `Incoming Animal Photos Ready to
      Optimize (1)`, `Matched 1 photo (3.0 KB raw)`, merged as `Merge 1 Animal, 1 Optimized Photos
      Into This App`, and Animal `ZP-101` showed `Animal Photos (1)` / `Cover Photo`. **Fix:** count
      a non-numeric `Photo_Count` as a bad row and warn, and do not silently drop the referenced
      primary photo when its count is unreadable. Wrong data: the referenced photo is missing and
      the warning blames the ear tag.

11. **Outside format — `rabbits.tsv` end to end (clean).**
    - **Put in:** tab-separated header plus `Tsv One` / `TS-001` / Doe / `2024-05-06` and `Tsv Two`
      / `TS-002` / Buck / `2024-05-07`.
    - **App said:** `rabbits.tsv`, `All 9 columns are mapped.`, `2 animals · 2 active`; import
      message `2 new animals (0 parent links), 2 weights saved`.
    - **Came out:** Herd list `Tsv One` / `TS-001` / Doe / `4 lb 0 oz` and `Tsv Two` / `TS-002` /
      Buck / `4 lb 2 oz`. No wrong data.

12. **Outside format — `rabbits.txt` pipe text end to end (clean).**
    - **Put in:** pipe-separated header plus `Text One` / `TX-001` / Doe / `2024-06-01` and
      `Text Two` / `TX-002` / Buck / `2024-06-02`.
    - **App said:** `All 9 columns are mapped.`, `2 animals · 2 active`; import message `2 new
      animals`.
    - **Came out:** Herd list `Text One` / `TX-001` / Doe / `4 lb 0 oz` and `Text Two` / `TX-002` /
      Buck / `4 lb 2 oz`. No wrong data.

13. **Outside format — `pedigree.json` end to end (clean).**
    - **Put in:** JSON array of four objects: `Json One` / `JS-001` twice (duplicate); `Json Bad
      Weight` / `JS-002` with `weight` `heavy` and `legs` `1.5`; `Json Bad Date` / `JS-003` with
      `dob` `2024-02-31`.
    - **App said:** `3 animals · 3 active`; `1 duplicate row was dropped for ear tag JS-001.`;
      `1 weight value(s) were not numbers and were set to 0.`; `1 legs value(s) were not a small
      whole number and were set to 0.` Import message adds `1 birth date(s) could not be read and
      were left blank. Fill them in later.`; `2 weights saved`.
    - **Came out:** Herd list `Json One` / `JS-001` / `4 lb 0 oz`; `Json Bad Weight` / `JS-002` /
      `Unweighed`; `Json Bad Date` / `JS-003` with no age and `4 lb 0 oz`. No wrong data.

14. **Outside format — `zip-bundle.zip` end to end (clean).**
    - **Put in:** a ZIP containing `rabbits.csv` with header plus `Zip One` / `ZP-001` twice and
      `Zip Two` / `ZP-002`.
    - **App said:** `rabbits.csv`; `2 animals · 2 active`; `1 duplicate row was dropped for ear tag
      ZP-001.`; import message `2 new animals` with the same warning.
    - **Came out:** Herd list `Zip One` / `ZP-001` / `4 lb 0 oz` and `Zip Two` / `ZP-002` / `4 lb
      2 oz`. No wrong data.

15. **Outside format — `photo-num-bundle.zip` control (clean).**
    - **Put in:** the same `rabbits.csv` and real `cat.png` in a ZIP, with `Photo Good` / `ZP-101`
      and `Photo_Count` `1`; this is the control for row 10.
    - **App said:** `Incoming Animal Photos Ready to Optimize (1)`; `Matched 1 photo (3.0 KB raw)`;
      `Merge 1 Animal, 1 Optimized Photos Into This App`; import message `1 optimized photos (3.0
      KB → 1.8 KB)`.
    - **Came out:** Animal `ZP-101`: `Animal Photos (1)` / `Cover Photo`. No wrong data.

### Count

- Numbered rows: **15**.
- Rows with a defect: **2** (`MESSY9-1` wrong data; `MESSY9-2` wrong message only).
- Rows that produced wrong data: **1** (`MESSY9-1`).
- Rows with clean output or a clean refusal: **13**.

## PART 2 — FOR AI AND DEVELOPERS

### Method

- Production keeper build `92d3d2d12 / index-XKlrBaXX.js` (`builtAt`
  `2026-12-29T12:25:09.574Z`, `dev false`) served from a local static server on port 3009 through
  the preview hostname.
- Each file was staged through the 2B hidden file input, read in the review panel, merged with its
  `Merge ...` button, then checked on the Herd list and Animal screen. CSV, TSV, text, JSON and ZIP
  each passed through that full path. Reset between files used a clear of origin storage and fresh
  onboarding (`Oakridge Warren`, Rabbit only, empty mode).
- Inputs that are not inline above: the CSV files used the 9-column header
  `Name,Ear_ID,Sex,DOB,Breed,Variety,Weight,Species,Legs`; the wrong-types and photo checks added
  `Photo_Count,Primary_Photo_File`. `photo-text-bundle.zip` and `photo-num-bundle.zip` each held
  `rabbits.csv` plus `cat.png`; `zip-bundle.zip` held `rabbits.csv` only.

### Source anchors

- `src/domain/importers/csvPedigreeImporter.ts` lines 448–449:
  `const photoCount = /^\d+$/.test(photoCountRaw) ? Number(photoCountRaw) : 0;` silently turns
  non-digits such as `two` into 0, with no count or warning.
- `src/domain/importers/csvPedigreeImporter.ts` line 516: `if (photoCount > 0 && primaryPhotoFile)`
  only records `state.csvPhotoRefs` when the parsed count is positive, so a text count also
  prevents the named primary file from being matched.
- `src/domain/importers/csvPedigreeImporter.ts` lines 778–800 (`stageZipPhotos`): when
  `csvPhotoRefs` does not name `cat.png`, the image falls through to the tag-guess loop and is
  reported as a photo with no known ear tag (`left++`).
- `src/domain/importers/sharedImportReaders.ts` lines 27–90 and 190–210: negative weights fail
  `isReadableWeightText`, share `badWeights` with words, and all print `weight value(s) were not
  numbers and were set to 0.`
- `src/domain/importers/pedigreeImportEngine/preview.ts` lines 115–135: a table with no Name/ID
  column gets `No Name or ID column in <file>. Add one, or skip the file.`; the CSV parser uses the
  first row as column headings.

### Limits

- The 2A own `Import Herd (.CSV)` 41/48-column path, native JSON/ZIP/SQLite restores, the single
  animal transfer packet and the 2C `.ICS` calendar import were not part of this shape-9 walk.
- Only rendered screen text and the preview/merge messages were read; downloads, backups and
  database contents were not inspected. No source code was changed and no test was added.
- Touch/keyboard layouts and mobile widths were not part of this walk.
