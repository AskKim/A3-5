# `src/components/mileageTax/` — Mileage & Tax Panel Parts

The split parts behind the Mileage & Tax panel: the toolbar, the KPI cards, the purpose
breakdown, the trip ledger, the entry modal with its two form halves, the shared props and types,
and the state and action hooks. The host `MileageTaxPanel.tsx` keeps the screen shell; these parts
render the blocks. Behaviour, wording, ids and test selectors stay the same.

## What this module is for

A mileage and tax tracker for the keeper's business trips: log each trip with date, purpose, route,
miles and odometer, apply a rate preset, preview the deduction, and keep parking and tolls. It
shows four summary cards (deductible trips, miles, parking and tolls, and deduction), a breakdown
by trip purpose, and a searchable trip ledger with edit, delete confirmation and an empty state.
Trips can be filtered by year and purpose, and printed or exported.

## Screens and buttons it owns

- The Mileage & Tax panel, reached from the app shell.
- The toolbar: add trip, year and purpose filters, print and export actions.
- The four KPI cards: deductible trips, miles, parking and tolls, and deduction.
- The purpose breakdown.
- The trip ledger with search, edit, delete confirmation and empty state.
- The add/edit trip dialog with its two form halves (trip details and rate/odometer/deduction
  preview).

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The panel data comes from
the store through the host. The state hook owns the form, filters, summary, filtered trips and
report HTML; the actions hook owns save, delete, filter and print. These parts are presentational
and hook-based. Shared props, form state and helpers live in `shared.ts`.

## Module id

No part inside this folder keeps its own module flag. The Mileage & Tax panel is always available.

## Files

| File | Owns |
| --- | --- |
| `MileageToolbar.tsx` | The panel toolbar: add trip, year and purpose filters, print and export actions. |
| `MileageKpiCards.tsx` | The four summary cards: deductible trips, miles, parking and tolls, and deduction. |
| `MileagePurposeBreakdown.tsx` | The mileage breakdown by trip purpose. |
| `MileageTripList.tsx` | The trip ledger with search, edit, delete confirmation and the empty state. |
| `MileageEntryModal.tsx` | The add/edit business mileage trip dialog. |
| `MileageEntryFormTop.tsx` | The upper half of the entry form: trip date, purpose, route, miles and odometer fields. |
| `MileageEntryFormBottom.tsx` | The lower half of the entry form: rate presets, odometer and deduction preview fields. |
| `shared.ts` | Shared props, form state and form helpers for the panel parts. |
| `useMileageTaxPanelState.ts` | The panel state: form, filters, summary, filtered trips and report HTML. |
| `useMileageTaxPanelActions.ts` | Save, delete, filter and print actions for the panel. |
| `useMileageTaxPanel.ts` | The combined state and action hook for the panel. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files.
- The part components are presentational: they render the element tree and keep no state, no
  submit locks and no store writes. Keep state and handlers in the hooks.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
