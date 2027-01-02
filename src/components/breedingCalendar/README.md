# `src/components/breedingCalendar/` — Breeding Calendar Split Parts

The header, summary strip, weather drawer and month grid split out of the Breeding Calendar
panel. The public entry `src/components/BreedingCalendarPanel.tsx` stays a thin host that
composes the four parts from one state hook. Behaviour, wording, ids and test selectors stay
the same.

## What this module owns

The `breeding` module owns the monthly breeding calendar: month navigation and the month label;
the event counts for the month (events, due, births, tasks, wean targets, bred and shows);
moon phases and holidays toggles; the selected-day inspector with moon, weather, holidays and
the farm schedule for that day; and the opt-in 7-day weather strip (Open-Meteo location search,
manual coordinates, temperature units, cached forecast and refresh). The host hands the parts
the species profile, breedings, tasks, shows, animals and settings, and the parts render from
one `BreedingCalendarPanelState`.

## Data owner

The host owns the data, not a plugin. No file here opens storage or imports `sql.js`. The
breedings, tasks, shows, animals and settings come from `BreedingCalendarPanelProps` handed by
the caller (the Breeding screen through `BreedingCalendarModal`); connectivity comes from
`useConnectivityStatus` and weather from the app weather ports. Calendar math, moon phases,
holidays and temperature formatting come from `@domain/breedingCalendar` and `@domain/models`.
Whether shows appear on the calendar is read through `isAppRouteEnabled('shows')` from
`@app/ModuleHider`.

## Module flag

The `breeding` module flag (`CONTENT_PLUGIN_MANIFEST` row `breeding` in
`src/app/contentPluginManifest.ts`, mirrored as `MODULE_STATUS.breeding`) is `active` in the
keeper build. Hiding it removes the `/breeding/` route and its chunk. No part inside this
folder keeps its own flag. The show entries on the calendar are additionally gated by the
`shows` module flag.

## Parts

| File | Owns |
| --- | --- |
| `BreedingCalendarPanelPart1.tsx` | The breeding calendar header: month controls, title, event counts and view toggles. |
| `BreedingCalendarPanelPart2.tsx` | The breeding calendar summary strip: weather prompt, month event counts and legend. |
| `BreedingCalendarPanelPart3.tsx` | The optional online 7-day weather forecast drawer for the breeding calendar. |
| `BreedingCalendarPanelPart4.tsx` | The breeding calendar month grid and selected-day details panel. |

## State and shared helpers

| File | Owns |
| --- | --- |
| `useBreedingCalendarPanel.ts` | The breeding calendar state hook: month, selected day, moon phases, holidays, weather cache and events. |
| `shared.ts` | The `BreedingCalendarPanelProps` type and the shared `SHARED_CLASS_*` class strings. |

## Import rules

- Data and rules come from `@domain/*` (`breedingCalendar`, `models`) and the app weather and
  connectivity ports. Shared UI comes from the parent `src/components/` files.
- Every write goes through `onUpdateSettings` in the props. No file here opens storage, reads
  `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- Parts are presentational: they receive the state object and render the element tree. Keep the
  store writes, autosave and submit locks in the hook.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
