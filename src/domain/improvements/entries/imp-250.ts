/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reword the copy the vocabulary sweep left stiff.
 * PART 2 — FOR AI / DEVELOPERS: IMP-250, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-250.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_250: ImprovementEntry = {
  id: 'IMP-250',
  title: 'Reword the copy the vocabulary sweep left stiff',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/App.tsx',
    'src/components/BenchScreen.tsx',
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/FeedLedgerScreen.tsx',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/components/HomeSpeciesScreen.tsx',
    'src/components/JournalScreen.tsx',
    'src/components/ClientCrmScreen.tsx',
    'src/components/EconomicsLedgerScreen.tsx',
    'src/hooks/useWorkspaceStore.ts',
    'src/domain/pedigreePrintStyles.ts',
    'src/domain/models.ts',
    'src/domain/reportGenerators.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/BenchScreen.tsx',
      requiredSubstrings: ['Quick Updates', 'Row / Section'],
      rationale:
        'The eyebrow and the filter label are the two pieces of Bench copy that named a show order and a building; a revert would quietly restore both.',
    },
    {
      filePath: 'src/components/SettingsAndSyncScreen.tsx',
      requiredSubstrings: ['Active Species', 'Farm & Breeder Details'],
      rationale:
        'The status ribbon previously labelled the active species as the active workspace, which is a wrong fact rather than a style choice.',
    },
  ],
};
