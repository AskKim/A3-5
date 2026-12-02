/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-529, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_529: ImprovementProse = {
  summary:
    '`HerdBossImporter.parse` was a 1,698-line method that indexed the export and then ran three ordered passes over the same locals. It now reads `return runHerdBossImport(inputs, existingSnapshot, options);`, and that runner names its work: `prepareHerdBossImport` indexes the archive and allocates every accumulator once, `importPrimaryTables` runs PASS 1, `resolveSireDamReferences` runs PASS 2, `importSecondaryRecords` runs PASS 3, and `stagePhotosAndFinishImport` stages photos, builds the QA diagnostics and returns the preview. The two counters the earlier passes share are getter/setter pairs on the state, so the closure that creates placeholder ancestors still reaches the final counts. No row, ordering, warning, rejection or written value changed: the four HerdBoss suites pass with their existing assertions.',
  userIntent:
    'Keep the HerdBoss import reviewable — one named pass per CSV family — without changing a single imported value, and without a reader having to hold 1,698 lines in their head to check one pass.',
  restorePlaybook: [
    'The passes run in order: animals and cages first, then Sire/Dam resolution, then breedings, weights, care, notes and shows, then photo staging and the QA preview. Reordering them changes what an unresolved parent can link to.',
    'The placeholder-ancestor and resolved-link counters live on the state through getters and setters, because the ancestor-creating closure is declared during preparation and still increments them.',
    'Every accumulator is created once in `prepareHerdBossImport` and passed down; a pass that re-reads it from the archive would double the diagnostics.',
  ],
};
