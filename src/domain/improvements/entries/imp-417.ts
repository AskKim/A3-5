/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The site is now twelve real pages instead of one, an unknown address gets a
 * real not-found page, and a gate proves the whole surface before anyone claims a search engine.
 * PART 2 — FOR AI / DEVELOPERS: IMP-417, allocated from `claims/IMP-417.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_417: ImprovementEntry = {
  id: 'IMP-417',
  claimToken: '08a6ce55-3d3a-4c7f-ab37-4db46d5e4346',
  title: 'A Twelve-URL Crawl Surface: Prerendered Path Routes, Real 404s and an Indexability Gate',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'index.html',
    'src/App.tsx',
    'src/domain/routePaths.ts',
    'src/hooks/workspaceStore/useStartupHydration.ts',
    'src/sw.ts',
    'src/components/PromptsDirectoryScreen.tsx',
    'scripts/prerender.ts',
    'scripts/siteIdentity.ts',
    'scripts/verify-site-identity.ts',
    'scripts/verify-indexability.ts',
    'scripts/indexnow.mjs',
    'vite.config.ts',
    'public/sitemap.xml',
    'public/robots.txt',
    '.github/workflows/ci.yml',
    'AGENTS.md',
    'scripts/verify-sweep-parity.ts',
    'scripts/chunk-budget.json',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/registry-part-02.ts',
    'src/domain/improvements/entries/imp-348.ts',
  ],
  invariants: [
    {
      filePath: 'scripts/prerender.ts',
      requiredSubstrings: [
        'export async function emitPrerenderedPages',
        "'BreadcrumbList'",
        'routeHrefFor',
      ],
    },
    {
      filePath: 'index.html',
      requiredSubstrings: [
        '<!-- PRERENDER_INTRO_START -->',
        '<!-- PRERENDER_JSONLD_START -->',
        '<!-- PRERENDER_VERIFICATION_START -->',
      ],
    },
    {
      filePath: 'public/sitemap.xml',
      requiredSubstrings: ['%SITE_URL%herd/', '%SITE_URL%importExport/'],
    },
    {
      filePath: 'src/sw.ts',
      requiredSubstrings: ['isAppNavigation', 'routeNameFromPathname', 'status: 404'],
    },
    {
      filePath: 'public/robots.txt',
      requiredSubstrings: ['Disallow: %SITE_BASE%assets/prompts-manifest.json'],
    },
    {
      filePath: 'scripts/verify-indexability.ts',
      requiredSubstrings: ['MIN_TEXT_CHARS = 300', 'MAX_REACHABLE_BYTES'],
    },
    {
      filePath: 'scripts/siteIdentity.ts',
      requiredSubstrings: ['GOOGLE_SITE_VERIFICATION', 'BingSiteAuth.xml', 'INDEXNOW_KEY'],
    },
  ],
};
