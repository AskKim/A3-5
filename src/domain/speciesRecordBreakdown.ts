/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Plain-word breakdowns of a species' records, such as "2 rabbits, 1 breeding,
 * 1 chore", for the clear-data buttons and prompts. Loaded with the species dashboard, not the
 * entry screen, so the breakdown wording does not grow the startup bundle.
 * PART 2 — FOR AI / DEVELOPERS: Only the wording stays here. The per-kind all/testing/non-testing
 * count core lives once in `models/helpers.ts` (the startup-safe shared home) so both the dashboard
 * and the boot count helpers use the same implementation; count callers import it from there.
 */

import { pluralizeSpeciesLabel, type SpeciesRecordBreakdown } from './models/helpers';

export type { SpeciesRecordBreakdown, SpeciesRecordBreakdownMode } from './models/helpers';

/**
 * Formats a species record breakdown in plain keeper words, e.g. "2 rabbits, 1 breeding, 1 chore".
 */
export function formatSpeciesRecordBreakdown(
  breakdown: SpeciesRecordBreakdown,
  speciesName: string
): string {
  const singular = (speciesName || 'animal').trim().toLowerCase() || 'animal';
  const plural = pluralizeSpeciesLabel(singular);
  const parts: Array<[number, string, string]> = [
    [breakdown.animals, singular, plural],
    [breakdown.breedings, 'breeding', 'breedings'],
    [breakdown.chores, 'task', 'tasks'],
    [breakdown.photos, 'photo', 'photos'],
    [breakdown.cages, 'cage', 'cages'],
    [breakdown.careLogs, 'care log', 'care logs'],
    [breakdown.shows, 'show', 'shows'],
    [breakdown.feedBatches, 'feed batch', 'feed batches'],
    [breakdown.feedAllocations, 'feed allocation', 'feed allocations'],
    [breakdown.ledgerEntries, 'ledger entry', 'ledger entries'],
    [breakdown.processingLogs, 'processing entry', 'processing entries'],
    [breakdown.youthProjectBooks, 'project book', 'project books'],
    [breakdown.clientContacts, 'client contact', 'client contacts'],
    [breakdown.waitlistEntries, 'waitlist entry', 'waitlist entries'],
    [breakdown.animalReservations, 'reservation', 'reservations'],
    [breakdown.woolHarvests, 'wool harvest', 'wool harvests'],
    [breakdown.mileageLogs, 'mileage log', 'mileage logs'],
    [breakdown.journalEntries, 'journal entry', 'journal entries'],
    [breakdown.judgeClubs, 'judge club', 'judge clubs'],
    [breakdown.judgeAssignments, 'judge assignment', 'judge assignments'],
    [breakdown.judgeExpenses, 'judge expense', 'judge expenses'],
  ];
  const words = parts
    .filter(([count]) => count > 0)
    .map(([count, one, many]) => `${count} ${count === 1 ? one : many}`);
  return words.length > 0 ? words.join(', ') : 'no records';
}
