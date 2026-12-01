/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app no longer fetches its fonts from Google. The three brand faces now
 * ship inside the app, so nothing on the page is loaded from a third party — and the pretty fonts
 * work on the very first launch with no internet connection, which they never did before.
 * PART 2 — FOR AI / DEVELOPERS: IMP-376. Registered through `./index.ts`, which is generated; do not
 * move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_376: ImprovementEntry = {
  id: 'IMP-376',
  claimToken: '261be519-9f7e-4b0b-a196-fd7a8750d481',
  title: 'The Brand Faces Ship With The App, Not With A CDN',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  userIntent:
    '`index.html` fetched Fraunces, Plus Jakarta Sans and JetBrains Mono from `fonts.googleapis.com` behind the usual `media="print"` / `onload="this.media=\'all\'"` trick. It was never a design decision: the font arrived with the initial scaffold and the only change ever made to it was a 2026 boot-hardening pass that made the load non-blocking, which then pinned the mechanism in three places and excused it in a fourth. So the app\'s only third-party runtime request survived four separate audits, because each one was scoped to something else: the attribution audit saw a licence, the crawl audit saw a manifest, the a11y audit saw ARIA, and the memory audit saw allocation. It also meant a first-ever load while offline rendered in Georgia and system-ui, because the faces only existed after a successful CDN fetch had primed the runtime cache.',
  summary:
    'Self-hosts all three brand faces: `public/fonts/{fraunces,plus-jakarta-sans,jetbrains-mono}-latin.woff2` (latin subsets, 132 KiB total, variable axes narrowed to the ranges the app actually paints — Fraunces keeps `opsz` 9..144 at weights 600-700) with the combined SIL OFL 1.1 text in `public/fonts/OFL.txt`. `src/index.css` gains three `@font-face` rules with `font-display: swap`; the three custom properties are untouched, so no component, style or layout changes. `index.html` loses both `preconnect`s, the stylesheet and its `<noscript>` duplicate, gaining two `rel="preload"` hints instead; the boot-lock SHA-256 was regenerated in this commit. `src/sw.ts` drops the `google-fonts-cache` `CacheFirst` route and its `ExpirationPlugin` import, because `vite.config.ts` already globs `woff2` into the precache, so the faces now work on the first offline launch. The pinned invariant in `IMP-052` swaps its `media="print"` clauses for a forbidden-substring guard against `fonts.googleapis.com` / `fonts.gstatic.com`, and `postImportHardening.test.ts` asserts the same in both directions.',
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
    'src/storage/__tests__/postImportHardening.test.ts',
    'THIRD_PARTY_NOTICES.md',
    'prompts/preflight/uni/run/audit.md',
    '.github/workflows/ci-reusable.yml',
  ],
  invariants: [
    {
      filePath: 'index.html',
      requiredSubstrings: ['/fonts/plus-jakarta-sans-latin.woff2', '/fonts/fraunces-latin.woff2'],
      forbiddenSubstrings: ['fonts.googleapis.com', 'fonts.gstatic.com'],
      rationale:
        'The forbidden pair is the whole point: a CDN `<link>` reintroduced "just for a new weight" would pass every other gate in the repository.',
    },
    {
      filePath: 'src/index.css',
      requiredSubstrings: [
        '@font-face',
        'font-display: swap',
        'fraunces-latin.woff2',
        'plus-jakarta-sans-latin.woff2',
        'jetbrains-mono-latin.woff2',
      ],
      rationale:
        'All three families must keep a self-hosted face; dropping one silently falls back to the platform stack and no test would notice a smaller bundle.',
    },
    {
      filePath: 'src/sw.ts',
      requiredSubstrings: ['precacheAndRoute'],
      forbiddenSubstrings: ['google-fonts-cache', 'fonts.googleapis'],
      rationale:
        'A runtime font cache is dead weight once the files are precached, and its presence would re-open the third-party route it was written for.',
    },
    {
      filePath: 'THIRD_PARTY_NOTICES.md',
      requiredSubstrings: ['SIL Open Font License 1.1', 'public/fonts/OFL.txt'],
      rationale:
        'Self-hosting turns a runtime load into a redistribution, so the licence text must travel with the app; the notices previously claimed the app shipped no web fonts.',
    },
  ],
  restorePlaybook: [
    'Keep the `@font-face` family names identical to the three Tailwind custom properties in `src/index.css` — the swap is invisible only because `--font-display`, `--font-sans` and `--font-mono` still name the same families.',
    'When adding a weight, re-download the variable subset with a wider range rather than adding a second `@font-face`: the whole file is 34-66 KiB and a second block duplicates the axis.',
    'Verify the subpath build, not just the root one: `public/` paths inside CSS depend on Vite prepending `base`, and only the `/Pedigree/` build proves the faces load from the deployment path.',
    'After any build that changes the precache set, re-record `scripts/chunk-budget.json` with `npm run verify:chunks -- --write-budget`; the 132 KiB of fonts is a real ceiling move, not noise.',
  ],
};
