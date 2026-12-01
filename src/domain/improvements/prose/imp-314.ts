/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-314, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_314: ImprovementProse = {
  summary: '`normalizeRecordStamps(obj, fallbackIso)` in `src/domain/models.ts` now owns the rule — a finite non-negative `_rev` is floored, a missing or empty `createdAt`/`updatedAt` falls back to the caller\'s `ts` — and the five normalisers spread it: the journal entry normaliser, three judge normalisers and the mileage log normaliser. The emitted record shape is identical, so this is a pure dedupe with no data migration: 25 lines removed, one rule left. `woolFiber.ts` keeps its own `_rev > 0` variant, which is a different rule and was deliberately left alone. This is the first completed slice of `docs/plans/handoff-component-decomposition.yaml`.',
  userIntent: 'The spaghetti audit found the same six-line `_rev` / `createdAt` / `updatedAt` coercion copied five times across journal, judge notebook and mileage normalisers, so a change to the stamp rule had five places to miss.',
  restorePlaybook: [
    'A new record normaliser spreads `normalizeRecordStamps(obj, ts)`; it does not re-type the three stamp checks.',
    'A record type that needs a different revision rule (for example `_rev > 0`) keeps its own inline block and says why in a comment.',
    'This slice must stay behaviour-neutral: the normaliser suites are the check, not a manual read of the diff.',
  ],
};
