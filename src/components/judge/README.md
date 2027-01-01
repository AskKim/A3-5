# `src/components/judge/` — Judge Notebook Screen Parts

The assignment modal, shows tab, notes field re-export and shared types split out of the Judge
Notebook screen. The public entry `src/components/JudgeNotebookScreen.tsx` stays a thin host that
wraps `@askkim/pedigree-judge/JudgeNotebookScreen` in `PedigreeHostUiBridge`. Behaviour, wording,
ids and test selectors stay the same.

## What this module owns

The `judge` module owns the Judge Notebook: show assignments and bids, bid and contract status
filters, the quick filters (pending contract, unpaid fee), the financial summary (gross fees,
unpaid fees, expenses, net), the assignment editor dialog (show details, dates, entry and premium
fees, placements, contract terms, mileage), the shows and bids tab with its search and filters, the
contract preview, the expense and club tabs, and the private judge notes. The host passes
`DialogShell`, `PrintPreviewModal`, `downloadTextFile` and `isAppRouteEnabled` to the plugin through
the bridge.

## Data owner

The `@askkim/pedigree-judge` plugin owns the data and the screen state, not the keeper host. No
file here opens storage or imports `sql.js`. The keeper parts receive their props and render the
element tree; the screen owns every handler, submit lock and piece of state. Judge models and
helpers come from `@domain/models` and `@askkim/pedigree-judge/judgeNotebook`. The notes field is
re-exported from the plugin, so there is no local copy.

## Module flag

The `judge` module flag (`CONTENT_PLUGIN_MANIFEST` row `judge` in
`src/app/contentPluginManifest.ts`, mirrored as `MODULE_STATUS.judge`) is `hidden` in the keeper
build. Hiding it removes the `/judge/` route and its chunk. The shows tab reads `isAppRouteEnabled('economics')`
to gate the mileage action, but no panel inside this folder keeps its own flag.

## Parts

| File | Owns |
| --- | --- |
| `JudgeAssignmentModal.tsx` | The assignment editor dialog: show details, dates, fees, placements, contract terms and mileage. |
| `JudgeShowsTab.tsx` | The shows and bids tab: show cards, search and filters, financial footer and quick actions. |
| `JudgeModalNotesField.tsx` | Re-export of the notes field from `@askkim/pedigree-judge`. |

## Shared types

| File | Owns |
| --- | --- |
| `judgeNotebookTypes.ts` | The tab id union and the assignment, club and expense form state types. |

## Import rules

- Data and rules come from `@askkim/pedigree-judge` and `@domain/models`. Shared UI comes from the
  parent `src/components/` files (`DialogShell`, `DialogFooter`, `ConfirmDeletePrompt`).
- The keeper parts are presentational: they render the element tree and keep the same guards,
  formatting and copy. Keep handlers, submit locks and state in the screen or plugin.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.