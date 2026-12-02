/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Coverage Provider With a Ratcheted Floor.
 * PART 2 — FOR AI / DEVELOPERS: IMP-115, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-115.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_115: ImprovementEntry = {
  id: 'IMP-115',
  title: 'Coverage Provider With a Ratcheted Floor',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: ['vitest.config.ts', 'package.json'],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["provider: 'v8'", 'thresholds:'],
      rationale:
        'A provider without thresholds reports coverage and enforces nothing — the exact state this entry replaces.',
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['verify:coverage'],
      rationale:
        'The floor only holds if the pipeline runs it.',
    },
  ],
};
