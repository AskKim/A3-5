/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-211, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_211: ImprovementProse = {
  summary: 'Adds clientCrm.deep.render.test.tsx on an otherwise untouched species fixture (three animals, two clients, two waitlist rows and three reservations, with a past deposit due date and a past waitlist follow-up so both reminder kinds exist). Covered: the back-to-species and reports callbacks plus the per-tab CSV export filenames/mime; the reminder cards’ Add Barn Task busy state and payload, Contacted Today stamping the waitlist last-contacted date, and the reminder quick Record Payment; reservation search across agreement, buyer, saved-client fields and notes, the pending/completed status filters and their empty state; the payment modal defaulting to the remaining deposit, writing the sum of paid + amount with the payment method and today’s date while the financial status follows; a zero-amount submit staying open without writing; completing a hand-off with the mark-sold and ledger toggles, and a refused sale keeping the dialog open; the generated sales agreement preview; reservation edit and the two-step delete; waitlist matching against unreserved stock, promoting a match into a prefilled reservation, and editing rank, budget and saved client; creating a client only once the required name is present and parsing comma tags; filtering the directory by client type, prefilling the editor and confirming a delete. ClientCrmScreen goes 35.1% to 69.4% statements (branches 52.7%, functions 54.0%, lines 72.9%); components rise to 51.2/44.6/41.2/52.7, so component floors move to 49/43/40/51. Totals 67.92/58.24/57.13/69.59 stay inside the global floors. Not walked: the active-withdrawal banner on the hand-off dialog (needs a care log with a live withdrawal), the remaining reservation status filters, and the modal backdrop/cancel branches. Registering the entry again pushed the improvement-registry chunk and the precache past their measured ceilings, so `verify:chunks --write-budget` re-measured both in the same commit.',
  userIntent: 'The CRM workspace is where a buyer becomes a waitlist rank, a hold becomes a deposit, and a deposit becomes a completed sale with a printable agreement. Its read-only directory had a smoke suite, but every write path was unproven: a deposit that recorded the wrong cents, a hand-off that forgot to mark the animal sold, a reminder check-in that stamped nothing, or a delete that fired on the first click would have shipped unnoticed.',
  restorePlaybook: [
    'The reminder cards only exist when a due date is in range, so the fixture carries a deposit due date and a waitlist follow-up in the past; both reminder kinds then render and their quick actions are reachable.',
    'The payment modal opens with the deposit remainder pre-filled, and the submitted total is the existing depositPaidCents plus the parsed amount — assert the sum, not the input.',
    'The client delete button is icon-only (no accessible name), so the directory test takes the last button in the card; the waitlist and reservation deletes do have Delete/Confirm Delete text.',
    'The waitlist CSV writes the entry’s stored clientName, not the saved-client name shown in the row, so a fixture without clientName exports Buyer while the UI shows the linked contact — assert CSV content on breed/budget, not on the buyer name.',
    'The hand-off sale refuses to close on a false result but stays locked for 250 ms afterwards, so a refused-then-retried flow belongs in a separate render.',
  ],
};
