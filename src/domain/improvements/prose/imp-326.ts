/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-326, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_326: ImprovementProse = {
  summary: 'Trialled `isolate: false` on the full suite and measured the real answer instead of the suggestion: 126s against 185s (vitest\'s own hint said ~41s), but 16 of 228 files and 98 of 1,987 tests fail on shared module state — fake-indexeddb databases, module-level singletons and timers carried across files — so the setting is pinned back to `isolate: true` with the measurements recorded in the config, and the triage becomes its own handoff. Also measured the registry chunk that S3a would split: prose fields (`summary`, `userIntent`, `restorePlaybook`) are 338 KiB of 1,020 KiB of registry source (33%), invariants only 9%, so splitting prose would cut the data chunk by about a third rather than end it — and the ledger renderer reads those fields synchronously, which is the blocker recorded for the secondary handoff.',
  userIntent: 'Take the two S3 items to a measured decision rather than a half-built change, and leave the numbers where the next run will look.',
  restorePlaybook: [
    'To retry isolation: flip `isolate: false`, run the full suite, and expect 16 files to fail on shared state; triage them file by file before it can ship — the setting is a 59-second win, not a free one.',
    'To split registry prose: `summary`, `userIntent` and `restorePlaybook` are a third of the chunk, and the ledger renderer reads them synchronously — that render path is the thing to change first.',
  ],
};
