# `src/components/quickJump/` — Quick-Jump Parts

The parts behind the Quick-Jump dialog: the results list, the shared data and types, and the index
builder. The host `QuickJumpDialog.tsx` keeps the dialog shell; these parts render and drive the
blocks. Behaviour, wording, ids and test selectors stay the same.

## What this module is for

A command-palette style search across the workspace: type a query and jump to an enabled screen, a
live animal, an open task or a memo pad. It builds the index from the workspace, ranks up to 25
matches, and shows each row with its icon, name, subtitle and kind, marking the highlighted row
and noting sample items and other-species switches.

## Screens and buttons it owns

- The Quick-Jump dialog, reached from the app shell.
- The search input and the results list with highlighted row.
- The jump action that opens the chosen screen, animal, task or memo.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The index is built from the
workspace store through the hook. The hook owns the index build and ranking. These parts are
presentational and hook-based. Shared screen keywords, labels, target types and the dialog's props
contract live in `shared.ts`.

## Module id

No part inside this folder keeps its own module flag. Quick-Jump is always available.

## Files

| File | Owns |
| --- | --- |
| `Results.tsx` | The list of search matches: each row shows the item's icon, name, subtitle and kind, marks the highlighted row, and notes sample items and other-species switches. |
| `shared.ts` | Shared Quick-Jump data: the screen keywords and labels, the target types for screens, animals, tasks and notes, and the dialog's props contract. |
| `useQuickJumpIndex.ts` | Builds the search index from the workspace: enabled screens, live animals, open tasks and memo pads, then ranks them against the typed query. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files.
- The part components are presentational: they render the element tree and keep no state, no
  submit locks and no store writes. Keep state in the hook.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- The host dialog lives in `src/components/QuickJumpDialog.tsx`.
