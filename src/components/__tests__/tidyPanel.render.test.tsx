// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Tidy button sits on the System Backup screen, says in plain words what
 * it removes and keeps, and waits for the keeper to agree before any data goes.
 * PART 2 — FOR AI / DEVELOPERS: Render coverage for `TidyPanel` inside the real Import / Export hub.
 */
import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import { renderHub } from './support/hubFixture';

function task(overrides: Partial<WorkspaceTask>): WorkspaceTask {
  return {
    id: 'task-1',
    species: 'Rabbit',
    title: 'Chore',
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

function snapshotWithTasks(): WorkspaceSnapshot {
  const base = makeEmptySnapshot();
  return {
    ...base,
    tasks: [
      task({ id: 'old-done', title: 'Old finished chore', completed: true, dueDateIso: '2025-03-01' }),
      task({ id: 'recent-done', title: 'Recent finished chore', completed: true, dueDateIso: '2026-11-01' }),
      task({ id: 'open-chore', title: 'Open chore', completed: false, dueDateIso: '2027-01-01' }),
    ],
  };
}

describe('the Tidy step on the System Backup screen', () => {
  it('opening the hub starts no chore', async () => {
    const snapshot = makeEmptySnapshot();
    const saveTask = vi.fn(async () => true);
    const deleteTasks = vi.fn(async () => true);

    renderHub({
      section: 'backup',
      props: { snapshot, deleteTasks, saveTask },
    });

    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(saveTask).not.toHaveBeenCalled();
    expect(deleteTasks).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(/Task Tidy app data saved/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Tidy' }));
    expect(saveTask).not.toHaveBeenCalled();
  });

  it('shows the plain-words explanation and waits for agreement before deleting', async () => {
    const snapshot = snapshotWithTasks();
    const deleteTasks = vi.fn(async () => true);
    const saveTask = vi.fn(async () => true);
    const onUpdateSettings = vi.fn();

    renderHub({
      section: 'backup',
      props: { snapshot, deleteTasks, saveTask, onUpdateSettings },
    });

    const tidyButton = screen.getByRole('button', { name: 'Tidy' });
    expect(screen.getByText(/removes finished chores older than 12 months/i)).toBeTruthy();
    expect(screen.getByText(/keeps every animal, breeding, care log and photo/i)).toBeTruthy();

    fireEvent.click(tidyButton);

    const confirm = screen.getByRole('group', { name: /confirm tidy/i });
    expect(confirm.textContent).toMatch(/Old finished chore/);
    expect(confirm.textContent).not.toMatch(/Recent finished chore/);
    expect(confirm.textContent).toMatch(/open chores/i);
    expect(confirm.textContent).toMatch(/every animal, breeding, care log and photo/i);
    expect(confirm.textContent).toMatch(/Tidied chores cannot be brought back\./);
    expect(deleteTasks).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /^tidy now$/i }));

    await waitFor(() => expect(deleteTasks).toHaveBeenCalledWith(['old-done']));
    expect(deleteTasks).toHaveBeenCalledTimes(1);
    expect(saveTask).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Tidy app data',
        species: 'Rabbit',
        category: 'Care',
        priority: 'Normal',
      })
    );
    expect(onUpdateSettings).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(/Removed 1 old finished chore/i)
    );
  });

  it('keeps every chore when the keeper cancels', async () => {
    const snapshot = snapshotWithTasks();
    const deleteTasks = vi.fn(async () => true);
    const saveTask = vi.fn(async () => true);

    renderHub({
      section: 'backup',
      props: { snapshot, deleteTasks, saveTask },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Tidy' }));
    expect(screen.getByRole('group', { name: /confirm tidy/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('group', { name: /confirm tidy/i })).toBeNull();
    expect(deleteTasks).not.toHaveBeenCalled();
    expect(saveTask).not.toHaveBeenCalledWith(expect.objectContaining({ id: 'old-done' }));
  });

  it('schedules the four-month tidy chore without deleting anything when there is nothing old', async () => {
    const snapshot = makeEmptySnapshot({
      tasks: [task({ id: 'recent-done', title: 'Recent finished chore', completed: true, dueDateIso: '2026-11-01' })],
    });
    const deleteTasks = vi.fn(async () => true);
    const saveTask = vi.fn(async () => true);

    renderHub({
      section: 'backup',
      props: { snapshot, deleteTasks, saveTask },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Tidy' }));
    fireEvent.click(screen.getByRole('button', { name: /^tidy now$/i }));

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(
        /Cleanup ran and found nothing to remove\./
      )
    );
    expect(screen.getByRole('status').textContent).toMatch(/Tidy app data/i);
    expect(deleteTasks).not.toHaveBeenCalled();
    expect(saveTask).toHaveBeenCalledWith(expect.objectContaining({ title: 'Tidy app data' }));
  });

  it('does not claim the Tidy reminder is in Tasks when the reminder save fails', async () => {
    const snapshot = makeEmptySnapshot({
      tasks: [task({ id: 'recent-done', title: 'Recent finished chore', completed: true, dueDateIso: '2026-11-01' })],
    });
    const deleteTasks = vi.fn(async () => true);
    const saveTask = vi.fn(async () => false);

    renderHub({
      section: 'backup',
      props: { snapshot, deleteTasks, saveTask },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Tidy' }));
    fireEvent.click(screen.getByRole('button', { name: /^tidy now$/i }));

    await screen.findByText(/Could not add the Tidy app data reminder/i);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(/is in Tasks/)).toBeNull();
    expect(screen.queryByText(/is due/)).toBeNull();
  });

  it('does not claim old chores were removed when the delete fails', async () => {
    const snapshot = snapshotWithTasks();
    const deleteTasks = vi.fn(async () => false);
    const saveTask = vi.fn(async () => true);

    renderHub({
      section: 'backup',
      props: { snapshot, deleteTasks, saveTask },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Tidy' }));
    fireEvent.click(screen.getByRole('button', { name: /^tidy now$/i }));

    await screen.findByText(/Could not remove old finished chores/i);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(/Removed 1 old finished chore/)).toBeNull();
  });
});
