/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Breeding Lifecycle Moved Into `useBreeding`.
 * PART 2 — FOR AI / DEVELOPERS: IMP-107, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-107.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_107: ImprovementEntry = {
  id: 'IMP-107',
  title: 'Breeding Lifecycle Moved Into `useBreeding`',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/useBreeding.ts',
    'src/hooks/__tests__/breeding.test.ts',
    'src/hooks/useWorkspaceStore.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useBreeding.ts',
      requiredSubstrings: [
        'export function useBreeding',
        'getPendingBreedingCleanupTasks',
        'recalculatePostBirthTasksForBreeding',
      ],
      rationale:
        'A breeding write that forgets to clear or shift its chores leaves the barn showing work for a litter that will never arrive.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useBreedingAndTasks.ts',
      requiredSubstrings: ["from './useBreeding'"],
      forbiddenSubstrings: ['const logBreedingWithCascade = useCallback('],
      rationale:
        'Re-inlining any one breeding callback would split the date coupling that this module exists to hold together.',
    },
    {
      filePath: 'src/hooks/__tests__/breeding.test.ts',
      requiredSubstrings: [
        'clears pending chores when the breeding is marked missed',
        'refuses to run before a birth date is recorded',
      ],
      rationale:
        'These two guard the cleanup and the precondition that keeps a wrong-date recalculation from silently moving chores.',
    },
  ],
};
