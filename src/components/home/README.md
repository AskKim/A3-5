# `src/components/home/` — Home Landing Screen Parts

The split parts behind the Home landing screen: the summary strip, the Week Ahead agenda, the
species cards with their alert boxes, the shared props type and the shared class strings. The host
`HomeSpeciesScreen.tsx` keeps the drag state, card order and alert rows; these parts render the
blocks. Behaviour, wording, ids and test selectors stay the same.

## What this module is for

The landing screen a keeper sees first: name the barn on first use, then pick a species. It shows
a four-metric summary strip (species count, active gestations, open tasks and the startup
setting), a Week Ahead agenda (the next 7 or 14 days of tasks and expected births, with a horizon
switch, species filter and calendar export) and one card per species with its alert boxes
(withdrawal holds, babies due soon, records needing attention, over-capacity cages, due tasks and
the memo reminder).

## Screens and buttons it owns

- The Home landing screen, reached from the app shell.
- The summary strip with its four metrics.
- The Week Ahead agenda with its horizon switch, species filter and ICS and Google Calendar export
  buttons.
- One species card per species: drag grip, linked species name, sample badge, card number, Open Hub
  button and reorder arrows.
- The six alert boxes on each species card.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The host screen keeps the
drag state, card order and every alert row. These parts are presentational. Shared class strings
come from `homeClasses.ts` and the shared input list from `homeScreenProps.ts`.

## Module id

No part inside this folder keeps its own module flag. The Home landing screen is always available.

## Files

| File | Owns |
| --- | --- |
| `HomeSummaryStrip.tsx` | The four-metric summary strip: species count, active gestations, open tasks and startup setting. |
| `HomeWeekAheadAgenda.tsx` | The Week Ahead agenda card: next 7 or 14 days, horizon switch, species filter and calendar export. |
| `HomeSpeciesCard.tsx` | One Home species card: drag grip, linked species name, sample badge, card number, Open Hub button and reorder arrows. |
| `HomeSpeciesCardAlerts.tsx` | The six alert boxes on a species card: withdrawal holds, babies due soon, records needing attention, over-capacity cages, due tasks and the memo reminder. |
| `homeScreenProps.ts` | `HomeSpeciesScreenProps`, the input list shared by the screen and its sibling extracts. |
| `homeClasses.ts` | Shared Home class strings used by the screen and its sibling extracts. |

## Import rules

- Data and rules come from `@domain/*`. Shared UI comes from the parent `src/components/` files.
- The part components are presentational: they render the element tree and keep no state, no submit
  locks and no store writes. Keep state, drag, card order and alert rows in the host screen.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
