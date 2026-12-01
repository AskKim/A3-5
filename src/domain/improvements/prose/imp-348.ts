/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-348, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_348: ImprovementProse = {
  summary: 'The indexable URL now has a static first paint: `index.html` carries a real `<h1>`, two product paragraphs and an entry link inside `#root`, which React clears on mount and the boot guard removes if boot stalls, taking crawler-visible text from 1 character to 519 with one heading and one anchor. Primary navigation in `src/App.tsx` renders real `<a href="?route=...">` elements (plain clicks intercepted, modified clicks fall through), so the rendered app has 7 crawlable edges where it had none — and `?route=herd` / `?route=pedigree` now demonstrably render their own screens. `%SITE_VERSION%` was added to `scripts/siteIdentity.ts` so JSON-LD `softwareVersion` cannot drift from `package.json`; the `WebApplication` block gained `screenshot`, `isAccessibleForFree`, `inLanguage`, `offers.availability` and `publisher`, and a `WebSite` + `Organization` block supplies sitelinks eligibility. The five description surfaces (meta, OG, Twitter, JSON-LD, manifest) now carry one sentence instead of five. `public/robots.txt` disallows the prompt manifest and both build-metadata files, `public/404.html` carries `noindex`, and `public/sitemap.xml` drops the ignored `changefreq`/`priority` while documenting `lastmod` as the deployment date. Both boot-entry checksums were re-pinned for the two edited entry files. Rubric score: 42 -> 74, with 10 of 14 findings fixed and 3 open (human verification, one indexable URL, worker-warm status). A round-2 finding about crawlable `?emergency_reset=true` anchors was retracted: the matches were JavaScript string literals, not parsed markup. Follow-up (2026-12-01): `public/robots.txt` names the AI crawlers (GPTBot, ClaudeBot, anthropic-ai, PerplexityBot, CCBot, Google-Extended, Applebot-Extended) in their own group with the three non-content exclusions repeated — a named group replaces `*` rather than extending it, so a bare `Allow: /` would have re-opened the prompt manifest — and `public/llms.txt` adds a short curated summary whose links resolve through `%SITE_URL%`, which required listing it in `SITE_IDENTITY_PUBLIC_FILES`.',
  userIntent: 'A crawlability audit measured the shipped site the way a search engine does and found the crawl preflight closing both steps as OK while the shell carried one character of body text, the app offered no link for a crawler to follow, and a 228 KB prompt corpus sat crawlable. The owner asked for the findings to be fixed with best practices, then re-measured.',
  restorePlaybook: [
    'Keep the static intro inside `#root`: React replaces it on mount, and the inline guard removes it on `load` so a slow boot cannot leave it above the app. Removing it from the markup returns the site to a JavaScript-only shell.',
    'Keep navigation as anchors with `?route=` hrefs. Do not convert back to buttons to "simplify" the click handler — that is the link graph.',
    'Re-pin `BOOT_ENTRY_LOCK_CHECKSUMS` whenever `index.html` or `src/App.tsx` changes; the lock is what makes an accidental entry edit fail loudly.',
    'Keep `Disallow` tokenised and keep `noindex` on the 404 stub; `verify:site-identity` does not catch either.',
    'Do not treat the open findings as fixed: verification needs the owner\'s Search Console account, and a multi-URL surface needs path routes plus prerendering that keeps `?route=` working for QR codes, share targets and the Android wrapper.',
  ],
};
