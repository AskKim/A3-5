// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Task screen paths: ticking and undoing with notice dismissal, bulk clear without a batch delete,
 * sold-animal edit options, toolbar cancel, delete-prompt Escape, Tidy repeat scheduling and
 * saving a task when requestAnimationFrame is unavailable.
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TIDY_TASK_TITLE } from '../../domain/workspaceTidy';
import { todayDateIso } from '../../domain/models';
import type { WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  makeAnimal,
  makeCompactSampleSnapshot,
  makeSettings,
} from '../../domain/__tests__/testFixtures';

const dateState = vi.hoisted(() => ({ today: '' }));

vi.mock('../../hooks/useTodayDateIso', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../hooks/useTodayDateIso')>();
  return {
    ...actual,
    useTodayDateIso: () => dateState.today,
  };
});

import { TasksScreen } from '../TasksScreen';

function task(overrides: Partial<WorkspaceTask>): WorkspaceTask {
  return {
    id: 'task-1',
    species: 'Rabbit',
    title: 'Check water line',
    category: 'Care',
    priority: 'Normal',
    dueDateIso: '2099-01-01',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

function renderScreen(
  overrides: {
    tasks?: WorkspaceTask[];
    snapshot?: WorkspaceSnapshot;
    withoutBulkDelete?: boolean;
    onDeleteTask?: (taskId: string) => Promise<void> | void;
    onDeleteTasks?: (taskIds: string[]) => Promise<boolean | void> | void;
    onSaveTask?: (draft: unknown) => Promise<boolean>;
    onToggleTaskCompleted?: (task: WorkspaceTask) => Promise<boolean> | boolean;
  } = {}
) {
  const snapshot = overrides.snapshot ?? makeCompactSampleSnapshot();
  const activeData = overrides.tasks
    ? activeDataFrom(snapshot, undefined, { tasks: overrides.tasks })
    : activeDataFrom(snapshot);
  const handlers = {
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onSaveTask: vi.fn(overrides.onSaveTask ?? (async () => true)),
    onToggleTaskCompleted: vi.fn(overrides.onToggleTaskCompleted ?? (() => true)),
    onDeleteTask: vi.fn(overrides.onDeleteTask ?? (() => undefined)),
  };
  const withBulk = overrides.withoutBulkDelete
    ? handlers
    : { ...handlers, onDeleteTasks: vi.fn(overrides.onDeleteTasks ?? (() => undefined)) };
  const baseTasks = overrides.tasks ?? activeData.tasks;
  const renderWithTasks = (nextTasks: WorkspaceTask[]) => (
    <TasksScreen
      activeData={activeDataFrom(snapshot, undefined, { tasks: nextTasks })}
      settings={makeSettings()}
      {...withBulk}
    />
  );
  const view = render(renderWithTasks(baseTasks));
  return {
    activeData,
    rerenderWithTasks: (nextTasks: WorkspaceTask[]) => view.rerender(renderWithTasks(nextTasks)),
    ...handlers,
    onDeleteTasks: 'onDeleteTasks' in withBulk ? withBulk.onDeleteTasks : undefined,
  };
}

beforeEach(() => {
  dateState.today = todayDateIso();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('TasksScreen paths', () => {
  it('ticks a chore, keeps it for Undo, then dismisses the notice and hides the released row', async () => {
    const openTask = task({ id: 'open-1', title: 'Fill water bottles' });
    const { onToggleTaskCompleted } = renderScreen({ tasks: [openTask] });

    fireEvent.click(screen.getByRole('button', { name: /^Complete Fill water bottles/ }));
    expect(await screen.findByText('Done: Fill water bottles.')).toBeTruthy();
    expect(onToggleTaskCompleted).toHaveBeenCalledWith(openTask);

    fireEvent.click(screen.getByRole('button', { name: 'Undo Fill water bottles' }));
    await waitFor(() => expect(onToggleTaskCompleted).toHaveBeenCalledTimes(2));
    expect(onToggleTaskCompleted.mock.calls[1]?.[0]).toBe(openTask);
    expect(screen.queryByText('Done: Fill water bottles.')).toBeNull();

    // Tick again to show the success notice and dismiss it, which releases the held row.
    fireEvent.click(screen.getByRole('button', { name: /^Complete Fill water bottles/ }));
    expect(await screen.findByText('Done: Fill water bottles.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    await waitFor(() => expect(screen.queryByText('Fill water bottles')).toBeNull());
  });

  it('undos on the current edited row and does nothing when that row was deleted', async () => {
    const openTask = task({ id: 'undo-2', title: 'Fresh hay' });
    const { onToggleTaskCompleted, rerenderWithTasks } = renderScreen({ tasks: [openTask] });

    fireEvent.click(screen.getByRole('button', { name: /^Complete Fresh hay/ }));
    expect(await screen.findByText('Done: Fresh hay.')).toBeTruthy();
    const editedDone = { ...openTask, title: 'Fresh hay edited', completed: true };
    rerenderWithTasks([editedDone]);

    fireEvent.click(screen.getByRole('button', { name: 'Undo Fresh hay' }));
    await waitFor(() => expect(onToggleTaskCompleted).toHaveBeenCalledTimes(2));
    expect(onToggleTaskCompleted.mock.calls[1]?.[0]).toBe(editedDone);
    cleanup();

    const deletedTask = task({ id: 'undo-3', title: 'Gone chore' });
    const second = renderScreen({ tasks: [deletedTask] });
    fireEvent.click(screen.getByRole('button', { name: /^Complete Gone chore/ }));
    expect(await screen.findByText('Done: Gone chore.')).toBeTruthy();
    second.rerenderWithTasks([]);
    fireEvent.click(screen.getByRole('button', { name: 'Undo Gone chore' }));
    await waitFor(() => expect(screen.queryByText('Done: Gone chore.')).toBeNull());
    expect(second.onToggleTaskCompleted).toHaveBeenCalledTimes(1);
    cleanup();
  });

  it('releases a held row when the success notice times out', async () => {
    vi.useFakeTimers();
    try {
      const openTask = task({ id: 'timer-1', title: 'Water timer chore' });
      renderScreen({ tasks: [openTask] });

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /^Complete Water timer chore/ }));
        await Promise.resolve();
      });
      expect(screen.getByText('Done: Water timer chore.')).toBeTruthy();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(6000);
      });
      expect(screen.queryByText('Done: Water timer chore.')).toBeNull();
      expect(screen.queryByText('Water timer chore')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('deletes overdue chores one at a time when the host has no bulk delete', async () => {
    const overdueA = task({ id: 'overdue-a', title: 'Order feed', dueDateIso: '2020-01-01' });
    const overdueB = task({ id: 'overdue-b', title: 'Fix hutch', dueDateIso: '2020-01-02' });
    const { onDeleteTask, onDeleteTasks } = renderScreen({
      tasks: [overdueA, overdueB],
      withoutBulkDelete: true,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear 2 tasks' }));

    await screen.findByText('Cleared 2 overdue tasks.');
    expect(onDeleteTasks).toBeUndefined();
    expect(onDeleteTask.mock.calls.map(([id]) => id)).toEqual(['overdue-a', 'overdue-b']);
  });

  it('lists a sold animal linked to an edited chore in the animal picker', () => {
    const snapshot = makeCompactSampleSnapshot({
      animals: [
        makeAnimal('clover-sold', {
          species: 'Rabbit',
          name: 'Clover',
          tattoo: 'TW-002',
          status: 'Sold',
          archived: true,
        }),
      ],
    });
    renderScreen({
      snapshot,
      tasks: [
        task({
          id: 'sold-task',
          title: 'Clover health check',
          linkedAnimalId: 'clover-sold',
          linkedAnimalName: 'Clover',
        }),
      ],
    });

    fireEvent.click(screen.getByRole('button', { name: 'Edit Clover health check' }));
    const select = screen.getByLabelText('Linked animal') as HTMLSelectElement;
    expect(Array.from(select.options).some((option) => option.value === 'clover-sold')).toBe(true);
  });

  it('closes the add form from the toolbar Cancel and handles non-Escape keys in delete confirmation', () => {
    renderScreen({ tasks: [task({ id: 'open-1', title: 'Fill water bottles' })] });

    fireEvent.click(screen.getByRole('button', { name: 'Add Task' }));
    const form = screen.getByLabelText('Task title').closest('form') as HTMLFormElement;
    const toolbarCancel = screen
      .getAllByRole('button', { name: 'Cancel' })
      .find((button) => !form.contains(button));
    expect(toolbarCancel).toBeTruthy();
    fireEvent.click(toolbarCancel as HTMLElement);
    expect(screen.queryByLabelText('Task title')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Fill water bottles' }));
    const keep = screen.getByRole('button', { name: 'Keep' });
    fireEvent.keyDown(keep, { key: 'Enter' });
    expect(screen.getByRole('alert').textContent).toMatch(/Delete “Fill water bottles”/);
    fireEvent.keyDown(keep, { key: 'Escape' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('moves a completed Tidy reminder forward even when today is not a date', async () => {
    dateState.today = 'not-a-date';
    const tidy = task({ id: 'tidy-1', title: TIDY_TASK_TITLE, dueDateIso: '' });
    const { onSaveTask } = renderScreen({ tasks: [tidy] });

    fireEvent.click(screen.getByRole('button', { name: `Complete ${TIDY_TASK_TITLE}` }));
    await waitFor(() => expect(onSaveTask).toHaveBeenCalledTimes(1));
    expect(onSaveTask).toHaveBeenCalledWith(
      expect.objectContaining({
        title: TIDY_TASK_TITLE,
        dueDateIso: 'not-a-date',
        completed: false,
      })
    );
  });

  it('saves a new chore when requestAnimationFrame is unavailable', async () => {
    const originalRaf = Object.getOwnPropertyDescriptor(window, 'requestAnimationFrame');
    const originalRafGlobal = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame');
    const originalWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 375 });
    Object.defineProperty(window, 'requestAnimationFrame', {
      configurable: true,
      writable: true,
      value: undefined,
    });
    Object.defineProperty(globalThis, 'requestAnimationFrame', {
      configurable: true,
      writable: true,
      value: undefined,
    });
    const banner = document.createElement('div');
    banner.setAttribute('role', 'status');
    banner.textContent = 'Task Quick chore saved. Next due 2026-12-23.Dismiss';
    document.body.appendChild(banner);
    vi.spyOn(banner, 'getBoundingClientRect').mockReturnValue({
      top: 10,
      bottom: 50,
      height: 40,
      width: 300,
      left: 0,
      right: 300,
      x: 0,
      y: 10,
      toJSON: () => ({}),
    });

    try {
      renderScreen({ tasks: [] });
      fireEvent.click(screen.getByRole('button', { name: 'Add Task' }));
      fireEvent.change(screen.getByLabelText('Task title'), {
        target: { value: 'Quick chore' },
      });
      fireEvent.submit(screen.getByLabelText('Task title').closest('form') as HTMLFormElement);
      await within(document.body).findByRole('button', { name: 'Add Task' });
      await waitFor(() => expect(scrollTo).toHaveBeenCalled());
      expect(scrollTo).toHaveBeenCalledWith({ top: 2, left: 0, behavior: 'auto' });
    } finally {
      scrollTo.mockRestore();
      banner.remove();
      if (originalWidth) Object.defineProperty(window, 'innerWidth', originalWidth);
      if (originalRaf) {
        Object.defineProperty(window, 'requestAnimationFrame', originalRaf);
      } else {
        Reflect.deleteProperty(window, 'requestAnimationFrame');
      }
      if (originalRafGlobal) {
        Object.defineProperty(globalThis, 'requestAnimationFrame', originalRafGlobal);
      } else {
        Reflect.deleteProperty(globalThis, 'requestAnimationFrame');
      }
    }
  });

  it('saves a new chore with no matching status banner and no animation frame', async () => {
    const originalRaf = Object.getOwnPropertyDescriptor(window, 'requestAnimationFrame');
    const originalRafGlobal = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame');
    const originalWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 375 });
    Object.defineProperty(window, 'requestAnimationFrame', {
      configurable: true,
      writable: true,
      value: undefined,
    });
    Object.defineProperty(globalThis, 'requestAnimationFrame', {
      configurable: true,
      writable: true,
      value: undefined,
    });
    try {
      renderScreen({ tasks: [] });
      fireEvent.click(screen.getByRole('button', { name: 'Add Task' }));
      fireEvent.change(screen.getByLabelText('Task title'), {
        target: { value: 'No banner chore' },
      });
      fireEvent.submit(screen.getByLabelText('Task title').closest('form') as HTMLFormElement);
      await within(document.body).findByRole('button', { name: 'Add Task' });
      expect(screen.queryByText('No banner chore')).toBeNull();
    } finally {
      if (originalWidth) Object.defineProperty(window, 'innerWidth', originalWidth);
      if (originalRaf) {
        Object.defineProperty(window, 'requestAnimationFrame', originalRaf);
      } else {
        Reflect.deleteProperty(window, 'requestAnimationFrame');
      }
      if (originalRafGlobal) {
        Object.defineProperty(globalThis, 'requestAnimationFrame', originalRafGlobal);
      } else {
        Reflect.deleteProperty(globalThis, 'requestAnimationFrame');
      }
    }
  });

  it('reopens a completed chore from the Done list', async () => {
    const doneTask = task({ id: 'done-1', title: 'Old done chore', completed: true });
    const { onToggleTaskCompleted } = renderScreen({ tasks: [doneTask] });

    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    fireEvent.click(screen.getByRole('button', { name: /^Reopen Old done chore/ }));

    await waitFor(() => expect(onToggleTaskCompleted).toHaveBeenCalledWith(doneTask));
  });
});
