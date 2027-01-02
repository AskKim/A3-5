# `src/components/calendar/` — Shared Month Grid

The single month grid used by the Breeding Calendar panel, so the panel keeps its own screen and
the Calendar screen reuses the same grid instead of copying it. One grid, one set of markers.
The public exports (`MonthGrid`, `monthGridDayLabel`, `shortEventLabel`, `getEventToneClasses`)
stay the same; callers do not change. Behaviour, wording, ids and test selectors stay the same.

## What this module is for

A presentational month grid: a seven-column weekday header row; day cells with the day number,
the today marker, out-of-month dimming and the selected-day highlight; moon phase and weather
icons; a holiday chip; up to two event chips plus a "+N more" line; and the accessible name for
each day (full date, holidays and event count). The month model, moon phases, holidays and events
come from `buildBreedingCalendarMonth`; this folder only renders them. A chip is a marker, never a
button, so it sits inside the day button.

## Screens and buttons it owns

- The Breeding Calendar panel's month grid and selected-day highlight, reached through
  `BreedingCalendarPanelPart4.tsx`.
- The day buttons that call back to the caller's `onSelectDate`.
- No route or screen of its own; the hidden `calendar` route is served by
  `@askkim/pedigree-calendar`.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The grid is presentational:
it takes `weeks`, `selectedDateIso`, `onSelectDate`, `showMoonPhases` and `temperatureUnit` as
props, and the caller owns the month model, the selected day and the marker switches. Calendar
math, moon phases, holidays and temperature formatting come from `@domain/breedingCalendar` and
`@domain/localeFormatter`.

## Module id

No part inside this folder keeps its own module flag. The grid ships with the breeding calendar
surface of the `breeding` module, which is active in the keeper build. The separate hidden
`calendar` module flag gates the Calendar route and does not import this folder.

## Files

| File | Owns |
| --- | --- |
| `MonthGrid.tsx` | The shared month grid component plus `monthGridDayLabel`, `shortEventLabel` and `getEventToneClasses`. |

## Import rules

- Data and rules come from `@domain/*` (`breedingCalendar`, `localeFormatter`). Shared UI comes
  from the parent `src/components/` files.
- The grid is presentational: it renders the element tree and keeps no state, no submit locks and
  no store writes. Keep the month model and selection in the caller.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
