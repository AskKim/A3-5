/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-187, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_187: ImprovementProse = {
  summary: 'Adds herdRegistry.render.test.tsx against four explicit rabbits (a For-Sale doe with two weigh-ins and a withdrawal, a buck needing attention with a shorter withdrawal, a junior and an archived doe). Search matches name, tattoo, variety and cage, clears through the inline X, and the empty state offers Clear Search. The live tabs report All 4, Bucks 1, Does 3, Juniors 1, Active 3, For Sale 1, Withdrawal 2 and Archived 1, and the For-Sale Catalog button appears only while stock exists. Sorts cover name, tattoo, newest DOB and Withdrawal Clear Date ordering. Bulk coverage selects all shown rows, cancels a Delete Selected confirmation before confirming the four-animal delete, then archives, restores, opens growth compare and clears a single checked animal. On the animal page the suite records a weight check (parsed through the species weight unit), a Health / Vet entry with medication, dosage, route and a computed withdrawal clear date, a Health Score / BCS entry, and a palpation with its offspring estimate; a refused save keeps the form and its values open, Cancel discards the draft, a delete button removes a log, and a 32-entry history pages through Show Next 30. The profile also restores an archived animal and resolves a needs-attention flag. HerdScreen goes 37.3% to 57.5% statements (lines 56.8%, branches 45.8%); components rise to 43.7/36.7/30.4/45.1, so component floors move to 42/35/29/44. Totals 65.60/55.58/52.28/67.24 stay inside the global floors.',
  userIntent: 'The herd list is the screen a breeder works in every day: the search box decides which animal is found, the bulk bar decides which records are archived or deleted, and the cage-side form is the only place a weight or a medication withdrawal enters the barn. None of those controls had been executed, so a search that quietly missed a field or a delete confirmation that skipped a step would have shipped unseen.',
  restorePlaybook: [
    'The care-log form is only on the animal page, so the tests render with selectedAnimalId set and the herdById map carrying that id; without the map entry the list view renders instead.',
    'The weight assertion derives its expected grams through resolveSpeciesWeightUnit so a species-level unit override does not silently change the expectation; the input label carries the short unit.',
    'Number inputs declare min and max (withdrawal 365, FAMACHA 5), and jsdom blocks an out-of-range submit before the handler runs, so clamp behaviour is asserted through valid values rather than values the browser refuses to submit.',
    'Row order is read from the row buttons in document order; the log delete button is picked by index, so the fixture log array is the source of truth for which id is expected.',
  ],
};
