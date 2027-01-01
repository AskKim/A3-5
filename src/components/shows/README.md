# `src/components/shows/` — Shows & Events Screen Parts

The state hook, handler hooks, editor modal, print preview modals, packing checklist and transfer
card split out of the Shows & Events screen. The public entry `src/components/ShowsScreen.tsx` stays
the host; the route `src/components/routes/shows.tsx` hands it the species data and store writes.

## What this module owns

The `shows` module owns the Shows & Events screen: the show list with each show's entered animals,
placements, awards, judge notes and E-Leg certificates; the add and edit show form with its show
name, location, sanctioning body, dates, notes, animal string and per-animal results; the withdrawal
warning before a show that conflicts with a treatment hold; the entry-form and remark-card print
preview; the E-Leg certificate lightbox; the show-day packing checklist; and the Export Shows /
Import Shows JSON card. The host `ShowsScreen.tsx` also holds the entry preflight check, the Show
Hold card, the mileage shortcut, the GC & Leg Tracker summary and Show-Table Mode.

## Data owner

The host owns the data, not a plugin. No file here opens storage or imports `sql.js`. The shows,
animals and care logs come from `activeSpeciesData` handed by the route; `ShowsScreenProps` carries
`onSaveShow` and `onDeleteShow` from `SpeciesDashboardStore`, which write through the workspace
store. Show results and show documents come from `@askkim/pedigree-shows/showResults` and
`@askkim/pedigree-shows/showDocuments`. The image optimizer arrives through
`getImageOptimizerPort` from `@app/ports/imageOptimizer`, and the JSON export download through
`downloadTextFile` from `@utils/webFileActions`.

## Module flag

The `shows` module flag (`CONTENT_PLUGIN_MANIFEST` row `shows` in
`src/app/contentPluginManifest.ts`, mirrored as `MODULE_STATUS.shows` in
`src/app/moduleHiderIds.ts`) is `hidden` by default and removes the `/shows/` route, its chunk and
the hub entry. The mounted panels keep their own flags: the `wool` panel flag
(`isModulePanelOn('wool')` in `useShowsScreen.ts`) controls the Fur / Wool choice on entry forms
and remark cards.

## Panels and modals

| File | Owns |
| --- | --- |
| `ShowsScreenEditorModal.tsx` | The add and edit show modal: dialog shell, show fields grid, animal string and results editor, withdrawal warning and the footer buttons. |
| `ShowsScreenModals.tsx` | The entry-form and remark-card print preview with its document, division, exhibitor and layout controls, and the E-Leg certificate lightbox. |
| `ShowDayPackingSection.tsx` | The show-day packing checklist: show picker, packed ticks and the packed count, with active withdrawal holds marked. |
| `ShowsTransferCard.tsx` | The Export Shows (.JSON) and Import Shows (.JSON) card with its rows read, added, already-here and failed result line. |

## State and handler hooks

| File | Owns |
| --- | --- |
| `useShowsScreen.ts` | The screen state: form fields, result map, packing ticks, withdrawal maps, entry preflight results, rendered show document and the joined handlers. |
| `showsScreenHandlers.ts` | The shared handlers: delete show, close editor, dialog refs and the join of the form and save handlers. |
| `showsScreenFormHandlers.ts` | The form handlers: open new or edit show, change an animal result, toggle an award and upload E-Leg certificate images. |
| `showsScreenSaveHandlers.ts` | The save handlers: validate the draft, save the show, check withdrawal conflicts before submit and open the document preview. |
| `showsScreenState.ts` | The `ShowsScreenState`, `ShowsScreenStateDocPreview` and `ShowsScreenHandlerCtx` types. |
| `showsShared.ts` | The shared field label and 44-pixel input class names. |

## Import rules

- Every write goes through `onSaveShow` and `onDeleteShow` in the screen props. No file here opens
  storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- Data and rules come from `@domain/*` (`models`, `alerts`, `showEntryCheck`, `showPackingList`,
  `showsTransfer`, `inputSanitization`) and the `@askkim/pedigree-shows` package. Shared UI comes
  from the parent `src/components/` files (`DialogShell.tsx`, `PrintPreviewModal.tsx`,
  `speciesDashboard/SpeciesShow*.tsx`, `speciesDashboard/SpeciesShowsHeader.tsx`,
  `speciesDashboard/SpeciesShowsList.tsx`, `speciesDashboard/CertificateLightbox.tsx`).
- Parts receive the `state` object or their own props; keep them presentational and keep the store
  writes in the hooks.
- A hidden panel is read through `isModulePanelOn` from `@app/moduleHiderIds`, never by reading
  module state directly.
