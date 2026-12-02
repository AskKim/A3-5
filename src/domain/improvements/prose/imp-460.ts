/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-460, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_460: ImprovementProse = {
  summary: "`createEmptyAnimal(overrides)` now owns the empty `Animal` defaults. The breeding screen's quick sire and quick dam placeholders, the reference ancestor the HerdBoss importer synthesizes and the quick-added parent in `useBreeding` build their records through it, passing only the fields they actually decide. Overrides are spread last, so the importer's `status: 'Retired'` + `archived: true` and the hook's `_rev: 1` are unchanged, and fields nobody sets stay absent rather than becoming explicit `undefined`.",
  userIntent: "Stop three callers from each carrying their own copy of the same twenty-line animal default block, so adding a field to `Animal` is one edit in one place.",
  restorePlaybook: [
    "The factory returns a fresh `genotype` array per call; the focused test asserts two calls do not share one.",
    "Optional fields are absent unless a caller passes them — do not add `archived: false` or `needsAttention: false` to the base, because some callers rely on absence.",
    "Override order is the contract: the caller's object is spread last, so it always wins over a default.",
  ],
};
