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
    'docs/agent/HANDOFF_PROTOCOL.md',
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
    },
    {
      filePath: 'docs/agent/HANDOFF_PROTOCOL.md',
      requiredSubstrings: ['Landing Authority, then the next claim', 'commit, push and merge to `main`'],
    },
    {
      filePath: 'prompts/master_system_prompt.md',
      requiredSubstrings: ['gate row on the landed tip', '§8 Landing Authority'],
    },
    {
      filePath: 'prompts/start_new_backlog_prompt.md',
      requiredSubstrings: ['Land the work on `main` yourself (§8 Landing Authority)'],
    },
    {
      filePath: 'prompts/resume_backlog_plan_prompt.md',
      requiredSubstrings: ['Land the work on `main` yourself (§8 Landing Authority)'],
    },
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ["id: 'landing'", 'Landing Authority'],
    },
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ["id: 'landed-row'", 'CLOSEOUT_FILES', 'Prepare the gate row and hand off'],
    },
  ],
};
