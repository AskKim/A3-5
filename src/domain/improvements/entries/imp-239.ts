/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover HerdBoss Re-Import Merges and the Breeder Vocabulary.
 * PART 2 — FOR AI / DEVELOPERS: IMP-239, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-239.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_239: ImprovementEntry = {
  id: 'IMP-239',
  title: 'Cover HerdBoss Re-Import Merges and the Breeder Vocabulary',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/domain/__tests__/herdBossMergePreview.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/__tests__/herdBossMergePreview.test.ts',
      requiredSubstrings: [
        "'Tag / Tattoo'",
        'weightGrams',
        'Original HerdBoss photo files (7)',
        'Recorded sex/status in HerdBoss: wether',
      ],
      rationale:
        'These four strings are the merge match, the contradiction naming, the photo note and the castration note; without them a re-import can duplicate or overwrite a breeder record silently.',
    },
  ],
};
