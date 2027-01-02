# `src/components/printPreview/` — Print Preview Split Parts

The split parts behind the print preview: re-export shims for the shared toolbar and stage, the
header badge, the PDF print warning banner, and the file-action, logo, print-stage and zoom hooks.
The host `PrintPreviewModal.tsx` and the panels in `src/components/print-preview/` keep the screen
shell and the panels; these parts render and drive the blocks. Behaviour, wording, ids and test
selectors stay the same.

## What this module is for

A print preview modal for the keeper's printable documents: a zoomable stage with a header badge,
a footer action row (close, per-export toggles, zoom, share, download, PDF, copy summary, e-mail,
print), a PDF print warning banner, and hooks for file actions, logo and summary, print stage and
zoom. It guards and runs file actions with a share-sheet timeout.

## Screens and buttons it owns

- The print preview modal, reached from the app shell.
- The footer action row: close, per-export toggles, zoom, share, download, PDF, copy summary,
  e-mail and print.
- The header block: the optional module badge.
- The PDF print warning banner.
- The zoomable preview stage.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The preview data comes from
the host. The hooks own file actions, logo and summary, print stage and zoom. These parts are
presentational and hook-based. Shared print-preview types and the file-action error formatter live
in `shared.ts`; file-action guards live in `attempts.ts`.

## Module id

No part inside this folder keeps its own module flag. The print preview is always available. The
binder panel inside `src/components/print-preview/` is hidden behind the `binder` module flag.

## Files

| File | Owns |
| --- | --- |
| `FooterActionRow.tsx` | The footer action row, re-exporting the shared `PreviewToolbar` under the split name. |
| `HeaderBlock.tsx` | The optional module badge shown in the print preview header. |
| `PdfPrintWarningBanner.tsx` | Host for the PDF print warning dialog, mounted by the print preview. |
| `PreviewStageBlock.tsx` | The stage block, re-exporting the shared `PreviewStage` under the split name. |
| `attempts.ts` | Guards and runs print-preview file actions, including the share-sheet timeout. |
| `shared.ts` | Shared print-preview types and the plain-language file-action error formatter. |
| `usePrintPreviewFileActions.ts` | The share, download and PDF action hook. |
| `usePrintPreviewLogoSummary.ts` | The logo and summary hook: loads, optimizes and remembers the breeder logo. |
| `usePrintPreviewPrintStage.ts` | The print-stage hook: builds the scoped print document and triggers printing. |
| `usePrintPreviewZoom.ts` | The zoom hook: fit zoom, pinch and wheel zoom, and document sizing. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files and from `src/components/print-preview/`.
- The part components are presentational: they render the element tree and keep no state, no
  submit locks and no store writes. Keep state in the hooks.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- The host panels live in `src/components/print-preview/`; this folder re-exports and drives them.
