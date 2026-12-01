/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-143, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_143: ImprovementProse = {
  summary: 'Adds `isRealCalendarDate` to `src/domain/ledgerContract.ts` (UTC round-trip, so `2026-13-45` and `2026-02-30` fail while a real leap day passes) and uses it in both opt-in gates. Each gate now also resolves `supersededBy` against the registry it is validating, so a replacement that names no entry is reported instead of being rendered as fact. Both checks live beside the existing violation list, so `verify:improvements` and `verify:prompts` fail with the entry ID and the offending value.',
  userIntent: 'The gates checked that the ledger fields were present but never what they said: `decidedOn: 2026-13-45` rendered an impossible heading and passed both verifiers, and a `supersededBy: PRM-999` typo was accepted even though no such entry exists, so the replacing entry could never be found.',
  restorePlaybook: [
    'Keep `isRealCalendarDate` in `src/domain/ledgerContract.ts` and call it from both gates whenever `decidedOn` is set.',
    'Resolve `supersededBy` against the entries being validated; a replacement must be an entry in the same registry.',
    'Extend the boundary tests with any new date rule rather than deleting the impossible-month and missing-day cases.',
  ],
};
