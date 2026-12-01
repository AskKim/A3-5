/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-384, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_384: ImprovementProse = {
  summary:
    '`scripts/verify-chunk-graph.ts` derives the registry ceiling from the source that produces it instead of reading a hand-raised absolute. `registrySourceBytes()` sums every `.ts` file under `src/domain/improvements` except tests (1,693,999 bytes at this commit, `prose/` included), and `dataCeilingKiB` is that size times `DATA_CHUNK_SOURCE_RATIO` (0.73) — 1,208 KiB against a 1,163 KiB measurement, a ratio of 0.703 that carries the minifier factor plus room for the wrapper an extra entry adds beyond its own bytes. `dataChunks` names both chunks that source renders, `improvement-registry` and `ledger-prose`: leaving prose classified as code did not stop the loop, it moved it to `largestChunkKiB`, where one added sentence cost a 1 KiB raise and the biggest chunk became the prose file instead of the app. A normal entry now grows source and chunk together and edits nothing; only chunk growth with no matching source growth (a code import landing in the data chunk) can break the ceiling, and the failure names the source size, the ratio and what to split. `dataChunkKiB` left the pinned-token drift list, so no registry entry can pin it numerically again; `IMP-375` was the only numeric pin and became a shape token, while the value `--write-budget` still records in `scripts/chunk-budget.json` is a measurement kept for readers and for the older entries that pin the key, not the cap. `scripts/README.md` and the plan row record the rule. Measured on the merged tree after the prose split: 116 chunks, 646 static edges, data chunks 1,163 KiB (registry 509 + ledger prose 654) under the derived 1,208 KiB ceiling, and the largest code chunk back to the 384 KiB index bundle. The two plans that described the old rule were corrected in the same run: `handoff-merge-collisions` now records the 0.68 ratio and the prose-split baseline instead of the superseded 0.81 / 1,101 KiB figures, and `handoff-structural-debt` no longer calls `storeFacades` a dead layer with zero consumers — three builders import it, its baseline counts are refreshed to 116 chunks / 646 edges / 18 allowlisted keys, and the instruction is to finish the adoption rather than delete the file.',
  userIntent:
    'Recording a fix in the improvement registry kept turning `main` red. Every entry adds prose to a lazily loaded registry chunk, the chunk sat at a budget somebody had measured by hand, and the next entry pushed it over until a person raised `dataChunkKiB` again — which happened twice in one day and forced this very change. A guardrail against a runaway bundle had become a chore that fires on every honest commit.',
  restorePlaybook: [
    'Remember the ceiling is derived: never re-add a numeric `dataChunkKiB` token to a registry entry, and never raise `scripts/chunk-budget.json` to make one entry pass.',
    'When the gate does fail, it means chunk growth outran registry source growth — split or lazy-load what grew. `DATA_CHUNK_SOURCE_RATIO` is the escape hatch for a deliberate bundler change, and raising it is a script edit with a measured reason in the commit.',
    'The source sum excludes `improvements/prose/` on purpose: after the prose split those strings ship in the separate `ledger-prose` chunk, so counting them would let a prose move inflate a ceiling it no longer feeds.',
  ],
};
