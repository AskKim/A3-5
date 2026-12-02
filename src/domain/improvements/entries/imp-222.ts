/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Catch the Calendar Metadata and Store-Contract Filenames the Earlier Renames Missed.
 * PART 2 — FOR AI / DEVELOPERS: IMP-222, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-222.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_222: ImprovementEntry = {
  id: 'IMP-222',
  title: 'Catch the Calendar Metadata and Store-Contract Filenames the Earlier Renames Missed',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/domain/calendarExport.ts',
    'src/app/pedigreeAppWiring.ts',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/domain/__tests__/alpha3ModularWiring.test.ts',
    'src/domain/exporters/registry.ts',
    'src/hooks/__tests__/storeContract.test.ts',
    'src/hooks/__tests__/storeContract.keys.json',
    'docs/contracts/store-contract.md',
    'scripts/verify-contract-changelog.ts',
    'scripts/README.md',
    'src/hooks/README.md',
    'src/hooks/workspaceStore/README.md',
    'src/hooks/workspaceStore/storeFacades.ts',
    'README.md',
    'docs/README.md',
    'EXTRACTION_INVENTORY.md',
    'src/domain/improvements/registry-part-04.ts',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-barn-store-rename.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/calendarExport.ts',
      requiredSubstrings: [
        'PRODID:-//pedigree//calendar//EN',
        '`UID:pedigree-task-',
        'pedigree-task:',
      ],
      forbiddenSubstrings: ['UID:barn-task-', 'PRODID:-//The Free Pedigree Project', 'barn-tasks'],

    },
    {
      filePath: 'src/app/pedigreeAppWiring.ts',
      requiredSubstrings: ["prodId: '-//pedigree//calendar//EN'", 'buildPedigreeTasksIcsFeed'],
      forbiddenSubstrings: ['BarnTasks', 'buildBarnTasksIcsFeed'],

    },
    {
      filePath: 'src/domain/exporters/registry.ts',
      requiredSubstrings: ["'all-pedigree-tasks'"],
      forbiddenSubstrings: ["'all-barn-chores'"],

    },
    {
      filePath: 'scripts/verify-contract-changelog.ts',
      requiredSubstrings: ['storeContract.keys.json', 'docs/contracts/store-contract.md'],
      forbiddenSubstrings: ['barnStoreContract', 'barn-store-contract'],

    },
    {
      filePath: 'docs/contracts/store-contract.md',
      requiredSubstrings: ['## Changelog', '- Keys: ', 'commitBenchEntry'],

    },
  ],
};
