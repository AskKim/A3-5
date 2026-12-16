// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The task screen lists the species' chores open-first, ticks and deletes
 * through the store, links a chore back to its animal, and adds one through the shared form.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/components/TasksScreen.tsx` is the surface the `tasks` module's switch removes, so the suite
 * proves the list, the filter, the three store calls and the add form, not the styling.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TasksScreen } from '../TasksScreen';
import { formatReadableDate, todayDateIso } from '../../domain/models';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  makeAnimal,
  makeCompactSampleSnapshot,
  makeSettings,
} from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';

afterEach(cleanup);

function renderScreen(overrides: { tasks?: WorkspaceTask[]; snapshot?: WorkspaceSnapshot } = {}) {
  const snapshot = overrides.snapshot ?? makeCompactSampleSnapshot();
  const activeData = overrides.tasks
    ? activeDataFrom(snapshot, undefined, { tasks: overrides.tasks })
    : activeDataFrom(snapshot);
  const handlers = {
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onSaveTask: vi.fn(async () => true),
    onToggleTaskCompleted: vi.fn(),
    onDeleteTask: vi.fn(),
  };
  render(<TasksScreen activeData={activeData} settings={makeSettings()} {...handlers} />);
  return { activeData, ...handlers };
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

describe('Tasks screen', () => {
  it('lists open chores with the species in the heading and hides completed ones by default', () => {
    renderScreen({
      tasks: [
        task({ id: 'open-1', title: 'Fill water bottles' }),
        task({ id: 'done-1', title: 'Clean nest box', completed: true }),
      ],
    });

    expect(
      screen.getByRole('heading', { level: 1, name: /Tasks — Rabbit/i })
    ).toBeTruthy();
    expect(screen.getByText('Fill water bottles')).toBeTruthy();
    expect(screen.queryByText('Clean nest box')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByText('Clean nest box')).toBeTruthy();
    expect(screen.queryByText('Fill water bottles')).toBeNull();
  });

  it('puts the shared Back to Rabbit Hub control at the top-left above the heading', () => {
    const { onBackToHub } = renderScreen();
    const back = screen.getByRole('button', { name: 'Back to Rabbit Hub' });
    expect(back.getAttribute('data-back-control')).toBe('');
    expect(back.className).toContain('min-h-[44px]');
    const heading = screen.getByRole('heading', { level: 1, name: /Tasks — Rabbit/i });
    expect(back.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Back to Home/ })).toBeNull();
    fireEvent.click(back);
    expect(onBackToHub).toHaveBeenCalledTimes(1);
  });

  it('ticks, deletes and opens the animal a chore belongs to through its props', () => {
    const first = task({ id: 'open-1', title: 'Fill water bottles' });
    const linked = task({
      id: 'open-2',
      title: 'Trim nails',
      linkedAnimalId: 'rabbit-1',
      linkedAnimalName: 'Clover',
    });
    const { onToggleTaskCompleted, onDeleteTask, onOpenAnimal } = renderScreen({
      tasks: [first, linked],
    });

    fireEvent.click(screen.getByRole('button', { name: /Complete Fill water bottles/i }));
    expect(onToggleTaskCompleted).toHaveBeenCalledWith(first);

    fireEvent.click(screen.getByRole('button', { name: 'Clover' }));
    expect(onOpenAnimal).toHaveBeenCalledWith('rabbit-1');

    fireEvent.click(screen.getByRole('button', { name: /Delete Fill water bottles/i }));
    expect(onDeleteTask).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toMatch(/Delete “Fill water bottles”\? This cannot be undone\./);

    fireEvent.click(screen.getByRole('button', { name: /Yes, delete/i }));
    expect(onDeleteTask).toHaveBeenCalledWith('open-1');
  });

  it('moves focus into the delete confirmation, and back to Delete on Keep or Escape', () => {
    renderScreen({ tasks: [task({ id: 'open-1', title: 'Fill water bottles' })] });

    const openConfirm = () => {
      const deleteButton = screen.getByRole('button', { name: /Delete Fill water bottles/i });
      deleteButton.focus();
      fireEvent.click(deleteButton);
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep' }));
      return deleteButton;
    };

    const deleteButton = openConfirm();
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: /Delete Fill water bottles/i })
    );
    expect(deleteButton).toBeTruthy();

    openConfirm();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Keep' }), { key: 'Escape' });
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: /Delete Fill water bottles/i })
    );
  });

  it('adds one chore when the save is fired twice in the same frame', async () => {
    const { onSaveTask } = renderScreen({ tasks: [] });

    fireEvent.click(screen.getByRole('button', { name: /Add a chore/i }));
    fireEvent.change(screen.getByLabelText('Chore title'), {
      target: { value: 'Double tap chore' },
    });
    const form = screen.getByLabelText('Chore title').closest('form') as HTMLFormElement;
    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(onSaveTask).toHaveBeenCalledTimes(1);
  });

  it('adds a chore through the shared form and sends the draft to the store', async () => {
    const { onSaveTask } = renderScreen({ tasks: [] });

    fireEvent.click(screen.getByRole('button', { name: /Add a chore/i }));
    fireEvent.change(screen.getByLabelText('Chore title'), {
      target: { value: 'Weigh the litter' },
    });
    fireEvent.submit(screen.getByLabelText('Chore title').closest('form') as HTMLFormElement);

    expect(onSaveTask).toHaveBeenCalledTimes(1);
    const draft = (onSaveTask as unknown as { mock: { calls: [Record<string, unknown>][] } }).mock
      .calls[0][0];
    expect(draft).toMatchObject({ title: 'Weigh the litter', species: 'Rabbit', completed: false });
    // The form closes once the store accepts the draft.
    await within(document.body).findByRole('button', { name: /Add a chore/i });
  });

  it('keeps a chore linked to a sold animal listed and marks the animal Sold', () => {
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
          id: 'clover-health',
          title: 'Clover health check',
          linkedAnimalId: 'clover-sold',
          linkedAnimalName: 'Clover',
        }),
      ],
    });

    expect(screen.getByText('Clover health check')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Clover' })).toBeTruthy();
    expect(screen.getByText('Sold')).toBeTruthy();
  });

  it('names overdue, today, completed and no-date rows in words beside the colour', () => {
    const today = todayDateIso();
    const overdueDate = '2020-01-01';
    renderScreen({
      tasks: [
        task({ id: 'overdue-1', title: 'Order feed', dueDateIso: overdueDate }),
        task({ id: 'today-1', title: 'Feed Briar', dueDateIso: today }),
        task({ id: 'done-1', title: 'Groom Briar', dueDateIso: overdueDate, completed: true }),
        task({ id: 'nodate-1', title: 'Check first aid kit', dueDateIso: '' }),
      ],
    });
    fireEvent.click(screen.getByRole('button', { name: 'All' }));

    const rowOf = (title: string) =>
      screen.getByText(title).parentElement?.parentElement as HTMLElement;

    expect(
      within(rowOf('Order feed')).getByText(`Overdue: ${formatReadableDate(overdueDate)}`)
    ).toBeTruthy();
    expect(
      within(rowOf('Feed Briar')).getByText(`Today: ${formatReadableDate(today)}`)
    ).toBeTruthy();
    expect(within(rowOf('Groom Briar')).getByText('Completed')).toBeTruthy();
    expect(within(rowOf('Check first aid kit')).getByText('No due date')).toBeTruthy();

    expect(
      within(rowOf('Order feed')).getByRole('button', { name: 'Complete Order feed (Overdue)' })
    ).toBeTruthy();
    expect(
      within(rowOf('Feed Briar')).getByRole('button', { name: 'Complete Feed Briar (Today)' })
    ).toBeTruthy();
    expect(
      within(rowOf('Groom Briar')).getByRole('button', { name: 'Reopen Groom Briar (Completed)' })
    ).toBeTruthy();
  });

  it('starts the next chore with no linked animal and today as its due date', async () => {
    const { onSaveTask, activeData } = renderScreen({ tasks: [] });
    const animal = activeData.activeAnimals[0]!;

    fireEvent.click(screen.getByRole('button', { name: /Add a chore/i }));
    fireEvent.change(screen.getByLabelText('Chore title'), {
      target: { value: 'Trim Clover' },
    });
    fireEvent.change(screen.getByLabelText('Chore due date'), {
      target: { value: '2099-01-02' },
    });
    fireEvent.change(screen.getByLabelText('Linked animal'), {
      target: { value: animal.id },
    });
    fireEvent.submit(screen.getByLabelText('Chore title').closest('form') as HTMLFormElement);

    expect(onSaveTask).toHaveBeenCalledWith(
      expect.objectContaining({ linkedAnimalId: animal.id, dueDateIso: '2099-01-02' })
    );
    await within(document.body).findByRole('button', { name: /Add a chore/i });
    fireEvent.click(screen.getByRole('button', { name: /Add a chore/i }));

    expect((screen.getByLabelText('Linked animal') as HTMLSelectElement).value).toBe('');
    expect((screen.getByLabelText('Chore due date') as HTMLInputElement).value).toBe(
      todayDateIso()
    );
  });
});
