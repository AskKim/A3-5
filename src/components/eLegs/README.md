# `src/components/eLegs/` — E-Legs Screen Parts

The ledger, leg row, row builder and state hook split out of the E-Legs screen. The public entry
`src/components/ELegsScreen.tsx` stays the host; the route `src/components/routes/e-legs.tsx`
mounts it. Behaviour, wording, ids and test selectors stay the same.

## What this module owns

The `e-legs` module tracks every animal's legs toward a Grand Championship: imported, show and
logged legs; the GC and leg tracker summary; the ledger filter (all, missing photo, missing cert
number); each animal row with its leg count, judges, certificate numbers and progress bar; the leg
log form (show date, judge or certificate note); the certificate upload panel with image
optimization and the slot limit; the certificate vault lightbox; and the Grand Champion application
packet with its readiness check. The host `ELegsScreen.tsx` also shows the empty-herd prompt with
open-herd and add-animal actions.

## Data owner

The host owns the data, not a plugin. No file here opens storage or imports `sql.js`. Animals,
shows and care logs come from `ELegsScreenProps`; writes go through `onSaveShow` (certificate
photos) and `onLogCareEntry` (logged legs). Show summaries come from
`@askkim/pedigree-shows/showResults`; E-Leg filtering and integrity checks come from
`@askkim/pedigree-elegs/eLegFilters`; image optimization comes from the image optimizer port.
The certificate lightbox comes from `src/components/speciesDashboard/CertificateLightbox`.

## Module flag

The `e-legs` module flag (`CONTENT_PLUGIN_MANIFEST` row `e-legs` in
`src/app/contentPluginManifest.ts`, mirrored as `MODULE_STATUS['e-legs']`) is `hidden` in the
keeper build. Hiding it removes the `/e-legs/` route and its chunk. No panel inside this folder
keeps its own flag; the upload vault view is gated on `isAppRouteEnabled('e-legs')` in the hook.

## Parts

| File | Owns |
| --- | --- |
| `ELegsLedgerAndVault.tsx` | The ledger filters, rows, certificate upload panel and certificate lightbox. |
| `ELegsLegRow.tsx` | One animal row: leg count, judges, certificates, progress bar, log form and GC packet. |

## State, row builder and helpers

| File | Owns |
| --- | --- |
| `useELegsScreen.ts` | The screen state: vault filter, lightbox, log form, upload panel, GC packet, autosave-free handlers and the image upload flow. |
| `eLegsRows.ts` | The `LegRow` type, the row builder, certificate helpers and the judge or certificate splitter. |

## Import rules

- Every write goes through `onSaveShow` and `onLogCareEntry` in the screen props. No file here
  opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- Data and rules come from `@askkim/pedigree-shows/showResults`, `@askkim/pedigree-elegs/eLegFilters`,
  `@domain/gcApplicationPacket` and `@app/ports/imageOptimizer`. Shared UI comes from the parent
  `src/components/` files (`speciesDashboard/CertificateLightbox`).
- Parts receive the state object or their own props; keep them presentational and keep the store
  writes in the hook.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.