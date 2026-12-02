/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Preflight Workflow Validation Fix (Never-Starting CI Job).
 * PART 2 — FOR AI / DEVELOPERS: IMP-084, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-084.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_084: ImprovementEntry = {
  id: 'IMP-084',
  title: 'Preflight Workflow Validation Fix (Never-Starting CI Job)',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  files: ['.github/workflows/preflight.yml', 'IMPROVEMENTS.md'],
  invariants: [
    {
      filePath: '.github/workflows/preflight.yml',
      requiredSubstrings: [
        'name: Preflight CI',
        'workflow_dispatch',
        'npm run preflight:lint',
        'github.event.inputs.branch || github.ref_name',
      ],
      forbiddenSubstrings: ['default: "${{'],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['preflight:lint', 'preflight'],
    },
  ],
};
