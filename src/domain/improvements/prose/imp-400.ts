/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-400, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: lazily resolved prose for one entry; the generated `./index.ts`
 * beside this file is what `loadImprovementsProse()` dynamically-imports.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_400: ImprovementProse = {
  summary:
    'The built page now ships a Content-Security-Policy that is computed from the artefact rather than written by hand: `scripts/vite-plugin-csp.ts` runs with `apply: "build"` and a `transformIndexHtml` in `post` order, hashes every non-empty inline script in the final HTML (the boot guard and the two JSON-LD blocks) into `script-src`, and emits `default-src self; script-src self + those sha256 sources + wasm-unsafe-eval; style-src self unsafe-inline; img-src self data: blob:; font-src self; connect-src self + Open-Meteo geocoding and forecast + www.googleapis.com and oauth2.googleapis.com + graph.microsoft.com + login.microsoftonline.com; worker-src self blob:; frame-src self blob:; media-src self blob: data:; manifest-src self; object-src none; base-uri self; form-action self`. Hashing the post-transform string is why the policy survives a boot-guard edit, and `apply: "build"` keeps `npm run develop` working, whose HMR client is inline. The plugin throws when it finds no hash to pin, so a broken extraction fails the build instead of quietly emitting a policy that blocks the boot guard. `SECURITY.md` states supported versions, the GitHub private-advisory route, the 7-day acknowledgement and 30-day fix expectations, and safe harbour. `docs/THREAT_MODEL.md` §8 turns "no CSP is shipped today" into the policy above with the rule for changing it, and a new §10 records the six settings a commit cannot create — rulesets without required checks, no `v*` tag rule, Dependabot alerts off, private reporting off, unreadable secret scanning, and the Actions default token permission — each with the settings page that changes it. Verified in Chrome against the built output: the dashboard renders, `sql-wasm.wasm` instantiates, and the only blocked request was the preview tunnel\'s own injected beacon.',
  userIntent:
    'The audit left four Highs that were all repository settings plus one that looked like code: no CSP on the shipped origin. It had been recorded as blocked on the inline boot guard, but that guard is only a problem for a hand-written policy — hashing the built HTML removes the blocker without touching a boot-locked file. The owner asked for all of it fixed with best practices, which ruled out `unsafe-inline` for scripts and ruled out widening the policy to keep a third-party font origin; the fonts had already been self-hosted by IMP-394, so only the policy and the disclosure documents were left. The six repository settings cannot be set by a token holding `contents` and `actions`, so they are recorded where a reader will find them instead of being claimed as fixed.',
  restorePlaybook: [
    'Keep the CSP build-only: a meta tag in `index.html` applies to `npm run develop` too, where the HMR client is inline and would be blocked, and it would re-lock the boot hash on every policy tweak.',
    'A new host belongs in `connect-src` in `scripts/vite-plugin-csp.ts` **and** in the egress allowlist in `docs/THREAT_MODEL.md` §4 — the two lists are the same claim from two directions.',
    'Never add `unsafe-inline` back to `script-src`: move the code into a module, or let the plugin hash it. The plugin fails the build when it cannot find a hash, which is the guard against a silent regression.',
    'Private vulnerability reporting is still disabled on the repository; `SECURITY.md` tells a reporter to ask for it, and §10 of the threat model names the page.',
  ],
};
