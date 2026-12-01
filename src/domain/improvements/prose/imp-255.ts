/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-255, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_255: ImprovementProse = {
  summary: 'Adds `deltaMergeAndWipeRecovery.test.tsx` (7 cases) against the mounted store, with `mergeDeltaOperations` and the outbox left real. A remote field edit is applied to the task and reported as `Merged 1 field operation(s) cleanly with zero collisions.`; re-importing the same payload reports that no new operations needed applying and leaves the title alone; an empty payload writes nothing and says the same; and a refused snapshot write reports `Could not apply delta sync operations: …`, rethrows so the sync caller can retry and leaves the task untouched. The wiped-recovery actions are covered for the rebuild path — a clean database seeded with two sample animals, route back to home, the default species opened and `Initialized fresh starter herds (2 sample animals).` — for a failed rebuild that reports `Could not start fresh starter herds: …` and keeps the current barn, and for `restoreLatestOpfsOnWipedRecovery` with no backup at all. `useWorkspaceStore.ts` goes 45.60% to 46.69% statements (1,200 covered, 1,370 dark), 33.94% branches, 39.47% functions, 48.27% lines, and hooks rise to 59.43/45.60/53.21/60.77, so the hooks floors move to 58/44/52/59. Totals are 72.50/62.05/63.59/74.31 over 1,747 tests in 199 files. One behaviour worth knowing: an operation whose timestamp falls outside the outbox retention window is still applied to the snapshot but dropped from the outbox immediately, so re-importing that same payload applies it a second time and reports it as merged — the idempotency case only holds for operations the outbox keeps, which is why the fixture stamps the operation with the current time.',
  userIntent: 'Delta sync is how another device reaches this barn, and the wiped-recovery panel is what a breeder sees when the database came back empty. Applying a delta twice must not double-apply it, and starting fresh has to say plainly what it rebuilt instead of leaving a half-reset barn.',
  restorePlaybook: [
    'Outbox retention drops operations older than its window before they are persisted, so an idempotency test must stamp its operation with the current time; a fixed 2026-01 timestamp makes the second import look new.',
    'The wiped-recovery rebuild only clears the barn when the adapter implements `rebuildCleanDatabase`; the memory adapter does not, so its `initialize` fallback returns the same data and the test stubs the rebuild explicitly.',
    'Restore-with-no-backup is answered from the OPFS listing, which is the only part of that action mocked here; the restore itself lives in `useOpfsVaultActions` and is not exercised by this suite.',
  ],
};
