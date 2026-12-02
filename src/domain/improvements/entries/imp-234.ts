/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Rename the State Hook and Its Slices to the Workspace Vocabulary.
 * PART 2 — FOR AI / DEVELOPERS: IMP-234, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-234.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_234: ImprovementEntry = {
  id: 'IMP-234',
  title: 'Rename the State Hook and Its Slices to the Workspace Vocabulary',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/workspaceStore/README.md',
    'src/hooks/__tests__/storeContract.test.ts',
    'src/hooks/__tests__/storeContract.keys.json',
    'src/hooks/__tests__/workspaceStoreIntegration.test.tsx',
    'docs/contracts/store-contract.md',
    'src/domain/improvements/registry-part-05.ts',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['export function useWorkspaceStore(', 'export type WorkspaceStore ='],
      forbiddenSubstrings: ['useBarnStore', 'from \'./barnStore/'],
      rationale:
        'Consumers type against the exported store shape and the folder path; a leftover old import or type name re-splits the surface the contract snapshot protects.',
    },
    {
      filePath: 'src/hooks/__tests__/storeContract.test.ts',
      requiredSubstrings: ['useWorkspaceStore.ts', 'storeContract.keys.json'],
      rationale:
        'The gate parses the hook literal by path; if the path and the snapshot drift apart the gate silently compares two empty sets and stops protecting the 200 keys.',
    },
    {
      filePath: 'src/hooks/__tests__/storeContract.keys.json',
      requiredSubstrings: ['"updateSettings"', '"activeSpeciesData"'],
      rationale:
        'The snapshot is the consumer-facing half of the contract; renaming the file must never edit this content.',
    },
  ],
};
