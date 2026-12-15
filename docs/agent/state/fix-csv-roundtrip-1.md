SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — CSV-ROUNDTRIP-1: the roster CSV comes back whole

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

This is the state page for defect **CSV-ROUNDTRIP-1**: the herd roster CSV the app exports did not
import back whole. Kim exported the roster CSV (41 columns, 293 animals) from the Import / Export
hub's Exporter and imported that same file back. The preview read 293 animals, 298 parent links,
11 non-archived and 282 Archived correctly, but the column mapper said
`We matched 37 of 41 columns — map the remaining 4` and listed
`Lineage_Potential_Carriers, Photo_Count, Primary_Photo_File, Updated_At_UTC` under
`Not imported`.

**Chat and branch.** The Freebuff chat on its own branch, cut from `origin/main`; no plan file owns
the job, so no claim is taken.

### What changed

- **The four columns are recognised now.**
  - `Updated_At_UTC` is read into the animal's own `updatedAt` stamp. The roster export writes that
    stamp and the import keeps it, so a round trip does not move every animal's update time to the
    moment of the import. A blank or malformed cell falls back to the import time.
  - `Lineage_Potential_Carriers` is recomputed from the pedigree, not stored: the parents travel in
    the same roster file, so the app rebuilds the lineage from them.
  - `Photo_Count` and `Primary_Photo_File` are rebuilt from the photo records: the photos travel in
    a ZIP or backup, not in the roster CSV, so a count or file name from the CSV would not match
    any photo record.
- **A check reads the export's own header list.** `HERD_ROSTER_CSV_HEADERS` in
  `src/domain/csvExport.ts` is the one list the exporter writes from, and the new check in
  `csvSelfExportRoundTrip.test.ts` proves every header is either mapped to an importer field or on
  the explicit rebuilt list with a stated reason. A synthetic new column with neither fails it.
- **The round trip is proved animal by animal.** A test runs the real 293-animal export fixture
  `proof/herd-roster-export.csv` through the reader and the store's merge into an empty workspace,
  then re-exports the stored herd and compares every one of the 41 columns for every animal. All
  data columns and the rebuilt lineage match; the one source photo (`NZR-301`) is the documented
  rebuilt difference: the CSV carries no photo, so `Photo_Count` is `0` and `Primary_Photo_File`
  is blank after import.
- **The mapping screen says rebuilt, not not-imported.** Rebuilt columns carry a
  `Rebuilt by the app` badge with their reason instead of sitting in the red `Unmapped` rows, and
  the summary reads `We matched all N data columns — K rebuilt by the app`. Columns with no
  importer still read `Not imported`, as before.
- **The change stays in the lazy import chunk.** The keeper entry chunk measured 380,794 B
  (372 KiB, base `/`) after the change, unchanged from its ceiling.

### Left alone

Other importers, the Import page layout and the merge preview behaviour were not changed.

## PART 2 — FOR AI / DEVELOPERS

### The defect

`resolveCsvColumnAssignments` (`src/domain/importers/csvColumnMapper.ts`) had no target for
`Updated_At_UTC` and no way to say a header is deliberately rebuilt, so all four headers landed in
`resolution.unmappedColumns` and in the mapping screen's `Not imported:` sentence. The importer
also never read `Updated_At_UTC`, and `resolveAnimalsWithConflictChoices` overwrote every new
animal's `updatedAt` with the import time.

### The changes

- `src/domain/csvExport.ts`: exported `HERD_ROSTER_CSV_HEADERS` and used it for the export header
  row.
- `src/domain/importers/importerTypes.ts`: added `'updatedAt'` to `CsvTargetFieldKey` and
  `rebuiltByApp?: string` to `CsvColumnPreviewItem`.
- `src/domain/importers/csvColumnMapper.ts`: added the `updatedAt` target option
  (`Updated_At_UTC`, `Updated At`, `Last Updated` aliases), exported
  `CSV_REBUILT_COLUMN_REASONS` with the stated reasons for `Lineage_Potential_Carriers`,
  `Photo_Count` and `Primary_Photo_File`, and added `rebuiltColumns` to the resolution. Rebuilt
  columns are excluded from `unmappedColumns`.
- `src/domain/importers/csvPedigreeImporter.ts`: added `parseUpdatedAtStamp`, read
  `Updated_At_UTC` into the animal meta.
- `src/domain/importers/pedigreeImportEngine.ts`: accepted and applied `meta.updatedAt` (a new
  animal keeps a valid file stamp; a same-sighting merge takes the newer stamp).
- `src/domain/importers/conflictResolver.ts`: a new animal keeps `inc.updatedAt || ts` through the
  merge; an existing animal is still stamped with the merge time.
- `src/components/external-importer/ImportMappingSection.tsx`: rebuilt columns get the
  `Rebuilt by the app` badge and their reason in place of the mapping dropdown; the summary counts
  data columns apart from rebuilt ones; `Not imported` lists only truly unmapped headers.
- Tests:
  - `src/domain/__tests__/csvSelfExportRoundTrip.test.ts` — the header-list check, the synthetic new
    column check, and the updated `Updated_At_UTC` read.
  - `src/hooks/__tests__/platformImportApply.test.tsx` — the real 293-animal roster export through
    the reader and the store merge, comparing all 41 columns for every animal.
  - `src/components/__tests__/externalImporterPanel.deep.render.test.tsx` — the mapping screen
    shows rebuilt columns as rebuilt and never under `Not imported`.

### Checks

- Failing first: `npx vitest run src/domain/__tests__/csvSelfExportRoundTrip.test.ts` was red
  (4 failed, 6 passed) before the fix.
- Green after: the three touched suites passed 46 tests; `npx tsc --noEmit` exit 0;
  `npm run build` exit 0; `npm run verify:chunks` PASS (keeper build, base `/`, largest code chunk
  372 KiB, 109 chunks, 628 static edges, 0 cycles).
- `verify:coverage` was not run locally; it is CI-owned.

### Files touched

- `src/domain/csvExport.ts`
- `src/domain/importers/importerTypes.ts`
- `src/domain/importers/csvColumnMapper.ts`
- `src/domain/importers/csvPedigreeImporter.ts`
- `src/domain/importers/pedigreeImportEngine.ts`
- `src/domain/importers/conflictResolver.ts`
- `src/components/external-importer/ImportMappingSection.tsx`
- `src/domain/__tests__/csvSelfExportRoundTrip.test.ts`
- `src/hooks/__tests__/platformImportApply.test.tsx`
- `src/components/__tests__/externalImporterPanel.deep.render.test.tsx`
- `docs/agent/state/fix-csv-roundtrip-1.md` (this page)

### What waits on whom

Nothing waits on Kim for the fix. A visual look at the mapping screen on the dev preview with the
roster CSV is still worth doing on her phone; the render test checks the words, not the pixels.
