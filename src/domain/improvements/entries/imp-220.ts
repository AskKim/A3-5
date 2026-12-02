/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Take the Barn Binder Export Down to the Content-Neutral Binder.
 * PART 2 — FOR AI / DEVELOPERS: IMP-220, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-220.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_220: ImprovementEntry = {
  id: 'IMP-220',
  title: 'Take the Barn Binder Export Down to the Content-Neutral Binder',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/domain/binder.ts',
    'src/domain/__tests__/binder.test.ts',
    'src/domain/backupArchive.ts',
    'src/domain/syncAndExports.ts',
    'src/domain/exporters/registry.ts',
    'src/domain/pedigreeCalculator.ts',
    'src/domain/__tests__/carrierGenetics.test.ts',
    'src/domain/__tests__/exportersRegistry.test.ts',
    'src/domain/__tests__/showResults.test.ts',
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/ImportExportHubScreen.tsx',
    'src/components/PrintPreviewModal.tsx',
    'src/components/__tests__/printPreviewFileActions.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/domain/README.md',
    'src/domain/improvements/registry-part-05.ts',
    'EXTRACTION_INVENTORY.md',
    'fastlane/metadata/android/en-US/full_description.txt',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/binder.ts',
      requiredSubstrings: ['generateSpeciesBinderHtml', 'BinderOptions'],
      forbiddenSubstrings: ['BarnBinder', 'barnBinder', 'Barn Binder'],
      rationale:
        'The module, its public types and its generator are the identifiers every other layer imports; the forbidden spellings are exactly what this rename exists to remove.',
    },
    {
      filePath: 'src/domain/exporters/registry.ts',
      requiredSubstrings: ["id: 'binder-htm'", "exporterId: 'binder-htm'"],
      forbiddenSubstrings: ['barn-binder-htm'],
      rationale:
        'The exporter id is what the hub runs and what every result reports back, so the descriptor and its payload return must keep the same short id.',
    },
    {
      filePath: 'src/domain/__tests__/binder.test.ts',
      requiredSubstrings: ['generateSpeciesBinderHtml', "'cedar-ridge-workspace-rabbit-binder-2026-11-16.htm'"],
      rationale:
        'The suite is the only place that pins the generated download filename and the automatic ZIP inclusion, so it moves and stays asserted with the module.',
    },
  ],
};
