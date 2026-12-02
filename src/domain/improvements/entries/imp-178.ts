/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every Layer Ships a README.
 * PART 2 — FOR AI / DEVELOPERS: IMP-178, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-178.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_178: ImprovementEntry = {
  id: 'IMP-178',
  title: 'Every Layer Ships a README',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/domain/README.md',
    'src/app/README.md',
    'src/components/README.md',
    'src/hooks/README.md',
    'src/native/README.md',
    'src/hooks/workspaceStore/README.md',
    'src/storage/README.md',
    'scripts/verify-readmes.ts',
    'scripts/README.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-readmes.ts',
      requiredSubstrings: [
        'every layer documents the modules it owns',
        "'docs',",
        'is a layer with no README.md',
      ],
    },
    {
      filePath: 'src/domain/README.md',
      requiredSubstrings: ['models.ts', 'upgradeGate.ts', 'improvements/README.md'],
    },
    {
      filePath: 'src/app/README.md',
      requiredSubstrings: ['pedigreeAppWiring.ts', 'ports/'],
    },
    {
      filePath: 'src/components/README.md',
      requiredSubstrings: ['HerdScreen.tsx', 'ui-storage-coupling-budget.json'],
    },
    {
      filePath: 'src/hooks/README.md',
      requiredSubstrings: ['useWorkspaceStore.ts', 'workspaceStore/README.md'],
    },
    {
      filePath: 'src/native/README.md',
      requiredSubstrings: ['pedigreeBridge.ts', 'Correlated replies'],
    },
  ],
};
