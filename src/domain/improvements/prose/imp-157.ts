/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-157, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_157: ImprovementProse = {
  summary: 'Adds `speciesPanels.render.test.tsx`, which mounts each panel against the predefined sample barn: the memo pad saves edited notes on blur, renders them in the formatted view and clears them only through the confirmation gate; the wool panel shows the lifetime totals and 90-day pass badge for a real clip and opens then cancels the harvest form; the mileage panel opens and closes the trip modal; the founder panel renders the heritability cards and switches to the founder-loss ledger table. Coverage rises past 60/50/46/62, so the global floors move to 59/49/45/61 and the component floors to 28/22/18/29.',
  userIntent: 'Four species workspaces that breeders open routinely — the memo pad, the wool harvest panel, the mileage/tax panel and the founder & heritability panel — carried zero executable statements, so their summaries and form transitions were only ever checked by opening the app by hand.',
  restorePlaybook: [
    'Mount panels against `buildFullPredefinedSampleSnapshot()` and a local `activeDataFrom()` helper rather than hand-building species data; the sample barn already exercises the populated branches.',
    'When a summary block is gated on a non-empty collection, pass a minimal typed record (see the wool harvest fixture) instead of asserting on the hidden block.',
    'Clear-notes flows need both states: the confirmation prompt after the first click and the executed save after the second.',
  ],
};
