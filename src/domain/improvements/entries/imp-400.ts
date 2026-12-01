/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The built page now carries a real Content-Security-Policy, the fonts ship with
 * the app instead of Google's servers, and the repository has the disclosure documents a security
 * report needs to land somewhere.
 * PART 2 — FOR AI / DEVELOPERS: IMP-400. Registered through `./index.ts`, which is generated; prose
 * lives in `../prose/imp-396.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_400: ImprovementEntry = {
  id: 'IMP-400',
  claimToken: 'cc28b427-ed68-4aa7-858f-c9c95d442377',
  title: 'The Page Carries A CSP, And Its Fonts Come From The App',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'scripts/vite-plugin-csp.ts',
    'vite.config.ts',
    'index.html',
    'public/fonts/fonts.css',
    'public/fonts/plus-jakarta-sans-400-4.woff2',
    'SECURITY.md',
    'docs/SECURITY-THREAT-MODEL.md',
    'THIRD_PARTY_NOTICES.md',
    'src/domain/improvements/entries/imp-353.ts',
  ],
  invariants: [
    {
      filePath: 'scripts/vite-plugin-csp.ts',
      requiredSubstrings: ["'wasm-unsafe-eval'", 'sha256-', "object-src 'none'"],
      rationale:
        'sql.js cannot instantiate without wasm-unsafe-eval, the inline-script hashes are what keep unsafe-inline out of script-src, and dropping object-src re-opens the plugin path the policy exists to close.',
    },
    {
      filePath: 'index.html',
      requiredSubstrings: ['/fonts/fonts.css'],
      rationale:
        'The self-hosted sheet is the only thing that keeps the first load offline; a Google Fonts link restores a third-party origin and makes font-src self-only break the page.',
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['cspMetaPlugin()'],
      rationale:
        'A CSP that is not installed in the build is documentation, not a policy: the plugin is the only thing that puts the meta tag in dist.',
    },
    {
      filePath: 'SECURITY.md',
      requiredSubstrings: ['Private vulnerability reporting', 'Supported versions'],
      rationale:
        'The preflight step looks for a disclosure route and a supported-version table; without them a reporter has nowhere to send a finding.',
    },
  ],
};
