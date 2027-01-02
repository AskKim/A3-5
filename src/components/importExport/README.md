# `src/components/importExport/` — Import/Export Hub Split Parts

The split parts behind the Import/Export Hub: the screen state, the five gathered data and action
hooks and the Exporters section. The host `ImportExportHubScreen.tsx` keeps the layout; these parts
hold the state and the hooks. Behaviour, wording, ids and test selectors stay the same.

## What this module is for

The hub where a keeper manages data coming in and going out: backups, restores, sync, vault and the
exporters for every format the registry offers. Every format listed today is ready; a reserved
schema slot only fills in when a future external schema is added.

## Screens and buttons it owns

- The Import/Export Hub screen, reached from the app shell.
- The Exporters section: the scope bar and the export cards for every format the registry offers.
- The screen's own state and the state-only handlers behind the hub.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The hooks own the data and
actions: sync conflict, vault, sync state, backup actions and import actions. The screen state hook
owns the local state and state-only handlers. These parts are presentational and hook-based. Shared
types come from the parent `src/components/` files.

## Module id

No part inside this folder keeps its own module flag. The Import/Export Hub is always available.

## Files

| File | Owns |
| --- | --- |
| `ExportersSection.tsx` | The Exporters section: the scope bar and the export cards for every format the registry offers. |
| `useImportExportHub.ts` | The hub's five data and action hooks behind one call: sync conflict, vault, sync state, backup actions and import actions. |
| `useImportExportHubScreenState.ts` | The hub screen's own local state, refs, effects and state-only handlers. |

## Import rules

- Data and rules come from `@hooks/*` and `@domain/*`. Shared UI comes from the parent
  `src/components/` files.
- The section component is presentational: it renders the element tree and keeps no state, no
  submit locks and no store writes. Keep state and handlers in the hooks.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
