/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Barn Store Surface Contract (Prerequisite for the Slice Decomposition).
 * PART 2 — FOR AI / DEVELOPERS: IMP-089, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-089.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_089: ImprovementEntry = {
  id: 'IMP-089',
  title: 'Barn Store Surface Contract (Prerequisite for the Slice Decomposition)',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/__tests__/storeContract.test.ts',
    'src/hooks/__tests__/storeContract.keys.json',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/storeContract.test.ts',
      requiredSubstrings: ['storeContract.keys.json', 'MIN_EXPECTED_KEYS', 'computed key is not allowed'],
      rationale:
        'The contract must keep comparing against its snapshot, keep its sanity floor, and keep refusing spread/computed keys.',
    },
    {
      filePath: 'src/hooks/__tests__/storeContract.keys.json',
      requiredSubstrings: ['"deviceId"', '"isLoading"'],
      rationale:
        'The snapshot is the record of the public surface; deleting it or trimming it to a stub would let a decomposition drop actions unnoticed.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['export type WorkspaceStore = ReturnType<typeof useWorkspaceStore>'],
      rationale:
        'Consumers and slices must be able to type against the exported store shape rather than re-deriving it.',
    },
  ],
};
