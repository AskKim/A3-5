# `src/components/common/` — Shared Small UI Pieces

Reusable controls and hints that several screens share. Each keeps its own props and wording; the
folder owns no screen and no store writes.

| File | Owns |
| --- | --- |
| `GlossaryTermButton.tsx` | The small "?" button that opens a plain-English glossary term and farm example in an accessible portal dialog. |
| `NextTattooChip.tsx` | The optional one-tap "Use next" tattoo/ear-tag chip and its per-species ID pattern editor. |
| `QrCardScannerModal.tsx` | The QR card scanner modal: native `BarcodeDetector` camera scan when supported, else paste-the-link fallback. |
| `UndoToastBanner.tsx` | The bottom toast with a one-tap Undo button, countdown and plain failure message. |
| `VarietyIdentifierModal.tsx` | The 3-step guided variety helper that suggests a variety and only fills it on Use. |
| `DuplicateAnimalHint.tsx` | The quiet, non-blocking same-name or same-ID reminder shown while adding an animal. |

## Callers and module owner

These pieces are mounted by the animal editor (`AnimalEditorModal.tsx`), Bench Quick Add, the coat
explorer, the herd bulk bar and `PedigreeControlsPanel.tsx`. Each caller's own module owns the
screen, its buttons and its copy; no module flag lives here. `__tests__/` holds their tests.
