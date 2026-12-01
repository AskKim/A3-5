/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-147, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_147: ImprovementProse = {
  summary: '`src/app/ports/ideasBacklog.tsx` now owns the storage edge as an `IdeasBacklogPort` capability with a browser default and an `IdeasBacklogPortProvider` for injection. `SuggestionsBacklogScreen` and its capture composer read the port through `useIdeasBacklogPort()`, so the screen loads, saves, removes and clears ideas without naming a storage module; three render tests drive the pending list, the remove action and the clear action through a fake port. The component\'s coupling budget drops from 50 to 49 edges.',
  userIntent: 'The suggestions screen is a developer screen with no persistence logic of its own, yet it imported `loadCapturedIdeas`, `saveCapturedIdea`, `deleteCapturedIdea` and `clearCapturedIdeas` straight out of `src/storage/capturedIdeasStore`. That was the largest single dependency a screen carried into the storage layer, and it could not be tested without the real offline stores.',
  restorePlaybook: [
    'Keep the idea store behind `IdeasBacklogPort`; a new screen operation becomes a method on the port with the browser default, not a direct storage import.',
    'Check the burn-down ledger after the edit (`npx tsx scripts/audit-layers.ts`) and regenerate it with `--write-ui-budget` only when it shrank.',
    'Assert the screen contract through an injected port so the test does not depend on IndexedDB/OPFS being present.',
  ],
};
