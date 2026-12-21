/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The tidy step's rules: old finished chores go, and every animal, breeding,
 * care log and photo stays. The four-month tidy chore repeats without a gap.
 * PART 2 — FOR AI / DEVELOPERS: Pure domain coverage for `src/domain/workspaceTidy.ts`.
 */
import { describe, expect, it } from 'vitest';
import { makeEmptySnapshot } from './testFixtures';
import type { WorkspaceSnapshot, WorkspaceTask } from '../models';
import {
  TIDY_TASK_TITLE,
  addMonthsToIsoDate,
  buildTidyTaskDraft,
  isTidyTask,
  nextTidyTaskDraftIfMissing,
  planWorkspaceTidy,
} from '../workspaceTidy';

const TODAY = '2026-12-21';

function task(overrides: Partial<WorkspaceTask>): WorkspaceTask {
  return {
    id: 'task-1',
    species: 'Rabbit',
    title: 'Clean nestbox',
    category: 'Care',
    priority: 'Normal',
    startDateIso: '',
    dueDateIso: '2026-12-01',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    _rev: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function snapshotWith(overrides: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot {
  const base = makeEmptySnapshot();
  return {
    ...base,
    animals: [
      {
        id: 'animal-1',
        species: 'Rabbit',
        name: 'Briar',
        tattoo: 'NZR-1',
        sex: 'Female',
        status: 'Active',
        birthDateIso: '2024-01-01',
        weightGrams: 4000,
        legsCount: 4,
        notes: '',
        sireId: '',
        damId: '',
        breederName: '',
        cageLocation: '',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      } as WorkspaceSnapshot['animals'][number],
    ],
    breedings: [{ id: 'breeding-1', species: 'Rabbit', sireId: 'animal-1', damId: 'animal-1' } as unknown as WorkspaceSnapshot['breedings'][number]],
    careLogs: [{ id: 'care-1', species: 'Rabbit', animalId: 'animal-1', type: 'Health', dateIso: '2026-01-02', title: 'Checkup', notes: '' } as unknown as WorkspaceSnapshot['careLogs'][number]],
    animalPhotos: [{ id: 'photo-1', animalId: 'animal-1', dataUrl: 'data:image/png;base64,AAAA', isPrimary: true } as unknown as WorkspaceSnapshot['animalPhotos'][number]],
    shows: [{ id: 'show-1', species: 'Rabbit', name: 'County Show' } as unknown as WorkspaceSnapshot['shows'][number]],
    journalEntries: [{ id: 'journal-1', dateIso: '2026-01-03', title: 'Note', body: 'Keep me' } as unknown as NonNullable<WorkspaceSnapshot['journalEntries']>[number]],
    settings: { ...base.settings, ignoredTaskIds: ['old-done', 'recent-done', 'missing-task'] },
    ...overrides,
  };
}

describe('planWorkspaceTidy', () => {
  const tasks: WorkspaceTask[] = [
    task({ id: 'old-done', title: 'Old finished chore', completed: true, dueDateIso: '2025-06-01' }),
    task({
      id: 'old-no-due',
      title: 'Old finished with no due date',
      completed: true,
      dueDateIso: '',
      updatedAt: '2024-11-01T00:00:00.000Z',
    }),
    task({ id: 'recent-done', title: 'Recent finished chore', completed: true, dueDateIso: '2026-11-01' }),
    task({ id: 'boundary-done', title: 'Exactly one year old', completed: true, dueDateIso: '2025-12-21' }),
    task({ id: 'open-old', title: 'Old open chore', completed: false, dueDateIso: '2025-01-01' }),
    task({ id: 'open-new', title: 'New open chore', completed: false, dueDateIso: '2027-01-01' }),
    task({
      id: 'tidy-open',
      title: TIDY_TASK_TITLE,
      category: 'Care',
      completed: false,
      dueDateIso: '2027-04-21',
    }),
  ];

  it('removes finished chores older than 12 months and keeps open and recent chores', () => {
    const snapshot = snapshotWith({ tasks });
    const plan = planWorkspaceTidy(snapshot, TODAY);

    expect(plan.removeTaskIds).toEqual(['old-done', 'old-no-due']);
    expect(plan.removedTasks.map((t) => t.id)).toEqual(['old-done', 'old-no-due']);
    expect(plan.removedCount).toBe(2);
    expect(plan.keptTaskCount).toBe(5);
    expect(plan.removeTaskIds).not.toContain('recent-done');
    expect(plan.removeTaskIds).not.toContain('boundary-done');
    expect(plan.removeTaskIds).not.toContain('open-old');
    expect(plan.removeTaskIds).not.toContain('tidy-open');
  });

  it('never touches an animal, a breeding, a care log, a photo, a show or a journal entry', () => {
    const snapshot = snapshotWith({ tasks });
    const plan = planWorkspaceTidy(snapshot, TODAY);

    expect(plan.keepCounts).toEqual({
      animals: 1,
      breedings: 1,
      careLogs: 1,
      photos: 1,
    });
    expect(snapshot.animals).toHaveLength(1);
    expect(snapshot.breedings).toHaveLength(1);
    expect(snapshot.careLogs).toHaveLength(1);
    expect(snapshot.animalPhotos).toHaveLength(1);
    expect(snapshot.shows).toHaveLength(1);
    expect(snapshot.journalEntries).toHaveLength(1);
  });

  it('drops task reminder ids that no longer match a kept task, and keeps the rest', () => {
    const snapshot = snapshotWith({ tasks });
    const plan = planWorkspaceTidy(snapshot, TODAY);

    expect(plan.nextIgnoredTaskIds).toEqual(['recent-done']);
    expect(plan.ignoredTaskIdsChanged).toBe(true);
  });

  it('leaves reminder settings alone when every id still matches', () => {
    const snapshot = snapshotWith({
      tasks: [task({ id: 'recent-done', completed: true, dueDateIso: '2026-11-01' })],
      settings: { ...makeEmptySnapshot().settings, ignoredTaskIds: ['recent-done'] },
    });
    const plan = planWorkspaceTidy(snapshot, TODAY);

    expect(plan.removeTaskIds).toEqual([]);
    expect(plan.nextIgnoredTaskIds).toEqual(['recent-done']);
    expect(plan.ignoredTaskIdsChanged).toBe(false);
  });
});

describe('the four-month tidy task', () => {
  it('adds calendar months and clamps the day', () => {
    expect(addMonthsToIsoDate('2026-12-21', 4)).toBe('2027-04-21');
    expect(addMonthsToIsoDate('2026-11-30', 4)).toBe('2027-03-30');
    expect(addMonthsToIsoDate('2026-10-31', 4)).toBe('2027-02-28');
    expect(addMonthsToIsoDate('2027-10-31', 4)).toBe('2028-02-29');
  });

  it('builds a plain four-month chore draft', () => {
    const draft = buildTidyTaskDraft('Rabbit', TODAY);
    expect(draft).toMatchObject({
      species: 'Rabbit',
      title: TIDY_TASK_TITLE,
      category: 'Care',
      priority: 'Normal',
      dueDateIso: '2027-04-21',
      linkedAnimalId: '',
      linkedBreedingId: '',
      completed: false,
    });
  });

  it('schedules the next chore only when no open tidy chore exists for the species', () => {
    const none = nextTidyTaskDraftIfMissing([], 'Rabbit', TODAY);
    expect(none?.dueDateIso).toBe('2027-04-21');

    const completedOnly = nextTidyTaskDraftIfMissing(
      [task({ id: 'done-tidy', title: TIDY_TASK_TITLE, completed: true, dueDateIso: '2026-12-21' })],
      'Rabbit',
      TODAY
    );
    expect(completedOnly?.dueDateIso).toBe('2027-04-21');

    const otherSpecies = nextTidyTaskDraftIfMissing(
      [task({ id: 'goat-tidy', species: 'Goat', title: TIDY_TASK_TITLE, completed: false })],
      'Rabbit',
      TODAY
    );
    expect(otherSpecies?.dueDateIso).toBe('2027-04-21');

    const alreadyOpen = nextTidyTaskDraftIfMissing(
      [task({ id: 'open-tidy', title: TIDY_TASK_TITLE, completed: false, dueDateIso: '2027-01-15' })],
      'Rabbit',
      TODAY
    );
    expect(alreadyOpen).toBeNull();
  });

  it('recognises the tidy chore by its title', () => {
    expect(isTidyTask(task({ title: TIDY_TASK_TITLE }))).toBe(true);
    expect(isTidyTask(task({ title: 'Tidy the barn' }))).toBe(false);
  });
});
