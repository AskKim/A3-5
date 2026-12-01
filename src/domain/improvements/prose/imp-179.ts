/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-179, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_179: ImprovementProse = {
  summary: 'A shared allowlist (`src/domain/deepLinkRoutes.ts`) names the eleven workspaces an outside link may open, and the boot deep-link branch now honours it instead of falling through to the pinned landing species. The allowlist is deliberately narrower than the route union: screens that need a preselected animal, cage or chore still arrive through their own parameter so a deleted record can be named. Both shortcut sets now use those names — three manifest shortcuts plus three Android long-press shortcuts whose OPEN_ROUTE intents append the validated query to the asset start URL. 4 domain cases cover the guard.',
  userIntent: 'QR codes, app shortcuts and share targets all emit a ?route= deep link, but the app parsed it and then landed on the pinned species anyway — so every outward link silently went to the wrong screen.',
  restorePlaybook: [
    'Keep the Kotlin DEEP_LINKABLE_ROUTES set in step with the TypeScript list; both carry a comment saying so.',
    'Adding a route here means it must render with nothing preselected. Animal/cage/chore screens belong in the id-parameter branch, not this list.',
  ],
};
