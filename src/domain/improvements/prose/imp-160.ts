/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-160, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_160: ImprovementProse = {
  summary: 'Adds `healthAndSettingsPanels.render.test.tsx`: the health panel lists the species guide cards, widens the filter from four species guides to every species, opens and closes the preferred-source editor, and renders only the offline vet-PDF pointer for the pdfs section; Settings renders the storage/backup summary, expands the identity section and saves a renamed barn through `onUpdateSettings`, consumes an `openAddSpeciesOnMount` handoff, and expands the storage section from the jump list. Coverage rises to 61.37/51.42/47.29/62.89, so the global floors move to 60/50/46/61 and the component floors to 31/24/19/32.',
  userIntent: 'The health reference library and the Settings & Sync screen were the two largest remaining modules with zero executable statements (~1,500 lines between them), even though settings is the screen every breeder visits at least once and the health library is what they open when an animal is sick.',
  restorePlaybook: [
    'Settings renders every section collapsed except the top panel, so expand a section through its jump button before querying the fields inside it.',
    'The health panel filter tabs are labelled with their counts (`Rabbit & General (4)`), so assert the widened filter by comparing `Open Guide` counts rather than by a fixed number.',
    'A whole-panel toggle (Preferred Wiki Sources) carries its state in the button text (`Manage` / `Hide`); assert the flip instead of hunting a separate control.',
  ],
};
