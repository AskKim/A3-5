/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-114, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_114: ImprovementProse = {
  summary: 'Milestone 6, first half: `npm run verify:contract` compares `storeContract.keys.json` against `docs/contracts/store-contract.md`. The doc must declare the current key count and the snapshot’s SHA-256, and carry at least one dated changelog entry; any silent snapshot edit fails with a message naming the mismatch and telling you to add the line and update both. Added to `npm run verify`, so it runs with the rest of the gates. The changelog starts with the 200-key freeze and the 201st key added for bulk conflict resolution.',
  userIntent: 'The contract test froze the key set but said nothing about why it changed, so a snapshot edit could land with no explanation beyond the diff.',
  restorePlaybook: [
    'Changing the store contract: update the snapshot, add a dated changelog line, then update the declared key count and SHA-256 in the same change.',
    'The hash is over the snapshot file’s exact bytes.',
  ],
};
