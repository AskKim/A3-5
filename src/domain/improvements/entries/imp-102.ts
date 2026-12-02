/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Animal CRUD Moved Into `useAnimalsCrud`.
 * PART 2 — FOR AI / DEVELOPERS: IMP-102, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-102.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_102: ImprovementEntry = {
  id: 'IMP-102',
  title: 'Animal CRUD Moved Into `useAnimalsCrud`',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/useAnimalsCrud.ts',
    'src/hooks/__tests__/animalsCrud.test.ts',
    'src/hooks/useWorkspaceStore.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useAnimalsCrud.ts',
      requiredSubstrings: [
        'export function useAnimalsCrud',
        'saveAnimalAction',
        'deleteAnimalsBatchAction',
        'ConcurrentEditConflictError',
      ],
      rationale:
        'A concurrent edit must keep rejecting the save rather than silently overwrite a remote change; that check lives in the save action and nowhere else.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useEntityAdapters.ts',
      requiredSubstrings: ["from './useAnimalsCrud'"],
      forbiddenSubstrings: ['const saveAnimal = useCallback('],
      rationale:
        'Re-inlining save would separate the `_rev` bump from the outbox diff, which is how rows and sync operations drift apart.',
    },
    {
      filePath: 'src/hooks/__tests__/animalsCrud.test.ts',
      requiredSubstrings: [
        'takes a safety snapshot, unlinks offspring and forgets photos',
        'hands retired stock to the offloader and stops when it succeeds',
      ],
      rationale:
        'Those two tests pin the destructive-delete ordering and the archive-to-offload hand-off, the two paths where a regression loses user data.',
    },
  ],
};
