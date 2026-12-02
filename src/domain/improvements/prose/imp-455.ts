/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-455, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_455: ImprovementProse = {
  summary:
    '`AGENTS.md` told agents that a five-minute shell may not finish `verify:coverage`, so the coverage half could be skipped on an assumption nobody had measured on the current tree. It has now been measured repeatedly on the Freebuff runner (Node 24.22.1, the default two-to-four forks, 275 test files): 138-235 s wall per whole-suite run on 2026-12-02, against a five-minute command cap. The rules now carry that number and narrow the skip to an observed overrun — a run actually seen at or near the cap on this tree, or a shell cap below the measured wall — instead of treating the cap itself as the finding. The gate is untouched: `verify:coverage` is still `vitest run --coverage` with every global and per-area floor, still the only coverage gate, and the per-area shards still enforce nothing. The honest fallback survives verbatim: when a skip is genuinely forced, the agent runs the gates, build, chunk and hidden-omission checks plus the covering test file, and reports coverage as *not run*.',
  userIntent:
    'The owner asked for the five-minute premise to be replaced with the measured whole-suite timings, and for the rules to say when skipping coverage is actually justified, without loosening the gate.',
  restorePlaybook: [
    'Re-time `verify:coverage` on the runner in hand before changing the recorded wall clock; the number is evidence, not a target to move when one run is slow.',
    'Never skip the coverage half because the shell cap exists — skip only after an observed overrun, and report it as *not run*, not as a pass.',
    'Keep `verify:coverage` the only coverage gate: the per-area shards drop the floors on purpose, so a green shard is a report and not a verdict.',
  ],
};
