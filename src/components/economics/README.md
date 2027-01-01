# `src/components/economics/` — Economics & Yields Screen Parts

The header bar, modals and shared form-draft helpers split out of the Economics & Yields
screen. The public entry `src/components/EconomicsLedgerScreen.tsx` stays a thin host that
wraps `@askkim/pedigree-economics/EconomicsLedgerScreen` in `PedigreeHostUiBridge`. Behaviour,
wording, ids and test selectors stay the same.

## What this module owns

The `economics` module owns the Economics & Yields ledger: ledger entries with cost and revenue
lines (including meat and pelt yields), processing logs, mileage logs, youth 4-H and FFA project
books, profit/loss summaries, feed cost rollups and margin analysis. The host passes the store's
save and delete actions for ledger entries, processing logs, youth project books and mileage logs,
plus the receipt-photo loader, through the bridge. The header bar carries the youth books label
helper and the modals cover add and edit flows for every record type.

## Data owner

The `@askkim/pedigree-economics` plugin owns the data and the screen state, not the keeper host.
No file here opens storage or imports `sql.js`. The keeper parts receive their props and render the
element tree; the screen owns every handler, submit lock and piece of state. Helpers come from
`@askkim/pedigree-economics/economics`; host integration comes through `PedigreeHostUiBridge` and
the image optimizer port.

## Module flag

The `economics` module flag (`CONTENT_PLUGIN_MANIFEST` row `economics` in
`src/app/contentPluginManifest.ts`, mirrored as `MODULE_STATUS.economics`) is `hidden` in the keeper
build. Hiding it removes the `/economics/` route and its chunk. No panel inside this folder keeps
its own flag.

## Parts

| File | Owns |
| --- | --- |
| `EconomicsHeaderBar.tsx` | Header bar and the youth books label helper for the Economics screen. |
| `EconomicsModals.tsx` | Modals for adding and editing Economics ledger entries, processing logs and youth project books. |

## Shared helpers

| File | Owns |
| --- | --- |
| `ledgerDrafts.ts` | Shared form-draft helpers for the Economics screen. |

## Import rules

- Data and rules come from `@askkim/pedigree-economics` and the store actions passed as props.
  Shared UI comes from the parent `src/components/` files.
- The keeper parts are presentational: they render the element tree and keep the same guards,
  formatting and copy. Keep handlers, submit locks and state in the screen or plugin.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
