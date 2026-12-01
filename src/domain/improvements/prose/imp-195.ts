/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-195, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_195: ImprovementProse = {
  summary: 'Adds economicsLedger.render.test.tsx against two ledger rows, a processed harvest, an overdue scheduled butcher date, and one 4-H book carrying a feed log. The ledger tab covers the KPI cards and category breakdown, income/expense labels with the linked animal opening through onOpenAnimal, search plus type, category and date-range filters with Clear and the empty state, the editor round-trip (blank-title error, trimmed save through the local cents parser, edit prefilled with the stored amount), and a cancelled-then-confirmed delete. The processing tab covers the overdue schedule banner, head and dress-out and pelt KPIs (50.0% from 8 kg live to 4 kg dressed), the status filter, the scheduled-date requirement, and a harvested entry that maps live and dressed weights through the species unit and derives a 50% dress-out. The youth tab covers the empty state, project creation (blank-title error, trimmed member name, starting inventory in cents), the inline feed drawer appending a ration and removing a logged one, and a confirmed project delete; the mileage tab renders its panel. EconomicsLedgerScreen goes 20.9% to 63.1% statements (lines 66.8%, branches 62.0%); components rise to 45.3/38.6/32.8/46.6, so component floors move to 44/37/31/45. Totals 66.03/56.17/53.27/67.65 stay inside the global floors.',
  userIntent: 'The economics workspace is the money record: what a litter cost, what a harvested pen returned, and what a 4-H book owes its reader. Every one of its tables, filters and two-step deletes was unexecuted, so a filter that hid a receipt or a delete that fired without confirmation could not have been caught.',
  restorePlaybook: [
    'The cents parser is local to the screen, so the expected amount is the literal 4550 rather than a domain helper; the weight parser is shared and asserted through resolveSpeciesWeightUnit.',
    'The empty processing draft already carries a scheduled date, so the scheduled-date error only fires after the date input is explicitly cleared.',
    'Currency assertions stay off formatted money strings because the KPI tiles and rows format independently; the suite asserts the row labels and counts instead.',
    'The modal is only reachable with role dialog once the header button opens it; the delete confirmation renders inline in the row, not in a dialog.',
  ],
};
