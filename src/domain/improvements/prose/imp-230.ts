/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-230, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_230: ImprovementProse = {
  summary: 'Adds breedingScreen.deep.render.test.tsx (15 renders) on typed fixtures plus a deliberately stale weaning chore. Covered: logging a selected pair with a Planned status, a paid service fee, notes and the cascade flag, then the post-save form reset; a refused save keeping the draft; quick-typing an unlisted sire with the disabled-until-named gate, the unknown-lineage notice and the hand-back to the herd picker; the no-male fallback to quick-add; the Include Archived toggle switching both parent selects to the searchable picker and selecting an archived dam; the COI completeness card and the cascade preview toggle; ledger search, status filter, the empty-filter state and Reset Ledger Filter; delete plus stale-chore recalculation; the breeding certificate preview with an editable note; the outcome modal saving birth date, live/stillborn/fostered/weaned counts, ultrasound scan result, fetal count, due-date override, fee, a 21-day milestone with the average/total mode switch, notes and two generated junior drafts; duplicate litter IDs blocked until the exact override phrase is typed, then saved; a refused outcome save that keeps the dialog open; the stale post-birth chore checkbox unchecking to false in the patch (and the Missed cleanup warning); and all three close paths (Cancel, the X and the backdrop). BreedingScreen goes 40.1% to 82.3% statements (branches 66.8%, functions 73.5%, lines 84.9%); components rise to 56.61/49.69/47.00/58.18, so component floors move to 55/48/45/57. Totals 69.39/59.73/59.64/71.10 sit above the global floors. Not walked: the pairing-matrix load-into-logger callback, the custom/42-day/56-day milestone presets and milestone removal, the ledger clear-search button and Back to Top control, the species-switch reset effect, and the earned-fee direction.',
  userIntent: 'Breeding is the screen that decides which animals are paired, when a litter is due, what gets recorded in the herd and which chores are scheduled after a birth. Its only coverage was a smoke render, so a quick-add that logged the wrong parent, a fee that rounded to the wrong cents, an outcome save that dropped the ultrasound override, a duplicate tattoo that slipped through, or a Missed status that left weeks of chores pending would all have shipped unnoticed.',
  restorePlaybook: [
    'Select parents through the labelled selects; once Include Archived is on, both become role="combobox" inputs with aria-label `Search Dam (Doe)`, so a label query works before the toggle and a combobox query after it.',
    'Quick-add toggles are two buttons with the same name, so take getAllByRole("button", { name: /Or type new/ })[0] for the sire; a successful quick-add resets the logger back to the herd select, which is what the post-save assertion checks.',
    'The stale-chore shift checkbox only appears when the candidate birth date moves a linked AFTER_BIRTH chore; fixture a Weaning task whose title starts with "Wean " and whose dueDateIso is deliberately off the profile wean interval.',
    'A tattoo conflict is produced by typing an existing female tattoo into draft row #1; saving is blocked until the override input reads exactly "override".',
    'The save-refused message renders only inside the offspring-drafts panel, so without drafts assert the dialog stays open rather than looking for the storage text.',
    'Weight milestones are entered in the species weight unit; assert totalWeightGrams as avgWeightGrams times the live count when the row is in average mode.',
  ],
};
