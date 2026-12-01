/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-302, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_302: ImprovementProse = {
  summary: '`sync_outbox` is held to 5000 pending operations and `sync_conflicts` to the newest 200, trimmed inside the same write transaction as the append. The outbox trim is not oldest-first: `buildDeltaFilePayload` records the highest logical counter each written delta file carried, and only local operations at or below that counter may be dropped, so peer rows and unexported work always survive. A shortfall is not a quiet log line: when nothing can be trimmed the append raises a sticky `Sync Outbox Is Full` toast that says sync has stopped draining. Any shortfall is also reported as a warning naming the dropped and kept counts.',
  userIntent: 'Both IndexedDB stores in the zero-cloud sync path were append-only with no ceiling: a device that kept syncing collected every operation and every conflict, and each append or read materialised the whole store.',
  restorePlaybook: [
    'The conflict log is a review record, not user data: keep the newest 200 and drop the oldest inside the append transaction.',
    'The outbox trim may only drop local operations whose logical counter a written delta file already carried; an over-cap outbox with nothing proven exported keeps everything and warns.',
    'Do not raise either cap to hide a trim: a store at the ceiling means the outbox is not draining, which is the real fault.',
  ],
};
