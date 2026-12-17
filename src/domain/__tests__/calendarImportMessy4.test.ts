// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A timed calendar entry is a real pairing on that calendar day, so its bred
 * date must be a plain day, its due date must compute, and its chores must be scheduled.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Red-first guard for MESSY-4 in docs/agent/findings/MESSY_DATA_2026-12-16.md. The fixture
 * `calendar-defects.ics` UID `cal-timed-match` carries `DTSTART:20261222T143000Z`; the old path
 * kept the whole timestamp as `bredDateIso`, so `addDaysIso` returned `''`, the due date was
 * `Due Unset`, and none of the six Rabbit chores were planned.
 */
import { describe, expect, it } from 'vitest';
import { parseIcsEvents } from '@features/ics-calendar/icsReader';
import { matchCalendarEvents } from '../calendarImportMatching';
import { resolveCalendarImportPlan } from '../calendarImportApply';
import { planCalendarImportTasks } from '../calendarImportTasks';
import { addDaysIso, type BreedingRecord } from '../models';
import { makeAnimal, makeSpeciesProfile } from './testFixtures';

const TIMED_ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:cal-timed-match',
  'SUMMARY:Bred - Firestorm x Ember Cross',
  'DTSTART:20261222T143000Z',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

const FLOATING_ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:cal-floating-match',
  'SUMMARY:Bred - Firestorm x Ember Cross',
  'DTSTART:20261222T143000',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

function localDayFor(instantIso: string): string {
  const local = new Date(instantIso);
  return `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, '0')}-${String(
    local.getDate()
  ).padStart(2, '0')}`;
}

function reviewAndPlan(ics: string) {
  const profile = makeSpeciesProfile('Rabbit');
  const sire = makeAnimal('a-sire', { name: 'Firestorm', species: 'Rabbit', sex: 'Male' });
  const dam = makeAnimal('a-dam', { name: 'Ember Cross', species: 'Rabbit', sex: 'Female' });
  const events = parseIcsEvents(ics).map((event, index) => ({
    eventId: event.uid || `event-${index}`,
    summary: event.summary,
    dateIso: event.startIso,
    allDay: event.allDay,
  }));
  const rows = matchCalendarEvents({
    events,
    speciesProfiles: [profile],
    animals: [sire, dam],
    settings: {
      speciesCodes: { Rabbit: 'RAB' },
      identifierField: 'name',
      pairOrder: 'either',
      titlesHaveNoSpeciesCode: true,
      defaultSpeciesName: 'Rabbit',
    },
  });
  const plan = resolveCalendarImportPlan({
    rows,
    animals: [sire, dam],
    speciesProfiles: [profile],
  });
  return { profile, sire, dam, rows, plan };
}

describe('MESSY-4 timed UTC calendar entry', () => {
  it('saves the keeper local calendar day as the bred date and schedules the six chores', () => {
    const { profile, sire, dam, rows, plan } = reviewAndPlan(TIMED_ICS);
    const expectedDay = localDayFor('2026-12-22T14:30:00Z');

    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('matched');
    expect(rows[0].dateIso).toBe(expectedDay);

    expect(plan.pairings).toHaveLength(1);
    const pairing = plan.pairings[0];
    expect(pairing.bredDateIso).toBe(expectedDay);
    expect(pairing.bredDateIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    const breeding: BreedingRecord = {
      id: 'b1',
      species: 'Rabbit',
      sireId: sire.id,
      damId: dam.id,
      sireName: sire.name,
      damName: dam.name,
      bredDateIso: pairing.bredDateIso,
      expectedDueDateIso: addDaysIso(pairing.bredDateIso, profile.gestationDays),
      actualBirthDateIso: '',
      projectedCoiPercent: 0,
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: false,
      status: pairing.status,
      notes: '',
      createdAt: '',
      updatedAt: '',
    };
    expect(breeding.expectedDueDateIso).toBe(addDaysIso(expectedDay, 31));
    const tasks = planCalendarImportTasks({
      breeding,
      speciesProfile: profile,
      existingTasks: [],
    });
    expect(tasks.create).toHaveLength(6);
  });

  it('keeps the written day of a floating local date-time', () => {
    const { rows, plan } = reviewAndPlan(FLOATING_ICS);
    expect(rows[0].dateIso).toBe('2026-12-22');
    expect(plan.pairings[0].bredDateIso).toBe('2026-12-22');
  });
});
