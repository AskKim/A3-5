/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The page a browser loads first had grown to 31 KB, mostly a long script and a
 * style block nobody reads when they open the file. Both now live beside it as two small files, and
 * the page itself is 8.6 KB — small enough to read in one go. Nothing about the app changed.
 * PART 2 — FOR AI / DEVELOPERS: IMP-425, allocated from `claims/IMP-425.json` (claimToken below).
 *
 * `index.html` is boot-locked, so the split goes through `npm run relock:boot -- --write` and keeps
 * the load order that matters: the guard is still a classic, non-deferred script after `#root` and
 * before `/src/main.tsx`, and the stylesheet is still linked in `<head>` with the font preloads.
 *
 * The CSP plugin needs no change — `script-src` carries `'self'` for the external guard and the two
 * inline JSON-LD blocks still supply their hashes — and the subpath build is what proves the base:
 * `npm run build -- --base="/Pedigree/"` emits `/Pedigree/preflight/…` in both tags. The service
 * worker precaches both files, which moves the precache count from 147 to 149; that raise is recorded
 * with `npx tsx scripts/verify-chunk-graph.ts --write-budget` rather than hidden.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_425: ImprovementEntry = {
  id: 'IMP-425',
  claimToken: 'c4afbde6-02d7-4765-8e35-da4d6ea809ee',
  title: 'The Boot Guard And First-Paint CSS Leave The Boot-Locked Page',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'index.html',
    'public/preflight/boot-guard.js',
    'public/preflight/preflight.css',
    'scripts/chunk-budget.json',
    'EXTRACTION_INVENTORY.md',
    'src/domain/improvements/claims/IMP-425.json',
    'src/domain/improvements/entries/imp-425.ts',
    'src/domain/improvements/prose/imp-425.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'index.html',
      requiredSubstrings: [
        '/preflight/boot-guard.js',
        '/preflight/preflight.css',
        'PRERENDER_INTRO_START',
      ],
      rationale:
        'The two external tags and the prerender marker are the whole split: a missing script tag loses the crash screen, a missing stylesheet ships an unstyled first paint, and a missing marker stops `scripts/prerender.ts` from emitting the twelve crawlable pages.',
    },
    {
      filePath: 'public/preflight/boot-guard.js',
      requiredSubstrings: ['pedigree_boot_crash_ts', 'MAX_CRASHES', '.pedigree-static-intro'],
      rationale:
        'The moved file must still own the crash-window bookkeeping and the static-intro cleanup; an extraction that keeps the tag but drops these is a silently weaker boot guard.',
    },
    {
      filePath: 'public/preflight/preflight.css',
      requiredSubstrings: ['.pedigree-preflight-card', '.pedigree-static-intro'],
      rationale:
        'Both first-paint surfaces are styled here — the no-JavaScript card and the crawlable introduction — so this sheet is what keeps them readable before React runs.',
    },
  ],
};
