/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app no longer fetches its fonts from Google. The three brand faces now
 * ship inside the app, so nothing on the page is loaded from a third party — and the pretty fonts
 * work on the very first launch with no internet connection, which they never did before.
 * PART 2 — FOR AI / DEVELOPERS: IMP-394. Registered through `./index.ts`, which is generated; the
 * prose lives in `../prose/imp-391.ts`, which `loadImprovementsProse()` reads lazily.
 */

import type { ImprovementEntry } from '../types';

export const IMP_394: ImprovementEntry = {
  id: 'IMP-394',
  claimToken: '5f743279-cbf8-42eb-a07c-c9067aec759a',
  title: 'The Brand Faces Ship With The App, Not With A CDN',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'public/fonts/fraunces-latin.woff2',
    'public/fonts/plus-jakarta-sans-latin.woff2',
    'public/fonts/jetbrains-mono-latin.woff2',
    'public/fonts/OFL.txt',
    'src/index.css',
    'index.html',
    'src/sw.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/registry-part-04.ts',
    'src/domain/improvements/rationales.ts',
    'src/storage/__tests__/postImportHardening.test.ts',
    'THIRD_PARTY_NOTICES.md',
    'scripts/chunk-budget.json',
    'prompts/preflight/uni/run/audit.md',
    '.github/workflows/ci-reusable.yml',
  ],
  invariants: [
    {
      filePath: 'index.html',
      requiredSubstrings: ['/fonts/plus-jakarta-sans-latin.woff2', '/fonts/fraunces-latin.woff2'],
      forbiddenSubstrings: ['fonts.googleapis.com', 'fonts.gstatic.com'],
    },
    {
      filePath: 'src/index.css',
      requiredSubstrings: [
        '@font-face',
        'font-display: swap',
        'unicode-range',
        'fraunces-latin.woff2',
        'plus-jakarta-sans-latin.woff2',
        'jetbrains-mono-latin.woff2',
      ],
    },
    {
      filePath: 'src/sw.ts',
      requiredSubstrings: ['precacheAndRoute'],
      forbiddenSubstrings: ['google-fonts-cache', 'fonts.googleapis'],
    },
    {
      filePath: 'THIRD_PARTY_NOTICES.md',
      requiredSubstrings: ['SIL Open Font License 1.1', 'public/fonts/OFL.txt'],
    },
  ],
};
