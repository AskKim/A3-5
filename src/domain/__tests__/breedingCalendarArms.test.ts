import { describe, expect, it } from 'vitest';
import {
  buildBreedingCalendarMonth,
  computeMoonPhaseForDateIso,
  describeWmoWeatherCode,
  getHolidaysForDateIso,
  normalizeWeatherForecastBundle,
  shiftMonthKey,
} from '../breedingCalendar';
import type { BreedingRecord, ShowEvent, WorkspaceTask } from '../models';
import { makeSpeciesProfile } from './testFixtures';

function makeBreeding(overrides: Partial<BreedingRecord> & { id: string }): BreedingRecord {
  return {
    species: 'Rabbit',
    sireId: 's1',
    sireName: 'Ash',
    damId: 'd1',
    damName: 'Willow',
    bredDateIso: '2026-11-01',
    expectedDueDateIso: '2026-12-02',
    actualBirthDateIso: '',
    status: 'Bred',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    notes: '',
    createdAt: '2026-11-01T12:00:00Z',
    updatedAt: '2026-11-01T12:00:00Z',
    ...overrides,
  };
}

function makeTask(overrides: Partial<WorkspaceTask> & { id: string }): WorkspaceTask {
  return {
    species: 'Rabbit',
    title: 'Task',
    category: 'Care',
    priority: 'Normal',
    dueDateIso: '',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: '2026-11-01T12:00:00Z',
    updatedAt: '2026-11-01T12:00:00Z',
    ...overrides,
  };
}

function makeShow(overrides: Partial<ShowEvent> & { id: string }): ShowEvent {
  return {
    species: 'Rabbit',
    name: 'Show',
    eventDateIso: '',
    entryDeadlineIso: '',
    location: '',
    sanctioningBody: '',
    enteredAnimalIds: [],
    notes: '',
    createdAt: '2026-11-01T12:00:00Z',
    updatedAt: '2026-11-01T12:00:00Z',
    ...overrides,
  };
}

describe('breedingCalendar — reachable branch arms', () => {
  it('answers the invalid-date fallbacks for moon phases and holidays', () => {
    const moon = computeMoonPhaseForDateIso('not-a-date');
    expect(moon).toEqual({
      dateIso: 'not-a-date',
      phaseId: 'new_moon',
      label: 'New Moon',
      emoji: '🌑',
      ageDays: 0,
      illuminationPercent: 0,
      isPrimaryQuarterDay: false,
      primaryQuarterId: null,
    });
    expect(computeMoonPhaseForDateIso('2026-02-30').phaseId).toBe('new_moon');
    expect(getHolidaysForDateIso('not-a-date')).toEqual([]);
    expect(getHolidaysForDateIso('2026-02-30')).toEqual([]);
  });

  it('labels every WMO weather group and both non-finite and unknown codes', () => {
    const cases: Array<[number, string, string]> = [
      [0, 'Clear Sky', '☀️'],
      [1, 'Mainly Clear', '🌤️'],
      [2, 'Partly Cloudy', '⛅'],
      [3, 'Overcast', '☁️'],
      [45, 'Fog', '🌫️'],
      [48, 'Fog', '🌫️'],
      [51, 'Drizzle', '🌦️'],
      [57, 'Drizzle', '🌦️'],
      [61, 'Rain', '🌧️'],
      [67, 'Rain', '🌧️'],
      [71, 'Snow', '❄️'],
      [77, 'Snow', '❄️'],
      [80, 'Rain Showers', '🌦️'],
      [82, 'Rain Showers', '🌦️'],
      [85, 'Snow Showers', '🌨️'],
      [86, 'Snow Showers', '🌨️'],
      [95, 'Thunderstorm', '⛈️'],
      [99, 'Thunderstorm', '⛈️'],
      [7, 'Forecast', '🌡️'],
      [Number.NaN, 'Forecast', '🌡️'],
      [Number.POSITIVE_INFINITY, 'Forecast', '🌡️'],
    ];
    for (const [code, label, iconEmoji] of cases) {
      expect(describeWmoWeatherCode(code)).toEqual({ label, iconEmoji });
    }
  });

  it('refuses unusable forecast bundles and fills the omitted day and bundle fields', () => {
    expect(normalizeWeatherForecastBundle(undefined)).toBeNull();
    expect(normalizeWeatherForecastBundle('text')).toBeNull();
    expect(normalizeWeatherForecastBundle([])).toBeNull();
    expect(normalizeWeatherForecastBundle({ latitude: 'north', longitude: 0 })).toBeNull();
    expect(normalizeWeatherForecastBundle({ latitude: 39, longitude: Number.NaN })).toBeNull();
    // A non-array days field becomes an empty list, which is refused.
    expect(normalizeWeatherForecastBundle({ latitude: 39, longitude: -82, days: 'none' })).toBeNull();
    expect(
      normalizeWeatherForecastBundle({
        latitude: 39,
        longitude: -82,
        days: [null, 'text', [], { dateIso: 'bad', tempMaxC: 1, tempMinC: 0 }],
      })
    ).toBeNull();

    const bundle = normalizeWeatherForecastBundle({
      latitude: 39.96123,
      longitude: -82.99887,
      days: [
        {
          dateIso: '2026-12-01',
          tempMaxC: '5.55',
          tempMinC: -1.26,
          precipitationProbabilityMax: null,
          label: '  My Label  ',
          iconEmoji: ' ☀️ ',
        },
        {
          dateIso: '2026-12-02',
          tempMaxC: 10.04,
          tempMinC: 2.05,
          precipitationProbabilityMax: '50.4',
          weatherCode: 61,
          label: '   ',
          iconEmoji: '',
        },
        {
          dateIso: '2026-12-03',
          tempMaxC: 8,
          tempMinC: 1,
          precipitationProbabilityMax: 'n/a',
          weatherCode: 'n/a',
        },
      ],
    });
    expect(bundle).not.toBeNull();
    expect(bundle?.fetchedAtIso).toBe('');
    expect(bundle?.locationLabel).toBe('39.96, -83.00');
    expect(bundle?.latitude).toBe(39.9612);
    expect(bundle?.longitude).toBe(-82.9989);
    expect(bundle?.days[0]).toEqual({
      dateIso: '2026-12-01',
      tempMaxC: 5.5,
      tempMinC: -1.3,
      precipitationProbabilityMax: null,
      weatherCode: 0,
      label: 'My Label',
      iconEmoji: '☀️',
    });
    expect(bundle?.days[1]).toEqual({
      dateIso: '2026-12-02',
      tempMaxC: 10,
      tempMinC: 2,
      precipitationProbabilityMax: 50,
      weatherCode: 61,
      label: 'Rain',
      iconEmoji: '🌧️',
    });
    expect(bundle?.days[2]).toEqual({
      dateIso: '2026-12-03',
      tempMaxC: 8,
      tempMinC: 1,
      precipitationProbabilityMax: null,
      weatherCode: 0,
      label: 'Clear Sky',
      iconEmoji: '☀️',
    });
  });

  it('falls back to today for a blank or malformed month key', () => {
    const todayKey = shiftMonthKey('', 0);
    expect(todayKey).toMatch(/^\d{4}-\d{2}$/);
    expect(shiftMonthKey('', 1)).not.toBe(todayKey);
    expect(shiftMonthKey('not-a-month', 0)).toBe(todayKey);
    expect(shiftMonthKey('2026-13', 0)).toBe('2026-12');
  });

  it('covers weaning, stillborn, fallbacks, show variants and same-day ordering', () => {
    const profile = {
      ...makeSpeciesProfile('Rabbit'),
      birthEventLabel: '',
      weanDaysAfterBirth: 10,
    };

    const breedings: BreedingRecord[] = [
      makeBreeding({
        id: 'br-wean',
        damName: '',
        sireName: '',
        bredDateIso: '',
        expectedDueDateIso: '2026-12-10',
        status: 'Bred',
        actualBirthDateIso: '2026-12-01',
        liveCount: 5,
        stillbornCount: 2,
      }),
      makeBreeding({
        id: 'br-missing-wean-task',
        expectedDueDateIso: '2026-12-05',
        status: 'Born',
        actualBirthDateIso: '2026-12-03',
        liveCount: 4,
        stillbornCount: 0,
      }),
      makeBreeding({
        id: 'br-bad-birth',
        expectedDueDateIso: '',
        status: 'Born',
        actualBirthDateIso: 'not-a-date',
      }),
    ];

    const tasks: WorkspaceTask[] = [
      // A weaning task matching the estimated wean date suppresses the computed wean event.
      makeTask({
        id: 't-wean',
        title: 'Wean kits',
        category: 'Weaning',
        dueDateIso: '2026-12-13',
        linkedBreedingId: 'br-missing-wean-task',
        linkedAnimalName: '',
      }),
      // A weaning task with no due date still feeds the key check's short-circuit arms.
      makeTask({
        id: 't-wean-no-due',
        title: 'Wean later',
        category: 'Weaning',
        dueDateIso: '',
        linkedBreedingId: 'br-missing-wean-task',
      }),
      // Completed task with an animal and no breeding link.
      makeTask({
        id: 't-completed',
        title: 'Done chore',
        category: 'Care',
        priority: 'Low',
        dueDateIso: '2026-12-14',
        completed: true,
        linkedAnimalName: 'Molly',
      }),
      // An invalid due date is dropped at the event gate.
      makeTask({
        id: 't-bad-date',
        title: 'Bad date chore',
        category: 'Care',
        dueDateIso: '2026-13-40',
      }),
    ];

    const shows: ShowEvent[] = [
      makeShow({
        id: 'show-location',
        name: 'Location Show',
        eventDateIso: '2026-12-20',
        location: 'Fairgrounds',
      }),
      makeShow({
        id: 'show-sanction',
        name: 'Sanction Show',
        eventDateIso: '2026-12-20',
        entryDeadlineIso: '2026-12-20',
        sanctioningBody: 'ARBA',
        enteredAnimalIds: ['a1'],
      }),
      makeShow({
        id: 'show-deadline',
        name: 'Deadline Only',
        entryDeadlineIso: '2026-12-18',
      }),
      makeShow({
        id: 'show-bare',
        name: 'Bare Show',
        eventDateIso: '2026-12-20',
      }),
    ];

    const model = buildBreedingCalendarMonth({
      monthKey: '2026-12',
      speciesProfile: profile,
      breedings,
      tasks,
      shows,
      animals: [],
    });
    const cells = model.weeks.flat();

    // The wean event lands on 2026-12-11 from the 12/1 birth, but the 12/13 task suppresses the other.
    expect(model.weanCount).toBe(1);
    const dec11 = cells.find((c) => c.dateIso === '2026-12-11');
    expect(dec11?.events.map((e) => e.kind)).toEqual(['breeding_wean']);
    expect(dec11?.events[0].title).toBe('Wean Target: Dam × Sire');
    expect(dec11?.events[0].subtitle).toBe('10d post-birth');
    expect(cells.find((c) => c.dateIso === '2026-12-13')?.events.map((e) => e.kind)).toEqual(['task']);

    // Stillborn count appears in the birth subtitle and the blank birth label falls back to Birth.
    const dec1 = cells.find((c) => c.dateIso === '2026-12-01');
    const birth = dec1?.events.find((e) => e.kind === 'breeding_birth');
    expect(birth?.title).toBe('Birth: Dam × Sire');
    expect(birth?.subtitle).toBe('5 live, 2 stillborn');
    const dec10 = cells.find((c) => c.dateIso === '2026-12-10');
    expect(dec10?.events[0].title).toBe('Due (Birth): Dam × Sire');
    expect(dec10?.events[0].subtitle).toBe('Gestation 31d');

    // A blank-name task reads as category and priority, with the sage tone.
    const weanTask = cells.find((c) => c.dateIso === '2026-12-13')?.events[0];
    expect(weanTask?.subtitle).toBe('Weaning (Normal)');
    expect(weanTask?.tone).toBe('sage');
    // A completed task with an animal reads as category and animal name, with the neutral tone.
    const doneTask = cells.find((c) => c.dateIso === '2026-12-14')?.events[0];
    expect(doneTask?.subtitle).toBe('Care · Molly');
    expect(doneTask?.tone).toBe('neutral');
    // The invalid task date never draws.
    expect(cells.some((c) => c.events.some((e) => e.id === 'task-t-bad-date'))).toBe(false);

    // Show subtitles take the location, the sanctioning body, or the generic fallbacks.
    const dec20 = cells.find((c) => c.dateIso === '2026-12-20');
    const dec20Kinds = dec20?.events.map((e) => e.kind) ?? [];
    expect(dec20Kinds).toEqual(['show', 'show', 'show', 'show_deadline']);
    expect(dec20?.events[0].title).toBe('Show: Bare Show');
    expect(dec20?.events[0].subtitle).toBe('Show Event (0 entered)');
    expect(dec20?.events[1].title).toBe('Show: Location Show');
    expect(dec20?.events[1].subtitle).toBe('Fairgrounds (0 entered)');
    expect(dec20?.events[2].title).toBe('Show: Sanction Show');
    expect(dec20?.events[2].subtitle).toBe('ARBA (1 entered)');
    expect(dec20?.events[3].subtitle).toBe('ARBA');
    const dec18 = cells.find((c) => c.dateIso === '2026-12-18');
    expect(dec18?.events[0].subtitle).toBe('Show Entry Cutoff');
  });
});
