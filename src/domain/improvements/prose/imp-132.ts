/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-132, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_132: ImprovementProse = {
  summary: 'Adds `src/storage/__tests__/quotaRecoveryAndIdbAdapters.test.ts` and `src/storage/__tests__/opfsVaultCorruption.test.ts` (23 tests). The first drives `executeIdbWriteWithQuotaRecovery` through success, non-quota rethrow, purge-then-succeed, quota-again (actionable message), non-quota retry failure and a throwing purge; exercises `OpfsStorageAdapter` purge-and-rewrite after QuotaExceededError, non-quota propagation, the unsupported-runtime throw, and `IndexedDbStorageAdapter` VersionError reset/no-reset plus batch quota retry with and without `onQuotaExceeded`, using deterministic hand-built fake IndexedDB/OPFS factories rather than the network or a browser. The second covers a structurally invalid vault envelope (rejects instead of importing partial data), empty and missing `/backups` namespaces, a corrupt `vault-index.json` that self-heals into a loadable backup, sentinel/backup/empty wiped-storage detection, and the `dumpIndexedDbDatabaseToOpfs` rescue dump written before a destructive reset.',
  userIntent: 'Branch coverage sat at 41% with the storage layer weakest (webSqliteAdapter 36%, sqliteIdbPersistence 32%, browserStorageAdapters 0%), and the untaken arms were exactly the offline failure paths: QuotaExceededError purge-and-retry, VersionError recovery, corrupt vault envelopes and a returning user whose IndexedDB was evicted.',
  restorePlaybook: [
    'Keep the adapters on hand-built fake IndexedDB/OPFS factories: no browser, no network, deterministic failure injection.',
    'When an adapter adds a retry or fallback arm, add the failing case to these files rather than a happy-path assertion.',
    'If a threshold in `vitest.config.ts` moves, re-measure first and raise the ratchet in the same change as the tests that earned it.',
  ],
};
