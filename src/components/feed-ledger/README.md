# `src/components/feed-ledger/` — Feed Ledger Re-Export Shim

Thin local re-exports of the Feed Ledger types and bindings from `@askkim/pedigree-feed`, so existing
test import paths keep working. The real feed ledger lives in the `@askkim/pedigree-feed` package; this
folder only forwards it. Behaviour, wording, ids and test selectors stay the same.

## What this module is for

A compatibility shim: the keeper-facing feed ledger screens, tabs and modals are provided by the
`@askkim/pedigree-feed` package, and these two files re-export its types and bindings under the
local `src/components/feed-ledger/` path so callers and tests do not change.

## Screens and buttons it owns

None of its own. The feed ledger screens, tabs and buttons are owned by `@askkim/pedigree-feed`; this
folder only forwards types and bindings. The feed ledger route is hidden behind the `feed` module
flag.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The feed ledger package owns
the data, the bindings and the store. These files only re-export.

## Module id

No part inside this folder keeps its own module flag. The feed ledger is hidden behind the `feed`
module flag; hiding `feed` removes the `/feed/` route and its chunk, including the package's
screens.

## Files

| File | Owns |
| --- | --- |
| `feedLedgerTypes.ts` | Re-exports the Feed Ledger types from `@askkim/pedigree-feed`. |
| `useFeedLedgerBindings.tsx` | Re-exports the Feed Ledger bindings from `@askkim/pedigree-feed`. |

## Import rules

- These files only re-export from `@askkim/pedigree-feed`. Do not add logic, state or imports here.
- Keep the re-export paths stable so existing callers and tests do not change.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
