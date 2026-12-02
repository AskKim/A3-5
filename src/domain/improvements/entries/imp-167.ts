/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Render the Weather Drawer\'s Failed Refresh.
 * PART 2 — FOR AI / DEVELOPERS: IMP-167, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-167.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_167: ImprovementEntry = {
  id: 'IMP-167',
  title: 'Render the Weather Drawer\'s Failed Refresh',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/components/__tests__/weatherDrawer.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/__tests__/weatherDrawer.render.test.tsx',
      requiredSubstrings: [
        'Could not reach Open-Meteo — check your internet connection and try again.',
        "new TypeError('Failed to fetch')",
        "name: 'Refresh'",
      ],
      rationale:
        'The mount test, the failing-refresh test and the exact Refresh control are the three things that make this a drawer test rather than a copy of the storage test.',
    },
  ],
};
