/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-429, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_429: ImprovementProse = {
  summary:
    'The species hub was the last screen still handed forty-six flat attributes by its caller: the props builder mapped the facade Picks onto one callback per panel, and the screen could not tell a store action from a shell callback. It takes the store now. `src/components/SpeciesDashboardScreen.tsx` declares `SpeciesDashboardScreenProps` as the store (`SpeciesDashboardStore`), the loaded snapshot, the active species data, `isPinned` and five shell callbacks (navigate, open animal, settings, the import/export hub and the health reference); everything else the panels need is answered by `bindSpeciesDashboardActions(store, snapshot)` in `speciesDashboardStoreProps.ts`, where the `activeSpeciesName` first argument, the `void` wrappers, the `.ICS` title and the silent `showHomeSummaryGrid` patch live once. `SpeciesDashboardStore` is a `Pick` of thirty-eight store keys rather than the whole facade intersection, so the hub cannot pick up a sync action it never shows. The four render suites mount the screen through one shared `buildDashboardStoreStub`, and the seam test drives the bindings directly instead of through a builder that no longer maps anything.',
  userIntent:
    'The builders stopped the shell from knowing which store key fed which prop, but the screen still received forty-six callbacks it could not distinguish from the shell\'s own, and every new panel prop had to be threaded through the builder before it could be used. Taking the facades directly is the payoff the whole `handoff-store-facade-adoption` sequence was for: a screen asks the store itself, through a door narrow enough to be readable.',
  restorePlaybook: [
    'Keep `SpeciesDashboardStore` a `Pick` of the facades, never a widening to `WorkspaceStore`: the narrow type is what makes the stub and the screen agree on the hub\'s surface.',
    'Keep the adapters in `bindSpeciesDashboardActions`; a `void` wrapper written inline at a call site is how one action ends up maintained as two copies.',
    'Run `npm run verify:facades` and `npm run verify:contract` after touching the seam, and the five hub suites (`speciesDashboardStoreProps`, `speciesDashboardHub`, `speciesDashboardCageAndShow`, `moduleGating`, `screensSmoke`) before landing.',
  ],
};
