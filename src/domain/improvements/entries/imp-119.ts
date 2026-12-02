/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Build-Time Site Identity: One Authored URL Instead of Hardcoded /Pedigree/ Paths.
 * PART 2 — FOR AI / DEVELOPERS: IMP-119, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-119.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_119: ImprovementEntry = {
  id: 'IMP-119',
  title: 'Build-Time Site Identity: One Authored URL Instead of Hardcoded /Pedigree/ Paths',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  files: [
    'scripts/siteIdentity.ts',
    'scripts/verify-site-identity.ts',
    'vite.config.ts',
    'index.html',
    'public/robots.txt',
    'public/sitemap.xml',
    'public/404.html',
    'package.json',
    '.github/workflows/ci.yml',
    '.github/workflows/deploy-pages.yml',
    'IMPROVEMENTS.md',
    'AGENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/siteIdentity.ts',
      requiredSubstrings: [
        '%SITE_URL%',
        'resolveSiteIdentity',
        'GITHUB_REPOSITORY',
        'site-identity-tokens',
      ],
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['siteIdentityPlugin'],
    },
    {
      filePath: 'scripts/verify-site-identity.ts',
      requiredSubstrings: ['rel="canonical"', 'Sitemap:', '<loc>', '404.html', '--base'],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['"verify:site-identity"'],
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['npm run verify:site-identity -- --base='],
    },
    {
      filePath: '.github/workflows/deploy-pages.yml',
      requiredSubstrings: ['bun scripts/verify-site-identity.ts --base='],
    },
  ],
};
