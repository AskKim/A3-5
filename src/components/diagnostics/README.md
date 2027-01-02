# `src/components/diagnostics/` — Crash Log and Support Panel Parts

The split parts behind the Logs & Support panel on the Developer page. The panel gathers crash and
memory records into one support file. These parts only render and bind; they do not change what the
keeper sees or does.

## What this module is for

A self-service toolbox for the keeper: live counts of stored logs, errors and crashes, memory
warnings and live heap; an honest storage-persistence and native-container truth card; retention
and verbose-mode controls; photo space and orphan-attachment pruning; database health scan and
repair; a four-rung reset ladder from safest to most drastic; a scoped cache and service-worker
reset; a support-bundle builder with TXT, JSON and ZIP exports, share sheet and email; an
expandable live log viewer with filters; and a calm "Clean Up My Herd" wizard for missing birth
dates, ear tags and sex. Everything stays on this device.

## Screens and buttons it owns

- The Logs & Support panel and its nine cards on the Developer page.
- The reset ladder buttons: connection reset and corrupted-cache recovery with a phrase gate.
- The scoped cache and service-worker reset, which previews which caches and workers belong to this
  deployment path, clears only those, and leaves sibling deployments, herd records and photos
  untouched.
- The database health scan and non-destructive repair buttons.
- The photo footprint analysis and the orphan-attachment pruner.
- The retention window and verbose-mode controls.
- The support-bundle options and the TXT, JSON and ZIP export, share and copy controls.
- The expandable live log viewer with its three filters.
- The "Clean Up My Herd" wizard for fixing missing birth dates, ear tags and sex.

## Data owner

No data is owned here. The panel reads crash logs, memory warnings and storage state through the
bindings hook; it does not open storage or import `sql.js` directly. The support bundle, log
transfer and bindings hooks own the actions and state. Shared types come from `diagnosticsTypes.ts`
and `diagnosticsSupportBundleTypes.ts`.

## Module id

No part inside this folder keeps its own module flag. The Logs & Support panel is always available.
The scoped cache and service-worker reset panel is hidden behind the `scoped-cache-reset` panel
flag; hiding it removes that panel and its chunk.

## Files

| File | Owns |
| --- | --- |
| `useDiagnosticsBindings.ts` | Every hook, handler, probe, lock and reset-phrase gate behind the diagnostics panel, returned as one typed binding bag. |
| `diagnosticsTypes.ts` | The diagnostics props interface and the live-log filter union. |
| `DiagnosticsMetricsCard.tsx` | Diagnostics card: stored logs, errors/crashes, memory alerts and live JS heap. |
| `DiagnosticsStorageCard.tsx` | Diagnostics card: honest storage persistence and native-container truth. |
| `DiagnosticsRetentionCard.tsx` | Diagnostics card: retention window and verbose-mode controls. |
| `DiagnosticsSupportExportCard.tsx` | Diagnostics card: support-bundle options, TXT/JSON/.ZIP exports, share sheet and mailto. |
| `DiagnosticsLogViewer.tsx` | Diagnostics card: the expandable live log viewer with its three filters. |
| `DiagnosticsPhotoPrunerCard.tsx` | Diagnostics card: photo footprint analysis and the orphan-attachment pruner. |
| `DiagnosticsDatabaseHealthCard.tsx` | Diagnostics card: self-service health scan and non-destructive repair. |
| `DiagnosticsCacheRecoveryCard.tsx` | Diagnostics card: connection reset and corrupted-cache recovery with its phrase gate. |
| `ScopedCacheResetPanel.tsx` | The path-scoped cache and service-worker reset on the Developer page. |
| `ScopedCacheResetPanelPluginProps.ts` | Standalone prop contract for the `scoped-cache-reset` plugin package. |
| `diagnosticsSupportBundleTypes.ts` | The support bundle parameter type and the mailto link builder for the built bundle. |
| `useDiagnosticsLogTransfer.ts` | Downloading the support log text or JSON, and copying the support text. |
| `useDiagnosticsSupportBundle.ts` | The support bundle builder — include options, heavy-bundle and quota warnings, the built bundle share or download, and the mailto link to attach it. |
| `useDiagnosticsSupportLogActions.ts` | The support text and log helpers — retry and retention settings, the support email field, downloading or copying the log text and JSON, and the copied notice timer. |
| `HerdTidyWizardModal.tsx` | Calm step-by-step "Clean Up My Herd" card for fixing missing birth dates, ear tags and sex without hunting through profiles. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files and `@askkim/pwa-diagnostics`.
- The cards are presentational: they render the element tree and keep no state, no submit locks and
  no store writes. Keep state, probes and locks in the bindings hook.
- A hidden panel is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
