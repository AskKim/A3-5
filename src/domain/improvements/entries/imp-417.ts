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
      rationale:
        'The prerender emitter is the whole multi-URL surface: losing it leaves one indexable URL and the eleven screens back to query views, and dropping the breadcrumb leaves the structured data thinner than the audit measured.',
    },
    {
      filePath: 'index.html',
      requiredSubstrings: [
        '<!-- PRERENDER_INTRO_START -->',
        '<!-- PRERENDER_JSONLD_START -->',
        '<!-- PRERENDER_VERIFICATION_START -->',
      ],
      rationale:
        'The markers are the contract the emitter rewrites: without them a build either fails loudly or ships twelve copies of the landing page, and the verification region is where the ownership proof is injected from secrets.',
    },
    {
      filePath: 'public/sitemap.xml',
      requiredSubstrings: ['%SITE_URL%herd/', '%SITE_URL%importExport/'],
      rationale:
        'The sitemap is the indexable URL budget; a single `<loc>` is the finding this entry exists to close, so the twelve tokenised entries must stay.',
    },
    {
      filePath: 'src/sw.ts',
      requiredSubstrings: ['isAppNavigation', 'routeNameFromPathname', 'status: 404'],
      rationale:
        'A catch-all navigation fallback answered every unknown path with the shell at status 200, which is the soft-404 the crawl audit recorded; the worker must keep resolving a path to its own shell and answer everything else with the 404 document.',
    },
    {
      filePath: 'public/robots.txt',
      requiredSubstrings: ['Disallow: %SITE_BASE%assets/prompts-manifest.json'],
      rationale:
        'The prompt corpus is a developer artifact, not a page: moving it under `assets/` only keeps it out of the crawl path while the block and the on-demand fetch both stay.',
    },
    {
      filePath: 'scripts/verify-indexability.ts',
      requiredSubstrings: ['MIN_TEXT_CHARS = 300', 'MAX_REACHABLE_BYTES'],
      rationale:
        'The gate is the code half of the verification dimension: without its text floor and crawl-budget ceiling a future build could shrink the pages back to a shell and still read as green.',
    },
    {
      filePath: 'scripts/siteIdentity.ts',
      requiredSubstrings: ['GOOGLE_SITE_VERIFICATION', 'BingSiteAuth.xml', 'INDEXNOW_KEY'],
      rationale:
        'The ownership proof must come from the build environment, never the tree: a committed verification value is a leaked secret, and a placeholder file is a failed verification the owner would discover in the console.',
    },
  ],
};
