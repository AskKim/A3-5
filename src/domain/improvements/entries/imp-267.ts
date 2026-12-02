/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Classify the Comment-Only Catches That Stated No Reason.
 * PART 2 — FOR AI / DEVELOPERS: IMP-267, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-267.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_267: ImprovementEntry = {
  id: 'IMP-267',
  title: 'Classify the Comment-Only Catches That Stated No Reason',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/engine/codecs/archiveAndCsvUtils.ts',
    'src/engine/storage/lanWebRtcTransport.ts',
    'src/engine/storage/opfsStream.ts',
    'src/storage/opfsStorage.ts',
    'src/storage/webImageOptimizer.ts',
    'src/utils/webFileActions.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/opfsStorage.ts',
      requiredSubstrings: ['treat it as absent and rebuild it from the archive directory below'],
      forbiddenSubstrings: ['// Rebuild below if index JSON corrupted'],
      rationale:
        'A corrupt index must read as "rebuild me", not as an empty archive list — the comment is the only place that distinction is written down.',
    },
  ],
};
