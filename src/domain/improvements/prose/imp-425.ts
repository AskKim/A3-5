/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-425, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_425: ImprovementProse = {
  summary:
    "`index.html` is the file every browser loads first, and it had grown to 31,326 bytes across 772 lines: a 456-line boot guard inline at the bottom and a 165-line `<style>` block in the head, both of which a reader scrolls past to find the twenty lines that describe the page. Neither belongs there. The guard is a classic synchronous script with no access to module scope, and the stylesheet has no `url()` references, so both moved to `public/preflight/` — `boot-guard.js` at 16.4 KB and `preflight.css` at 4.3 KB — linked from the same positions they occupied. `index.html` is now 8,636 bytes (153 lines), 22,690 bytes smaller, a 72% reduction, with the load order unchanged: stylesheet in the head where the preloads were, guard after `#root` and before `/src/main.tsx`, still synchronous and still not a module. The risks were the ones the repo already gates. The CSP is computed at build time, so `script-src 'self'` was checked to cover the external file while the two inline JSON-LD blocks keep their hashes and the plugin never reaches its no-hash refusal. GitHub Pages serves from a subpath, so a second build proves the base: `npm run build -- --base=\"/Pedigree/\"` emits `/Pedigree/preflight/boot-guard.js` and `/Pedigree/preflight/preflight.css`, and `verify:site-identity` passes on that build. Both files are precached by the service worker, which took the precache from 147 to 149 entries and was recorded with `--write-budget` in the same commit rather than left to fail the gate. The boot-lock hash and the inventory copy were relocked with `npm run relock:boot -- --write`, and `verify:indexability` still finds twelve pages with their text floors, anchors and structured data intact.",
  userIntent:
    'After the rules files were slimmed down, the owner named index.html as the next long file to improve and said to proceed as I saw fit.',
  restorePlaybook: [
    'To undo the split, paste the body of `public/preflight/boot-guard.js` back between `<script>` and `</script>` in the same place in `index.html`, and the body of `public/preflight/preflight.css` back inside a `<style>` block where the stylesheet link now sits; then delete the two files and run `npm run relock:boot -- --write` followed by `npm run build` and `npm run verify:chunks`.',
    'Keep the guard a classic, synchronous, non-deferred script after `#root`: it registers the error and rejection handlers and inspects the boot markers before `/src/main.tsx` runs, so a module import or a `defer` attribute changes when the crash screen can see a failure.',
    'Do not drop the two inline JSON-LD blocks: `scripts/vite-plugin-csp.ts` refuses to emit a policy with no inline hash, and those blocks are what keep `script-src` hash-based.',
    'If either preflight file is removed, the precache count falls by one per file — re-record the budget with `npx tsx scripts/verify-chunk-graph.ts --write-budget` instead of editing `scripts/chunk-budget.json` by hand.',
  ],
};
