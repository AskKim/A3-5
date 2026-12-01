/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The site now says what it is before any JavaScript runs, its screens are
 * real links instead of dead ends, and the files search engines were wasting time on are closed.
 * PART 2 — FOR AI / DEVELOPERS: IMP-348, allocated from `claims/IMP-348.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_348: ImprovementEntry = {
  id: 'IMP-348',
  claimToken: 'a2ddd165-94d7-48bd-9c74-437549c0d6be',
  title: 'Make the Site Crawlable: Static First Paint, Real Links, Clean Crawl Surface',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'index.html',
    'src/App.tsx',
    'src/domain/improvementRegistry.ts',
    'scripts/siteIdentity.ts',
    'vite.config.ts',
    'public/robots.txt',
    'public/llms.txt',
    'public/sitemap.xml',
    'public/404.html',
    'src/components/__tests__/moduleGating.render.test.tsx',
    'EXTRACTION_INVENTORY.md',
    'prompts/preflight/uni/reports/crawl-audit.md',
    'prompts/preflight/uni/reports/_triage.md',
    'src/domain/improvements/claims/IMP-348.json',
    'src/domain/improvements/entries/imp-348.ts',
  ],
  invariants: [
    {
      filePath: 'index.html',
      requiredSubstrings: [
        'pedigree-static-intro',
        '<h1>The Free Pedigree Project</h1>',
        '%SITE_VERSION%',
        '"@type": "WebSite"',
      ],
      rationale:
        'The static intro is the only content a non-rendering crawler can index; losing it puts the indexable URL back to zero characters, and the WebSite node is what separates an app page from a lookalike.',
    },
    {
      filePath: 'src/App.tsx',
      // IMP-417 moved the anchors from `?route=` to the prerendered path; the link graph is the
      // thing this invariant protects, not the query form it was first written in.
      requiredSubstrings: ['href={routeHrefFor(item.id, import.meta.env.BASE_URL)}'],
      forbiddenSubstrings: ['onClick={() => handlePrimaryNavClick(item.id)}'],
      rationale:
        'The anchors are the crawlable link graph; reverting navigation to plain buttons removes every edge a crawler can follow, which is the defect this entry exists to close.',
    },
    {
      filePath: 'public/robots.txt',
      requiredSubstrings: [
        // IMP-417 moved the corpus under `assets/`; the block itself is what this protects.
        'Disallow: %SITE_BASE%assets/prompts-manifest.json',
        'Sitemap: %SITE_URL%sitemap.xml',
        'User-agent: GPTBot',
      ],
      forbiddenSubstrings: ['Disallow: /'],
      rationale:
        'The token form keeps the block correct on a subpath build; a bare `Disallow: /` would de-index the whole app.',
    },
    {
      filePath: 'public/404.html',
      requiredSubstrings: ['<meta name="robots" content="noindex" />', '%SITE_BASE%'],
      rationale:
        'Without `noindex` the redirect stub is indexable thin content, and dropping the tokenised redirect breaks the Pages SPA fallback.',
    },
    {
      filePath: 'public/llms.txt',
      requiredSubstrings: ['%SITE_URL%', 'AGPL-3.0-or-later'],
      rationale:
        'The token form is what keeps the summary correct on a subpath build, and the licence line is the one claim a copy of this file must not lose.',
    },
    {
      filePath: 'scripts/siteIdentity.ts',
      requiredSubstrings: ["'llms.txt'"],
      rationale:
        '`llms.txt` is copied verbatim out of `public/`, so leaving it out of `SITE_IDENTITY_PUBLIC_FILES` ships literal `%SITE_URL%` tokens where the links should be.',
    },
  ],
};
