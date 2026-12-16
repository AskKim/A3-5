SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# MESSY-5 wording options — a number in the Sex cell (2026-12-16)

**Last-Edited Timestamp:** 2026-12-16
**For:** Bea (decision needed; this page picks no option and changes no code or verdict)
**Branch:** `docs/messy-5-wording-options-2026-12-16`
**Base:** fresh `origin/main` at `75aa2570c`

## PART 1 — FOR HUMANS

MESSY-5 is a CSV with a number where a sex word belongs. The fixture is
[`number-as-word.csv`](../../fixtures/import-samples/messy-2026-12-16/number-as-word.csv):

```csv
Name,Tattoo,Sex,Breed,DOB
Number Sex,NUM-1,3,New Zealand Red,2023-10-05
```

### What the keeper sees today

On the 390 × 844 live preview `b4c1ef55` (walked in
[`MESSY_DATA_2026-12-16.md`](./MESSY_DATA_2026-12-16.md)):

- **Review screen** (`External Platform Importer`, after `number-as-word.csv` is staged): all 5
  columns map, and **no warning** appears about Sex. Screenshot:
  [`05-number-as-word-review-390.png`](../state/messy-data-2026-12-16/05-number-as-word-review-390.png).
- **After Merge / receipt screen:** the receipt says `Came in: 1 animal row from a 1-row file.` /
  `New animal added: 1.` / `Left out: 0 rows — every row had an animal name or ear tag.` It says
  nothing about the bad Sex value. Screenshot:
  [`05-number-as-word-after-390.png`](../state/messy-data-2026-12-16/05-number-as-word-after-390.png).
- **Herd screen:** the new animal is `Number Sex` / `NUM-1` / `Unknown · New Zealand Red ·
  Active`; the filters show `Bucks (0)` and `Does (0)`. Screenshot:
  [`05-number-as-word-herd-390.png`](../state/messy-data-2026-12-16/05-number-as-word-herd-390.png).

**Why:** `csvPedigreeImporter.ts:363` passes the raw Sex cell to `normalizeSexLoose`, which returns
the `Unknown` fallback when the text is not a known male or female word. The CSV warnings block
(`csvPedigreeImporter.ts:480-495`) has counters for rows with no name and for unreadable dates, but
no counter or sentence for an unreadable Sex value.

### The options

Each option has one new sentence for the review (and, where shown, the sentence the receipt would
use). Multi-row files use the same sentence with the number changed; only the singular example is
written out here.

#### Option A — Warn on review and keep `Unknown`

- **Review sentence:** `In "number-as-word.csv", 1 sex value could not be read and was saved as Unknown.`
  (for 2+: `In "number-as-word.csv", 2 sex values could not be read and were saved as Unknown.`)
- **After Merge:** the review warning is also appended to the completion toast by the existing
  warning path (`useBackupFileTransfers.ts:334-345`). The receipt card is unchanged and still says
  `Came in: 1 animal row from a 1-row file.` / `New animal added: 1.` / `Left out: 0 rows — every
  row had an animal name or ear tag.` The animal still lands as `Unknown · New Zealand Red · Active`.
- **What changes in code:** in `csvPedigreeImporter.ts` inside the row loop, keep the raw
  `pickField(row, 'sex')` value before calling `normalizeSexLoose`; count a row when the raw cell
  is non-empty and the normalized result is `Unknown`; after the loop push one file warning in the
  same pattern as the existing date and no-name warnings. No receipt, panel or flow change.
- **Keeper loses / gains:** gains a clear warning before Merge and still gets every animal row
  into the herd. Loses nothing from the file, but the animal remains `Unknown` until the keeper
  edits it; it will not appear as a buck or doe in breeding pickers or sex filters.
- **V3 bar:** **fits.** The CSV import still lands the animal; only one warning sentence is added,
  with no new screen and no change to the receipt.

#### Option B — Leave the row out and name the reason

- **Review sentence:** `In "number-as-word.csv", 1 row was skipped because its Sex value could not be read.`
- **Receipt sentences:** `Came in: 0 animal rows from a 1-row file.` / `Already in your herd: 0
  matched existing animals.` / `New animals added: 0.` / `Left out: 1 row — its Sex value could not
  be read, so it was skipped.` For this one-row file the button reads `Merge 0 Animals Into This
  App`, is disabled, and no toast or write happens. If the file has other valid rows, those land
  and the toast carries the review warning.
- **What changes in code:** in `csvPedigreeImporter.ts`, after the name/tag check and before
  `animalsRead++`, detect a non-empty raw Sex cell that `normalizeSexLoose` cannot read, add a
  bad-sex skip count, `return` before `resolveOrInsertAnimal`, and push the warning after the loop.
  `countSkippedImportRows` (`useExternalImporterBindings.tsx:156-160`) then counts the row from the
  existing `fileRows - rowsRead` gap. The receipt card (`ExternalImporterPanel.tsx:66-73`) currently
  hard-codes `no animal name or ear tag, so it was skipped.` for every skipped row, so it needs a
  skip-reason (and a rule for mixing missing-name and bad-sex rows in one file) to show the sentence
  above. No new screen.
- **Keeper loses / gains:** gains no silent `Unknown` and an honest receipt count. Loses the
  animal row from this file; the keeper must fix the Sex cell and pick the file again. On a file
  with other valid rows, those other animals still land.
- **V3 bar:** **does not fit for this file.** The CSV import lands zero animals from
  `number-as-word.csv` (the Merge button is disabled), and the change adds a review sentence plus
  changes the receipt's existing `Left out` sentence. It keeps the no-new-screen rule.

#### Option C — Refuse the file until the Sex cell is fixed

- **Review/refusal sentence:** `Cannot import "number-as-word.csv" because 1 Sex value could not
  be read; fix the file and pick it again, or map the Sex column to Ignore.`
- **After the refusal:** no animal is added and no Merge happens; no receipt is created. The
  keeper stays on the import hub and can pick a corrected file or change the column mapping to
  Ignore.
- **What changes in code:** this is the largest change of the three. The CSV reader must flag the
  bad Sex value as a file-level refusal before a normal review can commit (for example by
  returning a parse refusal from `csvPedigreeImporter.ts` / the external import preview path so
  `Merge 0` stays disabled and the existing error banner shows the sentence). It must not block a
  file whose Sex column is mapped to Ignore. No new screen.
- **Keeper loses / gains:** gains the strongest guarantee that no bad Sex value can be stored and
  cannot accidentally merge a partial file. Loses the whole file's animals, including any valid
  rows, until the Sex cell is fixed or the column is ignored.
- **V3 bar:** **does not fit.** No animals from the file land, and the refusal path is more work
  than the one-sentence warning paths above; it does avoid new screens.

### Side-by-side

| Option | Does the row land? | New wording | V3 bar (CSV import lands the animals) |
| --- | --- | --- | --- |
| A — warn and keep `Unknown` | Yes, as `Unknown` | 1 review warning sentence, also appended to toast; receipt unchanged | Fits |
| B — skip the row and say why | No; valid rows in a mixed file still land | 1 review warning sentence + changed receipt `Left out` sentence | Does not fit for this one-row file |
| C — refuse the file | No, none of the file | 1 refusal sentence | Does not fit |

**No option is picked here.** The MESSY-5 defect record in
[`MESSY_DATA_2026-12-16.md`](./MESSY_DATA_2026-12-16.md) is unchanged, and no app code, wording or
test was changed by this note.

## PART 2 — FOR AI / DEVELOPERS

- **Fixture:** `docs/fixtures/import-samples/messy-2026-12-16/number-as-word.csv`; one row with
  `Sex=3`. Walk evidence and screenshots: `docs/agent/findings/MESSY_DATA_2026-12-16.md` MESSY-5 and
  `docs/agent/state/messy-data-2026-12-16/05-number-as-word-*.png`.
- **Current code path:** `src/domain/importers/csvPedigreeImporter.ts:343-365` reads the row,
  skips rows with no name/tag via `rowsNamedNobody`, increments `animalsRead`, then calls
  `normalizeSexLoose(pickField(row, 'sex'))` at line 363 with no record of the raw sex value.
  `src/domain/importers/pedigreeImportEngine.ts:314-334` (`normalizeSexLoose`) returns the
  `Unknown` fallback when the normalized string matches neither the male nor the female pattern.
  Warnings are only pushed for parsed-table warnings, empty data, `rowsNamedNobody`, and
  unreadable/ambiguous dates (`csvPedigreeImporter.ts:480-495`).
- **Wiring of existing warning and receipt text:** `ImportReviewSection.tsx:728-740` renders each
  `preview.warnings` string as a review warning; `useBackupFileTransfers.ts:334-345` appends
  `preview.warnings.join(' ')` to the completion toast; `ExternalImporterPanel.tsx:43-80` renders
  the receipt from `ExternalImportReceipt`; `useExternalImporterBindings.tsx:125-160` defines the
  receipt fields and `countSkippedImportRows = fileRows - rowsRead`, and lines 738-748 populate
  them. The receipt's skip reason is hard-coded at `ExternalImporterPanel.tsx:66-73` and has no
  count of unreadable Sex cells.
- **Option impact summary:**
  - **A:** add a `badSexValues` counter and warning string in `csvPedigreeImporter.ts`; no change
    to `normalizeSexLoose`, preview types, receipt or tests' existing contracts except new warning
    assertions. One sentence, existing warning pipeline shows it on review and toast.
  - **B:** add a bad-sex skip counter/early return in `csvPedigreeImporter.ts`; extend the receipt
    contract in `useExternalImporterBindings.tsx` / `ExternalImporterPanel.tsx` to carry and render
    a skip reason (and handle combined skip reasons); `Merge 0` disablement already follows from
    `hasImportableRecords`.
  - **C:** add a file-level bad-sex refusal in the CSV importer/external preview path, suppress
    normal review/merge, and show one refusal sentence; must exempt a mapped-out/ignored Sex column.
    Largest surface area and no animals land.
- **Checks and limits:** docs-only note; no code, test, gate, budget, ceiling, decision row or keeper
  data changed; no wire entry signed. `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `npm run check:doc-claims`, `npm run verify:gates` and
  `git diff --check` run on this branch.
