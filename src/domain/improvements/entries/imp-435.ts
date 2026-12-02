/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The largest screen hands three of its sections their own files: the pulse strip, the attention notices and the certificate lightbox.
 * PART 2 — FOR AI / DEVELOPERS: IMP-435, allocated from `claims/IMP-435.json` (claimToken below), and one
 * row of the file-size handoff. Extractions are moves: code copied, identifiers, props, DOM, class
 * names and ids unchanged, each landed with its screen's render tests green.
 */
import type { ImprovementEntry } from '../types';

export const IMP_435: ImprovementEntry = {
  id: 'IMP-435',
  claimToken: 'c1e39fb6-939c-4ad0-b62b-4f4986a60003',
  title: 'The Species Dashboard Sheds Three Sections',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/SpeciesPulseStrip.tsx',
    'src/components/speciesDashboard/SpeciesAttentionAlerts.tsx',
    'src/components/speciesDashboard/CertificateLightbox.tsx',
    'docs/plans/handoff-file-size.yaml',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
    'src/domain/improvements/claims/IMP-435.json',
    'src/domain/improvements/entries/imp-435.ts',
    'src/domain/improvements/prose/imp-435.ts',
  ],
  invariants: [
    {
      filePath: 'src/components/SpeciesDashboardScreen.tsx',
      requiredSubstrings: ['from \'./speciesDashboard/SpeciesPulseStrip\''],
    },
    {
      filePath: 'src/components/speciesDashboard/SpeciesPulseStrip.tsx',
      requiredSubstrings: ['export function SpeciesPulseStrip('],
    },
    {
      filePath: 'src/components/speciesDashboard/SpeciesAttentionAlerts.tsx',
      requiredSubstrings: ['export function SpeciesAttentionAlerts('],
    },
  ],
};
