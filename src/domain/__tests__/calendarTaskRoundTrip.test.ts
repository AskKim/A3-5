/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A saved chore leaves the app in an .ics file and comes back in the calendar
 * import. On the way back it must land on the same species, keep its animal, and start on Skip so
 * the keeper is never offered the same chore twice.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Round-trip guard for T2-04e: `buildIcsCalendarForTasks` in `@askkim/pedigree-calendar/calendarExport`
 * → `parseIcsEntries` in `@features/ics-calendar/icsReader` → `matchCalendarTaskEvents`. Every row
 * must match its original species and carry the saved task's id in `existingTaskId`.
 */
import { describe, expect, it } from 'vitest';
import { buildIcsCalendarForTasks } from '@askkim/pedigree-calendar/calendarExport';
import { parseIcsEntries } from '@features/ics-calendar/icsReader';
import { createEmptyAnimal, type BreedingRecord, type SpeciesProfile, type WorkspaceTask } from '../models';
import { makeSpeciesProfile } from './testFixtures';
import { generateCascadedTasksForBreeding } from '../taskMaster';
import { matchCalendarTaskEvents, type CalendarImportEventInput } from '../calendarImportMatching';

const NOW = '2026-12-01T00:00:00.000Z';

const rabbitProfile: SpeciesProfile = makeSpeciesProfile('Rabbit');
const goatProfile: SpeciesProfile = makeSpeciesProfile('Goat');

const doe = createEmptyAnimal({ id: 'a-doe', name: 'Daisy', species: 'Rabbit', sex: 'Female' });
const buck = createEmptyAnimal({ id: 'a-buck', name: 'Copper Creek Buck', species: 'Rabbit', sex: 'Male' });
const goat = createEmptyAnimal({ id: 'a-goat', name: 'Clover', species: 'Goat', sex: 'Female' });

const breeding: BreedingRecord = {
  id: 'b-1',
  species: 'Rabbit',
  sireId: buck.id,
  damId: doe.id,
  sireName: buck.name,
  damName: doe.name,
  bredDateIso: '2026-12-03',
  expectedDueDateIso: '2027-01-02',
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
} as BreedingRecord;

function manualTask(overrides: Partial<WorkspaceTask>): WorkspaceTask {
  return {
    id: 'manual',
    species: 'Rabbit',
    title: 'Trim nails',
    category: 'Care',
    priority: 'Normal',
    startDateIso: '',
    dueDateIso: '2026-12-21',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  } as WorkspaceTask;
}

function eventsFromIcs(ics: string): CalendarImportEventInput[] {
  return parseIcsEntries(ics).map((entry, index) =>
    entry.kind === 'event'
      ? {
          eventId: entry.uid || `event-${index}`,
          summary: entry.summary,
          dateIso: entry.startIso,
          allDay: entry.allDay,
        }
      : {
          eventId: entry.uid || `event-${index}`,
          summary: '',
          dateIso: entry.startIso,
          allDay: entry.allDay,
          skipReason: 'This calendar entry has no title, so there is nothing to save.',
        }
  );
}

const settings = {
  speciesCodes: { Rabbit: 'RAB', Goat: 'GOA' },
  identifierField: 'name' as const,
  pairOrder: 'either' as const,
  titlesHaveNoSpeciesCode: false,
  defaultSpeciesName: '',
};

describe('calendar task export round trip (T2-04e)', () => {
  it('brings every exported chore back on its species and starts it on Skip', () => {
    const cascade = generateCascadedTasksForBreeding(breeding, rabbitProfile);
    const manual = [
      // The saved title names the animal, so the export keeps it and adds the species tag.
      manualTask({ id: 'm-named', title: 'Palpation Check: Daisy', linkedAnimalId: doe.id, linkedAnimalName: doe.name }),
      // The saved title names no animal, so the export appends the linked animal.
      manualTask({ id: 'm-linked', title: 'Trim nails', linkedAnimalId: doe.id, linkedAnimalName: doe.name, dueDateIso: '2026-12-22' }),
      // A plain chore with no animal at all.
      manualTask({ id: 'm-plain', title: 'Clean water bottles', dueDateIso: '2026-12-23' }),
    ];
    const tasks = [...cascade, ...manual];

    const ics = buildIcsCalendarForTasks(tasks, undefined, 'WS', undefined, {
      animals: [doe, buck],
      breedings: [breeding],
      speciesProfiles: [rabbitProfile],
    });
    expect(ics).not.toBeNull();
    expect(ics!.eventCount).toBe(tasks.length);

    const rows = matchCalendarTaskEvents({
      events: eventsFromIcs(ics!.icsContent),
      speciesProfiles: [rabbitProfile],
      animals: [doe, buck],
      settings,
      existingTasks: tasks.map((task) => ({
        id: task.id,
        title: task.title,
        dueDateIso: task.dueDateIso,
        species: task.species,
      })),
    });

    expect(rows).toHaveLength(tasks.length);
    for (const task of tasks) {
      const row = rows.find((candidate) => candidate.dateIso === task.dueDateIso);
      expect(row, task.title).toBeDefined();
      expect(row!.speciesName, task.title).toBe(task.species);
      expect(row!.existingTaskId, task.title).toBe(task.id);
      expect(row!.note, task.title).toContain('starts on Skip');
    }
  });

  it('keeps species apart when two species export and import together', () => {
    const tasks = [
      manualTask({ id: 'r-1', species: 'Rabbit', title: 'Trim nails', dueDateIso: '2026-12-21' }),
      manualTask({
        id: 'g-1',
        species: 'Goat',
        title: 'Trim hooves',
        dueDateIso: '2026-12-21',
        linkedAnimalId: goat.id,
        linkedAnimalName: goat.name,
      }),
    ];
    const ics = buildIcsCalendarForTasks(tasks, undefined, 'WS', undefined, {
      animals: [doe, goat],
      speciesProfiles: [rabbitProfile, goatProfile],
    });
    expect(ics).not.toBeNull();

    const rows = matchCalendarTaskEvents({
      events: eventsFromIcs(ics!.icsContent),
      speciesProfiles: [rabbitProfile, goatProfile],
      animals: [doe, goat],
      settings,
      existingTasks: tasks.map((task) => ({
        id: task.id,
        title: task.title,
        dueDateIso: task.dueDateIso,
        species: task.species,
      })),
    });

    expect(rows).toHaveLength(2);
    expect(rows.find((row) => row.speciesName === 'Rabbit')?.existingTaskId).toBe('r-1');
    expect(rows.find((row) => row.speciesName === 'Goat')?.existingTaskId).toBe('g-1');
    expect(rows.find((row) => row.speciesName === 'Goat')?.animalId).toBe(goat.id);
  });

  it('still offers a chore once when the saved task is not in the workspace yet', () => {
    const task = manualTask({ id: 'fresh', title: 'Clean water bottles' });
    const ics = buildIcsCalendarForTasks([task], undefined, 'WS', undefined, {
      animals: [doe, buck],
      speciesProfiles: [rabbitProfile],
    });
    expect(ics).not.toBeNull();

    const rows = matchCalendarTaskEvents({
      events: eventsFromIcs(ics!.icsContent),
      speciesProfiles: [rabbitProfile],
      animals: [doe, buck],
      settings,
      existingTasks: [],
    });

    expect(rows).toHaveLength(1);
    expect(rows[0].speciesName).toBe('Rabbit');
    expect(rows[0].existingTaskId).toBe('');
  });
});
