/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-326 (S3 of handoff-repo-ergonomics). Registered through
 * `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_326: ImprovementEntry = {
  id: 'IMP-326',
  title: 'Suite Isolation Trial Measured and Kept Off: 59s Faster, 16 Files Share Module State',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  files: [
    'vitest.config.ts',
    'docs/plans/handoff-repo-ergonomics.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['isolate: true', 'S3b trial measured'],
      rationale:
        'The trial result has to survive next to the setting, or the next agent re-runs the same 126-second experiment and ships 16 red files.',
    },
  ],
  decidedOn: '2026-11-30',
  claimToken: 'd59ec05a-0a2e-458a-8a41-63a44c6806ca',
};
