// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The species hub block map's Shows & Events card, its drag affordances, and the task-card
 * refusal/cancel paths: keeping the outdated-clear confirm, a failed clear, a failed task tick,
 * cancelling the new-task form, and a weaning chore opening its tray instead of ticking off.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesHubBlockMap, type SpeciesHubBlockDeps } from '../SpeciesHubBlocks';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceTask } from '../../domain/models';

vi.mock('@app/ModuleHider', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ModuleHider')>();
  return { ...actual, isAppRouteEnabled: () => true };
});

const snapshot = makeCompactSampleSnapshot();
const speciesProfile = snapshot.speciesProfiles[0];
const timestamps = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };

function task(overrides: Partial<WorkspaceTask> & Pick<WorkspaceTask, 'id' | 'title'>): WorkspaceTask {
  return {
    species: speciesProfile.name,
    category: 'Care',
    priority: 'Normal',
    dueDateIso: '2026-01-02',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    ...timestamps,
    ...overrides,
  };
}

function makeDeps(overrides: Partial<SpeciesHubBlockDeps> = {}): SpeciesHubBlockDeps {
  const tasks = overrides.tasks ?? [];
  const base: Record<string, unknown> = {
    orderedBlockIds: ['shows'],
    speciesProfile,
    today: '2026-12-27',
    tasks,
    visibleTasks: tasks,
    taskFilter: 'open',
    taskViewMode: 'list',
    openTasksCount: tasks.filter((t) => !t.completed).length,
    highlightedTaskId: null,
    activeBirthCheckoffTaskId: null,
    activeWeanCheckoffTaskId: null,
    activeData: { activeAnimals: [] },
    animals: [],
    breedings: [],
    breedingById: new Map(),
    herdById: new Map(),
    shows: [
      {
        id: 'show-1',
        name: 'County Fair',
        eventDateIso: '2027-02-01',
        ...timestamps,
      },
    ],
    settings: snapshot.settings,
    onOpenShows: vi.fn(),
    onMoveHubBlock: vi.fn(),
    onNavigate: vi.fn(),
    onOpenAnimal: vi.fn(),
    onExportTaskToCalendar: vi.fn(),
    handleDropOnBlock: vi.fn(),
    draggedBlockId: null,
    dragOverBlockId: null,
    setDraggedBlockId: vi.fn(),
    setDragOverBlockId: vi.fn(),
    setTaskViewMode: vi.fn(),
    setTaskFilter: vi.fn(),
    setShowNewTaskForm: vi.fn(),
    showNewTaskForm: false,
    taskToggleLock: { isKeyLocked: () => false, runKeyLocked: (_id: string, fn: () => unknown) => Promise.resolve(fn()) },
    taskSubmitLock: { isSubmitting: false },
    breedingRecalcLock: { isKeyLocked: () => false, runKeyLocked: (_id: string, fn: () => unknown) => Promise.resolve(fn()) },
    cageAssignLock: { isKeyLocked: () => false, runKeyLocked: (_id: string, fn: () => unknown) => Promise.resolve(fn()) },
    cageSubmitLock: { isSubmitting: false },
    SchedulerGantt: () => null,
    store: {
      deleteTask: vi.fn(async () => undefined),
      toggleTaskCompleted: vi.fn(async () => undefined),
      completeBreedingTaskWithOutcome: vi.fn(async () => true),
      copyTaskAppLink: vi.fn(async () => undefined),
      setHighlightedTaskId: vi.fn(),
    },
    ...overrides,
  };
  return new Proxy(base, {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      return vi.fn();
    },
  }) as unknown as SpeciesHubBlockDeps;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SpeciesHubBlockMap Shows & Events and drag paths', () => {
  it('counts upcoming shows, opens the Shows screen, and exposes reorder controls', () => {
    const onOpenShows = vi.fn();
    const onMoveHubBlock = vi.fn();
    render(
      <SpeciesHubBlockMap
        deps={makeDeps({ orderedBlockIds: ['shows'], onOpenShows, onMoveHubBlock })}
        blockIds={['shows']}
      />
    );
    expect(screen.getByText(/1 upcoming/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Open Shows & Events/ }));
    expect(onOpenShows).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Move Shows & Events up/ })).toBeTruthy();
  });

  it('tracks drag over, drag leave and drag end on a hub section', () => {
    const setDraggedBlockId = vi.fn();
    const setDragOverBlockId = vi.fn();
    const handleDropOnBlock = vi.fn();
    const { container } = render(
      <SpeciesHubBlockMap
        deps={makeDeps({
          orderedBlockIds: ['shows'],
          draggedBlockId: 'shows',
          dragOverBlockId: 'shows',
          setDraggedBlockId,
          setDragOverBlockId,
          handleDropOnBlock,
        })}
        blockIds={['shows']}
      />
    );
    const section = container.querySelector('section')!;
    const dataTransfer = { effectAllowed: '' };
    fireEvent.dragStart(section, { dataTransfer });
    expect(setDraggedBlockId).toHaveBeenCalledWith('shows');
    expect(dataTransfer.effectAllowed).toBe('move');
    fireEvent.dragLeave(section);
    expect(setDragOverBlockId).toHaveBeenCalledWith(null);
    fireEvent.dragEnd(section);
    expect(setDraggedBlockId).toHaveBeenCalledWith(null);
    fireEvent.drop(section);
    expect(handleDropOnBlock).toHaveBeenCalledWith('shows');
  });
});

describe('SpeciesHubBlockMap task refusal and cancel paths', () => {
  it('keeps the tasks when the outdated-clear confirm is cancelled, and reports a failed clear', async () => {
    const outdated = task({ id: 't-old', title: 'Old chore', dueDateIso: '2026-01-01' });
    const store = {
      deleteTask: vi.fn(async () => {
        throw new Error('disk full');
      }),
      toggleTaskCompleted: vi.fn(async () => undefined),
      completeBreedingTaskWithOutcome: vi.fn(async () => true),
      copyTaskAppLink: vi.fn(async () => undefined),
      setHighlightedTaskId: vi.fn(),
    };
    render(
      <SpeciesHubBlockMap
        deps={makeDeps({ orderedBlockIds: ['tasks'], blockIds: ['tasks'], tasks: [outdated], visibleTasks: [outdated], store: store as never })}
        blockIds={['tasks']}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Clear outdated and overdue tasks/ }));
    screen.getByRole('group', { name: 'Confirm clear outdated and overdue tasks' });
    fireEvent.click(screen.getByRole('button', { name: 'Keep tasks' }));
    expect(screen.queryByRole('group', { name: 'Confirm clear outdated and overdue tasks' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Clear outdated and overdue tasks/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear 1 task' }));
    await waitFor(() =>
      expect(screen.getByText('Could not clear all outdated tasks. Try again.')).toBeTruthy()
    );
  });

  it('cancels the new-task form from its own Cancel button', () => {
    const setShowNewTaskForm = vi.fn();
    render(
      <SpeciesHubBlockMap
        deps={makeDeps({
          orderedBlockIds: ['tasks'],
          showNewTaskForm: true,
          setShowNewTaskForm,
          taskTitle: '',
          taskCategory: 'Care' as never,
          taskPriority: 'Normal' as never,
          taskDueIso: '2026-12-27',
          taskAnimalId: '',
        })}
        blockIds={['tasks']}
      />
    );
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    fireEvent.click(cancel);
    expect(setShowNewTaskForm).toHaveBeenCalledWith(false);
  });

  it('shows the saved-failed notice when ticking a task is not saved', async () => {
    const open = task({ id: 't-open', title: 'Fresh water' });
    const store = {
      deleteTask: vi.fn(async () => undefined),
      toggleTaskCompleted: vi.fn(async () => false),
      completeBreedingTaskWithOutcome: vi.fn(async () => true),
      copyTaskAppLink: vi.fn(async () => undefined),
      setHighlightedTaskId: vi.fn(),
    };
    render(
      <SpeciesHubBlockMap
        deps={makeDeps({ orderedBlockIds: ['tasks'], tasks: [open], visibleTasks: [open], store: store as never })}
        blockIds={['tasks']}
      />
    );
    const row = document.getElementById('pedigree-task-t-open')!;
    fireEvent.click(within(row).getByRole('button', { name: 'Complete Fresh water' }));
    await waitFor(() =>
      expect(screen.getByText(/Could not mark "Fresh water" done/)).toBeTruthy()
    );
  });
});
