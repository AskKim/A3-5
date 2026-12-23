SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# IMPORT-WALK-1, 2026-12-22: a messy CSV through the real import screens

**Order:** IMPORT-WALK-1
**Last-Edited Timestamp:** 2026-12-22
**Base:** `origin/main` `b70cf3da0` from `AskKim/A3-5`, checked out to `work/import-walk-1`. While this branch sat in the queue, `origin/main` moved to `3ff8b1daa` (including MESSY-IMPORT-1 duplicate-row work); this branch merged it before landing.
**Build walked:** local keeper build, `npx vite build --base /`, served on base `/` with `vite preview` and shown through the chat browser at 390x844 and 1280x900.
- Before the fixes: `dist/assets/index-CBu5NUXy.js` (4603.18 KiB precache, 127 entries).
- After the fixes: `dist/assets/index-CnOBKPz7.js`.

## PART 1 — FOR HUMANS

I built a messy CSV and imported it through the app's own screens on a fresh workspace with Rabbit only and no sample herd. The app was reached at `/import-export/` after choosing "Import my records" on onboarding.

### The file used

The file is [inputs/messy-herd.csv](./walk-import-1-2026-12-22/inputs/messy-herd.csv). It has the 41-column Herd header plus two extra columns (`Extra_Note`, `Another_Extra`) and 6 data rows:

1. `Bramble` (`BR-1`), Doe, `03/04/2023`, weight 8.5, notes "first copy".
2. `Bramble` (`BR-1`), Doe, `03/04/2023`, weight 8.5, notes "exact duplicate row".
3. A row with no name and no ear tag (blank name), notes "blank name row".
4. `Clover` (`BR-3`), Doe, birth date `not-a-date`, notes "bad date row".
5. `Fern` (`BR-4`), Buck, breed `Unicorn`, notes "unknown breed row".
6. `Hazel` (`BR-5`), Doe, `06/07/2024`, weight 7.2, notes "clean row".

The refusal file is [inputs/keeper-notes.pdf](./walk-import-1-2026-12-22/inputs/keeper-notes.pdf), a plain non-CSV file with a PDF name and two lines of text.

### What the keeper saw, step by step

- **2A Import Herd (.CSV) refused the file with extra columns and pointed to 2B.** The alert said: `"messy-herd.csv" belongs in section 2B below if it is the 15-column starter template or another program's spreadsheet. Import Herd (.CSV) in 2A takes only the 41-column Herd export this app writes in 01 · System Backup. Nothing in your records were changed.` The herd stayed at 0. Screenshot: [01-2A-refused-extra-columns-390.webp](./walk-import-1-2026-12-22/screens/01-2A-refused-extra-columns-390.webp).
- **2B accepted the file and showed the preview.** `6 rows · 43 columns: 38 mapped, 3 rebuilt by the app, 2 not imported`; `Not imported: Extra_Note, Another_Extra`; 4 animals; 2 weights; 0 care logs; 0 tasks; species Rabbit. The merge button said `Merge 4 Animals Into This App`.
- **Warning cards before the fixes** (at 390 and 1280, [02-warning-cards-390.webp](./walk-import-1-2026-12-22/screens/02-warning-cards-390.webp), [03-warning-cards-1280.webp](./walk-import-1-2026-12-22/screens/03-warning-cards-1280.webp)):
  - `In "messy-herd.csv", 1 rows named no animal and were skipped.` (wrong grammar).
  - `In "messy-herd.csv", 1 birth date could not be read and was left blank, and 4 more could be day or month first and were read month first.` (no animal named, no next step, and the duplicate row counted among the 4).
  - `Two animals have the ear tag BR-1, so both were kept — check which one you meant.` This was false: the review list held one `Bramble (BR-1)`, not two.
- **Review list:** 4 animals, 4 active, 0 archived: `Bramble (BR-1)`, `Clover (BR-3)`, `Fern (BR-4)`, `Hazel (BR-5)`.
- **Merge and receipt (before the fixes):** `Import receipt — Spreadsheet or backup file`: `Came in: 5 animal rows from a 6-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals added: 4.` / `Left out: 1 row — no animal name or ear tag, so it was skipped.` Screenshots: [04-receipt-1280.webp](./walk-import-1-2026-12-22/screens/04-receipt-1280.webp), [05-receipt-390.webp](./walk-import-1-2026-12-22/screens/05-receipt-390.webp). The receipt did not say what happened to the repeat row that was folded into `Bramble`.
- **Herd after merge:** `Active (4)` and 4 rows: `Bramble BR-1 Doe · Active 8 lb 8 oz`, `Clover BR-3 Doe · Active Unweighed`, `Fern BR-4 Buck · Unicorn · Active Unweighed`, `Hazel BR-5 Doe · Active 7 lb 3 oz`. Screenshots: [06-herd-390.webp](./walk-import-1-2026-12-22/screens/06-herd-390.webp), [07-herd-1280.webp](./walk-import-1-2026-12-22/screens/07-herd-1280.webp). The herd matched the receipt: 4 animals, 2 weights.
- **Refusal case:** picking `keeper-notes.pdf` in 2B showed `Skipped "keeper-notes.pdf": PDF file; use the Paper & PDF Pedigree Scanner in section 2B below.` and the herd stayed at `4 animals`. Screenshots: [08-refusal-pdf-390.webp](./walk-import-1-2026-12-22/screens/08-refusal-pdf-390.webp), [09-refusal-pdf-1280.webp](./walk-import-1-2026-12-22/screens/09-refusal-pdf-1280.webp).

### What I fixed

1. **False duplicate-tag warning.** On `b70cf3da0`, `pedigreeImportEngine.ts` counted a shared-tag sighting even when the repeat row then folded into the first animal by name. The warning now counts the animals actually kept in the preview and only warns when two or more animals with that tag remain. Red-first test in `src/domain/__tests__/duplicateTagCsvRoundTrip.test.ts`. After merging `3ff8b1daa`, MESSY-IMPORT-1 (`408ae58df`, `d7be72753`) already removed the false sentence and added `1 duplicate row was dropped for ear tag <tag>.`; this branch keeps the count guard and the regression test.
2. **Receipt did not explain the repeat row.** On `b70cf3da0`, the receipt counted the repeat row as an animal row but said `Already in your herd: 0 matched existing animals`, so the extra row was unexplained. The receipt now adds `Repeat row joined to an animal: 1.` from the reader's `duplicateRowsDropped` count, and the `Left out` count no longer mislabels a dropped repeat row as a row with no name. Field `rowsRepeated` in `useExternalImporterBindings.tsx`, line in `ExternalImporterPanel.tsx`, red-first test in `externalImporterPanel.render.test.tsx`. Live re-check on the pre-merge fixed build: `Came in: 2 animal rows from a 2-row file.` / `New animal added: 1.` / `Repeat row joined to an animal: 1.` Screenshots: [10-receipt-fixed-390.webp](./walk-import-1-2026-12-22/screens/10-receipt-fixed-390.webp), [11-receipt-fixed-1280.webp](./walk-import-1-2026-12-22/screens/11-receipt-fixed-1280.webp). On the merged build (`index-DRmyRelh.js`), the reader drops the repeat row first, so the same file reads `1 duplicate row was dropped for ear tag MD-1.` in the preview and `Came in: 1 animal row from a 2-row file.` / `New animal added: 1.` / `Repeat row joined to an animal: 1.` / `Left out: 0 rows` in the receipt ([12-receipt-merged-main-390.webp](./walk-import-1-2026-12-22/screens/12-receipt-merged-main-390.webp)); the focused test pins those lines.
3. **Warning copy.** Blank-row warning now says `1 row named no animal and was skipped.` The unreadable-date warning now ends `Check the birth dates in Edit.` Red-first test in `src/domain/__tests__/csvImportMessyFiles.test.ts`. Live re-check on the fixed build showed both sentences.

### Defect categories from the order

- **A count that disagrees with the herd:** none in the final herd count (receipt `New animals added: 4` matched 4 herd rows). The receipt did not account for the folded repeat row before fix 2; the false "both were kept" sentence before fix 1 also disagreed with the 1 `BR-1` animal in the review list.
- **A warning a novice cannot act on:** the bad-date warning named no animal or row and gave no next step; fix 3 added the `Edit` next step and the singular row wording. The warning still does not name which animal has the bad date (owner question below).
- **Dead or clipped control:** none seen at 390x844 or 1280x900 in this flow; every button and input used was reachable and the merge button worked.
- **Focus lost after a dialog closes:** no dialog closes in this import path; the receipt is an inline status card. Focus after the receipt was not measured.

### Owner-level questions

1. **Unknown breed `Unicorn` is accepted with no warning.** It saved as `Fern · Unicorn · Active` as a free-text breed. Is that the intended design for custom breeds, or should an import warn when a breed is not in the species list?
2. **Should the bad-date warning name the animal or row?** Today it gives only a count; fix 3 added the next step but not the row. Should the importer list the animal names, and should the "could be day or month first" count ignore repeat rows?
3. **Should 2A accept a 41-column export with extra columns?** Extra columns made 2A send the whole file to 2B with a refusal. Should 2A ignore extra columns when all 41 expected columns are present, or is the redirect the intended path?
4. **Should a repeat row fold into the first copy or stay visible in review?** `Bramble` with the same tag and name but different notes folded into one animal. The new receipt sentence says so, but the review list still shows only the folded copy. Is folding the right behavior, or should the keeper see and choose?

## PART 2 — FOR AI / DEVELOPERS

- **Walked on:** `origin/main` `b70cf3da0`, keeper build base `/`, served by `vite preview` on port 3000 through the chat preview host, Chromium at 390x844 and 1280x900.
- **Files used:** `docs/agent/findings/walk-import-1-2026-12-22/inputs/messy-herd.csv`, `docs/agent/findings/walk-import-1-2026-12-22/inputs/keeper-notes.pdf`.
- **Screenshots:** `docs/agent/findings/walk-import-1-2026-12-22/screens/01` through `11`.
- **Code changes:** none in `prompts/master_system_prompt.md`, rule pages, memory ceilings, deploy files, or budgets.
- **Checks run:** red-first focused tests failed on all three new assertions, then passed after the fixes. After merging `origin/main` `3ff8b1daa`, 5 focused import test files / 70 tests passed. `npx tsc --noEmit` passed and the keeper build passed.
