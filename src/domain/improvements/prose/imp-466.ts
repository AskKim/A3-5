/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-466, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_466: ImprovementProse = {
  summary:
    'Moves the last of the per-invariant explanations out of the eager registry: 909 `rationale` strings left entry and frozen-part modules and now live in `improvements/rationales.ts`, which is a lazy, precache-ignored chunk, and 31 keys that resolved no invariant were pruned. The rendered ledger is unchanged — every legacy block still prints the same sentence, because 55 stale map values were replaced with the text that was actually being rendered inline. 3 invariants of IMP-453 had no explanation at all and now have one. The budget this row introduced in IMP-465 caps inline rationale bytes at 0, so the registry cannot regain the 144 KB that left it.',
  userIntent:
    'The owner asked for the remaining cleanup in the improvement system to be carried out, and warned that every earlier attempt to shrink it was undone by the next field. The rationale prose was the largest piece still riding in every-entry modules with a lazy alternative already built for it: the resolver, the map and the loader all existed, and the traffic was one direction only — out of the eager chunk. So the evacuation is mechanical and the ratchet is what keeps it done.',
  restorePlaybook: [
    'Keep the explanation in `improvements/rationales.ts`, keyed `${entryId}#${filePath}#${ordinalForThatFile}`. An invariant must not regain `rationale:`, because `verify:improvements` measures zero inline rationale bytes and every invariant must resolve non-empty prose.',
    'Do not hand-prune a key from `INVARIANT_RATIONALES` without checking the entry: a key with no invariant is a stale explanation, and the budget counts it. `findDeadRationaleKeys` and `collectUsedRationaleKeys` in `improvements/registryBudget.ts` are the definition of which keys are live.',
    'Rebuild the render first when a key looks wrong. `npm run verify:improvements` prints the ledger diff against a fresh render, and the ledger is append-only, so the entry and its explanation are the only places to fix.',
  ],
};
