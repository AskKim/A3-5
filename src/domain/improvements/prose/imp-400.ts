/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-400, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: lazily resolved prose for one entry; the generated `./index.ts`
 * beside this file is what `loadImprovementsProse()` dynamic-imports.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_400: ImprovementProse = {
  summary:
    'The built page now ships a Content-Security-Policy, and it is computed from the artifact rather than written by hand: `scripts/vite-plugin-csp.ts` runs only for `apply: "build"`, hashes every inline script in the final HTML (the boot guard and the two JSON-LD blocks) into `script-src`, and emits `default-src self; script-src self + three sha256 sources + wasm-unsafe-eval; style-src self unsafe-inline; img-src self data: blob:; font-src self; connect-src self + Open-Meteo + Drive + Graph; worker-src self blob:; frame-src self blob:; media-src self blob: data:; manifest-src self; object-src none; base-uri self; form-action self`. Hashing the post-transform string is why the policy survives a boot-guard edit; `apply: "build"` is why `npm run dev`, whose HMR client is inline, still works — and it means `index.html` carries no policy of its own, so the boot-lock hash only moves for the font change. The fonts themselves moved off Google: `public/fonts/` holds six woff2 faces (Fraunces 600, JetBrains Mono 400, Plus Jakarta Sans 400, latin plus latin-ext, 214 KiB) and `fonts.css` with the `@font-face` rules, replacing three `<link>` tags to `fonts.googleapis.com` and the `media="print" onload` swap, so no font origin is reachable and the first load renders offline. `SECURITY.md` states supported versions, the GitHub private-advisory route, the 7-day and 30-day expectations, and safe harbour; `docs/SECURITY-THREAT-MODEL.md` records the assets, the seven trust boundaries, the controls that exist, five accepted risks and the seven owner settings a commit cannot change. Verified in Chrome against the built output: the dashboard renders, 18 font faces load from `/fonts/`, `sql-wasm.wasm` instantiates, and the only blocked request was the preview tunnel\'s own injected beacon.',
  userIntent:
    'After the security audit closed the code findings, four Highs remained that were all repository settings, plus three pieces of preparation the owner asked to finish first. The CSP was the only one of the four reachable in code, and the audit had recorded it as blocked on the inline boot guard; hashing the built HTML removed that blocker without touching the guard. A CSP that still allowed Google Fonts would have hard-pinned the third-party origin the audit wanted gone, so the fonts were vendored first. The disclosure documents were created because `security-setup` authorises them and because a report with no route is a report that gets filed as a public issue.',
  restorePlaybook: [
    'Keep the CSP build-only: a meta tag in `index.html` applies to `npm run dev` too, where the HMR client is inline and would be blocked, and it would re-lock the boot hash on every policy tweak.',
    'If a feature starts calling a new host, add it to `connect-src` in `scripts/vite-plugin-csp.ts` — never widen a directive to a scheme wildcard, and never add `unsafe-inline` back to `script-src` (the plugin throws when it finds no hash to pin).',
    'A font change is a regeneration of `public/fonts/`, not a hand edit of `fonts.css`: the licence files ship beside the faces and `THIRD_PARTY_NOTICES.md` names them.',
    'Private vulnerability reporting is still disabled on the repository; `SECURITY.md` tells a reporter to ask for it to be enabled, and `docs/SECURITY-THREAT-MODEL.md` lists the exact settings page.',
  ],
};
