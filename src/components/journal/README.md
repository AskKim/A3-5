# `src/components/journal/` — Journal Split Parts

The split parts behind the Personal Journal: the editor, the timeline, the search and filter, the
summary stats and the "On This Day" card. The host `JournalScreen.tsx` keeps the screen shell;
these parts render the blocks. Behaviour, wording, ids and test selectors stay the same.

## What this module is for

A personal journal for the keeper: write entries with title, date, color, rating, pin, body, tags
and linked animals, format them with a toolbar, attach one optional photo, and browse them in a
month-and-date grouped timeline with search, rating and pin filters, color categories and a month
jump. A small card above the timeline shows entries from this same calendar day in earlier years
and hides itself when no earlier year matches today.

## Screens and buttons it owns

- The Personal Journal screen, reached through the hidden `journal` route.
- The header with back and memo links and the export and create buttons.
- The search box, rating and pin filters, color categories and month jump.
- The four summary stat cards.
- The month-and-date grouped entry timeline and one entry card with its rating, pin, edit, delete,
  body, tags and linked animals.
- The add/edit entry dialog with its formatting toolbar, emoji bar, write area and rich-text
  preview.
- The empty or no-match panel with its create or reset button.
- The "On This Day" card above the timeline.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The journal data comes from
the store through the host screen. These parts are presentational. The editor state shape and its two small helpers are part of the journal screen.

## Module id

No part inside this folder keeps its own module flag. The Personal Journal is hidden behind the
`journal` module flag; hiding `journal` removes the `/journal/` route and its chunk.

## Files

| File | Owns |
| --- | --- |
| `JournalOnThisDayCard.tsx` | A small card above the journal timeline that shows entries from this same calendar day in earlier years. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files.
- The part components are presentational: they render the element tree and keep no state, no
  submit locks and no store writes. Keep state and handlers in the host screen.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
