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
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['cspMetaPlugin()'],
    },
    {
      filePath: 'SECURITY.md',
      requiredSubstrings: ['Supported versions', 'Private vulnerability reporting'],
    },
    {
      filePath: 'docs/THREAT_MODEL.md',
      requiredSubstrings: ['CSP posture', 'Owner settings a commit cannot change'],
    },
  ],
};
