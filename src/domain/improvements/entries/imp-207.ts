/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prove the PWA Update Governor State Machine.
 * PART 2 — FOR AI / DEVELOPERS: IMP-207, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-207.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_207: ImprovementEntry = {
  id: 'IMP-207',
  title: 'Prove the PWA Update Governor State Machine',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/storage/__tests__/pwaUpdateManager.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-platform-depth.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/__tests__/pwaUpdateManager.test.ts',
      requiredSubstrings: [
        'applies at most one swap when two presses race the same waiting update',
        'refuses a schema jump until a verified backup is recorded',
        'attaches one controllerchange listener no matter how often the guard is installed',
        'reports offline without touching the network',
      ],
    },
    {
      filePath: 'src/storage/pwaUpdateManager.ts',
      requiredSubstrings: ['if (refreshing) return', 'setState({ applying: true })'],
    },
  ],
};
