# `src/components/pedigreeOcr/` — Pedigree OCR Scanner Panel Parts

The split parts behind the Pedigree OCR scanner panel: four parts for capture and page controls,
page review and raw OCR text, generation groups and parent slot editor, and slot confirmation and
review; plus the shared props and types and the state hook. The host `PedigreeOcrScannerPanel.tsx`
keeps the screen shell; these parts render the blocks. Behaviour, wording, ids and test selectors
stay the same.

## What this module is for

A scanner that reads a pedigree image and turns it into structured data: capture source pages,
run OCR, review each page's raw text, then edit the parsed generation groups and parent slots,
confirm unknown values, and preview the import before saving. It groups the work across four parts
so each part stays small.

## Screens and buttons it owns

- The Pedigree OCR scanner panel, reached through the hidden `ocr-parser` module.
- Part 1: capture and page controls for source pages, scanning actions and status.
- Part 2: page review, page list, active page and raw OCR text controls.
- Part 3: generation groups, parent slot editor and parsed value controls.
- Part 4: slot confirmation, unknown-value and review controls.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The scanner data comes from
the store through the host. The state hook owns the scan session, page navigation, slot drafts and
import preview. These parts are presentational and hook-based. Shared props, generation groups and
helper types live in `shared.ts`.

## Module id

No part inside this folder keeps its own module flag. The host is hidden behind the `ocr-parser`
module flag; hiding `ocr-parser` stubs out `PedigreeOcrScannerPanel` and turns
`isModulePanelOn` false for it.

## Files

| File | Owns |
| --- | --- |
| `PedigreeOcrScannerPanelPart1.tsx` | The first part: capture and page controls for source pages, scanning actions and status. |
| `PedigreeOcrScannerPanelPart2.tsx` | The second part: page review, page list, active page and raw OCR text controls. |
| `PedigreeOcrScannerPanelPart3.tsx` | The third part: generation groups, parent slot editor and parsed value controls. |
| `PedigreeOcrScannerPanelPart4.tsx` | The fourth part: slot confirmation, unknown-value and review controls. |
| `shared.ts` | Shared props, generation groups and helper types for the panel parts. |
| `usePedigreeOcrScanner.ts` | Scanner state and handlers: scan session, page navigation, slot drafts and import preview. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files.
- The part components are presentational: they render the element tree and keep no state, no
  submit locks and no store writes. Keep state in the hook.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
