/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-223, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_223: ImprovementProse = {
  summary: 'Audits `src/engine/`, `src/features/` and `src/utils/` — the extractable-engine, extractable-feature and pure-utility set the architecture test already scans — against a widened lexicon: species names with plurals (rabbit, bunny, goat, sheep, cattle, pig, cow, horse, lamb, chicken, poultry), housing words (rabbitry, hutch, coop, kennel, pasture, flock, herd), slaughter terms (butcher, carcass, meat, slaughter) and the existing pedigree/tattoo/sire/dam/breeding/wool set. The pass found exactly one leak: `src/engine/index.ts` said "nothing specific to animals baked in", and the plural slipped past the scanner because it only matched `animal`. The wording is now "nothing specific to one content domain baked in". The scanner itself is widened to singular and plural and to the added terms, so `src/features` (already in the audited set) cannot regress either. `does`, `ram`, `kid` and `stable` are deliberately left out of the pattern and documented in a comment, because each is an ordinary English or computing word ("this does", RAM, stable sort) and would fail innocent code. Storage and domain still carry livestock names by design — SQLite `barn_tasks` / `barn_name`, row mappers, OCR — and the store-owned ones stay in `handoff-barn-store-rename.yaml`.',
  userIntent: 'Before the store work starts, the owner asked for one more pass over the non-content layers for animal and livestock vocabulary that is not the word barn — rabbitry, stable, the common species names — in case something leaked in before the content rules existed.',
  restorePlaybook: [
    'When adding a term to the scanner, write the stem with an explicit plural (`animals?`, `rabbits?`); a bare `animal` cannot see "animals", which is how the engine header stayed green.',
    'Never add `does`, `ram`, `kid` or `stable` to the pattern: they are ordinary code words and would fail innocent comments. Search for them by hand instead, as this pass did.',
    'Only `src/engine/`, `src/features/` and `src/utils/` must stay free of these words. `src/domain/`, `src/components/`, `src/hooks/` and the domain-coupled `src/storage/` adapters are allowed to name livestock concepts.',
  ],
};
