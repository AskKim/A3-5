# `src/domain/importers/` — Import Formats

One place for every way records arrive from outside the app: other pedigree programs, spreadsheets,
scanned paperwork and CSV templates. Everything here is pure TypeScript with no DOM, so the same
importers run in the PWA, in Node tests and in a native shell.

The feature-level parsing lives in `@features/csv-importer`; these modules own the pedigree meaning —
which column is a tattoo, how a sire link is resolved, what counts as a contradiction.

## Modules

| File | Owns |
| --- | --- |
| `conflictResolver.ts` | When an import matches an animal you already have, it works out whether the two records agree and asks before overwriting. It also holds the sample-parent guard every door shares: imported animals a sample parent would make sample data are flagged by name in the preview, and the keeper keeps them as theirs, keeps them as sample data, or skips them — never silently deleted. |
| `conflictResolver/conflictResolution.ts` | Row-fold conflicts, initial selection defaults and applying chosen values into resolved animals. |
| `conflictResolver/contradictionBuilder.ts` | Builds human-readable field contradictions with units, species labels and parent checks. |
| `conflictResolver/pedigreeLinkSanitization.ts` | Clears impossible parent links in an import preview and returns plain warnings. |
| `conflictResolver/preexistingMatchIndex.ts` | Indexed lookup by species and identity keys with parent-label helpers. |
| `conflictResolver/sampleParentImport.ts` | Sample-parent import choices, impact summary and applying keep-mine, keep-as-sample or skip. |
| `csvColumnMapper.ts` | Lets you match the columns in a spreadsheet to the fields the app uses. |
| `csvMappingRecipes.ts` | Saves and re-applies named spreadsheet column-mapping recipes so repeat imports restore every matching column override in one tap. |
| `csvDateWindow.ts` | The past-to-future birth-date window a spreadsheet import can keep, with the calendar import's recent and wider presets. |
| `csvPedigreeImporter.ts` | The spreadsheet/JSON reader: turns wide CSV/TSV/pipe tables and generic JSON trees into records. Its own module so hiding this format drops the reader alone. |
| `kindlingCsvImport.ts` | Reads the kindling spreadsheet this app exports back in: dam and sire by name then ear ID, and a row whose parent is not in the herd is refused with its line, never skipped quietly. |
| `taskCsvImport.ts` | Reads the Task List Spreadsheet this app exports back in: carried columns stay on the task, and a file that cannot be read cleanly is refused as a whole with one sentence naming the row and reason. |
| `csvStarterTemplate.ts` | Generates a blank spreadsheet with the right headings, so an import has something correct to start from. |
| `importBatchHistory.ts` | Keeps the last 10 spreadsheet imports and plans an undo that leaves animals that already existed, were edited, or have family or care records tied to them. |
| `herdBossImporter.ts` | Reads the files another pedigree program exports, and turns them into records here: the platform entry and the pass order. |
| `herdBossNormalization.ts` | The HerdBoss importer's pure vocabulary: species names, sexes, statuses, table classification and invented species profiles. |
| `herdBossRunState.ts` | The first half of a HerdBoss import: opens the export, sorts what is a table, a photo or an attachment, and allocates the lists the later passes fill. |
| `herdBossTables.ts` | The first two ordered import passes that turn classified HerdBoss tables into animals and lineage. |
| `herdBossSecondaryAndPhotos.ts` | The last two HerdBoss passes: care, breeding, weight, show and note records, then photo staging and the preview summary. |
| `herdBossSecondaryRecordRows.ts` | Secondary record rows for the HerdBoss importer. |
| `importerTypes.ts` | The rules every import format has to follow. |
| `pdfScanExtractor.ts` | The older entry point for reading a scanned pedigree, kept so existing code still works. |
| `pedigreeImportEngine.ts` | What the pedigree reader shares: the import state, species resolution, parent links, the ancestor-cell parser and the preview builder. |
| `pedigreeImportEngine/textParsing.ts` | Text helpers for the pedigree import engine: the likely same-name herd match sentence (never merges), ancestor cell lines read into fields (show name and award, headings, dates, weight), and loose sex or species detection from text. |
| `pedigreeOcrParser.ts` | Turns the text read from a paper pedigree into records, and places them in a queue for you to check. |
| `pedigreeOcrLayoutAndPreview.ts` | Where each name sits on the scan: the 2D word-box columns, the line heuristics, and the review-queue preview built from the edited slots. |
| `registry.ts` | The list of import formats, so a new source can be added without touching the screens. |
| `sharedImportReaders.ts` | The shared weight, name and birth-date reader for the CSV, own CSV, JSON and HerdBoss doors: a non-number weight becomes 0 and is counted, a missing name uses the ear tag and is counted, blank and month-first dates are counted, and a dropped duplicate row gets one plain sentence. |
| `universalPedigreeImporter.ts` | The old front door for the spreadsheet/JSON importer; re-exports it for existing imports, so nothing in the app graph reaches the reader through it. |

The Evans XML export is `evans/evansReader.ts` with its XML tree reader `evans/evansXml.ts`, its
registered Import/Export entry `evans/evansImporter.ts` and its preview `evans/evansPreview.ts`
(part 2 of `EVANS-READER-1`). It reads the `ExportedData` XML export only; the `.XPEDX` file is not
read, and the retired `.HTM` chart reader (removed 2026-12-15 because no real file exists) is not
back. The whole family sits behind the hidden `evans` module, stubbed out of the keeper build until
a real Evans XML export proves the import. The parent links to herd ids are set in the preview and
saved through the shared keeper confirm; `evans/evansWriter.ts` writes the same `ExportedData` XML
shape for one species through the Exporters card (also behind the hidden `evans` module).

## Rules

- **Registry, not screens.** A new source registers in `registry.ts`; the UI reads the list, so adding
  a format never edits a component.
- **Sanitize at the edge.** Every value passes through `src/domain/inputSanitization.ts` before it
  becomes a record; `importerTypes.ts` is where the contract says so.
- **Nothing is overwritten silently.** A match that disagrees goes through `conflictResolver.ts` and is
  reported, never merged in place.
- **Pure TypeScript.** No DOM, no storage, no React — the parser takes bytes and text, and returns a
  preview the caller decides what to do with.

## Verification

`npm run verify:layers` (no upward or storage imports), `npm run verify:readmes` (this file names every
module), and the importer suites under `src/domain/__tests__/`.

## Merged modules


| File | Owns |
| --- | --- |
| `src/domain/importers/quickFileConverter.ts` | quickFileConverter.ts |
