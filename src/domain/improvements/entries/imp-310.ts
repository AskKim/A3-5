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
      rationale:
        'The per-entry write path is the fix. Losing the export or the entry list puts new work back on the shared file.',
    },
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: ['NEW_ENTRIES'],
      rationale:
        'The facade must spread the per-entry modules after the legacy parts, or a new entry never reaches the ledger.',
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['entries/index.ts'],
      rationale:
        'The documented append target has to name the per-entry file, or the next reader recreates the conflict on registry-part-05.ts.',
    },
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: ['fewest steps that still fit a single run'],
      rationale:
        'The slice rule is the portable part of the handoff: every agent platform reads AGENTS.md, and none of them reads a plan file it was not told to open.',
    },
  ],
  decidedOn: '2026-11-30',
};
