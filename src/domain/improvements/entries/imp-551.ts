/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Five storage modules no longer wire a transaction's three arms by hand; they all call the one runner in @engine/storage.
 * PART 2 — FOR AI / DEVELOPERS: IMP-551, allocated from `claims/IMP-551.json` (claimToken below).
 *
 * `runTrackedTx` and `RunTrackedTxOptions` moved from `src/storage/localSyncChannels.ts` into
 * `src/engine/storage/trackedTransaction.ts` so domain storage and the engine adapter can share one
 * runner without a storage→storage edge. The runner gained one optional field, `errorMessage`, for
 * the sites that reject a failed transaction with their own wording when it carries no error.
 * `crashLogger` (4 sites), `capturedIdeasStore` (4), `storageProtection` (4),
 * `sqliteIdbPersistence` (3) and `browserStorageAdapters` (2) now call it instead of assigning
 * `tx.oncomplete`/`tx.onerror`/`tx.onabort`; each keeps its diagnostic message, its abort message and
 * its settle rule (`settleOnFailure` for the best-effort writes and reads, `valueAtComplete` for the
 * delete that resolves true on commit).
 */
import type { ImprovementEntry } from '../types';

export const IMP_551: ImprovementEntry = {
  id: 'IMP-551',
  claimToken: '3b1a8bef-b42f-4678-9a18-0d12513bcf29',
  title: 'One Transaction Runner For Five Storage Modules',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/engine/storage/trackedTransaction.ts',
    'src/engine/storage/browserStorageAdapters.ts',
    'src/storage/crashLogger.ts',
    'src/storage/capturedIdeasStore.ts',
    'src/storage/storageProtection.ts',
    'src/storage/sqliteIdbPersistence.ts',
    'src/domain/improvements/entries/imp-551.ts',
    'src/domain/improvements/prose/imp-551.ts',
    'src/domain/improvements/claims/IMP-551.json',
  ],
  invariants: [
    {
      filePath: 'src/engine/storage/trackedTransaction.ts',
      requiredSubstrings: ['export function runTrackedTx<T>(', 'errorMessage?: string;'],
    },
    {
      filePath: 'src/storage/crashLogger.ts',
      requiredSubstrings: ['runTrackedTx<void>('],
    },
  ],
};
