/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grouped breeding and report helpers: birth calendar report ordering, impossible due dates in
 * calendar exports, show class age brackets and the species report catalog.
 */

import { describe, expect, it } from 'vitest';
import type { WorkspaceTask } from '../models';
import { generateSpeciesReport } from '../reportGenerators';
import {
  buildExternalCalendarWebUrls,
  buildGoogleCalendarEventPayload,
  buildIcsCalendarForTasks,
  buildMultiSpeciesAgenda,
} from '@askkim/pedigree-calendar/calendarExport';
import { suggestShowClassLabel } from '@askkim/pedigree-shows/showDocuments';
import { calendarMonthsBetweenIso } from '@askkim/wool/woolFiber';
import { buildReportCatalogForSpecies } from '@askkim/pedigree-reports/reportCatalog';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';
import { makeBreeding } from '../../storage/__tests__/support/collectionFixtures';

const MARCH = { dateFromIso: '2026-02-01', dateToIso: '2026-04-30' };

/** Two females with different marks, and the first female bred a second time in the same window. */
function herd() {
  return makeEmptySnapshot({
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals: [
      makeAnimal('dam-a', { name: 'Alpha', tattoo: 'A1', sex: 'Female' }),
      makeAnimal('dam-b', { name: 'Beta', tattoo: 'B2', sex: 'Female' }),
      makeAnimal('sire-a', { name: 'Buckshot', tattoo: 'S9', sex: 'Male' }),
    ],
    breedings: [
      {
        ...makeBreeding('b-first'),
        damId: 'dam-a',
        sireId: 'sire-a',
        expectedDueDateIso: '2026-03-04',
      },
      {
        ...makeBreeding('b-other-dam'),
        damId: 'dam-b',
        sireId: 'sire-a',
        expectedDueDateIso: '2026-02-20',
      },
      {
        ...makeBreeding('b-same-dam-again'),
        damId: 'dam-a',
        sireId: 'sire-a',
        expectedDueDateIso: '2026-03-01',
      },
    ],
  });
}

describe('birth calendar by mark — the order of the list', () => {
  it('groups by the female mark and then by the earlier due date', () => {
    const report = generateSpeciesReport(herd(), 'Rabbit', 'birth-calendar-marks', { ...MARCH });

    // A1 twice (the earlier due date first), then B2.
    expect(report.rows.map((row) => row.id)).toEqual([
      'b-same-dam-again',
      'b-first',
      'b-other-dam',
    ]);
    expect(report.rows.map((row) => row.cells.damIdTag)).toEqual(['A1', 'A1', 'B2']);
    expect(report.rows[0].cells.damName).toBe('Alpha');
    expect(report.rows[0].cells.sireName).toContain('Buckshot');
  });
});

describe('birth calendar by ultrasound — the order of the scans', () => {
  it('puts the earlier projected due date first', () => {
    const snapshot = herd();
    snapshot.breedings = snapshot.breedings.map((breeding) =>
      breeding.id === 'b-same-dam-again'
        ? { ...breeding, ultrasoundProjectedDueIso: '2026-02-25', ultrasoundResult: 'Positive' }
        : { ...breeding, ultrasoundProjectedDueIso: '2026-02-18', ultrasoundResult: 'Positive' }
    );

    const report = generateSpeciesReport(snapshot, 'Rabbit', 'birth-calendar-ultrasounds', {
      ...MARCH,
    });

    expect(report.rows.map((row) => row.id)).toEqual(['b-first', 'b-other-dam', 'b-same-dam-again']);
    expect(report.rows[0].cells.scanResult).toBe('Positive');
  });
});

describe('calendar exporters: an impossible due date is not an event', () => {
  const NOW = '2026-06-01T12:00:00.000Z';

  function task(dueDateIso: string, overrides: Partial<WorkspaceTask> = {}): WorkspaceTask {
    return {
      id: 'task-1',
      species: 'Rabbit',
      title: 'Nestbox check',
      category: 'Care',
      priority: 'Normal',
      dueDateIso,
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: '',
      completed: false,
      createdAt: NOW,
      updatedAt: NOW,
      ...overrides,
    } as WorkspaceTask;
  }

  function frontEventCount(content: string): number {
    return (content.match(/BEGIN:VEVENT/g) || []).length;
  }

  it('refuses a month 13 date instead of emitting DTSTART:20261301', () => {
    expect(buildIcsCalendarForTasks([task('2026-13-01')], undefined, 'WS')).toBeNull();
  });

  it('refuses February 30 instead of emitting DTSTART:20260230', () => {
    expect(buildIcsCalendarForTasks([task('2026-02-30')], undefined, 'WS')).toBeNull();
  });

  it('keeps the events around an impossible one', () => {
    const ics = buildIcsCalendarForTasks(
      [task('2026-13-01'), task('2026-06-02', { id: 'task-2', title: 'Real chore' })],
      undefined,
      'WS'
    );
    expect(ics).not.toBeNull();
    const content = ics!.icsContent;
    expect(content).toContain('DTSTART:20260602');
    expect(content).not.toContain('20261301');
    expect(frontEventCount(content)).toBe(1);
  });

  it('keeps the same guard on the online calendar paths', () => {
    expect(buildGoogleCalendarEventPayload(task('2026-13-01'))).toBeNull();
    expect(buildExternalCalendarWebUrls(task('2026-02-30'))).toBeNull();
  });

  it('still exports a real leap day and its neighbours', () => {
    for (const iso of ['2024-02-29', '2028-02-29', '2026-02-28', '2026-12-31', '2026-01-01']) {
      const ics = buildIcsCalendarForTasks([task(iso)], undefined, 'WS');
      expect(ics, iso).not.toBeNull();
      expect(ics!.icsContent).toContain(`DTSTART:${iso.replace(/-/g, '')}`);
    }
  });

  it('still rejects a date that is not zero-padded', () => {
    expect(buildIcsCalendarForTasks([task('2026-1-5')], undefined, 'WS')).toBeNull();
  });

  it('skips a task whose next day cannot be represented and names it in a warning', () => {
    const ics = buildIcsCalendarForTasks(
      [
        task('9999-12-31', { id: 'too-far', title: 'Too far chore' }),
        task('2026-06-02', { id: 'real', title: 'Real chore' }),
      ],
      { reminderTimeLocal: 'VALUE=DATE' },
      'WS'
    );
    expect(ics).not.toBeNull();
    expect(ics!.eventCount).toBe(1);
    expect(ics!.icsContent).toContain('Real chore');
    expect(ics!.icsContent).not.toContain('Too far chore');
    expect(ics!.icsContent).not.toContain('99991231');
    expect(ics!.icsContent).not.toContain('DTEND;VALUE=DATE:\r\n');
    expect(ics!.warnings.join(' ')).toContain('Skipped "Too far chore"');
  });

  it('returns only the warning when every all-day task is skipped, and refuses online paths', () => {
    const only = task('9999-12-31', { id: 'only-far', title: 'Only too far' });
    const ics = buildIcsCalendarForTasks([only], { reminderTimeLocal: 'VALUE=DATE' }, 'WS');
    expect(ics).not.toBeNull();
    expect(ics!.eventCount).toBe(0);
    expect(ics!.icsContent).not.toContain('DTSTART;VALUE=DATE');
    expect(ics!.warnings.join(' ')).toContain('Only too far');
    expect(buildGoogleCalendarEventPayload(only, { reminderTimeLocal: 'VALUE=DATE' })).toBeNull();
    expect(buildExternalCalendarWebUrls(only, { reminderTimeLocal: 'VALUE=DATE' })).toBeNull();
  });

  it('drops a task due 2026-02-29 from the agenda and keeps a real date', () => {
    const summary = buildMultiSpeciesAgenda({
      tasks: [
        task('2026-02-29', { id: 'bad', title: 'Bad chore' }),
        task('2026-02-28', { id: 'good', title: 'Good chore' }),
      ],
      animals: [],
      breedings: [],
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      todayIso: '2026-02-01',
      horizonDays: 31,
    });
    expect(summary.items.map((item) => item.title)).toEqual(['Good chore']);
    expect(summary.exportableTasks.map((t) => t.id)).toEqual(['good']);
  });

  it('drops a breeding due 2026-02-29 from the agenda and keeps a real date', () => {
    const bad = { ...makeBreeding('bad-b'), expectedDueDateIso: '2026-02-29' };
    const good = { ...makeBreeding('good-b'), expectedDueDateIso: '2026-03-01' };
    const summary = buildMultiSpeciesAgenda({
      tasks: [],
      animals: [],
      breedings: [bad, good],
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      todayIso: '2026-02-01',
      horizonDays: 31,
    });
    expect(summary.items.map((item) => item.breeding?.id)).toEqual(['good-b']);
  });
});

describe('show class age brackets — calendar months, not average months', () => {
  const bracketOn = (birthDateIso: string, showDateIso: string) =>
    suggestShowClassLabel(makeAnimal('a1', { birthDateIso }), showDateIso);

  it('counts whole calendar months and clamps at month ends', () => {
    expect(calendarMonthsBetweenIso('2025-02-10', '2025-08-10')).toBe(6);
    expect(calendarMonthsBetweenIso('2025-02-10', '2025-08-09')).toBe(5);
    expect(calendarMonthsBetweenIso('2025-01-31', '2025-02-28')).toBe(1);
    expect(calendarMonthsBetweenIso('2025-01-31', '2025-03-01')).toBe(1);
    expect(calendarMonthsBetweenIso('2025-03-01', '2025-01-01')).toBe(-2);
    expect(calendarMonthsBetweenIso('not-a-date', '2025-01-01')).toBeNull();
  });

  it('promotes on the exact three, six and eight month anniversaries for a six-class breed', () => {
    expect(bracketOn('2025-12-05', '2026-03-05')).toBe('Junior');
    expect(bracketOn('2025-12-05', '2026-03-04')).toBe('Pre-Junior');
    expect(bracketOn('2025-02-10', '2025-08-10')).toBe('Intermediate');
    expect(bracketOn('2025-02-10', '2025-08-09')).toBe('Junior');
    expect(bracketOn('2025-02-10', '2025-10-10')).toBe('Senior');
    expect(bracketOn('2025-02-10', '2025-10-09')).toBe('Intermediate');
  });

  it('skips Intermediate for a four-class breed and promotes to Senior at six months', () => {
    const fourClassOn = (breed: string, birthDateIso: string, showDateIso: string) =>
      suggestShowClassLabel(makeAnimal('a1', { breed, birthDateIso }), showDateIso);

    expect(fourClassOn('Holland Lop', '2025-12-05', '2026-03-05')).toBe('Junior');
    expect(fourClassOn('Holland Lop', '2025-12-05', '2026-03-04')).toBe('Pre-Junior');
    expect(fourClassOn('Holland Lop', '2025-02-10', '2025-08-09')).toBe('Junior');
    expect(fourClassOn('Holland Lop', '2025-02-10', '2025-08-10')).toBe('Senior');
    expect(fourClassOn('Holland Lop', '2025-02-10', '2025-10-09')).toBe('Senior');
    expect(fourClassOn('Mutt - Pet Type', '2025-02-10', '2025-08-10')).toBe('Senior');
    expect(fourClassOn('Mutt - Wool Type', '2025-02-10', '2025-08-10')).toBe('Senior');
    expect(fourClassOn('Some Unlisted Breed', '2025-02-10', '2025-08-10')).toBe('Senior');
  });

  it('keeps six-class rules for six-class breeds and the Meat and Giant mutts', () => {
    const sixClassOn = (breed: string, birthDateIso: string, showDateIso: string) =>
      suggestShowClassLabel(makeAnimal('a1', { breed, birthDateIso }), showDateIso);

    expect(sixClassOn('New Zealand', '2025-02-10', '2025-08-10')).toBe('Intermediate');
    expect(sixClassOn('Flemish Giant', '2025-02-10', '2025-10-10')).toBe('Senior');
    expect(sixClassOn('Mutt - Meat Type', '2025-02-10', '2025-08-10')).toBe('Intermediate');
    expect(sixClassOn('Mutt - Giant Type', '2025-02-10', '2025-08-10')).toBe('Intermediate');
    // A missing breed falls back to six-class, today's behaviour.
    expect(suggestShowClassLabel(makeAnimal('a1', { breed: '', birthDateIso: '2025-02-10' }), '2025-08-10')).toBe('Intermediate');
  });

  it('keeps the older assertions for a mid-month show date', () => {
    expect(bracketOn('2025-01-01', '2026-05-01')).toBe('Senior');
    expect(bracketOn('2026-01-01', '2026-05-01')).toBe('Junior');
  });

  it('reports Open / Verify for a birth date after the show date, and for no birth date', () => {
    expect(bracketOn('2026-06-01', '2026-05-01')).toBe('Open / Verify');
    expect(suggestShowClassLabel(makeAnimal('a2', { birthDateIso: '' }), '2026-05-01')).toBe(
      'Open / Verify'
    );
  });
});

describe('buildReportCatalogForSpecies', () => {
  it('uses universal Male, Female, and Non-Adults wording across species', () => {
    const goatCatalog = buildReportCatalogForSpecies(makeSpeciesProfile('Goat'));
    const titles = goatCatalog.map((e) => e.title);

    expect(titles).toContain('Male Income Report');
    expect(titles).toContain('Female Income Report');
    expect(titles).toContain('Male Report');
    expect(titles).toContain('Female Report');
    expect(titles).toContain('Non-Adults (Male & Female) Report');
    expect(titles).toContain('Body Condition & Parasite Score Report');

    // No hardcoded Buck / Doe / Kid / Herd / FAMACHA titles
    for (const title of titles) {
      expect(title).not.toMatch(/\b(Buck|Doe|Kid|Herd|FAMACHA)\b/);
    }
    expect(goatCatalog.every((e) => e.scopeLabel === 'Goat Only')).toBe(true);
  });

  it('adapts birth event and identifier terminology strictly to each added species', () => {
    const dogCatalog = buildReportCatalogForSpecies(makeSpeciesProfile('Dog'));
    const dogMarksCal = dogCatalog.find((e) => e.id === 'birth-calendar-marks');
    const dogMissingId = dogCatalog.find((e) => e.id === 'unmarked-report');

    expect(dogMarksCal?.title).toBe('Whelping Calendar (By ID)');
    expect(dogMarksCal?.description).toContain('id');
    expect(dogMissingId?.description).toContain('id');
    expect(dogCatalog.every((e) => e.scopeLabel === 'Dog Only')).toBe(true);

    // Ensure Dog catalog contains zero goat/rabbit terminology
    for (const entry of dogCatalog) {
      expect(`${entry.title} ${entry.description}`).not.toMatch(/\b(kidding|kindling|buck|doe)\b/i);
    }
  });

  it('supports custom user-defined species profiles without leaking other species labels', () => {
    const customProfile = {
      ...makeSpeciesProfile('Rabbit'),
      id: 'species-custom-quail',
      name: 'Quail',
      birthEventLabel: 'Hatching',
      maleLabel: 'Rooster',
      femaleLabel: 'Hen',
      offspringLabel: 'Chick',
    };
    const quailCatalog = buildReportCatalogForSpecies(customProfile);
    expect(quailCatalog).toHaveLength(28);
    expect(quailCatalog.map((r) => r.id)).toContain('economics-report');
    expect(quailCatalog.map((r) => r.id)).toContain('meat-pelt-yield-report');
    expect(quailCatalog.map((r) => r.id)).toContain('youth-project-report');
    expect(quailCatalog.map((r) => r.id)).toContain('crm-waitlist-report');
    expect(quailCatalog.map((r) => r.id)).toContain('crm-reservations-deposits-report');
    expect(quailCatalog[0].title).toBe('Hatching Calendar (By ID)');
    expect(quailCatalog.every((e) => e.scopeLabel === 'Quail Only')).toBe(true);
  });
});
