/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Ledger Opt-In Gates for New Entries & Prompt Verification in CI.
 * PART 2 — FOR AI / DEVELOPERS: IMP-133, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-133.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_133: ImprovementEntry = {
  id: 'IMP-133',
  title: 'Ledger Opt-In Gates for New Entries & Prompt Verification in CI',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/domain/promptRegistry.ts',
    'src/domain/improvementRegistry.ts',
    'scripts/verify-prompts.ts',
    'scripts/verify-improvements.ts',
    '.github/workflows/ci.yml',
  ],
  invariants: [
    {
      filePath: 'src/domain/promptRegistry.ts',
      requiredSubstrings: ['LEGACY_PROMPT_ENTRY_IDS', 'findLedgerPinViolations'],
      rationale:
        'A new prompt revision must not be able to render legacy by omission; only the pinned IDs may skip the opt-in, and a stale pin must fail.',
    },
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: ['LEGACY_IMPROVEMENT_ENTRY_IDS', 'findImprovementLedgerOptInViolations'],
      rationale:
        'The same hole existed for improvements: without the pinned list, a new entry with no `decidedOn` rendered a legacy block and passed.',
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['verify:prompts'],
      rationale:
        'A gate that only runs locally is advice; CI has to fail on prompt drift before a merge lands.',
    },
  ],
};
