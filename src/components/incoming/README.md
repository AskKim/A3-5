# `src/components/incoming/` — Incoming File Triage and Converter Parts

The two parts behind incoming files: the triage drawer that asks what to do with a file handed over
by another app, and the quick converter panel that turns a file from another program into a herd
table. Behaviour, wording, ids and test selectors stay the same.

## What this module is for

When another app hands Pedigree a file, a drawer asks what to do with it before anything is read
into the herd. A small panel also turns a file from another program into a herd table in memory:
it never saves over anything, shows the count, and downloads only when the keeper presses download.
A wrong file can be dropped with Start over.

## Screens and buttons it owns

- The incoming file triage drawer and its choices.
- The quick file converter panel: build the table in memory, show the count, download on demand and
  Start over.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The triage dialog asks what
to do before anything is read into the herd. The converter builds the table in memory and never
saves over anything. Shared UI comes from the parent `src/components/` files.

## Module id

No part inside this folder keeps its own module flag. Incoming file handling is always available.

## Files

| File | Owns |
| --- | --- |
| `IncomingFileTriageDialog.tsx` | The drawer that asks what to do with a file handed over by another app before anything is read into the herd. |
| `QuickFileConverterPanel.tsx` | The panel that turns a file from another program into a herd table in memory, with count, download and Start over. |

## Import rules

- Data and rules come from `@domain/*`. Shared UI comes from the parent `src/components/` files.
- The parts are presentational: they render the element tree and keep no state, no submit locks and
  no store writes. Keep state and handlers in the host.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
