/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-394, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_394: ImprovementProse = {
  summary:
    'The prose split gave the ledger a second chunk, `ledger-prose`, which the budget still counted as code: at 652 KiB it was the largest chunk in the build, so every landing that added an entry pushed it past `largestChunkKiB` and the remedy was `--write-budget`, the exact per-entry re-pin the derived registry ceiling had just removed on the metadata side. `ledger-prose` now joins `improvement-registry` in `dataChunks`, and every declared data chunk carries its own ceiling derived from the source that renders into it: `DATA_CHUNK_SOURCE_RATIOS` holds 0.68 for entry metadata and 0.80 for prose, measured at 0.66 and 0.74 on this tree, so each keeps the margin one more entry needs. `typescriptSourceBytes()` measures either directory, prose is subtracted from the metadata total, and a declared data chunk with no derived ceiling fails instead of drifting back into the code budgets. On the merged tree the largest code chunk is the entry `index` at 384 KiB, `ledger-prose` is 652 KiB of a 704 KiB derived ceiling, `improvement-registry` 508 KiB of 524 KiB, and `dataChunkKiB` records 1,159 KiB for readers only. A normal ledger entry therefore edits nothing in `scripts/chunk-budget.json`, while a code regression is once again what `largestChunkKiB` reports; IMP-384’s pinned tokens moved to the per-chunk symbols in the same change.',
  userIntent:
    'Two landings in a row left `main` red on the chunk budget because both sides had written their own `largestChunkKiB`, and the number that moved was always ledger prose. Recording a fix should not touch the budget file at all: the prose is data, it grows with its own source, and only a code regression should be able to raise the code ceiling.',
  restorePlaybook: [
    'Re-measure, do not re-pin: run `npm run build` then `npm run verify:chunks`, and compare each data chunk against the ceiling printed beside it. The printed source KiB × ratio is the cap; the recorded `dataChunkKiB` is only a measurement.',
    'If `ledger-prose` does cross its ceiling, split the prose index into more than one lazy chunk or move prose out of the bundle entirely — raising the ratio is a deliberate script edit with a measured reason, never a per-entry fix.',
    'Keep `ledger-prose` in `dataChunks`: dropping it puts the prose bytes back into `largestChunkKiB`, and the next entry needs a hand-raised budget again.',
  ],
};
