/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The seven-field envelope every outbox write handed to the diff function is now built by one helper, so a new write path cannot forget the device, counter, timestamp or revision.
 * PART 2 — FOR AI / DEVELOPERS: IMP-462, allocated from `claims/IMP-462.json` (claimToken below).
 *
 * `buildDiffEnvelope(deps, entityType, previous, next, timestamp, recordRev)` in `src/domain/syncOutbox.ts` returns exactly the params object `diffEntityFieldsToOperations` already took: `entityType`, `previous`, `next`, `deviceId` from the deps, `nextCounter` from the deps, `timestamp` and `recordRev`. Eight call sites in `useEntityAdapters`, `useSpeciesProfileWrites` and `useTaskCalendarActions` pass their facts to it. Field names, ordering and values are unchanged, and the focused test proves the helper and the hand-written envelope emit identical operations.
 */
import type { ImprovementEntry } from '../types';

export const IMP_462: ImprovementEntry = {
  id: 'IMP-462',
  claimToken: '70813df9-ac31-4b4f-8c0e-21ffe5c54286',
  title: "The Outbox Envelope Is Built In One Place",
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/syncOutbox.ts',
    'src/hooks/workspaceStore/useEntityAdapters.ts',
    'src/hooks/workspaceStore/useSpeciesProfileWrites.ts',
    'src/hooks/workspaceStore/useTaskCalendarActions.ts',
    'src/domain/__tests__/buildDiffEnvelope.test.ts',
    'src/domain/improvements/entries/imp-462.ts',
    'src/domain/improvements/prose/imp-462.ts',
    'src/domain/improvements/claims/IMP-462.json',
  ],
  invariants: [
    {
      // The diff half of the outbox split out of syncOutbox.ts (syncOutbox/diffing.ts).
      filePath: 'src/domain/syncOutbox/diffing.ts',
      requiredSubstrings: ["export function buildDiffEnvelope", "nextCounter: deps.allocateNextLogicalCounter"],

    },
  ],
};
