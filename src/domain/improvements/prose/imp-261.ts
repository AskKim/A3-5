/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-261, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_261: ImprovementProse = {
  summary: 'Raises `largestChunkKiB` 676 → 688 (+12 KiB) and `precacheKiB` 7,171 → 7,190 (+19 KiB) in `scripts/chunk-budget.json`, leaving `chunkCount`, `staticEdges` and the boot ceilings (31 chunks / 1,189 KiB) untouched: boot weight is what every cold start pays, while the registry and its rationale prose are lazily-loaded diagnostics chunks. The headroom is sized for about eight entries at the observed ~1.5 KiB each, and the 95% warn threshold in `verify-chunk-graph.ts` still fires if the raise is left far behind, so the next widening is visible. `npm run build && npm run verify:chunks` passes at 676/688 KiB and 7,171/7,190 KiB with the boot allowlist unmodified, which keeps the rejected Q1 shortcut (engine `textFormats` import pulling `binaryEncoding` into boot) rejected.',
  userIntent: '`verify:chunks` passed only because every budget sat exactly on its measured value: largest chunk 676 KiB against a 676 cap, precache 7,171 KiB against 7,171, boot 31 chunks / 1,189 KiB against the same. Appending one ordinary improvement-registry entry — ~1.6 KB, the normal way work is logged — pushed `improvement-registry` to 679 KiB and precache to 7,174 KiB and failed the gate, so logging work and passing the gate were in direct conflict.',
  restorePlaybook: [
    'Only `largestChunkKiB` and `precacheKiB` were widened; `chunkCount`, `staticEdges` and the boot allowlist are unchanged. Re-measure with `npm run build && npm run verify:chunks -- --write-budget` only after reading the diff, and never let a boot chunk appear without an explicit decision.',
    'Ledger prose grows the data budget (`dataChunkKiB`), never `largestChunkKiB` or `precacheKiB` — those two now measure code only (IMP-273).',
    'If the registry data chunk grows past its allowance, prefer keeping ledger prose lean over widening; the 95% warning in `verify-chunk-graph.ts` is the reminder that a budget has drifted from what the build actually needs.',
  ],
};
