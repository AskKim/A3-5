/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fail the Verify Suite on a Finished Handoff or Plan File.
 * PART 2 — FOR AI / DEVELOPERS: IMP-153, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-153.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_153: ImprovementEntry = {
  id: 'IMP-153',
  title: 'Fail the Verify Suite on a Finished Handoff or Plan File',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'scripts/verify-plans.ts',
    'package.json',
    '.github/workflows/ci.yml',
    'AGENTS.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-plans.ts',
      requiredSubstrings: ['[WIP]', 'git rm docs/plans/', 'process.exit(1)'],
      rationale:
        'Removing the failure path or the printed fix would let a finished file pass silently again, which is exactly the state this entry exists to prevent.',
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['npm run verify:plans'],
      rationale:
        'The gate only protects the suite while it is inside `npm run verify`; a standalone script nobody calls catches nothing.',
    },
  ],
};
