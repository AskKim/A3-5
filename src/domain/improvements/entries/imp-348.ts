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
  userIntent:
    'A crawlability audit measured the shipped site the way a search engine does and found the crawl preflight closing both steps as OK while the shell carried one character of body text, the app offered no link for a crawler to follow, and a 228 KB prompt corpus sat crawlable. The owner asked for the findings to be fixed with best practices, then re-measured.',
  summary:
    'The indexable URL now has a static first paint: `index.html` carries a real `<h1>`, two product paragraphs and an entry link inside `#root`, which React clears on mount and the boot guard removes if boot stalls, taking crawler-visible text from 1 character to 519 with one heading and one anchor. Primary navigation in `src/App.tsx` renders real `<a href="?route=...">` elements (plain clicks intercepted, modified clicks fall through), so the rendered app has 7 crawlable edges where it had none — and `?route=herd` / `?route=pedigree` now demonstrably render their own screens. `%SITE_VERSION%` was added to `scripts/siteIdentity.ts` so JSON-LD `softwareVersion` cannot drift from `package.json`; the `WebApplication` block gained `screenshot`, `isAccessibleForFree`, `inLanguage`, `offers.availability` and `publisher`, and a `WebSite` + `Organization` block supplies sitelinks eligibility. The five description surfaces (meta, OG, Twitter, JSON-LD, manifest) now carry one sentence instead of five. `public/robots.txt` disallows the prompt manifest and both build-metadata files, `public/404.html` carries `noindex`, and `public/sitemap.xml` drops the ignored `changefreq`/`priority` while documenting `lastmod` as the deployment date. Both boot-entry checksums were re-pinned for the two edited entry files. Rubric score: 42 -> 74, with 10 of 14 findings fixed and 3 open (human verification, one indexable URL, worker-warm status). A round-2 finding about crawlable `?emergency_reset=true` anchors was retracted: the matches were JavaScript string literals, not parsed markup. Follow-up (2026-12-01): `public/robots.txt` names the AI crawlers (GPTBot, ClaudeBot, anthropic-ai, PerplexityBot, CCBot, Google-Extended, Applebot-Extended) in their own group with the three non-content exclusions repeated — a named group replaces `*` rather than extending it, so a bare `Allow: /` would have re-opened the prompt manifest — and `public/llms.txt` adds a short curated summary whose links resolve through `%SITE_URL%`, which required listing it in `SITE_IDENTITY_PUBLIC_FILES`.',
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
      requiredSubstrings: ['href={`?route=${item.id}`}'],
      forbiddenSubstrings: ['onClick={() => handlePrimaryNavClick(item.id)}'],
      rationale:
        'The anchors are the crawlable link graph; reverting navigation to plain buttons removes every edge a crawler can follow, which is the defect this entry exists to close.',
    },
    {
      filePath: 'public/robots.txt',
      requiredSubstrings: [
        'Disallow: %SITE_BASE%prompts-manifest.json',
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
  restorePlaybook: [
    'Keep the static intro inside `#root`: React replaces it on mount, and the inline guard removes it on `load` so a slow boot cannot leave it above the app. Removing it from the markup returns the site to a JavaScript-only shell.',
    'Keep navigation as anchors with `?route=` hrefs. Do not convert back to buttons to "simplify" the click handler — that is the link graph.',
    'Re-pin `BOOT_ENTRY_LOCK_CHECKSUMS` whenever `index.html` or `src/App.tsx` changes; the lock is what makes an accidental entry edit fail loudly.',
    'Keep `Disallow` tokenised and keep `noindex` on the 404 stub; `verify:site-identity` does not catch either.',
    'Do not treat the open findings as fixed: verification needs the owner\'s Search Console account, and a multi-URL surface needs path routes plus prerendering that keeps `?route=` working for QR codes, share targets and the Android wrapper.',
  ],
};
