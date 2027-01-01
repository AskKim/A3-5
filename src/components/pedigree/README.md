# `src/components/pedigree/` — Pedigree Explorer Parts

The control, canvas, dialog and state units split out of `src/components/PedigreeScreen.tsx`. The
screen keeps its public props and export name; callers do not change. Behaviour, wording, ids and
test selectors stay the same.

## What this module owns

The `pedigree` module owns every screen, button and line of text in this folder: the subject picker
and history Back control; the 3 to 8 generation depth buttons; the inbreeding (COI), known-ancestor,
carrier and show-honor lines; the ARBA registration note and the conflict alert with its Ignore and
Re-enable actions; the depth and zoom controls, Fit button and legend; the scrollable card canvas
with its connector paths, branch expanders, ARBA and conflict badges and unknown-slot Link buttons;
the offspring jump strip; the founder and heritability panel; the assign-parent dialog with search,
archived toggle and inline create form; the Gap Finder, Emergency Summary, Transfer Packet and
Blank Template dialogs; the print preview for formal certificates and shareable cards; and the calm
empty state when the species has no animals yet.

## Data owner

The host owns the data, not a plugin. No file here opens storage or imports `sql.js`. The route
`src/components/routes/pedigree.tsx` builds `PedigreeScreenProps` from the shell's workspace store:
`activeSpeciesData`, the herd snapshot, the selected subject and generation depth, and the
subject, save, conflict, photo, neighborhood and breeder-logo callbacks. The one bindings hook
`usePedigreeScreenBindings.tsx` composes the five concern hooks (`usePedigreeHistory.ts`,
`usePedigreeBranchData.ts`, `usePedigreeDialogs.ts`, `usePedigreeLayout.ts`, `usePedigreeZoom.ts`)
and returns `PedigreeScreenModel`, the `Pick` every panel reads.

## Module flag

The `pedigree` module flag (`MODULE_STATUS.pedigree` in `src/app/moduleHiderIds.ts`) hides the
Pedigree Explorer route and every screen in this folder. It is `active` in the keeper build. The
mounted panels keep the module that owns them: `genetics` owns the carrier and genotype lines, the
allele provenance legend, the Color Genetics Notice and the founder analytics panel behind
`ModuleOwned`; `linebreeding-map` owns `LinebreedingMap` on the canvas and `descendants` owns
`Descendants` on the offspring strip, both hidden by default and stubbed out of the keeper build;
`pedigree-cards` gates the Share Card button; and `wool` gates the wool harvest fields in the print
options.

## Screen panels and dialogs

| File | Owns |
| --- | --- |
| `PedigreeControlsPanel.tsx` | The controls toolbar: subject picker, history Back, COI and ancestor counts, generation depth buttons, print, Share Card, Blank Template, Transfer Packet, Emergency Summary and Gap Finder entries, the conflict alert and the ARBA note. |
| `PedigreeCanvas.tsx` | Public re-export of `PedigreeCanvas` from `PedigreeCanvasView.tsx`, so the screen import path stays the same. |
| `PedigreeCanvasView.tsx` | The canvas view: Linebreeding Map mount, chart header with card counts and branch expand buttons, Dim Unique, ARBA Reg, Fit and zoom controls, hints, card legend, scrollable viewport and SVG connectors. |
| `PedigreeCanvasCard.tsx` | The canvas card renderer and branch toggle button: name, sex, ID, weight, variety, genotype or registration, carrier line, ARBA and conflict badges, linebred count and missing-parent Link action. |
| `PedigreeOffspringStrip.tsx` | The quick offspring jump strip with each offspring's sex symbol, name and tattoo, plus the Descendants entry while that module is on. |
| `PedigreeFounderAnalytics.tsx` | The lazily loaded founder-contribution and heritability panel behind its own error boundary, owned by `genetics`. |
| `PedigreeLinkParentDialog.tsx` | The assign-parent dialog: candidate list, archived toggle, search, inline create form and footer; also mounts the pedigree and shareable-card `PrintPreviewModal` with its PDF download. |
| `PedigreeGapFinderModal.tsx` | The Gap Finder dialog listing active animals closest to a full 3-generation pedigree; a picked row becomes the new subject. |
| `EmergencySummaryDialog.tsx` | The print-ready Emergency Print Summary dialog listing each animal's name, tag, sex, parents, birth date and status, with copy and print buttons. |
| `TransferPacketExportDialog.tsx` | The offline `.pedigree-transfer.json` export dialog for one animal and its 3- or 4-generation pedigree, with no private seller data. |
| `BlankTemplatePrintPreview.tsx` | The blank write-in pedigree template preview with its generation and farm-header options and PDF download. |
| `PedigreeEmptyState.tsx` | The empty state before a subject exists: add an animal in Herd, Open Herd, and the blank-template print entry. |

## State hooks and shared helpers

| File | Owns |
| --- | --- |
| `usePedigreeScreenBindings.tsx` | Composes the five concern hooks and returns the full bindings model the screen and panels read. |
| `usePedigreeHistory.ts` | The subject, its primary photo and the history trail for drilling to ancestors and back. |
| `usePedigreeBranchData.ts` | The tree data: scoped and lazy ancestors, slot building, branch expansion, allele provenance, tree analysis, convergence dimming and offspring list. |
| `usePedigreeDialogs.ts` | The print, blank-template and shareable-card dialog state, print photo hydration, link-parent candidate lists and generation depth bounds. |
| `usePedigreeLayout.ts` | Card sizes, column widths, node positions and connector curves for each depth, including the narrow 320 px column. |
| `usePedigreeZoom.ts` | Zoom, pinch, pan, Fit, wheel, keyboard pan and zoom, opening view and scroll handlers. |
| `pedigreeTypes.ts` | The `PedigreeScreenModel` type, zoom constant re-exports and the generation label rule. |
| `pedigreeScreenHelpers.ts` | The `PedigreeScreenProps` type and the pure zoom, opening-scroll and drawn-depth helpers. |

## Import rules

- Parts read state through a `Pick` of `PedigreeScreenModel` passed as props. They do not open
  storage, read `indexedDB`, import `sql.js` or call the workspace store.
- Data and rules come from `@domain/*` and `@app/*` (models, `pedigreeCalculator`, `pedigreeAnalysis`,
  `pedigreeGapFinder`, allele inference, export builders). Shared UI comes from the parent
  `src/components/` files (`PrintPreviewModal.tsx`, `DialogShell.tsx`, `BackControl.tsx`,
  `SearchableParentPicker.tsx`, `common/GlossaryTermButton.tsx`, `ColoredGenotypeDisplay.tsx`,
  `ColorGeneticsNotice.tsx`, `ModuleOwned.tsx`).
- Mounted panels are owned by other modules and checked through `isModulePanelOn` or
  `isAppRouteEnabled` or wrapped in `ModuleOwned`; never import their internals.
- `PedigreeFounderAnalytics.tsx` lazy-loads `FounderAndHeritabilityPanel.tsx`; keep it out of
  static imports so the panel stays in its own chunk.
