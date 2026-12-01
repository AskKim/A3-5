/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Three documents rule this repo, and each one tells an assistant to read the
 * other two before touching code. That instruction was only ever a sentence, so a whole session could
 * follow one of them and never open the others — and every gate stayed green, because the gates check
 * what was produced, not what was read. Loading the rules is now a command with a receipt.
<<<<<<<< HEAD:src/domain/improvements/entries/imp-408.ts
 * PART 2 — FOR AI / DEVELOPERS: IMP-408. Registered through `./index.ts`, which is generated; the
 * prose lives in `../prose/imp-405.ts`.
========
 * PART 2 — FOR AI / DEVELOPERS: IMP-407. Registered through `./index.ts`, which is generated; the
 * prose lives in `../prose/imp-407.ts`.
>>>>>>>> f2c7ec68a62371f3320c21b05d33c44b557df1db:src/domain/improvements/entries/imp-407.ts
 */

import type { ImprovementEntry } from '../types';

<<<<<<<< HEAD:src/domain/improvements/entries/imp-408.ts
export const IMP_408: ImprovementEntry = {
  id: 'IMP-408',
  claimToken: '3c8c0bd0-9602-4db5-9e98-5620f915189e',
========
export const IMP_407: ImprovementEntry = {
  id: 'IMP-407',
  claimToken: '8d3c7fd6-825e-4050-a6d7-540cd57bac07',
>>>>>>>> f2c7ec68a62371f3320c21b05d33c44b557df1db:src/domain/improvements/entries/imp-407.ts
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
      rationale:
        'This is the file most agents actually receive, so the one sentence that sends them to the other two documents has to name the command that loads them; without it the load rule survives only in whichever file an agent happens to open.',
    },
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: ['prompts/master_system_prompt.md', 'npm run rules:load'],
      rationale:
        'A platform that loads only its own file must still be told the other two exist — and that the load leaves a receipt the gate compares, so skipping it is detectable rather than deniable.',
    },
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ['RULES_CHAIN', 'RULES_RECEIPT', 'rules receipt ${rulesReceipt}'],
      rationale:
        'The chain needles and the receipt comparison are the whole gate: dropping either one leaves a check that passes whether or not the rules were ever loaded.',
    },
    {
      filePath: 'scripts/agent-rules.ts',
      requiredSubstrings: ['RECEIPT_PATH', 'sha256', 'PROTOCOL', '--load'],
      rationale:
        'The receipt must be a digest of the files as loaded, written outside the tree; anything that writes it into the repo turns a per-session receipt into a committed artifact that the next session inherits as proof it never had.',
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['"rules:load": "tsx scripts/agent-rules.ts --load"'],
      rationale:
        'The three documents cite `npm run rules:load` by name, and `verify:agent-config` resolves every cited script — so removing the command fails the gate instead of leaving the rule files pointing at nothing.',
    },
  ],
};
