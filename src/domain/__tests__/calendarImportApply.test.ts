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
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseIcsEvents } from '@features/ics-calendar/icsReader';
import { addDaysIso, type BreedingRecord, type SpeciesProfile } from '../models';
import { planCalendarImportTasks } from '../calendarImportTasks';
import {
  matchCalendarEvents,
  type CalendarImportRow,
} from '../calendarImportMatching';
import {
  defaultCalendarImportChoice,
  findExistingBreeding,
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

describe('K3: a saved breeding is a likely match for a repeat calendar row', () => {
  it('matches the same species, sire, dam and bred date, by name when ids are absent', () => {
    const pairing = review().plan.pairings[0];
    expect(pairing).toBeTruthy();
    const breeding: BreedingRecord = {
      id: 'b-1',
      species: pairing!.speciesName,
      sireId: '',
      damId: '',
      sireName: pairing!.sire.name,
      damName: pairing!.dam.name,
      bredDateIso: pairing!.bredDateIso,
      expectedDueDateIso: '2027-01-03',
      actualBirthDateIso: '',
      projectedCoiPercent: 0,
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: false,
      status: 'Bred',
      notes: '',
      createdAt: '',
      updatedAt: '',
    };
    expect(findExistingBreeding([breeding], pairing!)?.id).toBe('b-1');
    expect(
      findExistingBreeding([{ ...breeding, bredDateIso: '2026-12-04' }], pairing!)
    ).toBeUndefined();
  });
});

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
    expect(plan.skipped[0].reason).toContain('has no species');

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

  it('MESSY-4 uses a timed UTC entry calendar day for bred date, due date and chores', () => {
    const icsText = fs.readFileSync(
      path.join(process.cwd(), 'docs/fixtures/import-samples/messy-2026-12-16/calendar-defects.ics'),
      'utf8'
    );
    const profiles = [makeSpeciesProfile('Rabbit')];
    const messyAnimals = [
      makeAnimal('m-buck', { name: 'Copper Creek Firestorm', species: 'Rabbit', sex: 'Male' }),
      makeAnimal('m-doe', { name: 'Ember Cross', species: 'Rabbit', sex: 'Female' }),
      makeAnimal('m-tansy', { name: 'Copper Creek Rabbitry Tansy', species: 'Rabbit', sex: 'Female' }),
    ];
    const dateWindow = { fromIso: '2026-08-16', toIso: '2027-03-16' };
    const rows = matchCalendarEvents({
      events: parseIcsEvents(icsText).map((event, index) => ({
        eventId: event.uid || `event-${index}`,
        summary: event.summary,
        dateIso: event.startIso,
        allDay: event.allDay,
      })),
      speciesProfiles: profiles,
      animals: messyAnimals,
      settings,
      dateWindow,
    });
    const timedRow = rows.find((row) => row.eventId === 'cal-timed-match');
    expect(timedRow?.dateIso).toBe('2026-12-22');

    const plan = resolveCalendarImportPlan({
      rows,
      animals: messyAnimals,
      speciesProfiles: profiles,
      dateWindow,
    });
    const pairing = plan.pairings.find((entry) => entry.eventId === 'cal-timed-match');
    expect(pairing).toMatchObject({
      entryDateIso: '2026-12-22',
      bredDateIso: '2026-12-22',
    });

    const profile = profiles[0];
    const expectedDueDateIso = addDaysIso(pairing!.bredDateIso, profile.gestationDays);
    expect(expectedDueDateIso).toBe('2027-01-22');
    const breeding: BreedingRecord = {
      id: '',
      species: pairing!.speciesName,
      sireId: pairing!.sire.animalId,
      damId: pairing!.dam.animalId,
      sireName: pairing!.sire.name,
      damName: pairing!.dam.name,
      bredDateIso: pairing!.bredDateIso,
      expectedDueDateIso,
      actualBirthDateIso: '',
      projectedCoiPercent: 0,
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: false,
      status: pairing!.status,
      notes: '',
      createdAt: '',
      updatedAt: '',
    };
    const taskPlan = planCalendarImportTasks({ breeding, speciesProfile: profile, existingTasks: [] });
    expect(taskPlan.create).toHaveLength(6);
    expect(taskPlan.create      .map((task) => task.dueDateIso)
    ).toContain('2027-01-22');
    expect(taskPlan.create.every((task) => /^\d{4}-\d{2}-\d{2}$/.test(task.dueDateIso))).toBe(true);
  });
});

describe('CAL-BRED-DUE-1 — missing animals, old-style titles, order and duplicates', () => {
  const noCodeSettings = {
    ...settings,
    titlesHaveNoSpeciesCode: true,
    defaultSpeciesName: 'Rabbit',
  };
  const profiles = [makeSpeciesProfile('Rabbit')];
  const event = (uid: string, summary: string, date: string) => [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `SUMMARY:${summary}`,
    `DTSTART;VALUE=DATE:${date.replace(/-/g, '')}`,
    'END:VEVENT',
  ];
  const wrap = (lines: string[]) => ['BEGIN:VCALENDAR', 'VERSION:2.0', ...lines, 'END:VCALENDAR'].join('\r\n');

  function planFrom(ics: string, herd = animals) {
    const rows = matchCalendarEvents({
      events: parseIcsEvents(ics).map((entry, index) => ({
        eventId: entry.uid || `event-${index}`,
        summary: entry.summary,
        dateIso: entry.startIso,
        allDay: entry.allDay,
      })),
      speciesProfiles: profiles,
      animals: herd,
      settings: noCodeSettings,
    });
    return { rows, plan: resolveCalendarImportPlan({ rows, animals: herd, speciesProfiles: profiles }) };
  }

  it('creates Kim’s missing animals in dam-first order and joins a Bred/Due pair once', () => {
    const ics = wrap([
      ...event('e-bred', 'Bred - B271 x B478', '2026-09-02'),
      ...event('e-due', 'Due - B271 x B478', '2026-10-03'),
      ...event('e-old-bred', 'Paprika - Bred (T817)', '2026-11-19'),
      ...event('e-old-due', 'T033 - Due (Jake)', '2026-12-31'),
    ]);
    const { rows, plan } = planFrom(ics, []);
    expect(rows.map((row) => row.status)).toEqual([
      'animal-unmatched',
      'animal-unmatched',
      'animal-unmatched',
      'animal-unmatched',
    ]);
    expect(rows.map(defaultCalendarImportChoice)).toEqual(['create', 'create', 'create', 'create']);
    expect(plan.pairings.map((pairing) => pairing.eventId)).toEqual([
      'e-bred',
      'e-old-bred',
      'e-old-due',
    ]);
    const bred = plan.pairings[0];
    expect(bred).toMatchObject({
      speciesName: 'Rabbit',
      bredDateIso: '2026-09-02',
      dateKind: 'bred',
      status: 'Bred',
    });
    expect(bred.sire).toEqual({ animalId: '', name: 'B478', create: true });
    expect(bred.dam).toEqual({ animalId: '', name: 'B271', create: true });
    expect(plan.skipped.find((row) => row.eventId === 'e-due')?.reason).toContain(
      'Same pairing and bred date'
    );
    const oldBred = plan.pairings[1];
    expect(oldBred.sire).toEqual({ animalId: '', name: 'T817', create: true });
    expect(oldBred.dam).toEqual({ animalId: '', name: 'Paprika', create: true });
    const oldDue = plan.pairings[2];
    expect(oldDue).toMatchObject({
      dateKind: 'due',
      bredDateIso: '2026-11-30',
      status: 'Bred',
    });
    expect(oldDue.sire).toEqual({ animalId: '', name: 'Jake', create: true });
    expect(oldDue.dam).toEqual({ animalId: '', name: 'T033', create: true });
  });

  it('skips a ? placeholder instead of creating an animal named ?', () => {
    const ics = wrap([...event('e-q', 'Bred - ? Doe x B478', '2026-10-28')]);
    const { plan } = planFrom(ics, []);
    expect(plan.pairings).toHaveLength(0);
    expect(plan.skipped[0].reason).toContain('unknown parent');
  });

  it('works a Due entry back with the dam-first breed profile, the same profile the save uses', () => {
    const baseProfile: SpeciesProfile = {
      ...makeSpeciesProfile('Rabbit'),
      gestationDays: 31,
      breedOverrides: [{ breed: 'Holland Lop', gestationDays: 28 }],
    };
    const herd = [
      makeAnimal('d-lop', {
        name: 'Copper Creek Buck',
        species: 'Rabbit',
        sex: 'Male',
        breed: 'New Zealand',
      }),
      makeAnimal('d-dam', { name: 'Daisy', species: 'Rabbit', sex: 'Female', breed: 'Holland Lop' }),
    ];
    const rows: CalendarImportRow[] = [
      {
        eventId: 'e-due-breed',
        summary: 'Due - Copper Creek Buck x Daisy',
        dateIso: '2027-01-03',
        dateKind: 'due',
        allDay: true,
        speciesCode: 'RAB',
        speciesName: 'Rabbit',
        sireQuery: 'Copper Creek Buck',
        damQuery: 'Daisy',
        sireId: 'd-lop',
        damId: 'd-dam',
        sireSuggestionId: 'd-lop',
        damSuggestionId: 'd-dam',
        sexResolvedOrder: true,
        status: 'matched',
        note: '',
      },
    ];
    const plan = resolveCalendarImportPlan({ rows, animals: herd, speciesProfiles: [baseProfile] });
    expect(plan.pairings).toHaveLength(1);
    expect(plan.pairings[0]).toMatchObject({
      entryDateIso: '2027-01-03',
      dateKind: 'due',
      bredDateIso: '2026-12-06',
    });
  });
});
