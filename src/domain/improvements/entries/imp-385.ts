/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tagging and releasing belong to the owner. Every agent rule file says so now,
 * and a gate fails if one of them stops saying it.
 * PART 2 — FOR AI / DEVELOPERS: IMP-385. Registered through `./index.ts`, which is generated; the
 * rendered prose lives in `../prose/imp-385.ts` so it stays out of the data chunk.
 */

import type { ImprovementEntry } from '../types';

export const IMP_385: ImprovementEntry = {
  id: 'IMP-385',
  claimToken: '4b8e33f4-5877-4371-ac6e-aec60dfd4b56',
  title: 'Tagging And Releasing Stay With The Owner',
  category: 'workflow-polish',
  release: 'alpha-3',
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
    'scripts/verify-agent-config.ts',
    'src/domain/promptRegistry.ts',
    'src/domain/improvements/entries/imp-385.ts',
    'src/domain/improvements/prose/imp-385.ts',
    'EXTRACTION_INVENTORY.md',
    'PROMPT_CHANGES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: ["Releases and tags are the owner's own procedures", '`git push --tags`'],
      rationale:
        'This is the canonical wording every platform copy defers to; if it goes, the platform bullets have nothing to point at.',
    },
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ["id: 'release-owner'", "needles: ['git tag', 'Run workflow']"],
      rationale:
        'The gate is what keeps the rule in all eight rule files; a prose-only rule is the drift this entry exists to stop.',
    },
    {
      filePath: 'prompts/master_system_prompt.md',
      requiredSubstrings: ['Releases and Tags Are Owner-Only', 'it never offers to tag'],
      rationale:
        'Platforms that load the master prompt before `AGENTS.md` must meet the same limit, including the close-out line that used to offer the tag.',
    },
  ],
};
