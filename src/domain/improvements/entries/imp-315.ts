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
  userIntent:
    'The owner ships builds with every import and export format switched off, so the one thing that must never disappear with them is the app\u2019s own JSON, ZIP and SQLite backup and restore. The accepted plan needed proof, and the split left document-export registered with nothing left to hide.',
  summary:
    'Adds a hub case that hides all ten format modules (`herdboss`, `csv-importer`, `evans-importer`, `csv-exporter`, `evans-export`, `pedigree-cards`, `binder-export`, `report-dto`, `ics-calendar`, `ocr-parser`) and asserts the native doors are still there: Merge and Restore/Replace for JSON and ZIP plus the raw SQLITE loader in Imports, and the Complete ZIP, Timestamped JSON, records-only JSON and raw SQLITE exports in System Backup, with no external importer, OCR scanner or exporters tab left to click. `document-export` then retires: it left `FRAMEWORK_MODULE_IDS` and the legacy feature switch list, its Admin chart row is gone, and the old registry invariant that pinned the id in `ModuleHider.ts` now pins `evans-export` instead. Print preview and the `@features/document-export` engine are untouched \u2014 the app-level id was a grouping that stopped owning any card once the formats split. The entry file records the merge arithmetic: 309 through 314 were each claimed by a concurrent chat before this branch could push, so the entry took the next free id rather than renumber anyone else.',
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
  restorePlaybook: [
    'Hide every format module in the test when adding one: the native backup doors must stay, and the assertion names each button rather than counting panels.',
    'A retired module id leaves the registry, the legacy feature list and the Admin chart together, and its old invariants are repointed at a live id instead of deleted.',
    'The @features/document-export engine is the print pack, not an app module; do not delete it to retire the id.',
  ],
};
