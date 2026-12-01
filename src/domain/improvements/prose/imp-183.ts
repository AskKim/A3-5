/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-183, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_183: ImprovementProse = {
  summary: 'Adds `pedigreeExplorer.render.test.tsx` against a small explicit five-animal chain (Kit ← Atlas/Clover, Cedar behind Atlas, Bramble behind Cedar, one unrelated male) so every slot the assertions touch is known. The depth selector reports 4 and 6 generations and the 5-gen view offers and fires `Use 3-Gen (Lighter)`; the 7-gen view explains its on-demand sheets. Zoom steps 100% → 115% → 130% → back, resets through the percentage label, fits to the 240px floor jsdom reports and follows the region keyboard (`0`, `+`, arrows). The subject dropdown calls `onSelectSubject`, clicking an ancestor card drills in and shows the `Pedigree trail` breadcrumb with a Back control, and the root card opens the animal in the herd. At four generations the screen probes the Gen-3 ancestors through `onCheckPedigreeBranchesHaveAncestors`, hydrates the neighbourhood, and the branch toggle fetches the deeper neighbourhood before flipping to `Collapse generation 4 plus ancestors`. The parent dialog links a chosen candidate into the empty dam-sire slot through `onSaveAnimal`, cancels cleanly, and hands off to the create-and-link editor. Print, share-card and blank-template previews open with their real documents, and an animal-less species still reaches the blank template. PedigreeScreen goes 39.2% → 73.6%; components rise to 42.6/34.3/28.8/44.0, so component floors move to 41/33/27/43. Totals 65.30/54.91/51.63/66.95 stay inside the global floors.',
  userIntent: 'The pedigree chart is the record breeders use to prove lineage, and the controls that build it had never been executed: the depth switcher, the zoom frame, the drill-down trail and the dialog that fills a missing parent. A wrong parent linked into the wrong slot is a data error that spreads through every descendant pedigree.',
  restorePlaybook: [
    'The herd is a hand-built chain so every slot is predictable; the subject must carry both `sireId` and `damId` or the chart renders only the root card and every slot turns into a Link button at generation 1.',
    'Gen-3 ancestors come from the depth-3 neighbourhood probe: with `onLoadPedigreeNeighborhood` supplied, the map is walked breadth-first to depth 3, so only a slot that has a real animal produces a branch toggle that can fetch.',
    '`FounderAndHeritabilityPanel` is mocked at its lazy boundary; it has its own suite and its tables would double every name in the document.',
    'jsdom reports a zero-width viewport, so Fit clamps to the 240px minimum and the label lands on 22% for the 3-generation canvas.',
  ],
};
