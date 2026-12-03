/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-607, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_607: ImprovementProse = {
  summary:
    '`src/components/PedigreeScreen.tsx` was 2,470 lines: the controls toolbar, the pinch-to-zoom Bezier canvas, the breadcrumb, the offspring strip, the founder analytics panel, the assign-parent dialog and the blank-template print preview written inline around the chart\'s own state. Ten modules now live in `src/components/pedigree/`: `PedigreeControlsPanel.tsx` 467 (subject picker, 3–8 generation depth, zoom, export entries, the population-conflict alert, the retained soft warning and the ARBA readiness banner), `PedigreeCanvas.tsx` 655 (node cards, genotype and flag overlays, connector paths, branch expanders, lazy-loading skeletons and the subject card), `PedigreeLinkParentDialog.tsx` 387, `BlankTemplatePrintPreview.tsx` 193, `PedigreeBreadcrumb.tsx` 153, `PedigreeFounderAnalytics.tsx` 134, `PedigreeOffspringStrip.tsx` 127, `PedigreeEmptyState.tsx` 121, `pedigreeTypes.ts` 67 (the props interface, the tree-zoom band and `clampTreeZoom`) and `usePedigreeScreenBindings.tsx` 1,287 (every hook, handler, memo, probe, ref and lock, returning 127 typed bindings). Each panel takes a `Pick<PedigreeScreenModel, ...>` slice — the props the route passes plus the bindings — and the screen keeps only the composition: 57 lines. Over 15 states — the default 3-generation chart, five depth clicks (4, 5, 6, 7 and 8 generations), the two export previews and the shareable card, the 3/4/5/6-generation renders, the no-subject empty state and a chart with the primary-photo option off — the dump is byte-identical to a worktree pinned at the pre-split tip da803519: 1,257,812 B of JSON, SHA-256 `b4c67f8241f1693a40966314cd0ff8736277707a3306a3e4511fb2ec017163c3`, with `crypto.randomUUID` seeded from a counter and the clock frozen at 2026-12-03T12:00:00Z. That counter stayed at zero: the pedigree screen issues no ids of its own, so nothing in the dump depended on it. No process-global normalisation was needed. No default, threshold, ordering, rounding, copy string or log text changed.',
  userIntent:
    'The decomposition row listed PedigreeScreen as one of the last 2,000-line screens, and it was already delimited by comment-headed regions: controls, canvas, breadcrumb, offspring, founder analytics and the two modals. Splitting at those seams gives the explorer the console/hub/judge shape without touching a handler, so the equivalence dump could be compared byte for byte instead of reviewed by eye.',
  restorePlaybook: [
    'The panels take a `Pick<PedigreeScreenModel, ...>` slice; `PedigreeScreenModel` is `PedigreeScreenProps & PedigreeScreenBindings`, so a panel can read both the route props and the hook bindings without importing the screen back (which would be a cycle).',
    '`<Panel {...bindings} />` is deliberate: spreading the full bindings object keeps the shell a single line per region while the Pick still limits what the panel may read.',
    '`pedigreeTypes.ts` owns `PedigreeScreenProps`, the 20%–200% zoom band and `clampTreeZoom`; the hook imports the clamp from there, and nothing else may redeclare those bounds.',
    'The hook owns state, handlers, memos and refs; a panel never declares state, so a new chart preference is one `useState` and one returned binding in `usePedigreeScreenBindings.tsx`.',
    'The equivalence harness lives outside the repo: build it from `src/components/__tests__/pedigreeScreenModes.render.test.tsx` (its FounderAndHeritabilityPanel and AnimalEditorModal mocks, the sample snapshot and `activeDataFrom`), depth buttons read `${g} Gen`, seed `crypto.randomUUID` from a counter, freeze the clock, then run it in a worktree at the pre-change tip and on the new tree and `cmp` the dumps.',
  ],
};
