// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Extra task-screen paths: undo and reopen, dismissing a confirmation, the
 * archived-animal link on edit, the delete confirmation ignoring other keys, and saving a task
 * when no status banner exists.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Covers the remaining uncovered branches of `src/components/TasksScreen.tsx` without touching the
 * production component: the held-row release effect, reopen success and throw paths, the form's
 * archived linked-animal merge, and the delete-confirm keydown guard.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TasksScreen } from '../TasksScreen';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  makeAnimal,
  makeCompactSampleSnapshot,
  makeSettings,
} from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import { TIDY_TASK_TITLE } from '../../domain/workspaceTidy';

afterEach(cleanup);

function renderScreen(
  overrides: {
    tasks?: WorkspaceTask[];
    snapshot?: WorkspaceSnapshot;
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
    onDeleteTask: vi.fn(),
  };
  render(<TasksScreen activeData={activeData} settings={makeSettings()} {...handlers} />);
  return handlers;
}

const task = (overrides: Partial<WorkspaceTask>): WorkspaceTask => ({
  id: 'task-1',
  species: 'Rabbit',
  title: 'Check water line',
  category: 'Care',
  priority: 'Normal',
  dueDateIso: '2026-12-01',
  linkedAnimalId: '',
  linkedAnimalName: '',
  linkedBreedingId: '',
  completed: false,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
  ...overrides,
});

describe('Tasks screen floor paths', () => {
  it('undoes a just-ticked chore through its Undo button and shows it open again', async () => {
    const openTask = task({ id: 'open-1', title: 'Fill water bottles' });
    const { onToggleTaskCompleted } = renderScreen({ tasks: [openTask] });

    fireEvent.click(screen.getByRole('button', { name: /Complete Fill water bottles/i }));
    expect(await screen.findByText('Done: Fill water bottles.')).toBeTruthy();
    const undo = screen.getByRole('button', { name: 'Undo Fill water bottles' });

    fireEvent.click(undo);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Undo Fill water bottles' })).toBeNull());
    expect(onToggleTaskCompleted).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'open-1', completed: false })
    );
    expect(await screen.findByRole('button', { name: /Complete Fill water bottles/i })).toBeTruthy();
  });

  it('reopens a completed chore from the Done list when the store accepts', async () => {
    const doneTask = task({ id: 'done-1', title: 'Clean nest box', completed: true });
    const { onToggleTaskCompleted } = renderScreen({
      tasks: [doneTask],
      onToggleTaskCompleted: vi.fn(async () => true),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    fireEvent.click(screen.getByRole('button', { name: /Reopen Clean nest box/i }));

    await waitFor(() => expect(onToggleTaskCompleted).toHaveBeenCalledWith(doneTask));
    expect(screen.queryByText(/Could not reopen/)).toBeNull();
  });

  it('names a thrown reopen failure on a completed chore', async () => {
    const doneTask = task({ id: 'done-1', title: 'Clean nest box', completed: true });
    renderScreen({
      tasks: [doneTask],
      onToggleTaskCompleted: vi.fn(async () => {
        throw new Error('offline');
      }),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    fireEvent.click(screen.getByRole('button', { name: /Reopen Clean nest box/i }));

    expect(
      await screen.findByText('Could not reopen "Clean nest box"; it was not saved, so try again.')
    ).toBeTruthy();
  });

  it('releases a held ticked chore once its Done notice is dismissed', async () => {
    renderScreen({ tasks: [task({ id: 'open-1', title: 'Fill water bottles' })] });

    fireEvent.click(screen.getByRole('button', { name: /Complete Fill water bottles/i }));
    expect(await screen.findByText('Done: Fill water bottles.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Undo Fill water bottles' })).toBeTruthy();

    const notice = screen.getByText('Done: Fill water bottles.').closest('[role="status"]') as HTMLElement;
    fireEvent.click(within(notice).getByRole('button', { name: /Dismiss/i }));

    await waitFor(() => expect(screen.queryByText('Fill water bottles')).toBeNull());
    expect(screen.queryByRole('button', { name: 'Undo Fill water bottles' })).toBeNull();
  });

  it('keeps the archived linked animal in the edit form and saves its id and name', async () => {
    const snapshot = makeCompactSampleSnapshot({
      animals: [
        makeAnimal('arch-1', {
          species: 'Rabbit',
          name: 'Old Clover',
          tattoo: 'TW-009',
          status: 'Archived',
          archived: true,
        }),
      ],
    });
    const archivedTask = task({
      id: 'arch-task',
      title: 'Old check',
      linkedAnimalId: 'arch-1',
      linkedAnimalName: 'Old Clover',
    });
    const { onSaveTask } = renderScreen({ snapshot, tasks: [archivedTask] });

    fireEvent.click(screen.getByRole('button', { name: 'Edit Old check' }));
    const select = screen.getByLabelText('Linked animal') as HTMLSelectElement;
    expect(select.value).toBe('arch-1');
    expect(within(select).getByRole('option', { name: 'Old Clover (TW-009)' })).toBeTruthy();

    fireEvent.submit(screen.getByLabelText('Task title').closest('form') as HTMLFormElement);
    await waitFor(() => expect(onSaveTask).toHaveBeenCalledTimes(1));
    expect((onSaveTask as unknown as { mock: { calls: [Record<string, unknown>][] } }).mock.calls[0][0]).toMatchObject({
      id: 'arch-task',
      linkedAnimalId: 'arch-1',
      linkedAnimalName: 'Old Clover',
    });
  });

  it('drops a linked animal id that is no longer in the herd when saving an edit', async () => {
    const ghostTask = task({
      id: 'ghost-task',
      title: 'Ghost check',
      linkedAnimalId: 'missing-animal',
      linkedAnimalName: 'Ghost',
    });
    const { onSaveTask } = renderScreen({ tasks: [ghostTask] });

    fireEvent.click(screen.getByRole('button', { name: 'Edit Ghost check' }));
    expect((screen.getByLabelText('Linked animal') as HTMLSelectElement).value).toBe('');
    fireEvent.submit(screen.getByLabelText('Task title').closest('form') as HTMLFormElement);
    await waitFor(() => expect(onSaveTask).toHaveBeenCalledTimes(1));
    expect((onSaveTask as unknown as { mock: { calls: [Record<string, unknown>][] } }).mock.calls[0][0]).toMatchObject({
      id: 'ghost-task',
      linkedAnimalId: '',
      linkedAnimalName: '',
    });
  });

  it('ignores keys other than Escape in the delete confirmation', () => {
    renderScreen({ tasks: [task({ id: 'open-1', title: 'Fill water bottles' })] });

    fireEvent.click(screen.getByRole('button', { name: /Delete Fill water bottles/i }));
    const alert = screen.getByRole('alert');
    fireEvent.keyDown(alert, { key: 'Enter' });
    fireEvent.keyDown(alert, { key: 'Tab' });
    expect(screen.getByRole('button', { name: 'Keep' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Yes, delete/i })).toBeTruthy();
  });

  it('saves a phone task without a status banner, even when requestAnimationFrame is absent', async () => {
    const originalWidth = window.innerWidth;
    const originalRaf = Object.getOwnPropertyDescriptor(window, 'requestAnimationFrame');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    Object.defineProperty(window, 'requestAnimationFrame', {
      configurable: true,
      writable: true,
      value: undefined,
    });
    try {
      const { onSaveTask } = renderScreen({ tasks: [] });
      fireEvent.click(screen.getByRole('button', { name: /Add Task/i }));
      fireEvent.change(screen.getByLabelText('Task title'), {
        target: { value: 'Phone chore' },
      });
      fireEvent.submit(screen.getByLabelText('Task title').closest('form') as HTMLFormElement);
      await waitFor(() => expect(onSaveTask).toHaveBeenCalledTimes(1));
      expect(await within(document.body).findByRole('button', { name: /Add Task/i })).toBeTruthy();
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
      if (originalRaf) {
        Object.defineProperty(window, 'requestAnimationFrame', originalRaf);
      }
    }
  });

  it('does not schedule a second tidy chore while another tidy chore is still open', async () => {
    const tidy = (id: string, title: string) =>
      task({ id, title, dueDateIso: '' });
    const onSaveTask = vi.fn(async () => true);
    renderScreen({
      tasks: [
        tidy('tidy-1', TIDY_TASK_TITLE),
        tidy('tidy-2', TIDY_TASK_TITLE),
      ],
      onSaveTask,
    });

    fireEvent.click(screen.getAllByRole('button', { name: /Complete Tidy app data/i })[0]);

    expect(await screen.findByText('Done: Tidy app data.')).toBeTruthy();
    expect(onSaveTask).not.toHaveBeenCalled();
  });
});
