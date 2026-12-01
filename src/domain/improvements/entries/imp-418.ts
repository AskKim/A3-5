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
      rationale:
        'Measured coverage has to be the coverage a link can reach: `DEEP_LINKABLE_ROUTE_NAMES` narrows the sweep to the screens a fresh profile can open, because `?route=` silently falls back to the dashboard for every other name — the difference between measuring a screen and measuring the dashboard twelve times. `routeTitles` carries each route\'s own name and `ROUTE_TITLES name` is the assertion that the page answered to it, which is what turns that fallback into a failure instead of a pass. `firstReadableLine` and `browser process exited` are the readable half: a mid-sweep crash must name the route, the viewport and the count taken, not Playwright\'s bare "Target page, context or browser has been closed".',
    },
    {
      filePath: 'scripts/verify-reflow.ts',
      requiredSubstrings: ['SWEPT_ROUTES', 'DEEP_LINKABLE_ROUTE_NAMES', 'link-openable route(s)'],
      rationale:
        'The pinned sweep list has to agree with what the browser can measure in both directions: a route that becomes deep-linkable and is missing from `SWEPT_ROUTES` fails until it is swept, and a `SWEPT_ROUTES` entry no `?route=` link can open fails too, because that entry claims a measurement the app would serve as the dashboard. The `link-openable route(s)` PASS line is where the routes nobody can link to are named, so a screen is never invisible by omission.',
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['verify:reflow-browser', 'DEEP_LINKABLE_ROUTE_NAMES'],
      rationale:
        'A gate whose table row still promises "every route in ROUTE_TITLES" is how the sweep came to be trusted for coverage it never had; the row names the route set and the failures it actually reports.',
    },
  ],
};
