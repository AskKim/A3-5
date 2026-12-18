SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage backlog, `src/components/PrintPreviewModal.tsx`

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The next backlog file in the repo sweep is done with no source change. The new suite
`src/components/__tests__/printPreviewCoverage.render.test.tsx` (24 tests) drives the modal's
remaining reachable paths while leaving the module itself unmocked.

The suite proves the helper fallbacks, the PDF warning host, the iframe resize and reload arms,
the print-fit variants, the printed stage sanitising and timer cleanup, the file-action guards and
the logo-upload and share-fallback unmount arms.

The file moved from 93.24/78.01/96.29/94.86 to 97.66/92.55/98.14/98.53. All remaining dark
statements, branch arms and the one function are defensive guards recorded in
`docs/agent/rules/COVERAGE.md`.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** backlog outside `workorder-coverage-repo-sweep-3`; no workorder row or claim was touched.
- **Branch:** `freebuff/print-preview-coverage` from fresh `origin/main` `4a4cdf269`.
- **Changed files:** `src/components/__tests__/printPreviewCoverage.render.test.tsx` (new, 24 tests), `docs/agent/rules/COVERAGE.md`, `docs/README.md`, `docs/agent/README.md`, `docs/agent/state/coverage-backlog-print-preview-modal-2026-12-18.md`, the wire append and rebuilt index. No source file changed.
- **Fixture shapes:** the real modal with switches at the outer edges (`PlatformBridgeContext`, `webFileActions`, diagnostics and image-optimizer ports, and DOM objects such as an injected style sheet, iframe `contentDocument` and print-fit meta tags).
- **Proof command (before):** `npx vitest run src/components/__tests__/printPreview.render.test.tsx src/components/__tests__/printPreview.controls.render.test.tsx src/components/__tests__/printPreviewModes.render.test.tsx src/components/__tests__/printPreviewModalRefusals.render.test.tsx src/components/__tests__/printPreviewFileActions.test.ts src/components/__tests__/printPreviewHelpers.test.ts --coverage --coverage.include=src/components/PrintPreviewModal.tsx` (6 files, 103 tests).
- **Proof command (after):** the same command plus `src/components/__tests__/printPreviewCoverage.render.test.tsx` (7 files, 126 tests).
- **Measured pair:** statements 93.24 (400/429) to 97.66 (419/429), branches 78.01 (220/282) to 92.55 (261/282), functions 96.29 (52/54) to 98.14 (53/54), lines 94.86 to 98.53.
- **Remaining dark:** guarded timer and ref-absence arms, the hidden Save PDF callback guard, the stylesheet null arms, and the DOM removal pass that the string sanitiser has already emptied; all recorded in `docs/agent/rules/COVERAGE.md`.
- **Landing:** committed the tests and docs and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
