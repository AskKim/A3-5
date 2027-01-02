# `src/components/facility/` — Facility Pen Editor Parts

The inline pen editor split out of the facility pen board. The board keeps the pen cards, the
assignment menu and the over-capacity confirmation; this part keeps only the editor draft and its
save flow, and is mounted where the board renders it. Behaviour, wording, ids and test selectors
stay the same.

## What this module is for

An inline editor for one pen: label, section, housing type and capacity, then the optional feedlot
inventory link and the recurring maintenance schedule, finishing with Cancel and Save Pen. It
carries the draft state and the stale-save refusal through a base revision.

## Screens and buttons it owns

- The pen editor form on a facility pen card, opened from the board's edit action.
- The Cancel button, which closes the editor without saving.
- The Save Pen button, which saves the edited pen and shows "Saving..." while locked.
- The optional feedlot inventory fields, shown when feed is enabled.
- The optional recurring maintenance schedule fields.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The board owns the pen cards,
the assignment menu and the over-capacity confirmation. This part owns only the editor draft and
its save flow. Pen, feed and maintenance data come from the board's props and the `@domain/models`
types. Shared UI comes from the parent `src/components/` files.

## Module id

No part inside this folder keeps its own module flag. The facility pen board is hidden behind the
`cages` module flag; hiding `cages` removes the board and its chunk. The editor ships with that
board.

## Files

| File | Owns |
| --- | --- |
| `FacilityPenEditDraft.tsx` | The inline pen editor and `buildEditDraftFromCage`: label, section, housing type, capacity, feedlot inventory, maintenance schedule, Cancel and Save Pen. |

## Import rules

- Data and rules come from `@domain/models` (`CageLocation`, `FeedBatch`, `HOUSING_UNIT_TYPES`)
  and `@utils/useAsyncSubmitLock`. Shared UI comes from the parent `src/components/` files.
- The part is presentational for the board's pen state: it takes the draft, the setter, the lock
  and the save handler as props, and keeps only the editor draft. Keep the pen cards, the
  assignment menu and the over-capacity confirmation in the board.
- A hidden panel is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
