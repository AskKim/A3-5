/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-274, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_274: ImprovementProse = {
  summary: '`scripts/chunk-budget.json` gained `dataChunks`, `dataChunkKiB` and an optional `dataPrecacheKiB`, and `verify-chunk-graph.ts` now excludes the named data chunks from the largest-chunk and precache measurements and caps them separately (the precache ceiling only applies when a data chunk is actually precached — since IMP-243 the registry is cached on first use, so it is 0 KiB here). Measured on the merged tree: largest **code** chunk 350 KiB (`index`), precache 142 entries / 6,423 KiB of code, registry data 788 KiB against an 829 KiB allowance, boot 31 chunks / 1,191 KiB. The data allowance is measured plus ~40 KiB of documented headroom so prose stops forcing a cap change on every entry; the code budgets are exact measured values.',
  userIntent: 'Every recorded fix adds its prose to the improvement registry, and because that chunk counted as code, every fix also needed a measured raise of `largestChunkKiB` and `precacheKiB`. Four raises in four slices made the two guardrails a rubber stamp: they recorded what the build did instead of noticing a regression.',
  restorePlaybook: [
    'Data chunks are named by base name (hash stripped) in `dataChunks`; a chunk listed there is excluded from `largestChunkKiB` and `precacheKiB` and measured by `dataChunkKiB` (plus `dataPrecacheKiB` when it is precached) instead.',
    'The registry is cached on first use, not precached (IMP-243); never put it back into the precache to make these numbers move, and never count it as code again.',
    'Code caps stay at exact measured values; only the data allowance carries headroom, and it is the one to widen when prose genuinely grows.',
  ],
};
