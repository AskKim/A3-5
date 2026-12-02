/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tier A Screens and the Backup/Export Surfaces Render-Tested.
 * PART 2 — FOR AI / DEVELOPERS: IMP-134, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-134.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_134: ImprovementEntry = {
  id: 'IMP-134',
  title: 'Tier A Screens and the Backup/Export Surfaces Render-Tested',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/components/__tests__/tierARecoveryAndEditor.render.test.tsx',
    'src/components/__tests__/backupExportSurfaces.render.test.tsx',
    'src/hooks/__tests__/speciesSwitch.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
  ],
  invariants: [
    {
      filePath: 'src/components/__tests__/tierARecoveryAndEditor.render.test.tsx',
      requiredSubstrings: ['WipedStorageRecoveryModal', 'Confirm Restore', 'Confirm Delete'],
      rationale:
        'A recovery or delete that fires without its confirm step is the most expensive rendering regression in the app.',
    },
    {
      filePath: 'src/components/__tests__/backupExportSurfaces.render.test.tsx',
      requiredSubstrings: ['SyncStateSliceProvider', 'VaultSliceProvider', 'BUILTIN_NON_NATIVE_EXPORTERS'],
      rationale:
        'The hub reads three slice contexts; dropping one provider breaks the screen for every caller, and the exporter list is the surface users export through.',
    },
    {
      filePath: 'src/hooks/__tests__/speciesSwitch.render.test.tsx',
      requiredSubstrings: ['selectSpeciesWorkspace', 'selectedAnimalId'],
      rationale:
        'Species isolation is the domain invariant; a switch that keeps the old selection leaks one herd into another.',
    },
  ],
};
