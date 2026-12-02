/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stop the Development Screen Refreshing State After It Has Gone.
 * PART 2 — FOR AI / DEVELOPERS: IMP-226, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-226.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_226: ImprovementEntry = {
  id: 'IMP-226',
  title: 'Stop the Development Screen Refreshing State After It Has Gone',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/components/DevelopmentScreen.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/DevelopmentScreen.tsx',
      requiredSubstrings: ['mountedRef.current = false', 'if (!mountedRef.current) return;'],
      rationale:
        'Both async refreshers set state after an await; without the guard a resolved promise can dispatch into an environment that no longer exists, which is exactly the unhandled rejection the coverage run caught.',
    },
  ],
};
