/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The local sync channels no longer re-install IndexedDB transaction handlers in every function — the shared runner owns them, and it learned the two settlements the call sites actually needed.
 * PART 2 — FOR AI / DEVELOPERS: IMP-501, allocated from `claims/IMP-501.json` (claimToken below).
 *
 * Every `runTrackedTx` body used to reassign `tx.oncomplete`/`tx.onerror`/`tx.onabort`, which replaced the runner's untracking arms with a hand-written copy: eleven were byte-identical trios, two resolved a captured value at commit, and five turned a failed transaction into a resolved `null`/`undefined`. `RunTrackedTxOptions` now carries `valueAtComplete` and `settleOnFailure(error, phase)`, so the runner settles those itself and every body is back to just its reads and writes. Store names, modes, write order, request handlers and abort messages are unchanged; `runTrackedTx.test.ts` pins both new settlements and the untouched defaults.
 */
import type { ImprovementEntry } from '../types';

export const IMP_501: ImprovementEntry = {
  id: 'IMP-501',
  claimToken: '3ea4322a-dffb-4fd4-a823-4ab02d25e117',
  title: 'The Sync Channels Leave Transaction Arms To One Runner',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/engine/storage/trackedTransaction.ts',
    'src/storage/localSyncChannels.ts',
    'src/storage/__tests__/runTrackedTx.test.ts',
    'src/domain/improvements/entries/imp-501.ts',
    'src/domain/improvements/prose/imp-501.ts',
    'src/domain/improvements/claims/IMP-501.json',
  ],
  invariants: [
    {
      filePath: 'src/engine/storage/trackedTransaction.ts',
      requiredSubstrings: ['export interface RunTrackedTxOptions<T>', 'settleOnFailure'],
    },
    {
      filePath: 'src/storage/__tests__/runTrackedTx.test.ts',
      requiredSubstrings: ['valueAtComplete', "phase", "settleOnFailure"],
    },
  ],
};
