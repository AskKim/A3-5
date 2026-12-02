/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Import and Export Formats Are Separate Modules.
 * PART 2 — FOR AI / DEVELOPERS: IMP-307, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-307.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_307: ImprovementEntry = {
  id: 'IMP-307',
  title: 'Import and Export Formats Are Separate Modules',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/app/ModuleHider.ts',
    'src/app/adminModuleReference.ts',
    'src/app/README.md',
    'src/components/ImportExportHubScreen.tsx',
    'src/components/ExternalImporterPanel.tsx',
    'src/components/__tests__/backupExportSurfaces.render.test.tsx',
    'src/components/__tests__/adminScreen.render.test.tsx',
    'src/domain/importers/registry.ts',
    'src/domain/importers/universalPedigreeImporter.ts',
    'src/domain/__tests__/resilienceAndUniversalImport.test.ts',
    'docs/code-spaghetti-audit.md',
    'src/domain/improvements/registry-part-05.ts',
    'scripts/chunk-budget.json',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/app/moduleHiderIds.ts',
      requiredSubstrings: ["'herdboss'", "'evans-importer'", "'evans-export'"],
      rationale:
        'A coarse module re-added here would collapse the per-format switches again.',
    },
    {
      filePath: 'src/app/adminModuleReference.ts',
      requiredSubstrings: ["id: 'herdboss'", "id: 'report-dto'"],
      rationale:
        'The Admin chart is a Record over AppModuleId, so every format module must stay described with its real hide effect.',
    },
    {
      filePath: 'src/components/ImportExportHubScreen.tsx',
      requiredSubstrings: ['const EXPORTER_MODULE_IDS', 'const IMPORTER_MODULE_FLAGS'],
      rationale:
        'Every format card and every importer entry must resolve its owning module through these lists.',
    },
    {
      filePath: 'src/domain/importers/registry.ts',
      requiredSubstrings: ['EvansPedigreeImporter', 'UniversalPedigreeImporter'],
      rationale:
        'Two importers share one parser but stay separately registered, which is what lets each be hidden on its own.',
    },
    {
      filePath: 'src/components/__tests__/backupExportSurfaces.render.test.tsx',
      requiredSubstrings: [
        "HIDDEN_MODULES.add('herdboss')",
        "HIDDEN_MODULES.add('evans-importer')",
      ],
      rationale:
        'The test is what proves a per-format flip reaches the hub and the importer selector.',
    },
  ],
};
