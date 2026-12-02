/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Seeded Property Tests for `mergeDeltaOperations`.
 * PART 2 — FOR AI / DEVELOPERS: IMP-112, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-112.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_112: ImprovementEntry = {
  id: 'IMP-112',
  title: 'Seeded Property Tests for `mergeDeltaOperations`',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: ['src/domain/__tests__/mergeDeltaProperties.test.ts'],
  invariants: [
    {
      filePath: 'src/domain/__tests__/mergeDeltaProperties.test.ts',
      requiredSubstrings: [
        'mergeDeltaOperations',
        'diffSnapshotsToSyncOperations',
        'SEEDS',
      ],
      rationale:
        'The seeds must stay fixed: a random seed turns a reproducible failure into an intermittent one.',
    },
  ],
};
