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
    userIntent:
      'The owner keeps the chat title in step from a phone, and a free-form `STATUS:` line made that a rewrite every turn: the topic of the work was buried inside a step description, and the plan file the chat was working through sat on the line above it instead of in the title.',
    summary:
      'Changes `AGENTS.md` §7 so the chat-title line is the topic of the work followed immediately by the plan or handoff that carries it, its dashes spaced out — `STATUS: Coverage ratchet (handoff - coverage - ratchet)`. The parenthetical is a fixed suffix and the topic keeps the 45-character budget, so the line no longer drifts into step prose; it still follows `ALIGNED` and the `GEMINI.md` pending/held line, and is still omitted wherever those lines are.',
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
    restorePlaybook: [
      'Keep the plan name a fixed suffix: the topic carries the budget, so trimming `handoff - coverage - ratchet` to fit breaks the paste-ready title the owner relies on.',
      'Write the file name with its dashes spaced, not a prose description — `handoff - coverage - ratchet`, never `the coverage work`.',
    ],
};
