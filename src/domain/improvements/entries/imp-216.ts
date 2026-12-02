/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Rename the App to The Free Pedigree Project.
 * PART 2 — FOR AI / DEVELOPERS: IMP-216, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-216.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_216: ImprovementEntry = {
  id: 'IMP-216',
  title: 'Rename the App to The Free Pedigree Project',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'index.html',
    'src/App.tsx',
    'src/app/appConfig.interface.ts',
    'src/components/AboutModal.tsx',
    'public/404.html',
    'metadata.json',
    'package.json',
    'README.md',
    'AGENTS.md',
    'fastlane/metadata/android/en-US/full_description.txt',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'index.html',
      requiredSubstrings: [
        '<title>The Free Pedigree Project',
        '"name": "The Free Pedigree Project"',
        '<meta property="og:site_name" content="The Free Pedigree Project" />',
      ],
    },
    {
      filePath: 'src/app/appConfig.interface.ts',
      requiredSubstrings: ["appName: overrides?.appName ?? 'The Free Pedigree Project'"],
    },
    {
      filePath: 'src/components/AboutModal.tsx',
      requiredSubstrings: ['The Free Pedigree Project'],
    },
    {
      filePath: 'public/404.html',
      requiredSubstrings: ['The Free Pedigree Project - GitHub Pages SPA Fallback'],
    },
    {
      filePath: 'src/storage/sqliteIdbPersistence.ts',
      requiredSubstrings: ["IDB_DB_NAME = 'pedigree_local_db'"],
    },
  ],
};
