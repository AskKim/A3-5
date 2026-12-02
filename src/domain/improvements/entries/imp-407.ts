/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Three documents rule this repo, and each one tells an assistant to read the
 * other two before touching code. That instruction was only ever a sentence, so a whole session could
 * follow one of them and never open the others — and every gate stayed green, because the gates check
 * what was produced, not what was read. Loading the rules is now a command with a receipt.
 * PART 2 — FOR AI / DEVELOPERS: IMP-407. Registered through `./index.ts`, which is generated; the
 * prose lives in `../prose/imp-407.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_407: ImprovementEntry = {
  id: 'IMP-407',
  claimToken: '8d3c7fd6-825e-4050-a6d7-540cd57bac07',
  title: 'Loading The Three Binding Rules Is A Step, Not A Hope',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'scripts/agent-rules.ts',
    'scripts/verify-agent-config.ts',
    'package.json',
    'AGENTS.md',
    'GEMINI.md',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: ['<SYSTEM_RULES_DIRECTIVE>', 'prompts/master_system_prompt.md', 'npm run rules:load'],
    },
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: ['prompts/master_system_prompt.md', 'npm run rules:load'],
    },
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ['RULES_CHAIN', 'RULES_RECEIPT', 'rules receipt ${rulesReceipt}'],
    },
    {
      filePath: 'scripts/agent-rules.ts',
      requiredSubstrings: ['RECEIPT_PATH', 'sha256', 'PROTOCOL', '--load'],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['"rules:load": "tsx scripts/agent-rules.ts --load"'],
    },
  ],
};
