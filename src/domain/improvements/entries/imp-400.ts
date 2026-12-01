/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The built page now carries a real Content-Security-Policy, and the repository
 * has the two documents a security report needs: who to tell and what is already known.
 * PART 2 — FOR AI / DEVELOPERS: IMP-400. Registered through `./index.ts`, which is generated; prose
 * lives in `../prose/imp-400.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_400: ImprovementEntry = {
  id: 'IMP-400',
  claimToken: 'cc28b427-ed68-4aa7-858f-c9c95d442377',
  title: 'The Built Page Carries A Hashed CSP, And A Report Has Somewhere To Land',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'scripts/vite-plugin-csp.ts',
    'vite.config.ts',
    'SECURITY.md',
    'docs/THREAT_MODEL.md',
  ],
  invariants: [
    {
      filePath: 'scripts/vite-plugin-csp.ts',
      requiredSubstrings: ["'wasm-unsafe-eval'", 'sha256-', "object-src 'none'", "base-uri 'self'"],
      rationale:
        'sql.js cannot instantiate without wasm-unsafe-eval, the inline-script hashes are what keep unsafe-inline out of script-src, and dropping object-src or base-uri re-opens paths the policy exists to close.',
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['cspMetaPlugin()'],
      rationale:
        'A policy that is not installed in the build is documentation: the plugin is the only thing that puts the meta tag into dist, and it is registered for builds only.',
    },
    {
      filePath: 'SECURITY.md',
      requiredSubstrings: ['Supported versions', 'Private vulnerability reporting'],
      rationale:
        'The preflight step looks for a supported-version table and a disclosure route; without them a reporter has nowhere to send a finding.',
    },
    {
      filePath: 'docs/THREAT_MODEL.md',
      requiredSubstrings: ['CSP posture', 'Owner settings a commit cannot change'],
      rationale:
        'The posture section is what a later run compares the shipped policy against, and the owner-settings table is where the six settings a commit cannot create are recorded with the page that changes them.',
    },
  ],
};
