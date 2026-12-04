/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file: the new append path for the list of fixes.
 * PART 2 — FOR AI / DEVELOPERS: IMP-310. Registered through `./index.ts`; do not move it back into
 * a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_310: ImprovementEntry = {
  id: 'IMP-310',
  title: 'Post-Alpha-3 Agent-Platform Ergonomics Handoff: Per-Entry Registry Files, Gate-Chain Parity, and Run-Sized Slices',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  files: [
    'docs/plans/handoff-repo-ergonomics.yaml',
    'src/domain/improvements/entries/index.ts',
    'src/domain/improvements/entries/index.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/README.md',
    'AGENTS.md',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'scripts/chunk-budget.json',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvements/entries/index.ts',
      requiredSubstrings: ['NEW_ENTRIES', 'IMP_310'],
    },
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: ['NEW_ENTRIES'],
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['entries/index.ts'],
    },
    {
      filePath: 'docs/agent/RULE_DETAILS.md',
      requiredSubstrings: ['fewest steps that still fit a single run'],
    },
  ],
  decidedOn: '2026-11-30',
};
