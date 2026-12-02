/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Workspace Store Split: Species Purges and Task Calendar Surface.
 * PART 2 — FOR AI / DEVELOPERS: IMP-281, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-281.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_281: ImprovementEntry = {
  id: 'IMP-281',
  title: 'Workspace Store Split: Species Purges and Task Calendar Surface',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useSpeciesDataActions.ts',
    'src/hooks/workspaceStore/useTaskCalendarActions.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/__tests__/speciesDataActions.test.ts',
    'src/hooks/workspaceStore/README.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'EXTRACTION_INVENTORY.md',
    'docs/README.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useSpeciesDataActions.ts',
      requiredSubstrings: [
        'seedAllPredefinedSpeciesAction',
        'deleteSpeciesNonTestingDataAction',
        'deleteAllSpeciesRecordsAction',
      ],
      rationale:
        'The three purges must stay named exports so the coverage suite can drive them without mounting the store.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useTaskCalendarActions.ts',
      requiredSubstrings: ['confirmGoogleCalendarSyncAction', 'rescheduleTaskAction'],
      rationale:
        'Splitting the calendar surface must not move delivery back into the store.',
    },
  ],
};
