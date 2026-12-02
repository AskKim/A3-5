/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-482, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_482: ImprovementProse = {
  summary:
    'The hide list had grown one surface at a time — a route screen, then a `public/` payload, then a route-less panel — and each audit found the same shape again: the switch was on, the code was still there. This closes the contract rather than the next instance. `MODULE_SHARED_CODE` (in `src/app/moduleSharedCode.ts`, kept out of the boot graph) is the fourth way out: a route-less module may name the staying importer that needs its code, and `verify:module-hidability` fails any registered id with no route, payload, stub or sharing reason — a new module cannot be added unhidable, and a sharing reason naming a file that does not exist fails too. The crawl surface now follows the switch: `visibleDeepLinkRoutes()` is the single list prerender, the sitemap rewrite and `verify:indexability` read, `pruneSitemapRoutes()` runs in prerender and again in the site-identity pass that rewrites the sitemap after it (the ordering bug that kept a hidden page in the sitemap), the static nav lists only visible screens, and `verify:hidden-omission` fails a hidden deep-linkable route that still has a page, a `<loc>` or an `href` anywhere in `dist/`. The install surface follows too: manifest shortcuts carry their route id and are filtered by `isRouteVisibleWithHidden`, `file_handlers` and `share_target` exist only while `importExport` does, and `verify:indexability` rejects any `?route=` in the emitted manifest that names an invisible screen. Two stub shapes were missing: a panel shared by a format family (the importer panel, the exporters section) takes `whenAllHidden`, so the first id switched off cannot blank its siblings, and the lazy modals of `healthReference` and `ics-calendar` are declared so their chunks leave through the same `resolveId` redirect a static import uses. `verify-hidden-builds` gained a `stub-shapes` scenario and retired its obsolete `route-less` flip, which could only throw once `ocr-parser` became hidden at rest. One finding is recorded rather than fixed: hiding a single screen grows the precache (dashboard 5,668 KiB, judge 5,823 KiB against the 5,347 KiB all-active budget) because the stub re-chunks shared modules into duplicates; the gate now names that instead of mis-diagnosing it as "nothing dropped".',
  userIntent:
    'After the audit answered "which other route-less modules ship code a staying screen imports?", the owner asked for every finding to become a handoff — including the rule that a newly created module must be constructed so the hider can remove it — and for that handoff to be executed and landed.',
  restorePlaybook: [
    'A new module id fails `npm run verify:module-hidability` until it has a route, a `MODULE_BUILD_PAYLOADS` entry, a `MODULE_BUILD_STUBS` row or a `MODULE_SHARED_CODE` reason; declare the one that is true, never the cheapest.',
    'A `whenAllHidden` row is for one panel serving a family of formats; list every sibling id there, because a per-id row would either fire too early or never.',
    'A hidden deep-linkable route is pruned from pages, sitemap and nav automatically; do not re-add a hand-kept route list beside `visibleDeepLinkRoutes()`.',
    'Before shipping a release that hides a screen, run `npm run verify:hidden-builds -- --only stub-shapes` and read the precache line: a single-screen hide can grow the precache through chunk duplication, and that needs a chunking fix, not a hide-list edit.',
  ],
};
