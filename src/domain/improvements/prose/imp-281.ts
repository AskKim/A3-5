/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-281, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_281: ImprovementProse = {
  summary: '`useSpeciesDataActions.ts` takes the whole-snapshot species group that stayed in the store after the backup/migration slice: per-species and all-species seeding, the three purges (all records, testing only, non-testing only), clear-keeping-species and factory reset, with a narrow `replaceSnapshot` port and shared cleanup for removed photos and selections. `useTaskCalendarActions.ts` takes the calendar half of the chore surface — .ICS export, Google Calendar connect, refresh, confirm and fallback, the app-link copy and the completion/reschedule/escalation/delete writes — with a three-method task adapter port. The store keeps state, persistence and the frozen return literal. `speciesDataActions.test.ts` adds 7 cases for the three previously unnamed purges plus the all-species seed, including the refused-write path.',
  userIntent: 'Q7 of the code-spaghetti audit left `useWorkspaceStore` as one 6,030-line function, and the coverage handoff still had three species-purge actions no test file named. Moving the seeding/purge/factory-reset group out gives those actions a testable seam without mounting the store.',
  restorePlaybook: [
    'A slice takes the shared `SliceCorePorts` bundle and adds only its own narrow adapter port; never pass the 86-member `StorageAdapter` into a slice.',
    'Whole-snapshot actions keep using `replaceSnapshot` and share the removed-photo and cleared-selection cleanup helpers; record-level actions keep the revision → outbox → reload order.',
    'Keep the dynamic imports for sample data, scheduler and the Google client so the store’s eager graph does not grow.',
    'After any slice, run `npm run verify:contract` plus the affected hook suites; the frozen return literal is never edited.',
  ],
};
