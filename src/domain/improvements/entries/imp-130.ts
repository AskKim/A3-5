/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Prompt Ledger Rejects Half-Opted-In Entries.
 * PART 2 — FOR AI / DEVELOPERS: IMP-130, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-130.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_130: ImprovementEntry = {
  id: 'IMP-130',
  title: 'The Prompt Ledger Rejects Half-Opted-In Entries',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  rejected:
    'Relying on review to catch it. The bug this closes was a field combination the formatter ignored in silence, so a check that only runs when someone notices cannot be the gate.',
  files: [
    'src/domain/promptRegistry.ts',
    'scripts/verify-prompts.ts',
    'src/domain/__tests__/promptRegistry.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/domain/promptRegistry.ts',
      requiredSubstrings: ['findLedgerOptInViolations', 'LEDGER_OPT_IN_FIELDS', 'supersededBy'],
      rationale:
        'The formatter falls back to the legacy block whenever the opt-in is incomplete; without this check that fallback is silent again.',
    },
    {
      filePath: 'scripts/verify-prompts.ts',
      requiredSubstrings: ['findLedgerOptInViolations', 'half-opted-in'],
      rationale:
        'A helper nothing calls is not a gate — the prompt verifier must run it and fail on it.',
    },
  ],
};
