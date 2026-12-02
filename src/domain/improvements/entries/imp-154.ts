/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Drain the Diagnostics Panel and Photo Compression Through @app Ports.
 * PART 2 — FOR AI / DEVELOPERS: IMP-154, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-154.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_154: ImprovementEntry = {
  id: 'IMP-154',
  title: 'Drain the Diagnostics Panel and Photo Compression Through @app Ports',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/app/ports/diagnostics.ts',
    'src/app/ports/imageOptimizer.ts',
    'src/components/DiagnosticsAndSupportPanel.tsx',
    'src/components/AnimalEditorModal.tsx',
    'src/components/AnimalPhotoGallery.tsx',
    'src/components/EconomicsLedgerScreen.tsx',
    'src/components/PrintPreviewModal.tsx',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/ExternalImporterPanel.tsx',
    'scripts/ui-storage-coupling-budget.json',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/components/DiagnosticsAndSupportPanel.tsx',
      requiredSubstrings: ['getDiagnosticsPort'],
      rationale:
        'Every log read/write in the panel must go through the port; a direct crashLogger import would restore the UI→storage edge.',
    },
    {
      filePath: 'src/components/AnimalEditorModal.tsx',
      requiredSubstrings: ['getImageOptimizerPort'],
      rationale:
        'Photo compression is a capability, not a storage call: the editor must keep using the injectable optimiser.',
    },
  ],
};
