/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A chat hold was still only traced to a branch when the claim said so out
 * loud. Leaving the optional `kind` off skipped the check, so the rule had one door left open.
 * PART 2 — FOR AI / DEVELOPERS: IMP-604, the label's shape decides whether a branch is required.
 */
import type { ImprovementEntry } from '../types';

export const IMP_604: ImprovementEntry = {
  id: 'IMP-604',
  claimToken: '6f8156fa-1e6e-4fab-b04c-3c6d5efb20a7',
  title: 'A Chat-Shaped Claim Label Is Traced To Its Branch Whatever Kind Says',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/domain/planClaims.ts',
    'src/domain/__tests__/planClaims.test.ts',
    'src/domain/improvements/claims/IMP-604.json',
    'IMPROVEMENTS.md',
    'KNOWLEDGE_BASE.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/planClaims.ts',
      requiredSubstrings: [
        'is chat-shaped (c plus six hex), but its branch',
        '// The branch is the only evidence a label belongs to a chat',
      ],
    },
    {
      filePath: 'src/domain/__tests__/planClaims.test.ts',
      requiredSubstrings: ['traces a chat-shaped label to its branch even when kind is omitted', 'CHAT_BRANCH'],
    },
  ],
};
