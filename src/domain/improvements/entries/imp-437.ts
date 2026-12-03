/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Development, import/export and the economics ledger each hand one cohesive section to a sibling file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-437, allocated from `claims/IMP-437.json` (claimToken below), and one
 * row of the file-size handoff. Extractions are moves: code copied, identifiers, props, DOM, class
 * names and ids unchanged, each landed with its screen's render tests green.
 */
import type { ImprovementEntry } from '../types';

export const IMP_437: ImprovementEntry = {
  id: 'IMP-437',
  claimToken: '93b0127b-1fa8-40fc-bddf-b66e8d9b580b',
  title: 'Three Three-Thousand-Line Screens Each Lose a Section',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/development/MaintenanceWorkspace.tsx',
    'src/components/ImportExportHubScreen.tsx',
    'src/components/EconomicsLedgerScreen.tsx',
    'src/components/development/DestructiveResetLab.tsx',
    'src/components/importExport/ExportersSection.tsx',
    'src/components/economics/ledgerDrafts.ts',
    'src/domain/improvements/entries/imp-396.ts',
    'docs/plans/handoff-file-size.yaml',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
    'src/domain/improvements/claims/IMP-437.json',
    'src/domain/improvements/entries/imp-437.ts',
    'src/domain/improvements/prose/imp-437.ts',
  ],
  invariants: [
    {
      filePath: 'src/components/development/MaintenanceWorkspace.tsx',
      requiredSubstrings: ['DestructiveResetLab'],
    },
    {
      filePath: 'src/components/importExport/ExportersSection.tsx',
      requiredSubstrings: ['export function ExportersSection(', 'exp.name'],
    },
    {
      filePath: 'src/components/economics/ledgerDrafts.ts',
      requiredSubstrings: ['export function ledgerToDraft('],
    },
  ],
};
