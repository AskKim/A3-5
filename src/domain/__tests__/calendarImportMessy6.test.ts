// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: An impossible calendar date is a skipped entry with a plain reason; it is not
 * outside the date window.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Red-first guard for MESSY-6 in docs/agent/findings/MESSY_DATA_2026-12-16.md. The fixture
 * `calendar-defects.ics` UID `cal-bad-date` carries `DTSTART;VALUE=DATE:20261232`. The old path
 * kept `2026-12-32` and counted it as left out by the date window, so the review said
 * `The date window left out 1 entry.` and never listed the row.
 */
import { describe, expect, it } from 'vitest';
import { parseIcsEvents } from '@features/ics-calendar/icsReader';
import {
  countCalendarImportEventsLeftOut,
  matchCalendarEvents,
} from '../calendarImportMatching';
import { resolveCalendarImportPlan } from '../calendarImportApply';
import { makeAnimal, makeSpeciesProfile } from './testFixtures';

const BAD_DATE_ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:cal-bad-date',
  'SUMMARY:Bred - Firestorm x Tansy',
  'DTSTART;VALUE=DATE:20261232',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

const DATE_WINDOW = { fromIso: '2026-08-16', toIso: '2027-03-16' };
const UNREADABLE_DATE_REASON =
  'This calendar entry has a date that could not be read, so there is nothing to save.';

function setup() {
  const profile = makeSpeciesProfile('Rabbit');
  const sire = makeAnimal('a-sire', { name: 'Firestorm', species: 'Rabbit', sex: 'Male' });
  const dam = makeAnimal('a-dam', { name: 'Tansy', species: 'Rabbit', sex: 'Female' });
  const animals = [sire, dam];
  const settings = {
    speciesCodes: { Rabbit: 'RAB' },
    identifierField: 'name',
    pairOrder: 'either',
    titlesHaveNoSpeciesCode: false,
    defaultSpeciesName: '',
  };
  return { profile, animals, settings };
}

function eventsFrom(ics: string) {
  return parseIcsEvents(ics).map((event, index) => ({
    eventId: event.uid || `event-${index}`,
    summary: event.summary,
    dateIso: event.startIso,
    allDay: event.allDay,
  }));
}

describe('MESSY-6 impossible calendar date', () => {
  it('reports the impossible date as a skipped row with its reason, not as outside the date window', () => {
    const { profile, animals, settings } = setup();
    const events = eventsFrom(BAD_DATE_ICS);
    expect(events[0].dateIso).toBe('2026-12-32');

    const rows = matchCalendarEvents({
      events,
      speciesProfiles: [profile],
      animals,
      settings,
      dateWindow: DATE_WINDOW,
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('unparsed');
    expect(rows[0].skipKind).toBe('unreadable-date');
    expect(rows[0].note).toBe(UNREADABLE_DATE_REASON);

    const plan = resolveCalendarImportPlan({
      rows,
      animals,
      speciesProfiles: [profile],
      dateWindow: DATE_WINDOW,
    });
    expect(plan.pairings).toHaveLength(0);
    expect(plan.skipped).toEqual([
      {
        eventId: 'cal-bad-date',
        summary: 'Bred - Firestorm x Tansy',
        reason: UNREADABLE_DATE_REASON,
      },
    ]);
  });

  it('keeps the date-window count honest: real out-of-window entries count, impossible dates do not', () => {
    const { profile, animals, settings } = setup();
    const events = [
      {
        eventId: 'cal-bad-date',
        summary: 'Bred - Firestorm x Tansy',
        dateIso: '2026-12-32',
        allDay: true,
      },
      {
        eventId: 'cal-outside',
        summary: 'Bred - Firestorm x Tansy',
        dateIso: '2026-01-01',
        allDay: true,
      },
      {
        eventId: 'cal-inside',
        summary: 'Bred - Firestorm x Tansy',
        dateIso: '2026-12-20',
        allDay: true,
      },
    ];
    expect(countCalendarImportEventsLeftOut(events, DATE_WINDOW)).toBe(1);

    const rows = matchCalendarEvents({
      events,
      speciesProfiles: [profile],
      animals,
      settings,
      dateWindow: DATE_WINDOW,
    });
    expect(rows.map((row) => row.eventId)).toEqual(['cal-bad-date', 'cal-inside']);
    expect(rows[0].skipKind).toBe('unreadable-date');
    expect(rows[1].status).toBe('matched');
  });
});
