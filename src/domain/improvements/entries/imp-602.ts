/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The rule that a chat's plan hold must match its branch had stopped working:
 * every chat id is 24 hex and the pattern demanded 32, so the check never fired and a chat could
 * claim a plan under another chat's label. A malformed claim file also crashed the gate instead of
 * naming its problem.
 * PART 2 — FOR AI / DEVELOPERS: IMP-602, the claim parser refuses by name and traces every hold.
 */
import type { ImprovementEntry } from '../types';

export const IMP_602: ImprovementEntry = {
  id: 'IMP-602',
  claimToken: '5b41f6f2-470c-4b97-a0eb-772d2c331374',
  title: 'A Plan Claim Is Traced To Its Branch Or Refused By Name',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/domain/planClaims.ts',
    'src/domain/__tests__/planClaims.test.ts',
    'src/domain/improvements/claims/IMP-602.json',
    'IMPROVEMENTS.md',
    'KNOWLEDGE_BASE.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/planClaims.ts',
      requiredSubstrings: ['is not a chat branch', 'claim branch is not a string', 'chat-shaped'],
    },
    {
      filePath: 'src/domain/__tests__/planClaims.test.ts',
      requiredSubstrings: ['24-hex chat id', 'instead of throwing at the gate'],
    },
  ],
};
