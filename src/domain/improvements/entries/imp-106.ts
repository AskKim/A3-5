/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Photo Mutations Moved Into `usePhotoMutations`.
 * PART 2 — FOR AI / DEVELOPERS: IMP-106, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-106.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_106: ImprovementEntry = {
  id: 'IMP-106',
  title: 'Photo Mutations Moved Into `usePhotoMutations`',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/usePhotoMutations.ts',
    'src/hooks/__tests__/photoMutations.test.ts',
    'src/hooks/useWorkspaceStore.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/usePhotoMutations.ts',
      requiredSubstrings: [
        'export function usePhotoMutations',
        'stripPhotoBlobsForSync',
        'isPrimary: !hasPrimary && idx === 0',
      ],
      rationale:
        'Photo binaries must never enter the sync log, and the primary rule must stay one-per-animal — both are silent corruption when they drift.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useEntityAdapters.ts',
      requiredSubstrings: ["from './usePhotoMutations'"],
      forbiddenSubstrings: ['const deleteAnimalPhoto = useCallback('],
      rationale:
        'Re-inlining delete would separate the primary-promotion step from the delete, leaving an animal with no cover photo.',
    },
    {
      filePath: 'src/hooks/__tests__/photoMutations.test.ts',
      requiredSubstrings: [
        'promotes the next sibling when the primary is deleted',
        'never creates a second primary',
      ],
      rationale:
        'Those two are the invariants a future “simplify photos” edit is most likely to break.',
    },
  ],
};
