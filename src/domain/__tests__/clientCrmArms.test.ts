/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what the buyer desk does with a deposit that is only part paid, a balance that
 * falls due this week, a buyer the contact list does not hold, and a waitlist wish that only half
 * matches an animal in the herd.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D7 of `workorder-coverage-repo-sweep-3`, rewritten before it was taken: the row asked for a
 * client with no contact history, a tag filter that matches nothing and a merge of two clients. This
 * file has no tag filter and no client merge. What was really dark: the part-paid deposit status, the
 * nameless-buyer fallback, the three balance urgencies, the matched/non-active waitlist split, every
 * PARTIAL match arm in the matcher (breed and variety), the "available in herd" reason, the reserved,
 * sold, wrong-species and wrong-breed skips, the missed/weaned pairing skip, and the CSV queue sort.
 * Driven through the pure exports; no mocks.
 */

import { describe, expect, it } from 'vitest';
import {
  buildSuggestedAgreementNumber,
  evaluateCrmFollowUpReminders,
  evaluateReservationFinancials,
  findWaitlistMatches,
  formatWaitlistCsv,
} from '@askkim/pedigree-crm/clientCrm';
import { makeAnimal } from './testFixtures';
import {
  makeBreeding,
  makeClient,
  makeReservation,
  makeWaitlist,
} from '../../storage/__tests__/support/collectionFixtures';

describe('reservation money — the status the desk should suggest', () => {
  it('asks for the missing deposit, then marks it paid once it arrives', () => {
    const partly = evaluateReservationFinancials({
      status: 'Inquiry Hold',
      totalPriceCents: 6000,
      depositRequiredCents: 5000,
      depositPaidCents: 1000,
    });
    expect(partly.suggestedStatus).toBe('Pending Deposit');
    expect(partly.depositRemainingCents).toBe(4000);

    const settled = evaluateReservationFinancials({
      status: 'Inquiry Hold',
      totalPriceCents: 6000,
      depositRequiredCents: 5000,
      depositPaidCents: 5000,
    });
    expect(settled.suggestedStatus).toBe('Deposit Paid');
    expect(settled.depositCoveragePercent).toBe(100);
  });

  it('leaves a finished or cancelled reservation on its own status', () => {
    const paid = evaluateReservationFinancials({
      status: 'Ready for Pickup',
      totalPriceCents: 6000,
      depositRequiredCents: 0,
      depositPaidCents: 6000,
    });
    expect(paid.isPaidInFull).toBe(true);
    expect(paid.suggestedStatus).toBe('Ready for Pickup');

    const cancelled = evaluateReservationFinancials({
      status: 'Cancelled',
      totalPriceCents: 6000,
      depositRequiredCents: 5000,
      depositPaidCents: 0,
    });
    expect(cancelled.suggestedStatus).toBe('Cancelled');
  });

  it('numbers the next agreement from the highest one it can see', () => {
    expect(buildSuggestedAgreementNumber([{ agreementNumber: 'SA-0007' }])).toBe('SA-0008');
    expect(buildSuggestedAgreementNumber([{ agreementNumber: 'no number' }])).toBe('SA-0001');
  });
});

describe('follow-up reminders — the balance week', () => {
  it('flags the balance overdue, due today and upcoming, and never invents a name', () => {
    const summary = evaluateCrmFollowUpReminders({
      clients: [makeClient('c-known')],
      // No client row for these ids, and an empty buyer name on each: the desk shows "Buyer".
      waitlistEntries: [
        { ...makeWaitlist('w-matched'), status: 'Matched', followUpDateIso: '2026-03-10' },
        { ...makeWaitlist('w-closed'), status: 'Paused', followUpDateIso: '2026-03-10' },
      ],
      reservations: [
        {
          ...makeReservation('r-overdue'),
          status: 'Inquiry Hold',
          clientId: 'c-gone',
          clientName: '',
          balanceReminderDateIso: '2026-03-08',
        },
        {
          ...makeReservation('r-today'),
          status: 'Deposit Paid',
          clientId: 'c-gone',
          clientName: '',
          balanceReminderDateIso: '2026-03-10',
        },
        {
          ...makeReservation('r-upcoming'),
          status: 'Deposit Paid',
          clientId: 'c-gone',
          clientName: '',
          balanceReminderDateIso: '2026-03-12',
        },
      ],
      todayIso: '2026-03-10',
    });

    const byId = new Map(summary.reminders.map((reminder) => [reminder.entityId, reminder]));
    expect(byId.get('r-overdue')?.urgency).toBe('overdue');
    expect(byId.get('r-today')?.urgency).toBe('due_soon');
    expect(byId.get('r-upcoming')?.urgency).toBe('upcoming');
    expect(byId.get('r-overdue')?.clientName).toBe('Buyer');
    expect(byId.get('r-overdue')?.title).toContain('Overdue');
    // A matched entry is still live, so it counts twice and still gets its follow-up. A paused one
    // counts once and gets none.
    expect(summary.matchedWaitlistCount).toBe(1);
    expect(summary.activeWaitlistCount).toBe(1);
    expect(summary.reminders.some((reminder) => reminder.entityId === 'w-matched')).toBe(true);
    expect(summary.reminders.some((reminder) => reminder.entityId === 'w-closed')).toBe(false);
  });
});

describe('waitlist matcher — a wish that half fits', () => {
  const entry = {
    ...makeWaitlist('w-one'),
    preferredSex: 'Female' as const,
    desiredBreed: 'Zealand',
    desiredVariety: 'Red',
  };

  it('scores a partial breed and a partial variety below an exact pair', () => {
    const matches = findWaitlistMatches(
      entry,
      [
        makeAnimal('a-exact', { species: 'Rabbit', sex: 'Female', breed: 'Zealand', variety: 'Red' }),
        makeAnimal('a-partial', {
          species: 'Rabbit',
          sex: 'Female',
          breed: 'New Zealand',
          variety: 'Red Rex',
        }),
        makeAnimal('a-wrong-breed', { species: 'Rabbit', sex: 'Female', breed: 'Californian' }),
      ],
      [],
      []
    );

    const ids = matches.map((match) => match.id);
    expect(ids).toEqual(['a-exact', 'a-partial']);
    expect(matches[1].reasons).toContain('Partial breed match');
    expect(matches[1].reasons).toContain('Partial variety match');
  });

  it('skips the wrong species, a sold animal and a reserved animal', () => {
    const matches = findWaitlistMatches(
      { ...entry, desiredBreed: '', desiredVariety: '', preferredSex: 'Any' as const },
      [
        makeAnimal('a-goat', { species: 'Goat', sex: 'Female' }),
        makeAnimal('a-sold', { species: 'Rabbit', sex: 'Female', status: 'Sold' }),
        makeAnimal('a-taken', { species: 'Rabbit', sex: 'Female' }),
        makeAnimal('a-free', { species: 'Rabbit', sex: 'Female' }),
      ],
      [],
      [
        { ...makeReservation('r-live'), animalId: 'a-taken', status: 'Deposit Paid' },
        { ...makeReservation('r-dead'), animalId: 'a-free', status: 'Cancelled' },
      ]
    );

    expect(matches.map((match) => match.id)).toEqual(['a-free']);
    // The entry asked for no breed and no variety, so the reason is the plain one.
    expect(matches[0].reasons).toContain('Available in herd');
  });

  it('offers the open pairings and drops the missed and wrong-species ones', () => {
    const matches = findWaitlistMatches(
      { ...entry, desiredBreed: '', desiredVariety: '', preferredSex: 'Any' as const },
      [],
      [
        { ...makeBreeding('b-bred'), status: 'Bred' },
        { ...makeBreeding('b-missed'), status: 'Missed' },
        { ...makeBreeding('b-goat'), species: 'Goat', status: 'Bred' },
      ],
      []
    );

    expect(matches.map((match) => match.id)).toEqual(['b-bred']);
    expect(matches[0].reasons).toContain('Active bred pairing');
    expect(matches[0].kind).toBe('breeding');
  });
});

describe('waitlist export — the queue order', () => {
  it('sorts by rank, then by the older inquiry, and puts an unranked entry last', () => {
    const csv = formatWaitlistCsv([
      { ...makeWaitlist('w-unranked'), priorityRank: 0, inquiryDateIso: '2026-01-01' },
      { ...makeWaitlist('w-late'), priorityRank: 2, inquiryDateIso: '2026-02-10' },
      { ...makeWaitlist('w-early'), priorityRank: 2, inquiryDateIso: '2026-02-01' },
    ]);

    const lines = csv.split('\r\n').slice(1);
    expect(lines[0]).toContain('2');
    expect(lines[0]).toContain('2026-02-01');
    expect(lines[1]).toContain('2026-02-10');
    expect(lines[2]).toContain('2026-01-01');
  });
});
