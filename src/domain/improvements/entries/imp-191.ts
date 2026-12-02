/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keep the PII Scan on Committed Content, Not User Records.
 * PART 2 — FOR AI / DEVELOPERS: IMP-191, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-191.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_191: ImprovementEntry = {
  id: 'IMP-191',
  title: 'Keep the PII Scan on Committed Content, Not User Records',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'prompts/preflight/uni/run/core-hygiene.md',
    'src/domain/promptRegistry.ts',
    'PROMPT_CHANGES.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'prompts/preflight/uni/run/core-hygiene.md',
      requiredSubstrings: [
        'Scope: committed content only',
        'committed versus entered',
        'src/domain/sampleData.ts',
      ],
      rationale:
        'Without the scope line the track reads as "all data": the sample dataset goes unexamined while a user\'s own records look like a finding, which is the one outcome that would make the app worse.',
    },
  ],
};
