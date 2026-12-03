/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-204, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_204: ImprovementProse = {
  summary: 'Adds `src/storage/__tests__/quotaRecovery.test.ts` (17 cases) over `sqliteIdbPersistence.ts`, `opfsStorage.ts` and `withCrossTabLock`. QuotaExceededError is injected at the primary write, at the fallback-snapshot delete and at the retry, asserting exactly which cleanup runs each time: a primary write purges the temp hook, retries, and only then deletes the fallback snapshot (so a second failure still leaves that mirror), a non-primary or combined batch keeps it, and a rejecting purge hook or a post-commit delete that aborts are both swallowed without losing the write, and a second quota surfaces the export-a-backup message instead of the raw error. A mid-transaction abort that is not a quota error must propagate without touching caches. `idbGet` is walked through its request-error and transaction-abort rejections. When the OPFS root resolver, the `backups/` directory or the target file handle rejects, the vault either degrades to null or propagates with no partial file left behind. `withCrossTabLock` is proven to retry a signal-carrying request after a TypeError, to run directly where Web Locks are absent, and to keep same-name tasks in call order — the hung-lock timeout itself is already asserted in `restrictedBrowserAndBfcache.test.ts`, so it is not duplicated here. `sqliteIdbPersistence.ts` goes 68.4% to 75.3% statements and 37.5% to 52.5% branches; totals rise to 67.02/57.36/55.65/68.66, all inside the current floors.',
  userIntent: 'Storage recovery was the one failure area with real code and no adversarial proof: the helper that retries after QuotaExceededError was tested, but the callers that decide which cache gets purged, which write counts as primary, and whether a transaction abort is retried at all were not. A wrong choice there silently deletes the fallback snapshot or reports success over a lost write at the moment a phone is full.',
  restorePlaybook: [
    'The fallback snapshot is only deleted when the failing batch contains the primary database key and not the fallback key, so a test that writes both in one call must expect no delete.',
    'The diagnostic logger persists to its own IndexedDB store through the same fake factory; the write harness has to ignore non-sqlite stores or it counts the recovery log as a retry.',
    'Web-lock timeouts are real timers bounded by the `timeoutMs` option (minimum 10ms), so the never-granted-lock case asserts a resolved task rather than faking clock advance.',
  ],
};
