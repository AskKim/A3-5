/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-394, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_394: ImprovementProse = {
  summary:
    'Self-hosts all three brand faces: `public/fonts/{fraunces,plus-jakarta-sans,jetbrains-mono}-latin.woff2` (latin subsets, 132 KiB total, variable axes narrowed to the ranges the app actually paints — Fraunces keeps `opsz` 9..144 at weights 600-700) with the combined SIL OFL 1.1 text in `public/fonts/OFL.txt`. `src/index.css` gains three `@font-face` rules with `font-display: swap` and the latin `unicode-range` those subsets cover, so a Cyrillic or CJK name still falls through to Georgia and the platform stack instead of rendering as tofu; the three custom properties are untouched, so no component, style or layout changes. `index.html` loses both `preconnect`s, the stylesheet and its `<noscript>` duplicate, gaining two `rel="preload"` hints instead; the boot-lock SHA-256 was regenerated in this commit. `src/sw.ts` drops the `google-fonts-cache` `CacheFirst` route, because `vite.config.ts` already globs `woff2` into the precache, so the faces now work on the first offline launch; the OCR engine route added alongside it is same-origin and untouched. IMP-052 swaps its `media="print"` invariant for a forbidden-substring guard against `fonts.googleapis.com` / `fonts.gstatic.com`, and `postImportHardening.test.ts` asserts the swap in both directions plus the presence of every face and its licence. `scripts/chunk-budget.json` records the measured precache move (130 -> 133 entries, 5366 -> 5513 KiB).',
  userIntent:
    '`index.html` fetched Fraunces, Plus Jakarta Sans and JetBrains Mono from `fonts.googleapis.com` behind the usual `media="print"` / `onload="this.media=\'all\'"` trick. It was never a design decision: the font arrived with the initial scaffold and the only change ever made to it was a 2026 boot-hardening pass that made the load non-blocking, which then pinned the mechanism in three places and excused it in a fourth. So the app\'s only third-party runtime request survived four separate audits, because each one was scoped to something else: the attribution audit saw a licence, the crawl audit saw a manifest, the a11y audit saw ARIA, and the memory audit saw allocation. It also meant a first-ever load while offline rendered in Georgia and system-ui, because the faces only existed after a successful CDN fetch had primed the runtime cache.',
  restorePlaybook: [
    'Keep the `@font-face` family names identical to the three Tailwind custom properties in `src/index.css` — the swap is invisible only because `--font-display`, `--font-sans` and `--font-mono` still name the same families.',
    'Keep the `unicode-range` on every face. The files are latin subsets, and the range is what lets a Cyrillic or CJK name fall through to the platform stack instead of rendering as tofu.',
    'When adding a weight, re-download the variable subset with a wider range rather than adding a second `@font-face`: the whole file is 27-66 KiB and a second block duplicates the axis.',
    'Verify the subpath build, not just the root one: `public/` paths inside CSS depend on Vite prepending `base`, and only the `/Pedigree/` build proves the faces load from the deployment path.',
    'After any build that changes the precache set, re-record `scripts/chunk-budget.json` with `npm run verify:chunks -- --write-budget`; the 132 KiB of fonts is a real ceiling move, not noise.',
  ],
};
