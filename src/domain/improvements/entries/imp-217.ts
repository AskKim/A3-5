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
    'src/components/DevelopmentScreen.tsx',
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
      filePath: 'src/components/DevelopmentScreen.tsx',
      requiredSubstrings: ['used by The Free'],
      forbiddenSubstrings: ['APIs used by Community'],
      rationale:
        'This sentence is why the sweep was needed: the name was split over two JSX lines, so a line-based rename walked past it. The forbidden token catches the exact shape coming back.',
    },
    {
      filePath: 'src/app/pedigreeAppWiring.ts',
      requiredSubstrings: ["-//pedigree//calendar//EN"],
      forbiddenSubstrings: ['-//The Free Pedigree Project//BarnTasks//EN'],
      rationale:
        'The iCalendar producer id is the one brand string with no space in it, so both a text search and a naive replace missed it. IMP-222 clipped it the rest of the way to `pedigree`, and the old spelling stays forbidden so the content name cannot return.',
    },
    {
      filePath: 'src/app/appConfig.interface.ts',
      requiredSubstrings: ["appId: overrides?.appId ?? 'pedigree'"],
      rationale:
        'The app slug is an internal identity that no screen renders, so it is clipped to `pedigree` instead of carrying a product name (IMP-219).',
    },
    {
      filePath: 'src/domain/importers/csvStarterTemplate.ts',
      requiredSubstrings: ["'free-pedigree-starter-template.csv'"],
      rationale:
        'A starter template lands in the user downloads folder under this name, so it is public branding rather than an internal id — the class of identifier IMP-219 deliberately leaves carrying the product name.',
    },
    {
      filePath: 'src/storage/vetDocsFolder.ts',
      requiredSubstrings: ["'pedigree-vet-pdfs'"],
      rationale:
        'The File System Access picker id is only a key the browser remembers, never text on screen, so it takes the short `pedigree-` clip (IMP-219).',
    },
  ],
};
