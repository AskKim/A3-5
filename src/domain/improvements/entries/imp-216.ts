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
      rationale:
        'The page title and social tags are what search engines, link previews and the installed PWA show, so the new name has to be there and the old one must not creep back in a later template refresh.',
    },
    {
      filePath: 'src/app/appConfig.interface.ts',
      requiredSubstrings: ["appName: overrides?.appName ?? 'The Free Pedigree Project'"],
      rationale:
        'This is the single default every screen, export and about dialog reads the app name from; a stale default would rename the app everywhere at once.',
    },
    {
      filePath: 'src/components/AboutModal.tsx',
      requiredSubstrings: ['The Free Pedigree Project'],
      rationale:
        'The About dialog is the in-app identity statement a breeder sees when checking the version, so it must carry the current name.',
    },
    {
      filePath: 'public/404.html',
      requiredSubstrings: ['The Free Pedigree Project - GitHub Pages SPA Fallback'],
      rationale:
        'The Pages fallback page is the second surface the name appears on, and the improvement registry pins this exact banner as a drift check.',
    },
    {
      filePath: 'src/storage/sqliteIdbPersistence.ts',
      requiredSubstrings: ["IDB_DB_NAME = 'pedigree_local_db'"],
      rationale:
        'The canonical name is the only database the app opens; IMP-257 retired the pre-rename copy path once the owner confirmed no install has ever held data under the old name.',
    },
  ],
};
