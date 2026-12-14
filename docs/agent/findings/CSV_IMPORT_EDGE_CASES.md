SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The CSV import path on real keeper files

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

A keeper's spreadsheet is not like our sample file. It comes out of Excel, Numbers, Google Sheets or
another kennel app, and it carries the marks of the program that wrote it: a byte-order mark,
Windows line endings, semicolons, a note with an inch mark in it, a date in the other order, a
weight typed as `7 lb 4 oz`.

This page is one long look at that path, taken on 2026-12-14 for Kim's word of the same day: fix the
two messages, then hunt the edges.

**Seventeen file shapes were put through the readers, and one of them was broken: a quote inside a
note swallowed the rest of the file and refused the whole import.** That is fixed (defect IMP-621).
**Four more were written down because fixing them would change what a keeper's data means, and that
needed Kim's word.** Kim ruled on all four on 2026-12-14, and all four are now fixed: **IMP-622**
(one empty file no longer refuses the drop), **IMP-623** (a row that names nobody is counted),
**IMP-624** (a long row is refused, not shifted), **IMP-625** (a tag-only row gets a name). Each has
its own check below.

The two messages a keeper reads after an import are fixed as IMP-619 and IMP-620: a successful
import now says what it added, a refusal belongs to its own attempt, and no raw error text reaches a
keeper.

## PART 2 — FOR AI / DEVELOPERS

### What was read, end to end

| Part of the path | Where |
| --- | --- |
| The low-level reader the hub uses | `src/engine/codecs/archiveAndCsvUtils.ts` — `parseDelimitedTable`, `normalizeFlexibleDateIso`, `isAmbiguousDayMonthDate`, `parseFlexibleWeightToGrams` |
| The spreadsheet and JSON reader | `src/domain/importers/csvPedigreeImporter.ts` — `parseTablePedigreeFiles`, `importCsvPedigreeEntryPass1`, `resolveCsvParentLinksPass2` |
| Column matching | `src/domain/importers/csvColumnMapper.ts` |
| Duplicates, parent links, preview warnings | `src/domain/importers/pedigreeImportEngine.ts` — `resolveOrInsertAnimal`, `buildPedigreeImportPreview` |
| The schema-agnostic reader | `src/features/csv-importer/` — `parseCsvTable`, `parseAndValidateCsv`, `runCsvImport` |
| The animal column config | `src/app/animalCsvConfig.ts` |
| The wiring | `src/components/ImportExportHubScreen.tsx`, `src/hooks/workspaceStore/useBackupFileTransfers.ts` (`applyPlatformImportPreview`), `src/components/external-importer/useExternalImporterBindings.tsx`, `src/components/hub/HubImportsPanel.tsx` |

The **Fix-It / import repair** surface today is the review list inside the import panel: unresolved
parent links, tag collisions and the row warnings a keeper reads before pressing Merge
(`ImportReviewSection`, `buildPedigreeImportPreview`). There is no separate repair screen in this
build, so a repair happens by fixing the file and staging it again.

### Checks added

| File | Cases |
| --- | --- |
| `src/domain/__tests__/csvImportMessyFiles.test.ts` | 18 cases through `parseDelimitedTable` and `UniversalPedigreeImporter.parse` — the reader the hub actually uses — including the walk R8 fixture for a long row |
| `src/app/__tests__/csvRealKeeperFiles.test.ts` | The same matrix through `@features/csv-importer` with the real animal column config, plus a one-row-fails batch and the tag-only row's name |
| `src/components/__tests__/importOutcomeMessages.test.tsx` | The success sentence and its counts, the refusal clearing on the other action, and the four failure sentences |

Run them with
`npx vitest run src/domain/__tests__/csvImportMessyFiles.test.ts src/app/__tests__/csvRealKeeperFiles.test.ts src/components/__tests__/importOutcomeMessages.test.tsx`.

### Every case, and what it did

"Right" means the reader already did this before this run; the check named beside it is the one that
holds it. "Fixed" carries the defect id.

| Case | What a keeper's file does | Result |
| --- | --- | --- |
| Byte-order mark, Windows `\r\n` | The mark is dropped, both line endings become `\n`, headers match | **Right** — `reads a byte-order mark and Windows line endings` |
| Semicolons, tabs, an Excel `sep=;` line | The delimiter is detected from the first lines, `sep=` is honoured | **Right** — `reads a semicolon file, a tab file and an Excel sep= line` |
| Quoted comma, doubled quote, quoted newline | All three stay inside one cell | **Right** — `keeps a quoted comma, a doubled quote and a quoted newline inside one cell` |
| An inch mark in an unquoted note (`5" pipe`) | The engine reader opened a quoted region that never closed, swallowed the rest of the file and refused the whole import. The schema-agnostic reader had the same defect fixed in IMP-589; this reader had not | **Fixed, IMP-621** — the quote now opens a region only at the start of a field — `keeps every row when a note carries an inch mark` |
| A stray unclosed quote | Refused in the app's own words, naming the row the quote opened on | **Right** — `refuses a stray unclosed quote in the app’s own words, naming the row` |
| Header in another case, with spaces, plus an unknown column | Matched through `normalizeColumnKey`; the unknown column is reported as unmapped and its values are kept | **Right** — `matches a header in different case, with spaces, and ignores a column it does not know` |
| No header row at all | Reads no animals and says `No name or ear tag column was found …` | **Right** — `reads a file with no header row as no animals, and says why` |
| `7 lb 4 oz`, `7.4`, `1,234`, `0`, `-1`, an empty cell, a 20-digit number | All read; `0`, `-1` and empty answer "no weight" rather than a guess; a 20-digit number is kept as a huge weight | **Right** — `reads weights written as text, and refuses nothing it can read` |
| US and European order, a two-digit year, an impossible date | `04/01/2024` → 1 April; `31.12.2023` → 31 December; `5/6/24` → 6 May 2024; `2023-02-30` → blank | **Right**: an ambiguous day/month is read month-first and the file warning says so (`isAmbiguousDayMonthDate`); an impossible one is blanked and counted in the file's warning — `reads US and European dates …` |
| Two rows with one ear tag | Both animals are kept and the warning names the tag | **Right** — `keeps two animals that share an ear tag, and says which tag` |
| An ear tag the herd already holds | Matched, not added twice, and the blank breed is filled from the file | **Right** — `matches an ear tag the herd already holds instead of adding a second animal` |
| Empty file (whitespace), zero-byte file, one-line file | Whitespace → `Skipped empty file`; zero bytes → skipped by name and the other files still import; header only → `contained no data rows` | **Fixed, IMP-622** — `answers a blank file, a one-line file and a zero-byte file of its own` and `imports the other files when one file in the drop is empty` |
| A row that names nobody (a bare `,,` line, or a row with a note and no name or tag) | The row was left behind in silence; the counts looked complete | **Fixed, IMP-623** — `In "<file>", N rows named no animal and were skipped.`, and nothing said at zero — `counts the rows that name nobody, and says nothing when there are none` |
| A row with one more cell than the header (walk `TEN_MINUTES R8`: an unquoted comma in a name) | Every later value moved one column left, the keeper's note was dropped, and a parent who does not exist was invented from the shifted cells | **Fixed, IMP-624** — the row is refused by its line number and not imported, and the rows beside it import — `refuses a row with one more cell than the header, and keeps the good rows` |
| A tag-only row through the schema reader | The animal was stored with a blank name, while the hub reader named it after its tag | **Fixed, IMP-625** — the name, else the tag — `names a tag-only row after its tag, as the hub reader does` |
| 10,000 rows | Imported whole, inside the 200,000-row ceiling | **Right** — `imports a ten-thousand-row file` |
| A row with fewer cells than the header | Read where it still names the animal; the missing cells are blank | **Right** — `keeps a row with fewer cells than the header, and the good rows beside it` |
| A species and a breed we do not know, and two species in one file | The species is created and both are kept; an unknown breed is kept word for word | **Right** — `takes a species and a breed it does not know …` |
| One row fails in a batch (schema reader) | The good rows are saved, the bad row is counted and named by row number | **Right** — `keeps the good rows when one row fails, and counts both` |

### The four defects, now fixed on Kim's word

These change what a keeper's data means, or how much of a drop is written, so they were written down
for Kim first. Kim ruled on all four on 2026-12-14. Each now carries its id, its check and its fix.

**IMP-622 — one zero-byte file refused the whole drop.**
`src/engine/codecs/archiveAndCsvUtils.ts` (`processBuffer`) threw `File "x" is empty (0 bytes) and
cannot be imported.`, and `src/domain/importers/csvPedigreeImporter.ts` (`parseTablePedigreeFiles`)
let it end the parse. A keeper who dropped three good sheets and one empty one got **nothing
imported** and one refusal sentence naming only the empty file. *How bad:* High when it happens,
because the good files were silently held back, and a keeper is likely to drop a stray empty export.
**Fixed:** `extractVirtualEntries` takes an `onEmptyFile` sink, `parseTablePedigreeFiles` hands it
one, and a zero-byte file becomes one warning — `Skipped the empty file "blank.csv", and 3 other
files did import.` — while every other file is read as usual.
*Check:* `imports the other files when one file in the drop is empty (IMP-622)` in
`src/domain/__tests__/csvImportMessyFiles.test.ts`. It failed before the fix (the parse threw on the
empty file) and passes now.

**IMP-623 — a row that names nobody was dropped in silence.**
`src/domain/importers/csvPedigreeImporter.ts` (`if (!name && !tattoo) return;`) skipped the row with
no count and no sentence. A file with 40 rows and 3 blanks reported 37 animals, and nothing said 3
rows were left behind. *How bad:* Medium — the counts looked complete and the keeper never learned
which rows went.
**Fixed:** the reader counts a bare-comma line (`blankRowCount` in `parseDelimitedTable`) and the
importer counts a row with values but no name and no tag; the two become one sentence beside the
`animalsRead` count — `In "herd.csv", 2 rows named no animal and were skipped.` Nothing is said
when the count is zero.
*Check:* `counts the rows that name nobody, and says nothing when there are none (IMP-623)`, which
asserted an empty warnings list before the fix and the sentence plus its zero case now.

**IMP-624 — a row with one extra cell shifted every later value (walk `TEN_MINUTES R8`).**
`pushRowObject` filled by position and dropped the overflow, so an unquoted comma inside a name moved
the sire into the name, the dam into the sire and the note into the dam, and a placeholder parent was
invented from the shifted cells. *How bad:* High — the record imported "successfully" with the wrong
values in the wrong columns and a parent who does not exist.
**Fixed:** the walk's fixture came first (`WALK_R8_FILE` in the messy-files check), then
`pushRowObject` compares the cell count with the header count. A row with more cells than the header
is refused and not imported, with one sentence naming its line — `In "herd.csv", row 2 has 5 cells
but the header has 4, so the row was not imported — check for a comma that is not inside quotes.` A
row with fewer cells keeps today's behaviour (it is read, and the missing cells are blank).
*Check:* `refuses a row with one more cell than the header, and keeps the good rows (IMP-624, walk
R8)`. Before the fix the same file imported one animal with the note `Juniper`, a dam link and a
placeholder ancestor; now it imports nothing, says the line, and still reads the good rows beside it.

**IMP-625 — a tag-only row through the schema-agnostic reader had no name.**
`src/app/animalCsvConfig.ts` (`mapRecord`) passed an empty name to `validateAnimalProfile`, so the
animal was stored with a blank name. The hub's sheet reader names the same animal after its tag
(`pedigreeImportEngine.ts`, `name: meta.name || meta.tattoo || 'Imported Animal'`). *How bad:*
Medium — the herd showed a row with no name, and the two import doors disagreed about the same file.
**Fixed:** `mapRecord` uses the same fallback the hub reader gives a row — the name, else the tag —
so both doors agree on the same file. The hub reader's third level, `Imported Animal`, is never
reached from a CSV row: a row with neither a name nor a tag is skipped by both doors, and naming it
in `mapRecord` would invent an animal the hub reader leaves behind.
*Check:* `names a tag-only row after its tag, as the hub reader does (IMP-625)` in
`src/app/__tests__/csvRealKeeperFiles.test.ts`, which expected an empty name before the fix and
expects `BR-1` now; a named row still keeps its own name.

### The two messages, with their defects and checks

| Defect | Before | Check that failed before the fix | Check that passes now |
| --- | --- | --- | --- |
| **IMP-619** — a successful external import said nothing, and the restore door's red refusal stayed on the section through later imports that did work | `onApplyPlatformImport` wrote no `importFeedback`, and nothing cleared `importError`, so a spreadsheet dropped on `Merge` left `"file.csv" could not be read as a backup…` beside a herd that had imported | `clears a red restore refusal when the keeper picks a file for the spreadsheet importer` — run with `props.onImportAttempted?.()` removed from `useExternalImporterBindings.tsx`, the alert was still on screen after the CSV was picked (1 failed, 10 skipped) | The same check passes: the alert is gone after the other action. `describeImportApplied` and `onImportCommitted` hold the sentence and its counts |
| **IMP-620** — four lines in the import tray printed `Error.message` | `Could not read selected archive file(s).` was the only fallback; a worker's `unpack failed` and a browser's `NotReadableError` reached the keeper word for word | `clears the preview and shows the parser message when the parse fails` and three siblings asserted the raw text (`unpack failed`, `unreadable archive`, `no disk`, `Unreadable spreadsheet table`) | The same four checks now assert the app's sentence and that the raw text is absent — `describeExternalImportFailure` answers each stage |

The success sentence is `Import worked: 5 animals and 9 records added from <platform>.`, with the
counts read from the workspace before and after the one write (`countNewRecords` in
`useBackupFileTransfers.ts`), so a second import of the same file answers `Import worked, but nothing
new was added…` instead of `0 animals`.

### What this look did not cover

- The Everbreed and HerdBoss readers, except where the shared table reader is in their path.
- A real `.xlsx`: this build refuses it by name, and that refusal was not re-tested.
- Photos inside a `.ZIP` beside a spreadsheet beyond the existing `csvZipPhotoStaging` check.
- More than 10,000 rows, or a file at the 50 MB byte ceiling.
- The Fix-It path end to end in a browser: the review list was read in code and its warnings are
  covered by tests, not by a walk on this change.
