// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A real calendar names the same missing buck in many pairings. The writer must
 * add that animal once, then link every breeding to the same record.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Guards for `buildCalendarImportBreedingWriter`'s per-batch animal cache.
 */
import { describe, expect, it, vi } from 'vitest';
import type { Animal } from '../../domain/models';
import type { CalendarImportApplyRow } from '../CalendarImportModal';
import {
  buildCalendarImportBreedingWriter,
  buildCalendarImportTaskWriter,
  type CalendarImportTaskApplyRow,
} from '../calendarImportWrite';

function row(overrides: Partial<CalendarImportApplyRow>): CalendarImportApplyRow {
  return {
    eventId: 'e1',
    speciesName: 'Rabbit',
    bredDateIso: '2026-09-02',
    status: 'Bred',
    sire: null,
    sireName: 'B478',
    dam: null,
    damName: 'B271',
    ...overrides,
  };
}

describe('buildCalendarImportBreedingWriter — missing animals are added once', () => {
  it('reuses one newly created sire across every pairing that names him', async () => {
    const savedNames: string[] = [];
    const saveAnimal = vi.fn(async (draft: { name: string; sex: string }) => {
      savedNames.push(`${draft.name}:${draft.sex}`);
      return `new-animal-${savedNames.length}`;
    });
    const logged: Array<{ sireId: string; damId: string }> = [];
    const logBreedingWithCascade = vi.fn(async (params: { sire: Animal; dam: Animal }) => {
      logged.push({ sireId: params.sire.id, damId: params.dam.id });
      return true;
    });
    const writer = buildCalendarImportBreedingWriter({
      saveAnimal: saveAnimal as never,
      logBreedingWithCascade: logBreedingWithCascade as never,
    })!;

    const created = await writer([
      row({ eventId: 'e1', damName: 'B271' }),
      row({ eventId: 'e2', damName: 'B272' }),
    ]);

    expect(created).toBe(2);
    expect(savedNames.filter((entry) => entry.startsWith('B478:'))).toHaveLength(1);
    expect(logged).toHaveLength(2);
    expect(logged[0].sireId).toBe(logged[1].sireId);
    expect(logged[0].damId).not.toBe(logged[1].damId);
  });
});

function taskRow(overrides: Partial<CalendarImportTaskApplyRow>): CalendarImportTaskApplyRow {
  return {
    eventId: 't1',
    title: 'Palpation Check',
    speciesName: 'Rabbit',
    dueDateIso: '2026-12-17',
    linkedAnimalId: '',
    linkedAnimalName: '',
    existingTaskId: '',
    ...overrides,
  };
}

describe('buildCalendarImportTaskWriter — one record per confirmed chore', () => {
  it('writes the chore with its species, day and animal, and never links a breeding', async () => {
    const saved: Array<Record<string, unknown>> = [];
    const saveTask = vi.fn(async (task: Record<string, unknown>) => {
      saved.push(task);
    });
    const writer = buildCalendarImportTaskWriter({ saveTask: saveTask as never })!;

    const created = await writer([
      taskRow({ linkedAnimalId: 'a1', linkedAnimalName: 'Briar' }),
    ]);

    expect(created).toBe(1);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      species: 'Rabbit',
      title: 'Palpation Check',
      dueDateIso: '2026-12-17',
      category: 'Care',
      priority: 'Normal',
      linkedAnimalId: 'a1',
      linkedAnimalName: 'Briar',
      linkedBreedingId: '',
      completed: false,
    });
    expect(typeof saved[0].id).toBe('string');
    expect(typeof saved[0].createdAt).toBe('string');
  });

  it('writes two rows that would make the same chore once, and refuses a chore the herd has', async () => {
    const saveTask = vi.fn(async () => {});
    const writer = buildCalendarImportTaskWriter({ saveTask: saveTask as never })!;

    const created = await writer([
      taskRow({ eventId: 't1' }),
      taskRow({ eventId: 't2', title: '  palpation  check ' }),
      taskRow({ eventId: 't3', title: 'Wean kits', existingTaskId: 'saved-task' }),
      taskRow({ eventId: 't4', title: 'Wean kits', dueDateIso: '2027-01-31' }),
    ]);

    // t1 and t2 are the same chore on the same day; t3 is already saved; t4 is a different day.
    expect(created).toBe(2);
    expect(saveTask).toHaveBeenCalledTimes(2);
  });

  it('is absent when the store has no task door, so the review offers no task button', () => {
    expect(buildCalendarImportTaskWriter({})).toBeUndefined();
  });
});
