/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-465, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_465: ImprovementProse = {
  summary:
    'Puts a lid on the registry’s own growth, because every earlier attempt to trim it lost ground to the next field. A new `topic` field proved the pattern: `Record<keyof ImprovementEntry, …>` now classifies every field as `eager`, `lazy` or `operational`, so adding one to the entry shape fails `tsc --noEmit` until its storage class is decided. `budget.json` records the measured tree — 438 entries, 972,959 B of eager entry modules, a 5,000 B largest entry, the 543,869 B ledger, the 149,497 B of rationale prose still inline and the 83 dead rationale keys — and `evaluateRegistryBudget` lets growth happen per entry (3,200 B eager, 1,200 B ledger) rather than in bulk: one more fix passes, a field on all 438 fails by an order of magnitude. `verify:improvements` runs it in every workflow and `--write-budget` is the only way a cap moves, so the failure that used to be discovered by a chunk budget has become a measured decision.',
  userIntent:
    'The owner asked for every remaining cleanup idea to be executed, and warned about the one failure that has repeatedly made this log worse: it runs away in size whenever a field is added to it. The fix is therefore structural rather than another diet — a compile-time classification for a new field plus a recorded budget that distinguishes one more entry from one more field on every entry — with the rationale prose, the compact ledger and the topic widening landing on top of that guard.',
  restorePlaybook: [
    'Keep `REGISTRY_FIELD_POLICY` exhaustive: a new field on `ImprovementEntry` needs `tsc --noEmit` to fail until it is listed, and prose-scale fields stay `lazy` so they never return to the eager registry chunk.',
    'Move a cap only with a measured change: `npm run verify:improvements -- --write-budget` in the commit that causes it, naming the entry count the new caps were recorded at. Never raise a cap to make a failing row pass.',
    'If the gate fails, shrink the thing it names — entry prose to `improvements/prose/`, explanations to `improvements/rationales.ts`, or the field into the ledger’s shape decision — rather than widening the budget.',
  ],
};
