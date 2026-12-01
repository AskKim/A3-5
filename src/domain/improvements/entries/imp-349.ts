/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Chat Title Names The Topic, Then The Plan.
 * PART 2 — FOR AI / DEVELOPERS: IMP-349. The Chat Title Names The Topic, Then The Plan. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_349: ImprovementEntry = {
id: 'IMP-349',
    claimToken: '7c57fbea-9654-446f-bb04-d639e19f7292',
    title: 'The Chat Title Names The Topic, Then The Plan',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'AGENTS.md',
      'src/domain/improvements/entries/imp-349.ts',
      'scripts/chunk-budget.json',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: [
          'STATUS: <state of the work now>',
          'One line, ≤ 45 characters in total',
        ],
        rationale:
          'The worked example and the topic budget are the rule; without them the title drifts back to free-form step prose or grows until the plan name is what the phone truncates.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-350 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
};
