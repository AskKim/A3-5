/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-212, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_212: ImprovementProse = {
  summary: 'Every floor in `vitest.config.ts` was re-cut from a full run over `src/**` (unimported files count, so a new file cannot float in untested). This landed together with a concurrent component-coverage commit, so the merged 179-file run is the measurement: global 67.92 / 58.23 / 57.11 / 69.59; domain 86.06 / 71.79 / 85.94 / 88.45; components 51.26 / 44.62 / 41.19 / 52.75; storage 61.26 / 48.10 / 55.02 / 63.05; hooks 49.19 / 38.20 / 46.78 / 50.10; engine 74.34 / 64.49 / 80.33 / 77.11. New floors, each the measured value minus one point rounded down: global 66 / 57 / 56 / 68 (was 62 / 52 / 49 / 64), domain 85 / 70 / 84 / 87 (was 84 / 69 / 84 / 86), components 50 / 43 / 40 / 51 (was 47 / 41 / 37 / 49 before that commit, 49 / 43 / 40 / 51 after it), storage 60 / 47 / 54 / 62 (was 59 / 46 / 52 / 61), hooks 48 / 37 / 45 / 49 (was 45 / 33 / 44 / 46, the largest raise), engine 73 / 63 / 79 / 76 (was 72 / 62 / 79 / 74). The per-area totals are aggregated from `coverage/coverage-summary.json`; the same run’s vitest summary printed 67.92% statements, so the aggregation matches what the gate computes. A tighter variant — floors set exactly to the measured value — was tried first and passed, then rejected: two runs of the same suite differed by one covered function (55.79% vs 55.78%), which is harmless at a 55 floor but left hooks’ 49.19% one statement away from its own boundary. The file’s existing rule (one point under measured) is stable and still raises every area that had room. Two earlier entries (IMP-174, IMP-176) used to carry the global numbers as their own invariants, which meant every raise broke both and the next hand had to edit history to get green. They now pin the gate’s shape (`thresholds:`, `statements:`, `branches:`) and the numbers live in this entry alone; the same swap applied to IMP-211’s component pin.',
  userIntent: 'The global floors were cut when the developer console and the importer panel had no tests at all, and the per-area floors were one point under the numbers of that older run. Coverage has since climbed to 67.26% statements, so four to five points of real gain sat inside the gate as slack: a whole new untested screen could have shipped without moving a single threshold.',
  restorePlaybook: [
    'Measure from a full `npm run verify:coverage`, never from a filtered run: a single area looks far better than the suite it belongs to, and the floors are suite-wide.',
    'Read the per-area numbers from `coverage/coverage-summary.json` (the reporter is kept for this) rather than re-deriving them by hand from the text table.',
    'Floors sit one point under the measurement, rounded down. Never lower one to make a change pass; add the test, or register the module as deliberately uncovered in the plan that introduces it.',
    'A new top-level area needs its own glob and floor in the same commit that creates its first file, or its code silently joins the global average.',
  ],
};
