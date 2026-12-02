/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prompt Changelog Wires Up Like the Improvements Ledger.
 * PART 2 — FOR AI / DEVELOPERS: IMP-129, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-129.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_129: ImprovementEntry = {
  id: 'IMP-129',
  title: 'Prompt Changelog Wires Up Like the Improvements Ledger',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  rejected:
    'Requiring `Supersedes` as the opt-in condition. It reads well for a revision but makes the contract branch unreachable for a first kept version, so no prompt entry could ever render the documented shape.',
  files: [
    'src/domain/promptRegistry.ts',
    'src/domain/ledgerContract.ts',
    'src/domain/__tests__/ledgerContract.test.ts',
    'src/domain/__tests__/promptRegistry.test.ts',
    'PROMPT_CHANGES.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/promptRegistry.ts',
      requiredSubstrings: [
        'supersededBy',
        'entry.decidedOn && entry.version',
        'superseded by ${entry.supersededBy}',
      ],
      rationale:
        'Prompts must opt in without a Supersedes line and keep the shared `superseded by <entry>` status, or the two ledgers diverge again.',
    },
    {
      filePath: 'src/domain/ledgerContract.ts',
      requiredSubstrings: [
        "'prompt-changes': ['Prompt', 'Why', 'Changed', 'Status']",
        'superseded(?: by \\S.*)?',
        'omit for a first version',
      ],
      rationale:
        'The shape gate must require only the fields every kept prompt version has, and the header must say Supersedes is optional.',
    },
  ],
};
