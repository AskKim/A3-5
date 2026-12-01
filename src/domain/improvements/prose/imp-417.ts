/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-417, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_417: ImprovementProse = {
  summary:
    'The site now has a real URL space instead of one page standing in for twelve. `scripts/prerender.ts` runs as a Vite `writeBundle` hook and writes `dist/<name>/index.html` for each of the eleven deep-linkable screens (plus the landing page), rewriting only title, description, canonical, Open Graph/Twitter URLs, JSON-LD and the static copy inside `#root`; each page carries its own `<h1>`, two paragraphs of screen copy and eleven path anchors, so a non-rendering crawler sees twelve distinct pages with twelve link graphs. `public/sitemap.xml` lists the twelve URLs, `src/App.tsx` navigation points at their paths, and `@domain/routePaths.ts` lets `src/sw.ts` and the boot resolver agree on what a path means: the worker answers the landing path and the eleven shells from the precache and everything else with `404.html` at status 404, so the warm-worker soft-404 is closed, while `?route=` stays a first-class alias that the boot resolver rewrites to the canonical path with `history.replaceState`. Structured data moved from one shared block to per-page `WebPage` + `BreadcrumbList` nodes (unique `@id`, `isPartOf` the site), with `WebApplication` kept on the landing page only. The 228 KB prompt corpus moved from the crawlable static root to `assets/prompts-manifest.json`, fetched on demand by the Prompts screen and still blocked in `robots.txt`. Verification plumbing is code now, not intent: `scripts/siteIdentity.ts` injects `google-site-verification` / `msvalidate.01` and writes `BingSiteAuth.xml` and the IndexNow key file from build secrets only, `scripts/verify-indexability.ts` gates the URL space, canonicals, no-JS text floor, anchors, JSON-LD, soft-404 wiring and crawl budget in `ci.yml`, and `scripts/indexnow.mjs` pings IndexNow by hand only. Measured cold matrix: known paths 200, unknown path 404, `?route=herd` 200 as the landing shell before the client canonicalises. Crawl rubric: 74 -> 92; verification and monitoring stays at 2/10 until the owner claims both properties, which is the only work an agent cannot do.',
  userIntent:
    'The crawl audit scored the site 74/100 and named the two remaining blocks: one indexable URL for eleven screens, and verification evidence only the owner can supply. The owner asked for every internal task in the crawl handoff to be executed, with the human-only row moved into the owner register instead of being claimed.',
  restorePlaybook: [
    'Keep the prerender emitter writing one page per `DEEP_LINKABLE_ROUTE_NAMES` entry; collapsing it back to one page returns the site to a single indexable URL and a thin-content penalty.',
    'Keep the `PRERENDER_INTRO_*`, `PRERENDER_JSONLD_*` and `PRERENDER_VERIFICATION_*` markers in `index.html`: the emitter and the verification injection fail loudly without them, and a missing marker is a build failure rather than a silently unprerendered page.',
    'Keep the worker navigation handler per path. A catch-all fallback answers an unknown address with the app shell at 200, which is the soft-404 the audit recorded.',
    'Keep `?route=` working: QR codes, calendar/share links, app shortcuts and the Android wrapper all emit it. It must canonicalise in-process, never redirect, because the wrapper feeds it straight into the WebView.',
    'Re-pin `BOOT_ENTRY_LOCK_CHECKSUMS` whenever `index.html` or `src/App.tsx` changes.',
    'Verification values come from build secrets only. Never commit a `google-site-verification` value, `msvalidate.01` value, `BingSiteAuth.xml` or an IndexNow key; a missing secret must produce no tag and no file rather than a placeholder.',
  ],
};
