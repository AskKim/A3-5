# `src/components/reportsScreen/` — Reports Screen Parts

The directory, preview pane, table, empty states and state hook split out of the Reports
screen. The public entry `src/components/ReportsScreen.tsx` stays the host; the route
`src/components/routes/reports.tsx` hands it the snapshot, species profiles and store writes.
Behaviour, wording, ids and test selectors stay the same.

## What this module owns

The `reports` module owns the Reports screen: the species picker across the added species; the
searchable report directory with its category filter and no-match state; the live report preview
pane with its header, sex and age filter, category, date window, summary metrics, in-table
search and reset control; the virtualised results table with its alert markers and Open action;
the empty states for no species and no rows; the CSV download and Print / Save PDF export; and
the Print Care Sheet, Print Blank Intake Sheet and Build Full Binder buttons. The host
`ReportsScreen.tsx` also builds the loss and morbidity trend summary and opens the print
preview modal.

## Data owner

The host owns the data, not a plugin. No file here opens storage or imports `sql.js`. The
snapshot, animals, care logs, cages, species profiles and settings come from `ReportsScreenProps`
handed by the route; writes go through the `onSelectSpecies`, `onOpenAnimal` and `onGoToHerd`
callbacks. Report templates and generated rows come from `@askkim/pedigree-reports`
(`buildReportCatalogForSpecies`, `generateSpeciesReport`); report HTML and file names from
`@domain/reportGenerators`; the animal deep-link and CSV export from `@utils/webFileActions`.
The image and storage ports are not used here.

## Module flag

The `reports` module flag (`CONTENT_PLUGIN_MANIFEST` row `reports` in
`src/app/contentPluginManifest.ts`, mirrored as `MODULE_STATUS.reports`) is `hidden` by default
and removes the `/reports/` route, its chunk and the hub entry. The mounted panel keeps its own
flag: the Printable Reports button in the hub belongs to `reports`
(`modulePath: 'src/components/hub/PrintableReportsButton'` in `src/app/moduleHiderIds.ts`).

## Panels and parts

| File | Owns |
| --- | --- |
| `ReportsDirectory.tsx` | The left column: searchable report directory, category and no-match state. |
| `ReportsPreview.tsx` | The right column: report header, export controls, summary metrics, in-table search and the results table or empty state. |
| `ReportTable.tsx` | The virtualised results table and its footer, with alert markers and the Open action. |
| `EmptyStates.tsx` | The no-species and no-rows empty states, including the reset-filters action. |

## State and shared helpers

| File | Owns |
| --- | --- |
| `useReportsScreen.ts` | The screen state: species and report selection, catalog and table search, filters, date window, subject focus, CSV and print preview, virtual window and the handlers. |
| `shared.ts` | The `ReportsScreenProps` and `PrintPreviewState` types, the report icon map, and the catalogue, filter, row, weight-unit and export helpers. |

## Import rules

- Every write goes through the callbacks in `ReportsScreenProps`. No file here opens storage,
  reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- Data and rules come from `@domain/*` (`models`, `reportGenerators`, `lossTrendSummary`,
  `blankIntakeSheet`, `inputSanitization`) and the `@askkim/pedigree-reports` package. Shared UI
  comes from the parent `src/components/` files (`PrintPreviewModal.tsx`).
- Panels receive the `state` object; keep them presentational and keep the store writes and
  export actions in the hook.
- A hidden route or panel is read through `isAppRouteEnabled` or `isModulePanelOn` from
  `@app/ModuleHider` / `@app/moduleHiderIds`, never by reading module state directly.