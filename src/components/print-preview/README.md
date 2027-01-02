# `src/components/print-preview/` — Print Preview Panels

The panels and type contract of the print preview, split out of `PrintPreviewModal.tsx`. The modal
keeps its props, option objects and handlers; the panels take `Pick` slices and render only.

| File | Owns |
| --- | --- |
| `printPreviewTypes.tsx` | `PrintPreviewModalProps`, `PrintPreviewController`, `PrintPreviewBindings` and the file-action types the panels share. |
| `PreviewToolbar.tsx` | The title row: close, per-export toggles, zoom, share/download/PDF, copy summary, e-mail and print. |
| `PedigreeStylePanel.tsx` | The pedigree export bar: format, orientation, colour, border, layout, quick presets, genotype/weight switches and breeder logo. |
| `BinderOptionsPanel.tsx` | The binder bar: cover, species overview, health, litters, shows, kinship, photos, colour mode and archived switch. |
| `BatchPrintPanel.tsx` | The batch-print bar: layout, paper mode, cut lines, genotypes, weights, photos, QR codes and footer. |
| `PreviewNotices.tsx`, `PreviewStage.tsx` | The notice rows; the scrolling viewport, sizer and sandboxed preview iframe. |

## Data and module owner

No data is owned here and no file opens storage; the modal owns every handler and option object.
The `PrintPreviewModal.tsx` host owns the preview's buttons and text. `ModuleOwned` gates the
`binder` and `genetics` options, and the panels read the `pedigree-cards` and `wool` gates.
