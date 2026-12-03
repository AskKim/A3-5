/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Clear the Old Brand From Identifiers, Metadata and Download Names.
 * PART 2 — FOR AI / DEVELOPERS: IMP-217, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-217.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_217: ImprovementEntry = {
  id: 'IMP-217',
  title: 'Clear the Old Brand From Identifiers, Metadata and Download Names',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/components/development/RuntimeSyncWorkspace.tsx',
    'src/app/pedigreeAppWiring.ts',
    'src/app/appConfig.interface.ts',
    'src/domain/importers/csvStarterTemplate.ts',
    'src/storage/vetDocsFolder.ts',
    'src/storage/localSyncChannels.ts',
    'src/domain/__tests__/modularLayerArchitecture.test.ts',
    'src/domain/__tests__/binder.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/development/RuntimeSyncWorkspace.tsx',
      requiredSubstrings: ['used by The Free'],
      forbiddenSubstrings: ['APIs used by Community'],
    },
    {
      filePath: 'src/app/pedigreeAppWiring.ts',
      requiredSubstrings: ["-//pedigree//calendar//EN"],
      forbiddenSubstrings: ['-//The Free Pedigree Project//BarnTasks//EN'],
    },
    {
      filePath: 'src/app/appConfig.interface.ts',
      requiredSubstrings: ["appId: overrides?.appId ?? 'pedigree'"],
    },
    {
      filePath: 'src/domain/importers/csvStarterTemplate.ts',
      requiredSubstrings: ["'free-pedigree-starter-template.csv'"],
    },
    {
      filePath: 'src/storage/vetDocsFolder.ts',
      requiredSubstrings: ["'pedigree-vet-pdfs'"],
    },
  ],
};
