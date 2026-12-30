import { describe, expect, it } from 'vitest';
import {
  buildExternalCalendarWebUrls,
  buildGoogleCalendarEventPayload,
  buildIcsCalendarForTasks,
  buildMultiSpeciesAgenda,
  buildTaskAppDeepLink,
  formatCalendarAlarmSummary,
  formatExternalCalendarTaskSummary,
  formatIcsAlarmTrigger,
  formatSystemTaskTitle,
} from '@askkim/pedigree-calendar/calendarExport';
import {
  Animal,
  WorkspaceTask,
  BreedingRecord,
  ShowEvent,
  DEFAULT_CALENDAR_SYNC_SETTINGS,
  normalizeCalendarSyncSettings,
  SpeciesProfile,
  stripAnimalNamePrefix,
} from '../models';

function makeTask(overrides: Partial<WorkspaceTask> = {}): WorkspaceTask {
  return {
    id: 'task-1',
    species: 'Rabbit',
    title: 'Palpation Check: Copper Creek Briar (× Copper Creek Marshal)',
    category: 'Palpation',
    priority: 'High',
    dueDateIso: '2026-11-29',
    linkedAnimalId: 'a1',
    linkedAnimalName: 'Copper Creek Briar',
    linkedBreedingId: 'b1',
    completed: false,
    createdAt: '2026-11-15T12:00:00.000Z',
    updatedAt: '2026-11-15T12:00:00.000Z',
    ...overrides,
  };
}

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
  createdAt: '2026-11-15T00:00:00.000Z',
  updatedAt: '2026-11-15T00:00:00.000Z',
};

const damAnimal: Animal = {
  id: 'a1',
  tattoo: 'NZR-102',
  name: 'Copper Creek Briar',
  species: 'Rabbit',
  breed: 'New Zealand',
  variety: 'Red',
  sex: 'Female',
  status: 'Active',
  birthDateIso: '2024-01-01',
  weightGrams: 4200,
  genotype: [],
  genotypeRaw: '',
  registrationNumber: '',
  grandChampionNumber: '',
  legsCount: 0,
  cageLocation: 'R-01',
  breederName: '',
  ownerName: '',
  sireId: '',
  damId: '',
  notes: '',
  createdAt: '2026-11-15T00:00:00.000Z',
  updatedAt: '2026-11-15T00:00:00.000Z',
};

const sireAnimal: Animal = {
  ...damAnimal,
  id: 'a2',
  tattoo: 'NZR-051',
  name: 'Copper Creek Marshal',
  sex: 'Male',
};

const sampleBreeding: BreedingRecord = {
  id: 'b1',
  species: 'Rabbit',
  sireId: 'a2',
  damId: 'a1',
  sireName: 'Copper Creek Marshal',
  damName: 'Copper Creek Briar',
  bredDateIso: '2026-11-15',
  expectedDueDateIso: '2026-12-16',
  actualBirthDateIso: '',
  projectedCoiPercent: 0,
  liveCount: 0,
  stillbornCount: 0,
  fosteredCount: 0,
  weanedCount: 0,
  offspringCreated: false,
  status: 'Bred',
  notes: '',
  createdAt: '2026-11-15T00:00:00.000Z',
  updatedAt: '2026-11-15T00:00:00.000Z',
};

function makeShow(overrides: Partial<ShowEvent> = {}): ShowEvent {
  return {
    id: 'show-1',
    species: 'Rabbit',
    name: 'Copper Creek Fall Show',
    location: 'Anytown, ST',
    sanctioningBody: 'ARBA',
    eventDateIso: '2026-11-21',
    entryDeadlineIso: '',
    enteredAnimalIds: [],
    results: [],
    notes: '',
    createdAt: '2026-11-15T12:00:00.000Z',
    updatedAt: '2026-11-15T12:00:00.000Z',
    ...overrides,
  };
}

describe('calendarExport (.ics + VALARM)', () => {
  it('formats RFC 5545 VALARM trigger durations cleanly', () => {
    expect(formatIcsAlarmTrigger(0)).toBe('PT0S');
    expect(formatIcsAlarmTrigger(15)).toBe('-PT15M');
    expect(formatIcsAlarmTrigger(60)).toBe('-PT1H');
    expect(formatIcsAlarmTrigger(1440)).toBe('-P1D');
    expect(formatIcsAlarmTrigger(2880)).toBe('-P2D');
  });

  it('defaults a new workspace to the Google Calendar path while keeping an explicit offline choice', () => {
    expect(DEFAULT_CALENDAR_SYNC_SETTINGS.deliveryMode).toBe('google_calendar');
    expect(normalizeCalendarSyncSettings({}).deliveryMode).toBe('google_calendar');
    expect(normalizeCalendarSyncSettings({ deliveryMode: 'offline_ics' }).deliveryMode).toBe('offline_ics');
  });

  it('normalizes invalid calendar sync settings safely', () => {
    const norm = normalizeCalendarSyncSettings({
      autoAddNewTasks: true,
      reminderTimeLocal: 'bad-time',
      alarmMinutesBefore: -50,
      includeAnimalPrefix: false,
      includeAnimalName: false,
    });
    expect(norm.autoAddNewTasks).toBe(true);
    expect(norm.reminderTimeLocal).toBe(DEFAULT_CALENDAR_SYNC_SETTINGS.reminderTimeLocal);
    expect(norm.alarmMinutesBefore).toBe(DEFAULT_CALENDAR_SYNC_SETTINGS.alarmMinutesBefore);
    expect(norm.includeAnimalPrefix).toBe(false);
    expect(norm.includeAnimalName).toBe(false);
  });

  it('strips configured prefixes cleanly without returning empty strings', () => {
    expect(stripAnimalNamePrefix('Copper Creek Briar', 'Copper Creek')).toBe('Briar');
    expect(stripAnimalNamePrefix('OR-Ruby', 'OR-')).toBe('Ruby');
    expect(stripAnimalNamePrefix('CC: Snowball', 'CC:')).toBe('Snowball');
    expect(stripAnimalNamePrefix('Copper Creek', 'Copper Creek')).toBe('Copper Creek');
    expect(stripAnimalNamePrefix('Briar', 'Copper Creek')).toBe('Briar');
  });

  it('formats external calendar summaries for prefix, ear number, and appended species', () => {
    const ctx = {
      animals: [damAnimal, sireAnimal],
      breedings: [sampleBreeding],
      speciesProfiles: [rabbitSpecies],
    };
    const task = makeTask();

    expect(
      formatExternalCalendarTaskSummary(
        task,
        { includeAnimalPrefix: true, includeAnimalName: true },
        ctx
      )
    ).toBe('Palpation Check: Copper Creek Briar (× Copper Creek Marshal) [Rabbit]');

    expect(
      formatExternalCalendarTaskSummary(
        task,
        { includeAnimalPrefix: false, includeAnimalName: true },
        ctx
      )
    ).toBe('Palpation Check: Briar (× Marshal) [Rabbit]');

    expect(
      formatExternalCalendarTaskSummary(
        task,
        { includeAnimalPrefix: true, includeAnimalName: false },
        ctx
      )
    ).toBe('Palpation Check: NZR-102 (× NZR-051) [Rabbit]');

    // Manual task linked to an animal without animal name typed in title
    const manualLinkedTask = makeTask({
      id: 'task-manual',
      title: 'Trim front nails',
      linkedBreedingId: '',
      linkedAnimalId: 'a1',
      linkedAnimalName: 'Copper Creek Briar',
    });
    expect(
      formatExternalCalendarTaskSummary(
        manualLinkedTask,
        { includeAnimalPrefix: false, includeAnimalName: true },
        ctx
      )
    ).toBe('Trim front nails — Briar [Rabbit]');
    expect(
      formatExternalCalendarTaskSummary(
        manualLinkedTask,
        { includeAnimalName: false },
        ctx
      )
    ).toBe('Trim front nails — NZR-102 [Rabbit]');
  });

  it('formats in-app system task titles cleanly without appending species tags or unmentioned tokens', () => {
    const ctx = {
      animals: [damAnimal, sireAnimal],
      breedings: [sampleBreeding],
      speciesProfiles: [rabbitSpecies],
    };
    const task = makeTask();

    expect(
      formatSystemTaskTitle(
        task,
        { includeAnimalPrefix: true, includeAnimalName: true },
        ctx
      )
    ).toBe('Palpation Check: Copper Creek Briar (× Copper Creek Marshal)');

    expect(
      formatSystemTaskTitle(
        task,
        { includeAnimalPrefix: false, includeAnimalName: true },
        ctx
      )
    ).toBe('Palpation Check: Briar (× Marshal)');

    expect(
      formatSystemTaskTitle(
        task,
        { includeAnimalPrefix: true, includeAnimalName: false },
        ctx
      )
    ).toBe('Palpation Check: NZR-102 (× NZR-051)');

    const manualLinkedTask = makeTask({
      id: 'task-manual',
      title: 'Trim front nails',
      linkedBreedingId: '',
      linkedAnimalId: 'a1',
      linkedAnimalName: 'Copper Creek Briar',
    });
    expect(
      formatSystemTaskTitle(
        manualLinkedTask,
        { includeAnimalPrefix: false, includeAnimalName: false },
        ctx
      )
    ).toBe('Trim front nails');

    const singleTaskIcs = buildIcsCalendarForTasks(
      [task],
      { includeAnimalPrefix: false, includeAnimalName: false },
      'Copper Creek',
      undefined,
      ctx
    );
    expect(singleTaskIcs).not.toBeNull();
    expect(singleTaskIcs!.filename).toMatch(/^palpation-check-nzr-102-nzr-051-\d{4}-\d{2}-\d{2}\.ics$/);
    expect(singleTaskIcs!.filename).not.toContain('copper-creek');
    expect(singleTaskIcs!.filename).not.toContain('briar');
  });

  it('builds valid multi-event .ics with VALARM and task deep links', () => {
    const res = buildIcsCalendarForTasks(
      [
        makeTask({ id: 't1', dueDateIso: '2026-11-29' }),
        makeTask({
          id: 't2',
          title: 'Place Nestbox: Copper Creek Briar',
          category: 'Nestbox',
          dueDateIso: '2026-12-13',
        }),
        makeTask({ id: 't-undated', dueDateIso: '' }),
      ],
      {
        autoAddNewTasks: true,
        includeBreedingTasks: true,
        includeManualTasks: true,
        reminderTimeLocal: '07:30',
        alarmEnabled: true,
        alarmMinutesBefore: 30,
        includeAnimalPrefix: false,
        includeAnimalName: false,
      },
      'Copper Creek',
      'briar-litter-chores',
      {
        animals: [damAnimal, sireAnimal],
        breedings: [sampleBreeding],
        speciesProfiles: [rabbitSpecies],
        appBaseUrl: 'https://workspace.local/',
      }
    );

    expect(res).not.toBeNull();
    expect(res!.eventCount).toBe(2);
    expect(res!.filename).toMatch(/^briar-litter-chores-\d{4}-\d{2}-\d{2}\.ics$/);
    expect(res!.icsContent).toContain('\r\n');
    expect(res!.icsContent).toContain('BEGIN:VCALENDAR');
    expect(res!.icsContent).toContain('X-WR-TIMEZONE:UTC');
    expect(res!.icsContent).toContain('DTSTART:20261129T073000Z');
    expect(res!.icsContent).toContain('DTEND:20261129T080000Z');
    expect(res!.icsContent).toContain('SUMMARY:Palpation Check: NZR-102 (× NZR-051) [Rabbit]');
    expect(res!.icsContent).toContain('Animal ID: NZR-102');
    expect(res!.icsContent).not.toContain('Copper Creek Briar');
    // A deep link is longer than one 75-octet content line, so read those two back unfolded.
    const unfoldedContent = res!.icsContent.replace(/\r\n[ ]/g, '');
    expect(unfoldedContent).toContain(
      `URL;VALUE=URI:${buildTaskAppDeepLink('https://workspace.local/', { id: 't1', species: 'Rabbit' })}`
    );
    expect(unfoldedContent).toContain('Open Task in App: https://workspace.local/?route=dashboard');
    expect(res!.icsContent).toContain('BEGIN:VALARM');
    expect(res!.icsContent).toContain('TRIGGER:-PT30M');
    expect(res!.icsContent).toContain('PRIORITY:1');
    expect(res!.icsContent).not.toContain('t-undated');
  });

  it('omits VALARM when alarmEnabled is false and rolls over midnight end times cleanly', () => {
    const res = buildIcsCalendarForTasks(
      [makeTask({ id: 't-late', dueDateIso: '2026-11-30' })],
      {
        reminderTimeLocal: '23:45',
        alarmEnabled: false,
      },
      'Workspace; North, Field'
    );

    expect(res).not.toBeNull();
    expect(res!.icsContent).toContain('DTSTART:20261130T234500Z');
    expect(res!.icsContent).toContain('DTEND:20261201T001500Z');
    expect(res!.icsContent).toContain('Workspace\\; North\\, Field');
    expect(res!.icsContent).not.toContain('BEGIN:VALARM');
  });

  it('returns null when no tasks have due dates', () => {
    expect(buildIcsCalendarForTasks([makeTask({ dueDateIso: '' })])).toBeNull();
  });

  it('builds Google Calendar event payloads and web template fallback URLs', () => {
    const task = makeTask({ id: 'g1', dueDateIso: '2026-11-29' });
    const ctx = {
      animals: [damAnimal, sireAnimal],
      breedings: [sampleBreeding],
      speciesProfiles: [rabbitSpecies],
      appBaseUrl: 'https://workspace.local/',
    };
    const payload = buildGoogleCalendarEventPayload(
      task,
      {
        reminderTimeLocal: '08:15',
        alarmEnabled: true,
        alarmMinutesBefore: 30,
        includeAnimalPrefix: false,
        includeAnimalName: true,
      },
      'Copper Creek',
      'America/Los_Angeles',
      ctx
    );

    expect(payload).not.toBeNull();
    expect(payload!.summary).toBe('Palpation Check: Briar (× Marshal) [Rabbit]');
    expect(payload!.start).toEqual({
      dateTime: '2026-11-29T08:15:00Z',
      timeZone: 'UTC',
    });
    expect(payload!.end).toEqual({
      dateTime: '2026-11-29T08:45:00Z',
      timeZone: 'UTC',
    });
    expect(payload!.reminders).toEqual({
      useDefault: false,
      overrides: [{ method: 'popup', minutes: 30 }],
    });
    expect(payload!.source?.url).toBe(
      'https://workspace.local/?route=dashboard&species=Rabbit&taskId=g1'
    );

    const urls = buildExternalCalendarWebUrls(
      task,
      { reminderTimeLocal: '08:15', includeAnimalName: false },
      'Copper Creek',
      ctx
    );
    expect(urls).not.toBeNull();
    expect(urls!.googleWebUrl).toContain('https://calendar.google.com/calendar/render');
    expect(urls!.googleWebUrl).toContain('dates=20261129T081500Z/20261129T084500Z');
    expect(urls!.googleWebUrl).toContain('ctz=UTC');
    expect(urls!.googleWebUrl).toContain(encodeURIComponent('Palpation Check: NZR-102 (× NZR-051) [Rabbit]'));
    expect(urls!.outlookWebUrl).toContain('https://outlook.live.com/calendar/0/deeplink/compose');
    expect(urls!.outlookWebUrl).toContain('startdt=2026-11-29T08%3A15%3A00Z');
    expect(urls!.outlookWebUrl).toContain('enddt=2026-11-29T08%3A45%3A00Z');
  });

  it('builds a multi-species 7/14-day agenda scoped strictly to added species with combined ICS export', () => {
    const dogSpecies: SpeciesProfile = {
      ...rabbitSpecies,
      id: 'sp-dog',
      name: 'Dog',
      birthEventLabel: 'Whelping',
      maleLabel: 'Stud',
      femaleLabel: 'Dam',
      offspringLabel: 'Puppy',
    };
    const rabbitDueToday = makeTask({
      id: 't-rabbit-today',
      species: 'Rabbit',
      title: 'Nestbox Check',
      dueDateIso: '2026-11-16',
    });
    const dogOverdue = makeTask({
      id: 't-dog-overdue',
      species: 'Dog',
      title: 'Deworm Litter',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: '',
      dueDateIso: '2026-11-14',
    });
    const goatUnadded = makeTask({
      id: 't-goat-unadded',
      species: 'Goat',
      title: 'Hoof Trim',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: '',
      dueDateIso: '2026-11-16',
    });
    const farFutureTask = makeTask({
      id: 't-rabbit-12d',
      species: 'Rabbit',
      title: 'Wean Litter',
      dueDateIso: '2026-11-28',
    });

    const summary7 = buildMultiSpeciesAgenda({
      tasks: [rabbitDueToday, dogOverdue, goatUnadded, farFutureTask],
      animals: [damAnimal, sireAnimal],
      breedings: [],
      speciesProfiles: [rabbitSpecies, dogSpecies],
      todayIso: '2026-11-16',
      horizonDays: 7,
    });

    expect(summary7.overdueCount).toBe(1);
    expect(summary7.todayCount).toBe(1);
    expect(summary7.items.map((i) => i.species)).toEqual(['Dog', 'Rabbit']);
    expect(summary7.exportableTasks.map((t) => t.id)).toEqual(['t-dog-overdue', 't-rabbit-today']);

    // Combined multi-species ICS contains both Dog and Rabbit events
    const combinedIcs = buildIcsCalendarForTasks(summary7.exportableTasks);
    expect(combinedIcs).not.toBeNull();
    expect(combinedIcs!.eventCount).toBe(2);
    expect(combinedIcs!.icsContent).toContain('[Dog]');
    expect(combinedIcs!.icsContent).toContain('[Rabbit]');

    // 14-day horizon brings in the 12-day task and speciesFilter isolates Dog
    const summary14 = buildMultiSpeciesAgenda({
      tasks: [rabbitDueToday, dogOverdue, goatUnadded, farFutureTask],
      animals: [damAnimal, sireAnimal],
      breedings: [],
      speciesProfiles: [rabbitSpecies, dogSpecies],
      todayIso: '2026-11-16',
      horizonDays: 14,
    });
    expect(summary14.items).toHaveLength(3);

    const dogOnly = buildMultiSpeciesAgenda({
      tasks: [rabbitDueToday, dogOverdue, goatUnadded, farFutureTask],
      animals: [damAnimal, sireAnimal],
      breedings: [],
      speciesProfiles: [rabbitSpecies, dogSpecies],
      todayIso: '2026-11-16',
      horizonDays: 14,
      speciesFilter: 'Dog',
    });
    expect(dogOnly.items).toHaveLength(1);
    expect(dogOnly.items[0].species).toBe('Dog');
  });

  it('generates RFC-5545 All Day (VALUE=DATE) events when reminderTimeLocal is VALUE=DATE', () => {
    const task = makeTask({
      id: 't-allday',
      species: 'Rabbit',
      title: 'Annual Workspace Sanitization',
      dueDateIso: '2026-11-20',
    });
    const ics = buildIcsCalendarForTasks([task], { reminderTimeLocal: 'VALUE=DATE' });
    expect(ics).not.toBeNull();
    expect(ics!.icsContent).toContain('DTSTART;VALUE=DATE:20261120');
    expect(ics!.icsContent).toContain('DTEND;VALUE=DATE:20261121');

    const googlePayload = buildGoogleCalendarEventPayload(task, { reminderTimeLocal: 'VALUE=DATE' });
    expect(googlePayload).not.toBeNull();
    expect(googlePayload!.start).toEqual({ date: '2026-11-20' });
    expect(googlePayload!.end).toEqual({ date: '2026-11-21' });

    const webUrls = buildExternalCalendarWebUrls(task, { reminderTimeLocal: 'VALUE=DATE' });
    expect(webUrls).not.toBeNull();
    expect(webUrls!.googleWebUrl).toContain('dates=20261120/20261121');
    expect(webUrls!.outlookWebUrl).toContain('allday=true');
  });

  it('normalizes multi-select alarmMinutesBeforeList and emits multiple VALARM and Google Calendar overrides', () => {
    const normalized = normalizeCalendarSyncSettings({
      alarmEnabled: true,
      alarmMinutesBefore: 15,
      alarmMinutesBeforeList: [15, 1440, 15, 60],
    });
    expect(normalized.alarmMinutesBeforeList).toEqual([1440, 60, 15]);
    expect(normalized.alarmMinutesBefore).toBe(1440);
    expect(formatCalendarAlarmSummary(normalized)).toBe('1d before + 1h before + 15m before');

    const task = makeTask({ id: 't-multi-alarm', dueDateIso: '2026-12-01' });
    const ics = buildIcsCalendarForTasks([task], normalized);
    expect(ics).not.toBeNull();
    expect(ics!.icsContent.match(/BEGIN:VALARM/g)?.length).toBe(3);
    expect(ics!.icsContent).toContain('TRIGGER:-P1D');
    expect(ics!.icsContent).toContain('TRIGGER:-PT1H');
    expect(ics!.icsContent).toContain('TRIGGER:-PT15M');

    const googlePayload = buildGoogleCalendarEventPayload(task, normalized);
    expect(googlePayload).not.toBeNull();
    expect(googlePayload!.reminders).toEqual({
      useDefault: false,
      overrides: [
        { method: 'popup', minutes: 1440 },
        { method: 'popup', minutes: 60 },
        { method: 'popup', minutes: 15 },
      ],
    });
  });

  it('folds the shipped task feed to the 75-octet cap without losing text', () => {
    const longTitle =
      'Palpation Check: Copper Creek Briar (× Copper Creek Marshal) — second palpation window with the attending veterinarian';
    const ics = buildIcsCalendarForTasks(
      [makeTask({ id: 't-long', title: longTitle })],
      undefined,
      'Copper Creek',
      'long-task',
      { appBaseUrl: 'https://workspace.local/' }
    );
    expect(ics).not.toBeNull();

    // The exporter card, the Settings hand-off and the breeding/scheduler hooks all download this
    // builder's output, so a line over the RFC 5545 §3.1 cap is a malformed file for real users.
    const encoder = new TextEncoder();
    for (const line of ics!.icsContent.split('\r\n')) {
      expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    }
    const unfolded = ics!.icsContent.replace(/\r\n[ ]/g, '');
    expect(unfolded).toContain('second palpation window with the attending veterinarian');
    expect(unfolded).toContain('BEGIN:VEVENT');
  });

  it('emits a show day once, and a second entry only when the show has an entry deadline', () => {
    const withoutDeadline = buildIcsCalendarForTasks([], undefined, 'Copper Creek', undefined, {
      shows: [makeShow()],
      appBaseUrl: 'https://workspace.local/',
    });
    expect(withoutDeadline).not.toBeNull();
    expect(withoutDeadline!.eventCount).toBe(1);
    expect(withoutDeadline!.icsContent.match(/BEGIN:VEVENT/g)?.length).toBe(1);
    expect(withoutDeadline!.icsContent).toContain('DTSTART:20261121T080000Z');
    expect(withoutDeadline!.icsContent).toContain('UID:pedigree-show-show-1@pedigree.local');
    expect(withoutDeadline!.icsContent).toContain(
      'SUMMARY:Copper Creek Fall Show [Rabbit]'
    );
    const unfolded = withoutDeadline!.icsContent.replace(/\r\n[ ]/g, '');
    expect(unfolded).toContain('Location: Anytown');
    // The app honours `taskId` at boot but has no route that opens a show, so a show event carries
    // no URL rather than a link that would only land the reader on the dashboard.
    expect(withoutDeadline!.icsContent).not.toContain('URL;VALUE=URI:');
    expect(withoutDeadline!.icsContent).not.toContain('showId=');
    expect(unfolded).not.toContain('Entry Deadline:');

    const withDeadline = buildIcsCalendarForTasks([], undefined, 'Copper Creek', undefined, {
      shows: [makeShow({ entryDeadlineIso: '2026-11-07' })],
    });
    expect(withDeadline).not.toBeNull();
    expect(withDeadline!.eventCount).toBe(2);
    expect(withDeadline!.icsContent.match(/BEGIN:VEVENT/g)?.length).toBe(2);
    expect(withDeadline!.icsContent).toContain('DTSTART:20261107T080000Z');
    expect(withDeadline!.icsContent).toContain(
      'UID:pedigree-show-show-1-entry@pedigree.local'
    );
    expect(withDeadline!.icsContent).toContain(
      'SUMMARY:Copper Creek Fall Show — Entry Deadline [Rabbit]'
    );
  });

  it('adds show days to the chore feed and counts both in the filename and event count', () => {
    const res = buildIcsCalendarForTasks(
      [makeTask({ id: 't1', dueDateIso: '2026-11-29' })],
      undefined,
      'Copper Creek',
      undefined,
      { shows: [makeShow({ entryDeadlineIso: '2026-11-07' })] }
    );
    expect(res).not.toBeNull();
    expect(res!.eventCount).toBe(3);
    expect(res!.icsContent).toContain('SUMMARY:Copper Creek Fall Show [Rabbit]');
    expect(res!.filename).toMatch(/^rabbit-pedigree-tasks-\d{4}-\d{2}-\d{2}\.ics$/);

    const showsOnly = buildIcsCalendarForTasks([], undefined, 'Copper Creek', undefined, {
      shows: [makeShow()],
    });
    expect(showsOnly!.filename).toBe('copper-creek-fall-show-2026-11-21.ics');
  });

  it('exports spring-forward reminders in UTC with the zone labelled in ICS, Google and web URLs', () => {
    const originalTz = process.env.TZ;
    process.env.TZ = 'America/New_York';
    try {
      const springTask = makeTask({ id: 'dst', dueDateIso: '2027-03-14' });
      const nextDayTask = makeTask({ id: 'edt', dueDateIso: '2027-03-15' });
      const config = { reminderTimeLocal: '02:30' };

      const ics = buildIcsCalendarForTasks([springTask, nextDayTask], config, 'Copper Creek');
      expect(ics).not.toBeNull();
      expect(ics!.icsContent).toContain('X-WR-TIMEZONE:UTC');
      expect(ics!.icsContent).toContain('DTSTART:20270314T073000Z');
      expect(ics!.icsContent).toContain('DTEND:20270314T080000Z');
      expect(ics!.icsContent).toContain('DTSTART:20270315T063000Z');

      const payload = buildGoogleCalendarEventPayload(
        springTask,
        config,
        'Copper Creek',
        'America/New_York'
      );
      expect(payload!.start).toEqual({ dateTime: '2027-03-14T07:30:00Z', timeZone: 'UTC' });
      expect(payload!.end).toEqual({ dateTime: '2027-03-14T08:00:00Z', timeZone: 'UTC' });

      const urls = buildExternalCalendarWebUrls(springTask, config, 'Copper Creek');
      expect(urls!.googleWebUrl).toContain('dates=20270314T073000Z/20270314T080000Z');
      expect(urls!.googleWebUrl).toContain('ctz=UTC');
      expect(urls!.outlookWebUrl).toContain('startdt=2027-03-14T07%3A30%3A00Z');
      expect(urls!.outlookWebUrl).toContain('enddt=2027-03-14T08%3A00%3A00Z');
    } finally {
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
    }
  });
});
