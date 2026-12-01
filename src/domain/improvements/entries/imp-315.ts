/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file: every import and export format switched off
 * still leaves the app's own backup and restore, and the module with nothing left to hide retires.
 * PART 2 — FOR AI / DEVELOPERS: IMP-315. Registered through `./index.ts`; do not move it into a
 * `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_315: ImprovementEntry = {
  id: 'IMP-315',
  title: 'Every Format Off Still Leaves the Native Backup Doors',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/app/ModuleHider.ts',
    'src/app/adminModuleReference.ts',
    'src/app/README.md',
    'src/components/__tests__/backupExportSurfaces.render.test.tsx',
    'src/domain/__tests__/alpha3ModularWiring.test.ts',
    'src/domain/improvements/registry-part-04.ts',
    'src/domain/improvements/entries/imp-315.ts',
    'src/domain/improvements/entries/index.ts',
    'EXTRACTION_INVENTORY.md',
    'docs/code-spaghetti-audit.md',
    'scripts/chunk-budget.json',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/__tests__/backupExportSurfaces.render.test.tsx',
      requiredSubstrings: [
        'keeps every native JSON, ZIP and SQLite door with all format modules off',
        "HIDDEN_MODULES.add('report-dto')",
        'Download Raw',
      ],
      rationale:
        'This case is the only guard that a future format module cannot take the native disaster-recovery doors with it.',
    },
    {
      filePath: 'src/app/moduleHiderIds.ts',
      requiredSubstrings: ['export const FRAMEWORK_MODULE_IDS'],
      forbiddenSubstrings: ["'document-export',"],
      rationale:
        'The id was retired as an app module; re-adding it without a surface brings the inert switch back.',
    },
    {
      filePath: 'src/app/adminModuleReference.ts',
      requiredSubstrings: ["id: 'herdboss'"],
      forbiddenSubstrings: ["id: 'document-export'"],
      rationale:
        'The chart is a Record over AppModuleId, so a row cannot outlive its registration.',
    },
  ],
};
