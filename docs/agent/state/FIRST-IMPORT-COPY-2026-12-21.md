SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — first-import copy (FIRST-IMPORT-COPY-1), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `FIRST-IMPORT-COPY-1`, first-import copy only, opened by Bea under the pre-tag waiver.
**Work-order lines that gave the instruction:** `AskKim/staging` `plans/workorder-after-tag-tidy.yaml` lines 37-38 (the `FIRST-IMPORT-COPY-1` row: starter-file example-animal line on download and preview; replace `Universal Pedigree / Spreadsheets`, `HerdBoss`, `Herd Lifecycle Classification`, the 11-of-15 column notice and the raw mapping list; give Merge and Restore one plain sentence each; leave the already-fixed own-export column list, `Herd Review` header and starter button placement alone) and lines 65-72 (constraints: one landing, state page, no ceiling or budget change, no live repo write); `AskKim/staging` `plans/pretag-waiver-2026-12-21.md` lines 7-15 and 26 (V3 tag is a soft block, row 1 open, copy only, one plain sentence per item, tag stays Kim's call).
**Base:** fresh `origin/main` `92a914440bbfd858bac6f7f98390c6cec9e0415e` (includes the tip named in the job, `d52044c44f`).
**Chat / branch:** Freebuff chat `1aa17a9200df7a3e06ea4b21`, branch `first-import-copy-1`.

## PART 1 — FOR HUMANS

All changes are copy only. No route, data path, gate, ceiling, bundle budget, prompt or live repo changed.

### What changed

- **Starter file download notice** (`src/components/external-importer/useExternalImporterBindings.tsx`): old notice listed 11 of 15 raw headers (`standard columns (Name, Ear_ID, ... GC_No) and 3 linked sample rows`) and named `Universal Pedigree / Spreadsheets`. New notice: `Downloaded free-pedigree-starter-template.csv with all 15 columns and 3 example animals. The example animals are real records; delete them before you import. Fill it out in Excel or Google Sheets, then upload it from this screen.`
- **Starter file preview** (`src/components/external-importer/ImportPreviewSection.tsx`): when a staged file is one of the starter templates (`free-pedigree-*-template.csv`), the preview shows the same plain line: `The example animals are real records; delete them before you import.`
- **Getting Started import card** (`src/components/GettingStartedScreen.tsx`): old `Finish setup and open Import/Export to bring in a backup, a HerdBoss export or another file.` New: `Finish setup and open Import / Export to bring in a backup, a spreadsheet or another file.`
- **Import review heading** (`src/components/external-importer/ImportReviewSection.tsx`): old `Herd Lifecycle Classification` and `ancestor-only` note. New heading starts `Active and archived animals`; note reads `Animals marked deceased, sold, retired, or only in the pedigree are saved as Archived. They stay in pedigrees and are left out of active tasks.`
- **Column mapping list** (`src/components/external-importer/ImportMappingSection.tsx`): matched columns show the app's keeper field label instead of the raw file header (`Ear_ID` shows `Ear ID / Tattoo / Tag`, `DOB` shows `Birth Date`, `GC_No` shows `Grand Champion No.`); badges read `Matched for you`, `Set by you` and `Not mapped yet`; helper line reads `The app matched what it could; leave these columns as they are unless one is wrong.` Unmatched foreign headers still show their own header so they can be mapped.
- **Merge and Restore sentences** (`src/components/hub/HubImportsPanel.tsx`): old `Photos-Only (.ZIP) archives hydrate cleanly ... Full Replaces ...` replaced with two plain sentences: `Merge adds new records and keeps what you already have; a matching record is replaced only when the file copy is newer. Restore replaces all records on this device with the backup, and saves a safety backup first when there is something to save.`

### Browser look (dev server, 390 x 844 and 1280 x 900, console open)

- Getting Started step 3 at both widths shows the import card as `Finish setup and open Import / Export to bring in a backup, a spreadsheet or another file.`; no `HerdBoss` text; no sideways scroll (`1270 / 1270` at 1280).
- Import / Export hub 2A shows the two plain Merge and Restore sentences and no `hydrate cleanly` or `Full Replaces`; no sideways scroll (`380 / 380` at 390).
- Clicking Download Starter CSV Template shows the new notice with all 15 columns, the real-example-animals line and no `Universal Pedigree / Spreadsheets`, `standard columns` or `Ear_ID`.
- Staging the starter CSV preview at 390 shows the visible warning `The example animals are real records; delete them before you import.`, the `Active and archived animals` heading, and matching-friendly column names (`Animal Name`, `Ear ID / Tattoo / Tag`) with no raw `Ear_ID`, `DOB` or `GC_No` labels. Console had 0 errors and 0 warnings. Screenshots were viewed during the check and removed; no screenshot file is committed.

### Checks

- Focused suites: 8 files / 186 tests passed (`externalImporterPanel.render`, `externalImporterPanel.deep.render`, `hubImportsPanel.render`, `gettingStarted.render`, `importExportHubBackupRestore.render`, `importExportHubInspectionWords.render`, `importExportHubModes.render`, `importRestorePlainSentences`).
- `npx tsc --noEmit` PASS; `npm run verify:gates` PASS; `npm run verify:landing-tree` PASS.
- No coverage run and no live deploy, as ruled.

## PART 2 — FOR AI / DEVELOPERS

- **Shared sentence:** `STARTER_CSV_REAL_ANIMALS_SENTENCE` in `src/domain/importers/csvStarterTemplate.ts` is returned in the download notice and rendered by `ImportPreviewSection`; starter preview detection is `preview.archiveNames.some((name) => /^free-pedigree-.*template\.csv$/i.test(name))`.
- **Field labels:** `ImportMappingSection` builds a `Map` from `CSV_TARGET_FIELD_OPTIONS` (`option.key` -> `option.label`) and displays the keeper label for a mapped `col.assignedField`; the mapping key and `<select>` value stay `col.header`.
- **Tests added/updated:** download notice assertions in `externalImporterPanel.render.test.tsx` and `hubImportsPanel.render.test.tsx`; starter preview warning, friendly mapping labels and lifecycle wording in `externalImporterPanel.deep.render.test.tsx`; Getting Started import card in `gettingStarted.render.test.tsx`; Merge/Restore plain sentences in `hubImportsPanel.render.test.tsx`.
- **No data or gate changes:** no source data path, test count, gate, ceiling, budget, prompt or `AskKim/Pedigree` write changed. The row lands through the Merge Train on its own.
