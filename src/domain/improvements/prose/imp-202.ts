/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-202, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_202: ImprovementProse = {
  summary: 'Adds animalEditor.deep.render.test.tsx against a buck, a doe, a junior kit and one single-capacity pen. Sold and Deceased status transitions open their detail blocks and carry sale price cents and buyer or death cause into the draft; the saved record then offers the OPFS archive prompt and offloads on request. The cull flag carries its reason, the sale listing carries asking price cents and description, and a Reference ownership drops the listing entirely. Registration, grand champion, legs, breed, variety, breeder, owner, notes and both parent selects all reach the draft. Guards are covered where they can fire: a sex change that would orphan recorded offspring blocks the save with its message, a reused same-sex tattoo demands the override phrase before it saves, and a save into a full pen asks for the over-capacity confirmation and only then writes the cage location. The inline delete confirmation calls onDelete with the record and closes. AnimalEditorModal goes 44.0% to 59.0% statements (lines 60.5%, branches 62.8%); components rise to 48.7/42.4/38.1/50.1, so component floors move to 47/41/37/49. Totals 66.96/57.32/55.58/68.6 stay inside the global floors.',
  userIntent: 'The animal editor is where a rabbit becomes sold, deceased or culled, where it is listed in the showcase, and where a pedigree link or a reused tattoo is either caught or silently written. Only the name-and-save path had been executed, so a sale price that dropped its cents, a cull reason that never reached the record, or a sex change that orphaned recorded offspring would have shipped unnoticed.',
  restorePlaybook: [
    'The tattoo field label comes from the species id labels, so for Rabbit the label is Ear Tattoo / Tag ID rather than the generic Tattoo.',
    'The retired-offload prompt only opens when onSave returns an id, opfsSupported is true and onOffloadRetiredAnimal is provided; without all three the editor just closes.',
    'A sex change is blocked only when recorded offspring already point at the animal as sire or dam, so the fixture links the kit to the buck before clicking the female option.',
    'The over-capacity guard compares the typed cage label against the occupancy summary, so the pen has to exist in speciesCages with a capacity smaller than its occupants.',
  ],
};
