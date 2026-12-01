/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-110, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_110: ImprovementProse = {
  summary: 'Milestone 3, first half: `src/domain/syncRetention.ts` decides what a bounded outbox keeps, and the store applies it in `replaceSyncOperationsWithRetention` on every full rewrite — the path all merges and conflict resolutions already go through. Retention stays out of the storage layer deliberately: importing the policy there pulled the domain module into the storage chunk and created a new chunk cycle. The policy is age-first and conservative: an operation is only expired once it is older than the retention window (120 days) because peers have had many chances to pull it, the hard ceiling (20,000) is a pathological-growth backstop that drops only the oldest, ordering is timestamp-then-logical-counter so a clock tie cannot invert age, and an unparseable timestamp is treated as recent rather than ancient. The common case — a log inside both limits — returns the operations untouched, so ordering cannot be perturbed. Pruning is reported as a storage diagnostic event rather than happening silently.',
  userIntent: 'Stop the sync operation log from growing for the life of the install, which made every full rewrite pay for the entire history.',
  restorePlaybook: [
    'Expire by age before cap, never the reverse: a young operation is never dropped merely because the log is large.',
    'Undated operations are kept; treat an unparseable timestamp as recent.',
  ],
};
