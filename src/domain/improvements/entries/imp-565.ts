/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two checks that claimed to hold a rule now actually fail when the rule is
 * broken — a screen reaching the workspace store by dynamic import, and a key-set change with no
 * recorded reason.
 * PART 2 — FOR AI / DEVELOPERS: IMP-565, row 4 of `handoff-provably-wrong-outputs`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_565: ImprovementEntry = {
  id: 'IMP-565',
  claimToken: 'add4627a-478e-4b8b-8137-8318d7892026',
  title: 'Two Gates That Reported PASS On A Real Violation Now Fail Closed',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'scripts/verify-facades.ts',
    'scripts/verify-contract-changelog.ts',
    'docs/contracts/store-contract.md',
    'src/domain/__tests__/gateScriptsFailClosed.test.ts',
    'src/domain/improvements/claims/IMP-565.json',
    'src/domain/improvements/prose/imp-565.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-facades.ts',
      requiredSubstrings: ['import\\s*\\(\\s*', 'require\\s*\\(\\s*'],
    },
    {
      filePath: 'scripts/verify-contract-changelog.ts',
      requiredSubstrings: ['no changelog line carries the current snapshot fingerprint'],
    },
    {
      filePath: 'src/domain/__tests__/gateScriptsFailClosed.test.ts',
      requiredSubstrings: [
        'verify:facades fails a component that reaches the store by dynamic import',
        'verify:contract fails a snapshot change with no fingerprint in the changelog',
      ],
    },
  ],
};
