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
      rationale:
        'Unlanded commits are a failure by default at handoff start and at every block boundary, with `--allow-unlanded` as the only named exception, and the baseSha comparison is what names a claim main has moved past; drop either and the check only reports the happy path.',
    },
    {
      filePath: 'scripts/plan-claim.ts',
      requiredSubstrings: ['syncBeforeClaim', 'baseSha'],
      rationale:
        'A claim is the moment a handoff starts, so the refusal has to live there rather than in prose: without it, a plan is claimed from a stale tree and its steps describe code main already changed.',
    },
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: ['Sync at each block boundary', 'npm run handoff:sync', 'block boundary'],
      rationale:
        'The canonical wording sits beside the landing authority: block-boundary landing is the behaviour, `handoff:sync` is the check every platform copy names.',
    },
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ["id: 'block-landing'"],
      rationale:
        'Eight platform copies repeat the rule; the gate is what fails when one of them drops the sync step and starts landing a whole handoff at the end again.',
    },
  ],
};
