# `src/components/external-importer/` — External Platform Importer Parts

The section, dialog and action units split out of `src/components/ExternalImporterPanel.tsx`.
The panel keeps its public props and export name; callers do not change. Behaviour, wording, ids
and test selectors stay the same.

## What this module owns

The `csv-importer` module owns every screen, button and line of text in this folder: the
imported-platform title row; the module list that picks the source platform and the default
species for rows with no species column; the archive, CSV and JSON staging tray and its starter
template download; the spreadsheet column mapping and its saved mapping recipes; the preview of
what the staged files will bring in before anything is written; the review sections (lifecycle
list, custom-species schedule card, conflict resolver, likely same-name choices, matched-existing
notice, warnings, photo optimisation notice and progress bar); the ZIP manifest and merge control;
the single-animal transfer packet door; the last 10 imports list and its undo dialog; and the
plain keeper sentences and receipt row counts.

## Data owner

The host owns the data, not a plugin. No file here opens storage or imports `sql.js`. The panel
receives `snapshot`, `activeSpeciesName` and its commit, rollback and own-export callbacks in
`ExternalImporterPanelProps` from `src/components/external-importer/externalImporterTypes.ts`.
The Import / Export Hub route passes those props through `HubExternalImportsSection.tsx`, and the
host store seam `src/components/importExportHubStoreProps.ts` builds them from the workspace
store. The hooks here (`useExternalImporterBindings.tsx`, `useExternalImporterSetup.ts`,
`useExternalImporterArchivePreview.ts`, `useExternalImporterCommit.ts`,
`useExternalImporterDiagnostics.ts`) return the behaviour so the sections stay presentational.

## Module flag

The `csv-importer` module flag (`MODULE_STATUS['csv-importer']` in `src/app/moduleHiderIds.ts`)
owns the shared `ExternalImporterPanel` panel and stubs it out of the keeper build while every
import format is hidden; its build stub waits for `herdboss` and `evans` too. The two named
formats keep their own flags: `herdboss` owns the two-ZIP HerdBoss importer and `evans` owns the
Evans XML importer. The panel mounts inside the `importExport` module's route, and the mounted
panels keep their own flags: `ocr-parser` owns the paper OCR scanner preview, and `genetics` owns
the Coat Genetics Notice inside `importReview/ConflictsSection.tsx`.

## Importer screens and cards

| File | Owns |
| --- | --- |
| `ExternalImporterHeader.tsx` | The importer's title row: what platform is being imported and what it does. |
| `PlatformSpeciesSelector.tsx` | The source platform picker and the default species for rows with no species column. |
| `ArchiveStagingSection.tsx` | The staged archive, CSV or JSON file tray, the file picker and the starter template button. |
| `ImportMappingSection.tsx` | The column mapping section for external imports. |
| `ImportMappingColumns.tsx` | The spreadsheet column mapping controls and saved mapping recipes. |
| `ImportPreviewSection.tsx` | What the staged files will bring in, before anything is written. |
| `ImportReviewSection.tsx` | Entry for the import review sections; the view bodies live in `ImportReviewSectionBody.tsx`. |
| `ImportReviewSectionBody.tsx` | The lifecycle list, custom-species card, conflict resolver, photo optimisation notices and progress bar. |
| `ImportCommitSection.tsx` | The ZIP manifest inspection and the merge control for the reviewed import. |
| `TransferPacketImportSection.tsx` | The single-animal `.pedigree-transfer.json` door, with a preview and a confirmation before saving. |
| `ImportBatchHistorySection.tsx` | The last 10 imports list and the undo dialog for a recent spreadsheet import. |

## Import review parts

| File | Owns |
| --- | --- |
| `importReview/ActiveArchivedSection.tsx` | The active and archived animal lifecycle list shown in the import review. |
| `importReview/ConflictsSection.tsx` | The conflict resolver for preexisting animals and per-field contradictions. |
| `importReview/LikelyMatchesSection.tsx` | The likely same-name rows choice list. |
| `importReview/MatchedExistingNotice.tsx` | The matched existing animal summary. |
| `importReview/NewSpeciesSection.tsx` | The new custom livestock species schedule card. |
| `importReview/ReviewWarningsSection.tsx` | The warning list shown in the import review. |
| `importReview/StagedPhotosSection.tsx` | The deferred media notice and staged photo optimisation notice with progress. |
| `importReview/DeferredMediaSection.tsx` | The deferred media notice shown in the import review. |
| `importReview/shared.ts` | Shared constants and prop types for the import review section parts. |
| `importReview/README.md` | The import review section parts. |

## Behaviour hooks and shared helpers

| File | Owns |
| --- | --- |
| `useExternalImporterBindings.tsx` | Every behaviour behind the importer — props, state, parsers, probes, locks and handlers — returned as typed bindings so the sections stay presentational. |
| `useExternalImporterSetup.ts` | The platform, species and CSV date-window state for the importer. |
| `useExternalImporterArchivePreview.ts` | The off-thread archive parsing state for the importer. |
| `useExternalImporterCommit.ts` | The commit, photo-optimisation and receipt state for the importer. |
| `useExternalImporterDiagnostics.ts` | The diagnostic copy and starter-template download actions for the importer. |
| `externalImporterTypes.ts` | The props contract the importer sections share. |
| `externalImporterStaging.ts` | Staging picked import files: read, size-check and add them to the tray. |
| `externalImporterMessages.ts` | Plain keeper sentences and receipt row counts for an external import. |
| `ownHerdRosterExport.ts` | Whether the staged review file is the app's own Herd Records Spreadsheet. |
