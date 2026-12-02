# `src/domain/importers/` — Import Formats

One place for every way records arrive from outside the app: other pedigree programs, spreadsheets,
scanned paperwork and CSV templates. Everything here is pure TypeScript with no DOM, so the same
importers run in the PWA, in Node tests and in a native shell.

The feature-level parsing lives in `@features/csv-importer`; these modules own the pedigree meaning —
which column is a tattoo, how a sire link is resolved, what counts as a contradiction.

## Modules

| File | Owns |
| --- | --- |
| `conflictResolver.ts` | When an import matches an animal you already have, it works out whether the two records agree and asks before overwriting. |
| `csvColumnMapper.ts` | Lets you match the columns in a spreadsheet to the fields the app uses. |
| `csvStarterTemplate.ts` | Generates a blank spreadsheet with the right headings, so an import has something correct to start from. |
| `herdBossImporter.ts` | Reads the files another pedigree program exports, and turns them into records here: the platform entry, the run-state builder and the pass order. |
| `herdBossNormalization.ts` | The HerdBoss importer's pure vocabulary: species names, sexes, statuses, table classification and invented species profiles. |
| `herdBossPlatform.ts` | The HerdBoss name and id, kept in a leaf module so the pass bodies can label an import preview without importing the importer back. |
| `herdBossTables.ts` | The run-state builder and the three ordered import passes that turn classified HerdBoss tables into animals, lineage, care records and photos. |
| `importerTypes.ts` | The rules every import format has to follow. |
| `pdfScanExtractor.ts` | The older entry point for reading a scanned pedigree, kept so existing code still works. |
| `pedigreeOcrParser.ts` | Turns the text read from a paper pedigree into records, and places them in a queue for you to check. |
| `registry.ts` | The list of import formats, so a new source can be added without touching the screens. |
| `universalPedigreeImporter.ts` | The general-purpose importer: handles pedigree pages and spreadsheets from several other systems. |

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
