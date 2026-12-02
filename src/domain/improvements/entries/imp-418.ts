/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The reflow sweep measures the screens a link can actually open, checks that
 * each one answered to its own name, and names the route and viewport when something fails instead of
 * printing "Target page, context or browser has been closed".
 * PART 2 — FOR AI / DEVELOPERS: IMP-418. Registered through `./index.ts`, which is generated; the
 * prose lives in `../prose/imp-418.ts`, which `loadImprovementsProse()` reads lazily.
 */

import type { ImprovementEntry } from '../types';

export const IMP_418: ImprovementEntry = {
  id: 'IMP-418',
  claimToken: '589aef97-ffa9-43de-8e09-769d88981a57',
  title: 'The Reflow Sweep Measures the Screens It Names',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: ['scripts/verify-reflow-browser.ts', 'scripts/verify-reflow.ts', 'scripts/README.md'],
  invariants: [
    {
      filePath: 'scripts/verify-reflow-browser.ts',
      requiredSubstrings: [
        'DEEP_LINKABLE_ROUTE_NAMES',
        'routeTitles',
        'firstReadableLine',
        'browser process exited',
        'ROUTE_TITLES name',
      ],
    },
    {
      filePath: 'scripts/verify-reflow.ts',
      requiredSubstrings: ['SWEPT_ROUTES', 'DEEP_LINKABLE_ROUTE_NAMES', 'link-openable route(s)'],
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['verify:reflow-browser', 'DEEP_LINKABLE_ROUTE_NAMES'],
    },
  ],
};
