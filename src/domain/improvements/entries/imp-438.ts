/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Models, report generators and sync/export each give a cohesive group its own module, re-exported so no import changes.
 * PART 2 — FOR AI / DEVELOPERS: IMP-438, allocated from `claims/IMP-438.json` (claimToken below), and one
 * row of the file-size handoff. Extractions are moves: code copied, identifiers, props, DOM, class
 * names and ids unchanged, each landed with its screen's render tests green.
 */
import type { ImprovementEntry } from '../types';

export const IMP_438: ImprovementEntry = {
  id: 'IMP-438',
  claimToken: 'f46529df-1cc5-4637-8489-37a6f684e720',
  title: 'The Domain Trio Splits Off Its Clients, Reports and Cage Cards',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/models.ts',
    'src/domain/reportGenerators.ts',
    'src/domain/syncAndExports.ts',
    'src/domain/models/clientRecords.ts',
    'src/domain/reportGenerators/reportTypes.ts',
    'src/domain/reportGenerators/exportFormats.ts',
    'src/domain/syncAndExports/thermalCageCard.ts',
    'src/domain/improvements/registry-part-02.ts',
    'src/domain/improvements/registry-part-03.ts',
    'src/domain/improvements/rationales.ts',
    'docs/plans/handoff-file-size.yaml',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
    'src/domain/improvements/claims/IMP-438.json',
    'src/domain/improvements/entries/imp-438.ts',
    'src/domain/improvements/prose/imp-438.ts',
  ],
  invariants: [
    {
      filePath: 'src/domain/models.ts',
      requiredSubstrings: ["from './models/clientRecords'"],
    },
    {
      filePath: 'src/domain/reportGenerators/exportFormats.ts',
      requiredSubstrings: ['export function exportReportToCsv('],
    },
    {
      filePath: 'src/domain/syncAndExports/thermalCageCard.ts',
      requiredSubstrings: ['export function generateThermalCageCardHtml('],
    },
  ],
};
