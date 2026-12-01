/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-392, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_392: ImprovementProse = {
  summary:
    'Measured on the two-vCPU agent sandbox on 2026-12-01, first on the untouched config and then with the cap: `verify:gates` 16s -> 12s and `verify:coverage` 275s -> 168s, so the whole `npm run verify` chain went 291s -> 180s, both halves exit 0 and the suite grew no failures (257 files, 2,306 tests on the baseline run). The change is one line: `maxWorkers: Math.min(4, Math.max(2, availableParallelism() - 1))`. The floor of two is what takes advantage of a second core; the cap of four is what keeps a many-core runner from starting a fork per core, since every fork carries its own jsdom world and past a handful the machine swaps instead of finishing sooner. The run stays on the default forks pool and keeps `isolate: true`: a `--pool=threads` trial was quicker still but surfaced an order-dependent timezone failure in the model date-parsing tests, which is a defect to fix rather than a knob to turn.',
  userIntent:
    '`npm run verify` had grown past what a five-minute shell runs comfortably — the gates half is seconds, but the coverage half alone approached the cap — and the fast half of the split could be reported as a full pass. The owner asked for the split to be honest and for the slow half to be made faster by measurement rather than by removing checks.',
  restorePlaybook: [
    'Re-measure before changing the number: time `verify:coverage` with the cap absent and present on the same tree, because the win comes from the second core and a one-core runner gains nothing.',
    'Keep the cap. Raising it to "all cores" is what a bigger machine tempts you into, and each extra fork is another jsdom world competing for the same memory.',
    'Do not switch the pool to threads for speed: it surfaced a timezone-order failure, so the failure would arrive disguised as a flake in a suite that is meant to be deterministic.',
  ],
};
