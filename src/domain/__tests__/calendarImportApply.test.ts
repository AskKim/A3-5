// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The whole calendar import, from an .ics file to the pairings it will save. Three
 * entries: one pair already in the herd, one where neither animal exists, one under an unknown species
 * code. The first two become pairings; the third is reported, never lost.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * End-to-end guards for `resolveCalendarImportPlan`, starting from real .ics text through the real
 * reader and the real matcher. Also covers the three answers, the skip list, the duplicate guard and
 * the status a title implies.
 */
import { describe, expect, it } from 'vitest';
import { parseIcsEvents } from '@features/ics-calendar/icsReader';
import {
  calendarTitleBreedingStatus,
  matchCalendarEvents,
  type CalendarImportRow,
} from '../calendarImportMatching';
import {
  defaultCalendarImportChoice,
  resolveCalendarImportPlan,
  type CalendarImportRowAnswer,
} from '../calendarImportApply';
import { makeAnimal, makeSpeciesProfile } from './testFixtures';

const ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:e-herd',
  'SUMMARY:RAB - bred Copper Creek Buck x Daisy',
  'DTSTART;VALUE=DATE:20261203',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:e-new',
  'SUMMARY:RAB - bred Maple x Clover',
  'DTSTART;VALUE=DATE:20261210',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:e-code',
  'SUMMARY:ZZZ - bred Maple x Clover',
  'DTSTART;VALUE=DATE:20261216',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

const buck = makeAnimal('a-buck', {
  name: 'Copper Creek Buck',
  species: 'Rabbit',
  sex: 'Male',
});
const doe = makeAnimal('a-doe', { name: 'Daisy', species: 'Rabbit', sex: 'Female' });
const animals = [buck, doe];

const settings = {
  speciesCodes: { Rabbit: 'RAB' },
  identifierField: 'name' as const,
  pairOrder: 'either' as const,
};

/** The review exactly as the dialog runs it: .ics text in, matched rows out. */
function review(answers?: Record<string, CalendarImportRowAnswer>) {
  const rows: CalendarImportRow[] = matchCalendarEvents({
    events: parseIcsEvents(ICS).map((event, index) => ({
      eventId: event.uid || `event-${index}`,
      summary: event.summary,
      dateIso: event.startIso,
      allDay: event.allDay,
    })),
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals,
    settings,
  });
  return { rows, plan: resolveCalendarImportPlan({ rows, answers, animals }) };
}

describe('calendar import from .ics text to saved pairings', () => {
  it('turns the stranded pair into a pairing and reports the unknown code', () => {
    const { rows, plan } = review();

    expect(rows.map((row) => row.status)).toEqual([
      'matched',
      'animal-unmatched',
      'species-unknown',
    ]);

    expect(plan.pairings).toHaveLength(2);
    expect(plan.skipped).toHaveLength(1);
    expect(plan.skipped[0].summary).toContain('ZZZ');
    expect(plan.skipped[0].reason).toContain('not assigned to a species');

    const [herd, created] = plan.pairings;
    expect(herd).toMatchObject({
      eventId: 'e-herd',
      speciesName: 'Rabbit',
      bredDateIso: '2026-12-03',
      status: 'Bred',
    });
    expect(herd.sire).toEqual({ animalId: 'a-buck', name: 'Copper Creek Buck', create: false });
    expect(herd.dam).toEqual({ animalId: 'a-doe', name: 'Daisy', create: false });

    // Neither animal exists, so the title's own names are what the save creates.
    expect(created).toMatchObject({
      eventId: 'e-new',
      speciesName: 'Rabbit',
      bredDateIso: '2026-12-10',
      status: 'Bred',
    });
    expect(created.sire).toEqual({ animalId: '', name: 'Maple', create: true });
    expect(created.dam).toEqual({ animalId: '', name: 'Clover', create: true });
  });

  it('starts a matched row on the herd, a stranded row on create, and an unknown code on skip', () => {
    const { rows } = review();
    expect(rows.map(defaultCalendarImportChoice)).toEqual(['herd', 'create', 'skip']);
  });

  it('reports a row the keeper skips, with the row kept whole', () => {
    const { plan } = review({ 'e-new': { choice: 'skip' } });
    expect(plan.pairings.map((pairing) => pairing.eventId)).toEqual(['e-herd']);
    expect(plan.skipped).toHaveLength(2);
    const skippedNew = plan.skipped.find((row) => row.eventId === 'e-new');
    expect(skippedNew?.reason).toBe('Skipped by you.');
    expect(skippedNew?.summary).toContain('Maple');
  });

  it('refuses a herd answer without both animals instead of writing half a pairing', () => {
    const { plan } = review({ 'e-new': { choice: 'herd' } });
    expect(plan.pairings.map((pairing) => pairing.eventId)).toEqual(['e-herd']);
    const skippedNew = plan.skipped.find((row) => row.eventId === 'e-new');
    expect(skippedNew?.reason).toContain('Choose both animals');
  });

  it('keeps the side that already matched and creates only the missing one', () => {
    const rows = matchCalendarEvents({
      events: [
        { eventId: 'e1', summary: 'RAB - bred Copper Creek Buck x Clover', dateIso: '2026-12-10' },
      ],
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals,
      settings,
    });
    expect(rows[0].status).toBe('animal-unmatched');
    const plan = resolveCalendarImportPlan({
      rows,
      animals,
      answers: { e1: { choice: 'create' } },
    });
    expect(plan.pairings[0].sire).toEqual({
      animalId: 'a-buck',
      name: 'Copper Creek Buck',
      create: false,
    });
    expect(plan.pairings[0].dam).toEqual({ animalId: '', name: 'Clover', create: true });
  });

  it('refuses a title that names the same animal on both sides', () => {
    const rows = matchCalendarEvents({
      events: [{ eventId: 'e1', summary: 'RAB - bred Daisy x Daisy', dateIso: '2026-12-10' }],
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals,
      settings,
    });
    const plan = resolveCalendarImportPlan({ rows, animals });
    expect(plan.pairings).toHaveLength(0);
    expect(plan.skipped[0].reason).toContain('same animal as both parents');
  });

  it('places a keeper calendar with no species codes, and works a Due date back', () => {
    const noCodeIcs = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'UID:e-bred',
      'SUMMARY:Bred - Copper Creek Buck x Daisy',
      'DTSTART;VALUE=DATE:20261203',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:e-due',
      'SUMMARY:Due - Maple x Clover',
      'DTSTART;VALUE=DATE:20270103',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const profiles = [makeSpeciesProfile('Rabbit')];
    const rows = matchCalendarEvents({
      events: parseIcsEvents(noCodeIcs).map((event, index) => ({
        eventId: event.uid || `event-${index}`,
        summary: event.summary,
        dateIso: event.startIso,
        allDay: event.allDay,
      })),
      speciesProfiles: profiles,
      animals,
      settings: {
        ...settings,
        titlesHaveNoSpeciesCode: true,
        defaultSpeciesName: 'Rabbit',
      },
    });
    expect(rows.map((row) => row.status)).toEqual(['matched', 'animal-unmatched']);

    const plan = resolveCalendarImportPlan({ rows, animals, speciesProfiles: profiles });
    expect(plan.pairings).toHaveLength(2);
    expect(plan.pairings[0]).toMatchObject({
      bredDateIso: '2026-12-03',
      dateKind: 'bred',
      status: 'Bred',
    });
    // 2027-01-03 is the due date; 31 days of Rabbit gestation puts the bred date at 2026-12-03.
    expect(plan.pairings[1]).toMatchObject({
      entryDateIso: '2027-01-03',
      dateKind: 'due',
      bredDateIso: '2026-12-03',
      status: 'Bred',
    });
  });

  it('leaves out a row outside the selected date window in the apply layer too', () => {
    const rows = matchCalendarEvents({
      events: parseIcsEvents(ICS).map((event, index) => ({
        eventId: event.uid || `event-${index}`,
        summary: event.summary,
        dateIso: event.startIso,
        allDay: event.allDay,
      })),
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals,
      settings,
    });
    const plan = resolveCalendarImportPlan({
      rows,
      animals,
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      dateWindow: { fromIso: '2026-12-05', toIso: '2026-12-12' },
    });
    expect(plan.pairings.map((pairing) => pairing.eventId)).toEqual(['e-new']);
    expect(plan.skipped.find((row) => row.eventId === 'e-herd')?.reason).toContain('date window');
  });

  it('reads the status from the title, not from the write site', () => {
    expect(calendarTitleBreedingStatus('RAB - bred Buck x Dam')).toBe('Bred');
    expect(calendarTitleBreedingStatus('RAB - bread Buck x Dam')).toBe('Bred');
    expect(calendarTitleBreedingStatus('RAB - mated Buck x Dam')).toBe('Bred');
    expect(calendarTitleBreedingStatus('RAB: Buck cross Dam')).toBe('Planned');
  });
});
