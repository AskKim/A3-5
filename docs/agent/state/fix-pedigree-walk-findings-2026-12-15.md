SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Pedigree keeper-walk fixes, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

The 2026-12-15 Pedigree keeper walk found four copy/layout defects and one phone first-view
defect. All five are fixed in this change, and the walk findings page carries a fixed line for
each:

1. **Blank Template toolbar at 390:** the preview toolbar buttons now wrap on a phone, so `Save
   PDF` and `Print` are on screen without a sideways swipe. At 390 × 844 `Save PDF` sits at
   x 184–286 and `Print` at x 292–369; the toolbar strip reports `scrollWidth 348` =
   `clientWidth 348`. Desktop keeps the single row.
2. **Pan hint:** it now says `Pan: drag with one finger on a touch screen, scroll with a mouse
   wheel or scroll bar, or use the arrow keys`. It no longer claims a mouse drag pans.
3. **ARBA `below` wording:** `10 empty Gen 1–3 ancestor slots below` now reads `10 empty Gen 1–3
   ancestor slots in the tree`, which is true at both widths.
4. **ARBA heading vs counts:** the heading now names the count from `treeAnalysis.subjectKnown3Gen`
   (`4/14 Gen 1–3 ancestors named` on the Willow tree), matching `Incomplete 3-gen lineage
   (4/14 ancestors)` beneath it instead of the blanket `needs three named generations`.
5. **Phone first view:** below 1024 px the pedigree chart now opens scrolled so the subject card
   is centered in the chart window; at 390 × 844 the Willow card is fully on the first screen
   (`scrollTop 95`). Desktop keeps the top-left opening.

Finding 6 (the 6G small-print warning note) was left as walked because it overlaps the existing
register row `decision-blank-print-six-generations`. No new dependency and no protected file was
touched.

## PART 2 — FOR AI / DEVELOPERS

### Scope and files

- Base: `AskKim/A3-5` `main` tip `c42915fa1`; branch
  `freebuff/a7e7795d39f78e13af715049`.
- Source: `src/components/print-preview/PreviewToolbar.tsx` (phone wrap:
  `flex-wrap justify-end sm:w-max sm:flex-nowrap`, strip `sm:overflow-x-auto`);
  `src/components/pedigree/PedigreeCanvas.tsx` (pan hint copy);
  `src/components/pedigree/PedigreeControlsPanel.tsx` (ARBA heading and `in the tree` copy);
  `src/components/pedigree/pedigreeTypes.ts` (`resolveOpeningTreeScroll`);
  `src/components/pedigree/usePedigreeScreenBindings.tsx` (opening effect calls
  `resolveOpeningTreeScroll` after the canvas layout is computed).
- Tests: `src/components/__tests__/pedigreeExplorer.render.test.tsx`,
  `src/components/__tests__/pedigreeScreenModes.render.test.tsx`,
  `src/components/__tests__/printPreviewModes.render.test.tsx`,
  `src/components/__tests__/usePedigreeScreenBindings.test.tsx`.
- Docs: `docs/agent/findings/KEEPER_WALK_PEDIGREE_2026-12-15.md` (fixed line per finding),
  this page, `docs/README.md` row, `docs/agent/team/wire/bo.md` plus regenerated index.
- Generated files rebuilt for the gates: `KNOWLEDGE_BASE.md` (`npm run knowledge:write`) and
  `docs/agent/state/REMAINING_WORK.md` (`npm run plans:index -- --write`, claims had aged to quiet).

### Red first

The four suites were edited before the source and run against the old code: 6 failed / 107
passed (exit 1). The failures named the old hint, old ARBA heading, old `below` wording, the
non-wrapping toolbar (`w-max` and no `flex-wrap`), and `scrollTop 0` on a 390 × 473 phone
viewport. After the source edits the same four files pass: 4 files / 113 tests, exit 0.

New or changed pins:

- `usePedigreeScreenBindings — zoom and keyboard panning > opens a phone-width tree with the
  subject card in view instead of empty canvas` — checks `scrollTop > 0`, the subject card
  centered within 16 px in a 473 px window, the card inside the window, and `scrollLeft 0`.
- `PrintPreviewModal phone toolbar > wraps the toolbar buttons on a phone so Save PDF and Print
  stay inside the screen` — checks the button row has `flex-wrap` and `sm:flex-nowrap`, no
  `w-max`, and the strip has `sm:overflow-x-auto` but not unconditional `overflow-x-auto`.
- `PedigreeScreen > shows one zoom hint beside the chart with the real range` — checks the new
  pan sentence and that `Drag inside chart to pan` is gone.
- `PedigreeScreen ARBA show registration eligibility` — checks `4/14 Gen 1–3 ancestors named`,
  `Incomplete 3-gen lineage (4/14 ancestors)`, `14 empty Gen 1–3 ancestor slots in the tree`,
  and that `needs three named generations` and `slots below` are gone.

### Browser proof

Served with Vite dev server on port 3013 against the workspace preview hostname, walked in the
cloud browser via Playwright at 390 × 844 and 1280 × 900 with a fresh workspace holding Willow
(PW-001, Doe), Flint (PW-002, Buck), Hazel (PW-003), Cedar (PW-004) and Ivy (PW-005), with
Flint's parents Cedar/Ivy and Willow's parents Flint/Hazel:

- **390 × 844:** `scrollTop 95`, subject card `Willow` at y 638–662 (first screen height 844);
  hint reads the new pan sentence; ARBA banner reads `4/14 Gen 1–3 ancestors named` and
  `10 empty Gen 1–3 ancestor slots in the tree`; Blank Template modal shows `Save PDF` at
  x 184–286 and `Print` at x 292–369, strip `scrollWidth 348 / clientWidth 348`, `overflow-x:
  visible`, page `scrollWidth 390` = `innerWidth 390`.
- **1280 × 900:** same ARBA heading and wording; hint reads the new pan sentence; Blank Template
  modal shows `Share Web Page`, `Save Web Page`, `Save PDF` and `Print` on one row, all in view
  (`Save PDF` x 942–1043, `Print` x 1049–1126), page `scrollWidth 1280`.

Screenshots in [`docs/agent/state/fix-pedigree-walk-findings-2026-12-15/`](./fix-pedigree-walk-findings-2026-12-15/):

- `390-pedigree-first-open.png`
- `390-pedigree-controls-arba.png`
- `390-blank-template.png`
- `1280-pedigree-controls-arba.png`
- `1280-pedigree-chart-hint.png`
- `1280-blank-template.png`

### Required proof

- `npx tsc --noEmit` — exit 0
- `npm run build` — exit 0
- `npm run verify:chunks` — PASS
- `npm run verify:gates` — PASS
- `npx vitest run src/components/__tests__/pedigreeExplorer.render.test.tsx
  src/components/__tests__/pedigreeScreenModes.render.test.tsx
  src/components/__tests__/printPreviewModes.render.test.tsx
  src/components/__tests__/usePedigreeScreenBindings.test.tsx` — exit 0 (113 tests)

### Not done, by design

- Finding 6 (6G small-print warning) is unchanged.
- No dependency, budget, gate, block list, scorecard, deploy file, `prompts/master_system_prompt.md`,
  `docs/plans/workorder-*.yaml` or `AskKim/Pedigree` release file was touched.
