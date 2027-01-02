# `src/components/tasks/` — Tasks Parts

The parts behind the Tasks screen's two extra tools: the CSV import card and the print button. The
Tasks screen itself lives in `src/components/tasksScreen/`. Behaviour, wording, ids and test
selectors stay the same.

## What this module is for

Two tools that sit on the Tasks screen: bringing a Task List Spreadsheet back in (with a preview
first) and printing the task list the screen is showing right now, in the same filter and order.

## Screens and buttons it owns

- The Tasks screen's "Import task list" card: previews the rows first, then says what was imported,
  what was already here and which rows were refused.
- The "Print task list" button: opens the print preview of the rows the screen is showing, with the
  same filter and order. It owns the preview's open state and imports the shared preview modal.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The import card reads the file
and previews rows; the print button reads the screen's current rows. Both stay thin wrappers around
the screen's data. No store writes live in these parts.

## Module id

The `tasks` module is always active. The parts here inherit that flag; nothing in this folder keeps
its own module flag.

## Files

| File | Owns |
| --- | --- |
| `TasksCsvImportCard.tsx` | Brings a Task List Spreadsheet back in, previews the rows first, and says what was imported, what was already here and which rows were refused. |
| `TasksPrintButton.tsx` | The "Print task list" button — opens the print preview of the rows the screen is showing, with the same filter and order. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files.
- The part components are presentational: they render the element tree and keep no state, no
  submit locks and no store writes.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- The Tasks screen lives in `src/components/tasksScreen/`.
