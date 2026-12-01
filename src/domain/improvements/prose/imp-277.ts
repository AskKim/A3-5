/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-277, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_277: ImprovementProse = {
  summary: '`logDiagnosticEvent` now counts verbose-store writes and runs `pruneExpiredDiagnosticLogs` every 25 of them, so the entry cap and the retention window are applied within a few dozen writes instead of a restart. An in-flight prune suppresses a second one.',
  userIntent: 'The 500-entry and 3/7/14-day crash-log caps looked enforced, but only at boot and on a settings change, so an app left open for days kept appending to IndexedDB with nothing pruning it. A "bounded" log was bounded by the next restart.',
  restorePlaybook: [
    'Every verbose-store write calls `scheduleRetentionPrune()`, which prunes once the counter reaches `RETENTION_PRUNE_EVERY_N_WRITES` (25) and no prune is already in flight.',
    'Keep the boot prune in `installGlobalCrashHandlers` and the config-change prune in `updateDiagnosticConfig`; the write counter supplements them, it does not replace them.',
    'The ring buffer already trims itself on every write; this counter is about the IndexedDB store, which is where a long session accumulates entries.',
  ],
};
