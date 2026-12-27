/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Regression: the calendar exporters checked only the shape of a due date (`YYYY-MM-DD`), so a task
 * carrying an impossible date exported `DTSTART:20261301T080000` / `DTSTART:20260230T080000` — an
 * iCalendar value no client can parse, which silently drops the chore instead of reporting it.
 */

import { describe, expect, it } from 'vitest';
import {
  buildExternalCalendarWebUrls,
  buildGoogleCalendarEventPayload,
  buildIcsCalendarForTasks,
  buildMultiSpeciesAgenda,
} from '../calendarExport';
import type { BreedingRecord, SpeciesProfile, WorkspaceTask } from '../models';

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

describe('calendar exporters: an impossible due date is not an event', () => {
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
});

const rabbitSpecies: SpeciesProfile = {
  id: 'sp-rabbit',
  name: 'Rabbit',
  defaultAnimalPrefix: 'Copper Creek',
  gestationDays: 31,
  rebreedDaysAfterBirth: 28,
  weanDaysAfterBirth: 42,
  birthEventLabel: 'Kindling',
  maleLabel: 'Buck',
  femaleLabel: 'Doe',
  offspringLabel: 'Kit',
  exampleBreeds: ['New Zealand'],
  milestones: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function breeding(expectedDueDateIso: string, id = 'b1'): BreedingRecord {
  return {
    id,
    species: 'Rabbit',
    sireId: '',
    damId: '',
    sireName: 'Sire',
    damName: 'Dam',
    expectedDueDateIso,
    status: 'Bred',
  } as unknown as BreedingRecord;
}

describe('calendar impossible all-day end dates', () => {
  it('skips a task whose next day cannot be represented and names it in a warning', () => {
    const ics = buildIcsCalendarForTasks(
      [task('9999-12-31', { id: 'too-far', title: 'Too far chore' }), task('2026-06-02', { id: 'real', title: 'Real chore' })],
      { reminderTimeLocal: 'VALUE=DATE' },
      'WS'
    );
    expect(ics).not.toBeNull();
    expect(ics!.eventCount).toBe(1);
    expect(ics!.icsContent).toContain('Real chore');
    expect(ics!.icsContent).not.toContain('Too far chore');
    expect(ics!.icsContent).not.toContain('99991231');
    expect(ics!.icsContent).not.toContain('DTEND;VALUE=DATE:\r\n');
    expect(ics!.warnings.join(' ')).toContain('Too far chore');
    expect(ics!.warnings.join(' ')).toContain('9999-12-31');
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
});

describe('multi-species agenda rejects impossible dates like the ICS builder', () => {
  it('drops a task due 2026-02-29 and keeps a real date', () => {
    const summary = buildMultiSpeciesAgenda({
      tasks: [task('2026-02-29', { id: 'bad', title: 'Bad chore' }), task('2026-02-28', { id: 'good', title: 'Good chore' })],
      animals: [],
      breedings: [],
      speciesProfiles: [rabbitSpecies],
      todayIso: '2026-02-01',
      horizonDays: 31,
    });
    expect(summary.items.map((item) => item.title)).toEqual(['Good chore']);
    expect(summary.exportableTasks.map((t) => t.id)).toEqual(['good']);
  });

  it('drops a breeding due 2026-02-29 and keeps a real date', () => {
    const summary = buildMultiSpeciesAgenda({
      tasks: [],
      animals: [],
      breedings: [breeding('2026-02-29', 'bad-b'), breeding('2026-03-01', 'good-b')],
      speciesProfiles: [rabbitSpecies],
      todayIso: '2026-02-01',
      horizonDays: 31,
    });
    expect(summary.items.map((item) => item.breeding?.id)).toEqual(['good-b']);
  });
});

function frontEventCount(content: string): number {
  return (content.match(/BEGIN:VEVENT/g) || []).length;
}
