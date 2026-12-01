/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-268, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_268: ImprovementProse = {
  summary: 'Chose the capability contract over no-op methods: `StorageCapabilities` gains `supportsFlush` and `supportsClose` beside the existing `supportsTransactions` (which already covered both `batch` and `beginTransaction`), `hasStorageOperation(adapter, op)` requires the flag and the method so a half-wired adapter still reports false, and `assertStorageOperation` throws naming the driver where skipping would be wrong. The four `flush` guards (webSqliteAdapter, sqliteWasm, resilientStorageAdapter, pedigreeAppWiring) and both sqliteWasm backing guards read the helper; `storageOperationParity.test.ts` pins all five backends × four operations to method presence and asserts the SQLite image and native-bridge bundle round-trip byte-identically. Ratchet R13: 4 unreachable members on 2 backends → 0.',
  userIntent: '`IStorageAdapter` declared `batch`, `beginTransaction`, `flush` and `close` as optional, so OPFS and the native bridge simply lacked them and the next caller would get a silent no-op instead of an error. The audit proved no caller hits that today, which is exactly the kind of trap that only fails later.',
  restorePlaybook: [
    'Never add a no-op `batch`/`flush`/`close` to a backend to "achieve parity": a no-op that looks implemented is the failure this change removes.',
    'Gate optional members with `hasStorageOperation(adapter, op)` and use `assertStorageOperation` where a skipped write is a correctness bug; never probe `adapter.flush` directly.',
    '`storageOperationParity.test.ts` is the ratchet — a new backend that implements `flush` must set `supportsFlush: true` or the suite fails.',
  ],
};
