/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: An agent no longer stops to ask whether it may put its work on `main`. It
 * lands it, with the gates green and the guardrails in `AGENTS.md` §8 applied, and says which commit
 * landed.
 * PART 2 — FOR AI / DEVELOPERS: IMP-383. Registered through `./index.ts`, which is generated; do not
 * move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_383: ImprovementEntry = {
  id: 'IMP-383',
  claimToken: '231fedc2-ebea-4af0-9ab7-406d4096aaf5',
  title: 'Landing Authority — Any Agent Commits, Pushes and Merges to `main`',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'AGENTS.md',
    'GEMINI.md',
    'CLAUDE.md',
    '.github/copilot-instructions.md',
    '.cursor/rules/project.mdc',
    '.windsurfrules',
    '.clinerules',
    '.roorules',
    'prompts/master_system_prompt.md',
    'prompts/start_new_backlog_prompt.md',
    'prompts/resume_backlog_plan_prompt.md',
    'scripts/verify-agent-config.ts',
    'scripts/README.md',
    'src/domain/promptRegistry.ts',
    'src/domain/improvements/claims/IMP-383.json',
    'src/domain/improvements/entries/imp-383.ts',
    'src/domain/improvements/prose/imp-383.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: [
        'Landing Authority',
        'may commit, push and merge to `main`',
        'never by force-push',
      ],
      rationale:
        'The grant plus its two strongest guardrails: a paraphrase that drops the force-push ban or the merge-in rule is a weaker policy than the owner set.',
    },
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: ['Landing Authority, then the next claim', 'commit, push and merge to `main`'],
      rationale:
        'Claiming a new handoff is the step that used to be blocked on an unlanded run, so the authority has to sit beside the claim rules, not only in the turn-end section.',
    },
    {
      filePath: 'prompts/master_system_prompt.md',
      requiredSubstrings: ['gate row on the landed tip', '§8 Landing Authority'],
      rationale:
        'The release rule used to end at “the gate row on the tip plus the handoff”, which reads as an unlanded stop; the landed-tip wording is what keeps the owner-only tag rule from becoming an owner-only push again.',
    },
    {
      filePath: 'prompts/start_new_backlog_prompt.md',
      requiredSubstrings: ['Land the work on `main` yourself (§8 Landing Authority)'],
      rationale:
        'The backlog prompts are read as the whole procedure by some runs, so their wrap-up has to land the work and report the SHA rather than hand the landing back.',
    },
    {
      filePath: 'prompts/resume_backlog_plan_prompt.md',
      requiredSubstrings: ['Land the work on `main` yourself (§8 Landing Authority)'],
      rationale:
        'The resume prompt is the one a second run reads to finish a half-done plan, so it has to land that run too rather than hand the landing back.',
    },
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ["id: 'landing'", 'Landing Authority'],
      rationale:
        'Eight platform copies are only as good as the gate that reads them; remove this invariant and six of them can quietly go back to asking for permission.',
    },
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ["id: 'landed-row'", 'CLOSEOUT_FILES', 'Prepare the gate row and hand off'],
      rationale:
        'The 2026-12-01 sweep fixed the six platform release bullets and both backlog prompts by hand; without the `landed-row` invariant, the `CLOSEOUT_FILES` needles and the retired-wording pattern, the next rewrite can put the unlanded handoff back in all nine places.',
    },
  ],
};
