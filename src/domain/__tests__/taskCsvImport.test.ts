import { describe, expect, it } from 'vitest';
import { TASK_CSV_HEADERS, UTF8_BOM, exportTasksCsv } from '../csvExport';
import { planTaskCsvImport } from '../importers/taskCsvImport';
import type { WorkspaceTask } from '../models';

const task = (overrides: Partial<WorkspaceTask> = {}): WorkspaceTask => ({
  id: 't1',
  species: 'Rabbit',
  title: 'Palpation: B271 (× B478)',
  category: 'Health',
  priority: 'High',
  dueDateIso: '2026-09-16',
  linkedAnimalId: 'a-dam',
  linkedAnimalName: 'B271',
  linkedBreedingId: 'b1',
  completed: false,
  createdAt: '2026-09-02T10:00:00.000Z',
  updatedAt: '2026-09-02T10:00:00.000Z',
  ...overrides,
});

describe('task CSV round trip', () => {
  it('reads the exact export headers and keeps linked ids and timestamps unchanged', () => {
    const done = task({
      id: 't2',
      title: 'Nestbox, "clean" box',
      dueDateIso: '2026-10-03',
      category: 'Nestbox',
      priority: 'Low',
      completed: true,
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: '',
      createdAt: '2026-09-03T11:00:00.000Z',
      updatedAt: '2026-09-04T12:00:00.000Z',
    });
    const csv = exportTasksCsv([done, task()]);
    expect(csv.slice(UTF8_BOM.length).split('\r\n')[0]).toBe(TASK_CSV_HEADERS);

    const plan = planTaskCsvImport(csv, 'Rabbit', {
      nowIso: '2026-12-27T00:00:00.000Z',
      newId: () => 'imported-id',
    });
    expect(plan.tasks).toHaveLength(2);
    expect(plan.tasks[0]).toMatchObject({
      id: 'imported-id',
      species: 'Rabbit',
      title: 'Palpation: B271 (× B478)',
      dueDateIso: '2026-09-16',
      category: 'Health',
      priority: 'High',
      completed: false,
      linkedAnimalId: 'a-dam',
      linkedAnimalName: 'B271',
      linkedBreedingId: 'b1',
      createdAt: '2026-09-02T10:00:00.000Z',
      updatedAt: '2026-09-02T10:00:00.000Z',
    });
    expect(plan.tasks[1]).toMatchObject({
      title: 'Nestbox, "clean" box',
      dueDateIso: '2026-10-03',
      category: 'Nestbox',
      priority: 'Low',
      completed: true,
      linkedAnimalId: '',
      linkedBreedingId: '',
      createdAt: '2026-09-03T11:00:00.000Z',
      updatedAt: '2026-09-04T12:00:00.000Z',
    });
  });

  it('keeps a task start date and zone through a round trip', () => {
    const planned = task({ startDateIso: '2026-09-10', assigneeZone: 'Nursery' });
    const plan = planTaskCsvImport(exportTasksCsv([planned]), 'Rabbit', {
      nowIso: '2026-12-27T00:00:00.000Z',
      newId: () => 'imported-id',
    });
    expect(plan.tasks[0]).toMatchObject({
      startDateIso: '2026-09-10',
      dueDateIso: '2026-09-16',
      assigneeZone: 'Nursery',
    });
  });

  it('accepts a missing optional column and fills safe defaults', () => {
    const plan = planTaskCsvImport(
      `${UTF8_BOM}Task\r\nOnly a title\r\n`,
      'Rabbit',
      { nowIso: '2026-12-27T00:00:00.000Z', newId: () => 'new-1' }
    );
    expect(plan.tasks).toEqual([
      {
        id: 'new-1',
        species: 'Rabbit',
        title: 'Only a title',
        category: 'Care',
        priority: 'Normal',
        startDateIso: '',
        dueDateIso: '',
        linkedAnimalId: '',
        linkedAnimalName: '',
        linkedBreedingId: '',
        assigneeZone: '',
        completed: false,
        _rev: 1,
        createdAt: '2026-12-27T00:00:00.000Z',
        updatedAt: '2026-12-27T00:00:00.000Z',
      },
    ]);
  });

  it('refuses a file with no Task column, or with one bad row, without returning tasks', () => {
    expect(() => planTaskCsvImport('Species,Due\r\nRabbit,2026-09-16', 'Rabbit')).toThrow(
      /missing the Task column/
    );
    expect(() =>
      planTaskCsvImport(`${TASK_CSV_HEADERS}\r\nRabbit,Good,,Care,Normal,Open,,,,,`,'Rabbit')
    ).not.toThrow();
    expect(() =>
      planTaskCsvImport(
        `${TASK_CSV_HEADERS}\r\nRabbit,Good,not-a-date,Care,Normal,Open,,,,,\r\n`,
        'Rabbit'
      )
    ).toThrow(/Row 2: Due date "not-a-date" could not be read/);
  });
});
