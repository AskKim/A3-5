/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: a handoff now starts by checking what `main` already holds, and it lands one
 * block at a time instead of one long run at the end. The agent can see when it is behind main and
 * when it is carrying unlanded work that another chat is about to reinvent.
 * PART 2 — FOR AI / DEVELOPERS: IMP-399. Registered through `./index.ts`, which is generated; do not
 * move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_399: ImprovementEntry = {
  id: 'IMP-399',
  claimToken: '82a77fdf-a21d-46a0-912f-50107b67c641',
  title: 'Handoff Sync — Check `main` At The Start And Land Each Block',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'scripts/handoff-sync.ts',
    'scripts/plan-claim.ts',
    'src/domain/planClaims.ts',
    'src/domain/improvements/entries/imp-399.ts',
    'src/domain/improvements/claims/IMP-399.json',
    'package.json',
    'scripts/README.md',
    'scripts/post-git-merge.sh',
    'AGENTS.md',
    'GEMINI.md',
    'CLAUDE.md',
    '.github/copilot-instructions.md',
    '.cursor/rules/project.mdc',
    '.windsurfrules',
    '.clinerules',
    '.roorules',
    'prompts/master_system_prompt.md',
    'scripts/verify-agent-config.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/handoff-sync.ts',
      requiredSubstrings: ['--allow-unlanded', 'origin/main', 'baseSha'],
    },
    {
      filePath: 'scripts/plan-claim.ts',
      requiredSubstrings: ['syncBeforeClaim', 'baseSha'],
    },
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: ['Sync at each block boundary', 'npm run handoff:sync', 'block boundary'],
    },
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ["id: 'block-landing'"],
    },
  ],
};
