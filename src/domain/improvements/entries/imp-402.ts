/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A chat that still holds an open plan no longer signs off with "nothing"; the
 * last line names the request to type, so finishing a slice and finishing the work cannot be confused.
 * PART 2 — FOR AI / DEVELOPERS: IMP-402, allocated from `claims/IMP-402.json` (claimToken below).
 * `AGENTS.md` §8 carries the rule, `GEMINI.md` its worked example and `prompts/master_system_prompt.md`
 * §1 the exception that keeps "nothing" honest. Registered through the generated `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_402: ImprovementEntry = {
  id: 'IMP-402',
  claimToken: '569cdf3d-edaa-470b-bd36-32c72ecb5403',
  title: 'An Open Plan Is the Next Request, Not "Nothing"',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  files: [
    'AGENTS.md',
    'GEMINI.md',
    'prompts/master_system_prompt.md',
    'src/domain/promptRegistry.ts',
    'src/domain/improvements/claims/IMP-402.json',
    'src/domain/improvements/entries/imp-402.ts',
    'src/domain/improvements/prose/imp-402.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: ['An open plan this chat still holds is the next request.', 'never "no next turn needed"'],
      rationale:
        'This is the sentence an agent reads at close-out; without it §8 offers "nothing" and "the next request to type" as equals and a slice that landed picks the wrong one.',
    },
    {
      filePath: 'prompts/master_system_prompt.md',
      requiredSubstrings: ['is the next request to type (`continue`), not an offer'],
      rationale:
        'The master prompt outranks the platform files, so the exception has to be there too or a model reading it first still treats the next row as an offer it must not make.',
    },
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: ['Need from you: continue — next slice:'],
      rationale:
        'The worked example is what models copy; with only the "nothing" example in the file, the wrong line is the one demonstrated.',
    },
  ],
  rejected:
    'Silencing the handoff line entirely while a plan is open: that loses the one place a stale hold, a missing secret or a device test is reported, which is what the line exists for.',
};
