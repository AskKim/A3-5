/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `receipts` is a one-word trigger any agent can be given. It collects the evidence first and then opens the reply with it — what was read, what was rebuilt, whether the context had already been compacted — and it never blocks, fails or shortens the work it arrives in.
 * PART 2 — FOR AI / DEVELOPERS: IMP-544, allocated from `claims/IMP-544.json` (claimToken below).
 *
 * `AGENTS.md` § "Receipts" is the canonical rule; `docs/RECEIPTS_SKILL.md` is the portable mirror
 * pasted into prompts outside this repo, which is why `scripts/audit-docs.ts` exempts it from the
 * internal documentation audience check. The invariants hold both halves in place: the trigger line,
 * the non-blocking clause, and the block's position at the top of a reply — plus a forbidden
 * substring that fails the gate if the report ever slides back to the end of one.
 */
import type { ImprovementEntry } from '../types';

export const IMP_544: ImprovementEntry = {
  id: 'IMP-544',
  claimToken: '660fa089-b831-43a3-a916-8615bda7c58b',
  title: 'The `receipts` Trigger Opens A Reply With Its Evidence And Never Gates It',
  category: 'ci-tooling',
  topic: 'plan-protocol',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'AGENTS.md',
    'docs/RECEIPTS_SKILL.md',
    'docs/README.md',
    'docs/agent/AGENT_READING_MAP.md',
    'scripts/audit-docs.ts',
    'src/domain/improvements/entries/imp-544.ts',
    'src/domain/improvements/prose/imp-544.ts',
    'src/domain/improvements/claims/IMP-544.json',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: [
        '## Receipts',
        'Trigger: `receipts`',
      ],
      forbiddenSubstrings: ['Report at the end, once'],
    },
    {
      filePath: 'docs/RECEIPTS_SKILL.md',
      requiredSubstrings: [
        '<!-- BEGIN SKILL -->',
        '4. REPORT FIRST, ONCE',
        'Trigger: `receipts`',
        'Any closing line the prompt requires',
        'Impact: <none, or what the gap changes in this answer>',
        '**Not a gate. Non-blocking, always.**',
        'Report first.',
        'immediately after the `STATUS:` line',
        'Impact: <none, or what the gap changes in this answer>',
      ],
    },
    {
      filePath: 'scripts/audit-docs.ts',
      requiredSubstrings: ["'docs/RECEIPTS_SKILL.md',"],
    },
  ],
};
