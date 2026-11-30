/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-324 (S3 of handoff-repo-ergonomics). Registered through
 * `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_324: ImprovementEntry = {
  id: 'IMP-324',
  title: 'Suite Isolation Trial Measured and Kept Off: 59s Faster, 16 Files Share Module State',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  summary:
    'Trialled `isolate: false` on the full suite and measured the real answer instead of the suggestion: 126s against 185s (vitest\'s own hint said ~41s), but 16 of 228 files and 98 of 1,987 tests fail on shared module state — fake-indexeddb databases, module-level singletons and timers carried across files — so the setting is pinned back to `isolate: true` with the measurements recorded in the config, and the triage becomes its own handoff. Also measured the registry chunk that S3a would split: prose fields (`summary`, `userIntent`, `restorePlaybook`) are 338 KiB of 1,020 KiB of registry source (33%), invariants only 9%, so splitting prose would cut the data chunk by about a third rather than end it — and the ledger renderer reads those fields synchronously, which is the blocker recorded for the secondary handoff.',
  userIntent:
    'Take the two S3 items to a measured decision rather than a half-built change, and leave the numbers where the next run will look.',
  files: [
    'vitest.config.ts',
    'docs/plans/handoff-repo-ergonomics.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['isolate: true', 'S3b trial measured'],
      rationale:
        'The trial result has to survive next to the setting, or the next agent re-runs the same 126-second experiment and ships 16 red files.',
    },
    {
      filePath: 'docs/plans/handoff-repo-ergonomics.yaml',
      requiredSubstrings: ['126s', '16 of 228 files', '338 KiB'],
      rationale:
        'The numbers are the decision: they are what makes the isolation triage and the prose split separately sized handoffs instead of guesses.',
    },
  ],
  restorePlaybook: [
    'To retry isolation: flip `isolate: false`, run the full suite, and expect 16 files to fail on shared state; triage them file by file before it can ship — the setting is a 59-second win, not a free one.',
    'To split registry prose: `summary`, `userIntent` and `restorePlaybook` are a third of the chunk, and the ledger renderer reads them synchronously — that render path is the thing to change first.',
  ],
  decidedOn: '2026-11-30',
  claimToken: '3477e243-c324-4451-a99d-8bf4feaaabf7',
};
