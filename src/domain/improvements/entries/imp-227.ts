/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Move the Print CSS and Internal Element Ids Onto the Workspace Vocabulary.
 * PART 2 — FOR AI / DEVELOPERS: IMP-227, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-227.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_227: ImprovementEntry = {
  id: 'IMP-227',
  title: 'Move the Print CSS and Internal Element Ids Onto the Workspace Vocabulary',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/index.css',
    'src/components/PrintPreviewModal.tsx',
    'src/components/SpeciesDashboardScreen.tsx',
    'src/domain/syncAndExports.ts',
    'src/domain/shareablePedigreeCard.ts',
    'src/domain/binder.ts',
    'src/domain/batchPrint.ts',
    'src/domain/breederShowcase.ts',
    'src/domain/alternativeCertificates.ts',
    'src/domain/showDocuments.ts',
    'src/storage/README.md',
    'src/domain/improvements/registry-part-03.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/index.css',
      requiredSubstrings: ['--workspace-canvas', '--workspace-border', '#workspace-print-stage'],
      forbiddenSubstrings: ['--barn-canvas', '--barn-border', '#barn-print-stage'],
    },
    {
      filePath: 'src/components/PrintPreviewModal.tsx',
      requiredSubstrings: ['workspace-print-stage', 'meta[name="workspace-preserve-accent-ink"]'],
      forbiddenSubstrings: ['barn-print-stage', 'barn-preserve-accent-ink'],
    },
    {
      filePath: 'src/domain/shareablePedigreeCard.ts',
      requiredSubstrings: ['.workspace-name'],
      forbiddenSubstrings: ['.barn-name'],
    },
    {
      filePath: 'src/components/SpeciesDashboardScreen.tsx',
      requiredSubstrings: ['pedigree-task-'],
      forbiddenSubstrings: ['barn-task-'],
    },
    {
      filePath: 'src/storage/README.md',
      requiredSubstrings: ['The `StorageAdapter` contract'],
      forbiddenSubstrings: ['BarnStorageAdapter'],
    },
  ],
};
