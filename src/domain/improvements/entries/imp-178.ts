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
      rationale:
        'The per-layer requirement and the source-only owned set are the two things that stop the covered half of the tree shrinking back to a handful of folders.',
    },
    {
      filePath: 'src/domain/README.md',
      requiredSubstrings: ['models.ts', 'upgradeGate.ts', 'improvements/README.md'],
      rationale:
        'The purchase record, the release gate and the registry pointer are the pieces a reuser needs first; losing them makes the domain map useless.',
    },
    {
      filePath: 'src/app/README.md',
      requiredSubstrings: ['pedigreeAppWiring.ts', 'ports/'],
      rationale:
        'The wiring module and the ports boundary are the whole point of the app layer; without them the README would not describe a composition root.',
    },
    {
      filePath: 'src/components/README.md',
      requiredSubstrings: ['HerdScreen.tsx', 'ui-storage-coupling-budget.json'],
      rationale:
        'The screen catalog and the UI coupling budget are what keep components presentational instead of quietly reaching into storage.',
    },
    {
      filePath: 'src/hooks/README.md',
      requiredSubstrings: ['useWorkspaceStore.ts', 'workspaceStore/README.md'],
      rationale:
        'The hook is the only public surface and the slices have their own README; a reader must be sent to both.',
    },
    {
      filePath: 'src/native/README.md',
      requiredSubstrings: ['pedigreeBridge.ts', 'Correlated replies'],
      rationale:
        'The bridge module and the request/reply correlation rule are the contract the wrappers implement.',
    },
  ],
};
