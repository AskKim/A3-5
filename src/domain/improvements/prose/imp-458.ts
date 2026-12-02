/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-458, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_458: ImprovementProse = {
  summary:
    'The twelve sync callbacks the slice fans out are now built once into a memoised `BackupSyncHandlers` object; the context value spreads it and the memo depends on that object instead of twelve names repeated a second time. No prop, context field or behaviour changed.',
  userIntent:
    'Make adding a sync callback a one-line edit instead of three, so the value and its dependency list cannot drift apart.',
  restorePlaybook: [
    'The slice remains the only owner of these callbacks; a consumer still receives them through `useSyncStateSlice()`.',
    'A new callback goes in `BackupSyncHandlers`, the handlers memo and its deps; the context value picks it up automatically.',
  ],
};
