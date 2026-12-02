/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A gate now reads the instruction file of every AI assistant that works here and
 * fails when one of them has drifted — a missing rule, a retired status line, a command that no longer
 * exists, or a close-out line that contradicts the one in `AGENTS.md`.
 * PART 2 — FOR AI / DEVELOPERS: IMP-372. Registered through `./index.ts`, which is generated; do not
 * move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_372: ImprovementEntry = {
  id: 'IMP-372',
  claimToken: 'd7ff4cc1-ccc8-48cd-a7cb-22ac5dc69e95',
  title: 'Agent Rule Files Are Checked, Not Trusted',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'scripts/verify-agent-config.ts',
    'package.json',
    '.github/workflows/ci.yml',
    'GEMINI.md',
    'CLAUDE.md',
    '.github/copilot-instructions.md',
    '.cursor/rules/project.mdc',
    '.windsurfrules',
    '.clinerules',
    '.roorules',
    'src/domain/__tests__/promptsCatalog.test.ts',
    'metadata.json',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ["id: 'layers'", 'AGENTS_BUDGET_BYTES = 40 * 1024', 'teaches the retired'],
    },
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: ['@domain/*', '@app/*'],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['verify:agent-config'],
    },
    {
      filePath: '.clinerules',
      requiredSubstrings: ['## Quick Non-Negotiables', '@domain/*', 'Need from you:'],
    },
    {
      filePath: '.roorules',
      requiredSubstrings: ['## Quick Non-Negotiables', '@domain/*', 'Need from you:'],
    },
  ],
};
