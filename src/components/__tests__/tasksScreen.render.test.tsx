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

import fs from 'node:fs';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
import { TIDY_TASK_TITLE, addMonthsToIsoDate } from '../../domain/workspaceTidy';

afterEach(cleanup);

function renderScreen(
  overrides: {
    tasks?: WorkspaceTask[];
    snapshot?: WorkspaceSnapshot;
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
  const onDeleteTask = vi.fn(overrides.onDeleteTask ?? (() => undefined));
  const onDeleteTasks = vi.fn(overrides.onDeleteTasks ?? (() => undefined));
  const handlers = {
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onSaveTask: vi.fn(overrides.onSaveTask ?? (async () => true)),
    onToggleTaskCompleted: vi.fn(overrides.onToggleTaskCompleted ?? (() => true)),
    onDeleteTask,
    onDeleteTasks,
  };
  render(<TasksScreen activeData={activeData} settings={makeSettings()} {...handlers} />);
  return { activeData, ...handlers };
}

function fileWithText(text: string): File {
  const file = new File([text], 'tasks.csv', { type: 'text/csv' });
  Object.defineProperty(file, 'text', { value: async () => text });
  return file;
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

  it('says why the Open and All lists are empty and names the Add Task action', () => {
    renderScreen({ tasks: [] });

    const message = 'No tasks yet — press Add Task above to add one.';
    expect(screen.getByText(message)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add Task' })).toBeTruthy();
    expect(screen.queryByText(/hub board/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByText(message)).toBeTruthy();
  });

  it('gives the task list phone bottom space for the bottom bar plus a little, and clears it from md up', () => {
    renderScreen({ tasks: [task({ id: 'only-1', title: 'Fill water bottles' })] });
    const list = screen.getByLabelText('Task list');
    expect(list.className).toContain('pb-[calc(4rem+env(safe-area-inset-bottom,0px))]');
    expect(list.className).toContain('md:pb-0');
  });

  it('says why the Done list is empty and how to fill it', () => {
    renderScreen({ tasks: [task({ id: 'open-1', title: 'Fill water bottles' })] });

    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    expect(
      screen.getByText(
        'No tasks are ticked off yet. Add a task above, tick it off when it is done, and it will show here.'
      )
    ).toBeTruthy();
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

  it('ZOOM-TASKS-CONTROLS-1 keeps Back to Rabbit Hub and the Last filter on the page at 390 px and 400% zoom', () => {
    renderScreen();
    const back = screen.getByRole('button', { name: 'Back to Rabbit Hub' });
    expect(back.getAttribute('data-back-control')).toBe('');
    const last = screen.getByLabelText(/Last/i);
    expect(last.id).toBe('breeding-tick-sheet-window');
    expect(last.parentElement?.className).toContain('tick-window');
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/@media \(max-width: 8rem\)\s*\{[\s\S]*?\[data-back-control\]\s*\{[^}]*white-space:\s*normal/);
    expect(css).toMatch(/\[data-back-control\]\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.tick-window\s*\{[^}]*flex:\s*1 1 100%/);
    expect(css).toMatch(/#breeding-tick-sheet-window\s*\{[^}]*min-height:\s*44px/);
  });

  it('shows the linked breeding label on the task row', () => {
    renderScreen({
      tasks: [task({ id: 'bred-1', title: 'Palpate litter', linkedBreedingId: 'seed-rabbit-breeding-active' })],
    });
    expect(screen.getByText('Copper Creek Crimson Clover × Copper Creek Firestorm')).toBeTruthy();
  });

  it('previews an imported task CSV and saves it only after confirm, then reports the count', async () => {
    const { onSaveTask } = renderScreen({ tasks: [] });
    const csv = [
      'Species,Task,Due,Category,Priority,Status,Animal,Linked_Animal_ID,Linked_Breeding_ID,Created_At,Updated_At',
      'Rabbit,Import me,2026-12-20,Care,Normal,Open,Clover,rabbit-1,seed-rabbit-breeding-active,2026-01-01T00:00:00.000Z,2026-01-02T00:00:00.000Z',
    ].join('\r\n');

    fireEvent.change(screen.getByLabelText(/Choose Task List Spreadsheet/), {
      target: { files: [fileWithText(csv)] },
    });
    await waitFor(() => expect(screen.getByRole('group', { name: 'Task import preview' })).toBeTruthy());
    expect(onSaveTask).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Import these tasks' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Imported 1 task.'));
    expect(onSaveTask).toHaveBeenCalledTimes(1);
    const imported = (onSaveTask as unknown as { mock: { calls: [WorkspaceTask[]][] } }).mock
      .calls[0][0];
    expect(imported[0]).toMatchObject({
      title: 'Import me',
      dueDateIso: '2026-12-20',
      linkedAnimalId: 'rabbit-1',
      linkedAnimalName: 'Clover',
      linkedBreedingId: 'seed-rabbit-breeding-active',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
  });

  it('refuses an empty task CSV before reading it', async () => {
    const { onSaveTask } = renderScreen({ tasks: [] });
    const text = vi.fn(async () => '');
    const file = new File([], 'empty-tasks.csv', { type: 'text/csv' });
    Object.defineProperty(file, 'text', { value: text });
    fireEvent.change(screen.getByLabelText(/Choose Task List Spreadsheet/), {
      target: { files: [file] },
    });
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'File "empty-tasks.csv" is empty (0 bytes). Pick another file.'
      )
    );
    expect(text).not.toHaveBeenCalled();
    expect(onSaveTask).not.toHaveBeenCalled();
  });

  it('refuses a bad task CSV with one clear alert and imports nothing', async () => {
    const { onSaveTask } = renderScreen({ tasks: [] });
    fireEvent.change(screen.getByLabelText(/Choose Task List Spreadsheet/), {
      target: { files: [fileWithText('Species,Due\r\nRabbit,2026-12-20')] },
    });
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('missing the Task column')
    );
    expect(onSaveTask).not.toHaveBeenCalled();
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

  it('moves focus into the edit form when Edit is pressed and returns it to the row Edit button on Cancel', () => {
    renderScreen({ tasks: [task({ id: 'edit-1', title: 'Fill water bottles' })] });

    const editButton = screen.getByRole('button', { name: 'Edit Fill water bottles' });
    editButton.focus();
    fireEvent.click(editButton);

    const titleInput = screen.getByLabelText('Task title') as HTMLInputElement;
    expect(document.activeElement).toBe(titleInput);
    expect(titleInput.value).toBe('Fill water bottles');

    const form = titleInput.closest('form') as HTMLFormElement;
    fireEvent.click(within(form).getByRole('button', { name: 'Cancel' }));
    expect(document.activeElement).toBe(editButton);
  });

  it('returns focus to Add Task when the add form is cancelled', () => {
    renderScreen({ tasks: [] });

    const addButton = screen.getByRole('button', { name: 'Add Task' });
    addButton.focus();
    fireEvent.click(addButton);
    const form = screen.getByLabelText('Task title').closest('form') as HTMLFormElement;
    fireEvent.click(within(form).getByRole('button', { name: 'Cancel' }));

    expect(document.activeElement).toBe(addButton);
  });

  it('closes the add form on Escape and leaves typed text in place', () => {
    renderScreen({ tasks: [] });

    const addButton = screen.getByRole('button', { name: 'Add Task' });
    addButton.focus();
    fireEvent.click(addButton);
    const form = screen.getByLabelText('Task title').closest('form') as HTMLFormElement;
    fireEvent.keyDown(form, { key: 'Escape' });
    expect(screen.queryByLabelText('Task title')).toBeNull();
    expect(document.activeElement).toBe(addButton);

    fireEvent.click(addButton);
    const title = screen.getByLabelText('Task title');
    fireEvent.change(title, { target: { value: 'Trim nails' } });
    fireEvent.keyDown(title, { key: 'Escape' });
    expect(screen.getByLabelText('Task title')).toBeTruthy();
    const reopenedForm = title.closest('form') as HTMLFormElement;
    fireEvent.click(within(reopenedForm).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Task title')).toBeNull();
    expect(document.activeElement).toBe(addButton);
  });

  it('adds one chore when the save is fired twice in the same frame', async () => {
    const { onSaveTask } = renderScreen({ tasks: [] });

    fireEvent.click(screen.getByRole('button', { name: /Add Task/i }));
    fireEvent.change(screen.getByLabelText('Task title'), {
      target: { value: 'Double tap chore' },
    });
    const form = screen.getByLabelText('Task title').closest('form') as HTMLFormElement;
    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(onSaveTask).toHaveBeenCalledTimes(1);
  });

  it('adds a chore through the shared form and sends the draft to the store', async () => {
    const { onSaveTask } = renderScreen({ tasks: [] });

    fireEvent.click(screen.getByRole('button', { name: /Add Task/i }));
    fireEvent.change(screen.getByLabelText('Task title'), {
      target: { value: 'Weigh the litter' },
    });
    fireEvent.submit(screen.getByLabelText('Task title').closest('form') as HTMLFormElement);

    expect(onSaveTask).toHaveBeenCalledTimes(1);
    const draft = (onSaveTask as unknown as { mock: { calls: [Record<string, unknown>][] } }).mock
      .calls[0][0];
    expect(draft).toMatchObject({ title: 'Weigh the litter', species: 'Rabbit', completed: false });
    // The form closes once the store accepts the draft.
    await within(document.body).findByRole('button', { name: /Add Task/i });
  });

  it('brings the saved-task banner below the sticky header on a phone, and leaves desktop scroll alone', async () => {
    // The saved-task status banner lives in App.tsx above the route; mount the same role=status node.
    const banner = document.createElement('div');
    banner.setAttribute('role', 'status');
    banner.textContent = 'Task Weigh the litter saved. Next due 2026-12-23.Dismiss';
    document.body.appendChild(banner);
    const header = document.createElement('header');
    header.className = 'sticky top-0';
    document.body.appendChild(header);

    const rect = (top: number, bottom: number): DOMRect => ({
      top,
      bottom,
      height: bottom - top,
      width: 366,
      left: 12,
      right: 378,
      x: 12,
      y: top,
      toJSON: () => ({}),
    });
    const originalWidth = window.innerWidth;
    const originalScrollY = Object.getOwnPropertyDescriptor(window, 'scrollY');
    const originalRaf = Object.getOwnPropertyDescriptor(window, 'requestAnimationFrame');
    const scrolled = { y: 501 };
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    Object.defineProperty(window, 'scrollY', { configurable: true, get: () => scrolled.y });
    vi.spyOn(banner, 'getBoundingClientRect').mockReturnValue(rect(-123, -57));
    vi.spyOn(header, 'getBoundingClientRect').mockReturnValue(rect(0, 56));
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const frames: FrameRequestCallback[] = [];
    Object.defineProperty(window, 'requestAnimationFrame', {
      configurable: true,
      writable: true,
      value: (callback: FrameRequestCallback) => {
        frames.push(callback);
        return frames.length;
      },
    });

    try {
      renderScreen({ tasks: [] });
      fireEvent.click(screen.getByRole('button', { name: 'Add Task' }));
      fireEvent.change(screen.getByLabelText('Task title'), {
        target: { value: 'Weigh the litter' },
      });
      fireEvent.submit(screen.getByLabelText('Task title').closest('form') as HTMLFormElement);
      await within(document.body).findByRole('button', { name: /Add Task/i });
      while (frames.length) frames.shift()?.(0);
      // 56 px sticky header + 8 px gap: banner top -123 + scrollY 501 - 64 = 314.
      expect(scrollTo).toHaveBeenCalledWith({ top: 314, left: 0, behavior: 'auto' });

      scrollTo.mockClear();
      frames.length = 0;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
      scrolled.y = 0;
      fireEvent.click(screen.getByRole('button', { name: /Add Task/i }));
      fireEvent.change(screen.getByLabelText('Task title'), {
        target: { value: 'Weigh the litter' },
      });
      fireEvent.submit(screen.getByLabelText('Task title').closest('form') as HTMLFormElement);
      await within(document.body).findByRole('button', { name: /Add Task/i });
      while (frames.length) frames.shift()?.(0);
      expect(scrollTo).not.toHaveBeenCalled();
    } finally {
      scrollTo.mockRestore();
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
      if (originalScrollY) Object.defineProperty(window, 'scrollY', originalScrollY);
      if (originalRaf) {
        Object.defineProperty(window, 'requestAnimationFrame', originalRaf);
      } else {
        delete (window as { requestAnimationFrame?: unknown }).requestAnimationFrame;
      }
      banner.remove();
      header.remove();
    }
  });

  it('wraps a long task title and linked animal name so they stay inside the row', () => {
    const longTitle = 'Checkwaterbottlesandhayforpenonewithaverylongunbrokentitlethatmayoverflow';
    const longName = 'WillowBendCloverWithAnUnusuallyLongUnbrokenNameForAPhoneRow';
    renderScreen({
      tasks: [
        task({
          id: 'long-1',
          title: longTitle,
          linkedAnimalId: 'rabbit-1',
          linkedAnimalName: longName,
        }),
      ],
    });

    const title = screen.getByText(longTitle);
    expect(title.className).toContain('break-words');
    expect(title.className).toContain('min-w-0');
    const link = screen.getByRole('button', { name: longName });
    expect(link.className).toContain('break-words');
    expect(link.className).toContain('max-w-full');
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
    expect(
      within(rowOf('Groom Briar')).getByText(`Due ${formatReadableDate(overdueDate)}`)
    ).toBeTruthy();
    expect(within(rowOf('Groom Briar')).queryByText(formatReadableDate(overdueDate))).toBeNull();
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

  it('clears only open overdue tasks after a counted, named confirmation', async () => {
    const today = todayDateIso();
    const overdueA = task({ id: 'overdue-a', title: 'Order feed', dueDateIso: '2020-01-01' });
    const overdueB = task({ id: 'overdue-b', title: 'Fix hutch', dueDateIso: '2020-01-02' });
    const doneOld = task({
      id: 'done-old',
      title: 'Old done chore',
      dueDateIso: '2020-01-03',
      completed: true,
    });
    const dueToday = task({ id: 'due-today', title: 'Feed today', dueDateIso: today });
    const future = task({ id: 'future', title: 'Future chore', dueDateIso: '2099-01-01' });
    const noDate = task({ id: 'nodate', title: 'No date chore', dueDateIso: '' });
    const { onDeleteTask, onDeleteTasks } = renderScreen({
      tasks: [overdueA, overdueB, doneOld, dueToday, future, noDate],
    });

    const clearButton = screen.getByRole('button', { name: 'Clear outdated and overdue tasks' });
    expect(clearButton.hasAttribute('disabled')).toBe(false);
    fireEvent.click(clearButton);

    const confirm = screen.getByRole('group', { name: 'Confirm clear outdated and overdue tasks' });
    expect(within(confirm).getByText('Clear 2 overdue (outdated) tasks? They will be deleted.')).toBeTruthy();
    expect(within(confirm).getByText(/Order feed/)).toBeTruthy();
    expect(within(confirm).getByText(/Fix hutch/)).toBeTruthy();
    expect(
      within(confirm).queryByText(/Old done chore|Feed today|Future chore|No date chore/)
    ).toBeNull();

    fireEvent.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    expect(onDeleteTask).not.toHaveBeenCalled();
    expect(onDeleteTasks).not.toHaveBeenCalled();
    expect(screen.queryByRole('group', { name: 'Confirm clear outdated and overdue tasks' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear 2 tasks' }));
    await screen.findByText('Cleared 2 overdue tasks.');
    expect(onDeleteTasks).toHaveBeenCalledTimes(1);
    expect((onDeleteTasks.mock.calls[0]?.[0] as string[]).slice().sort()).toEqual([
      'overdue-a',
      'overdue-b',
    ]);
    expect(onDeleteTask).not.toHaveBeenCalled();
  });

  it('waits for the one bulk clear before it reports, and reports a failed clear', async () => {
    const overdueA = task({ id: 'overdue-a', title: 'Order feed', dueDateIso: '2020-01-01' });
    const overdueB = task({ id: 'overdue-b', title: 'Fix hutch', dueDateIso: '2020-01-02' });
    let release: () => void = () => {};
    const onDeleteTasks = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        })
    );
    renderScreen({ tasks: [overdueA, overdueB], onDeleteTasks });

    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear 2 tasks' }));
    expect(onDeleteTasks).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Cleared/)).toBeNull();
    release();
    await screen.findByText('Cleared 2 overdue tasks.');
    cleanup();

    const failed = vi.fn(async () => {
      throw new Error('delete failed');
    });
    renderScreen({ tasks: [overdueA, overdueB], onDeleteTasks: failed });
    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear 2 tasks' }));
    await screen.findByText('Could not clear all overdue tasks. Try again.');
    expect(failed).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Cleared/)).toBeNull();
  });

  it('reports a failed bulk clear when the delete action resolves false', async () => {
    const overdueA = task({ id: 'overdue-a', title: 'Order feed', dueDateIso: '2020-01-01' });
    const onDeleteTasks = vi.fn(async () => false);
    renderScreen({ tasks: [overdueA], onDeleteTasks });

    fireEvent.click(screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear 1 task' }));

    await screen.findByText('Could not clear all overdue tasks. Try again.');
    expect(onDeleteTasks).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Cleared/)).toBeNull();
    expect(screen.getByText('Order feed')).toBeTruthy();
  });

  it('disables the overdue clear when nothing is overdue', () => {
    renderScreen({ tasks: [task({ id: 'future', dueDateIso: '2099-01-01' })] });
    expect(
      screen.getByRole('button', { name: 'Clear outdated and overdue tasks' }).hasAttribute('disabled')
    ).toBe(true);
  });

  it('starts the next chore from the tasks screen with no linked animal and today as its due date', async () => {
    const { onSaveTask, activeData } = renderScreen({ tasks: [] });
    const animal = activeData.activeAnimals[0]!;

    fireEvent.click(screen.getByRole('button', { name: /Add Task/i }));
    fireEvent.change(screen.getByLabelText('Task title'), {
      target: { value: 'Trim Clover' },
    });
    fireEvent.change(screen.getByLabelText('Task due date'), {
      target: { value: '2099-01-02' },
    });
    fireEvent.change(screen.getByLabelText('Linked animal'), {
      target: { value: animal.id },
    });
    fireEvent.submit(screen.getByLabelText('Task title').closest('form') as HTMLFormElement);

    expect(onSaveTask).toHaveBeenCalledWith(
      expect.objectContaining({ linkedAnimalId: animal.id, dueDateIso: '2099-01-02' })
    );
    await within(document.body).findByRole('button', { name: /Add Task/i });
    fireEvent.click(screen.getByRole('button', { name: /Add Task/i }));

    expect((screen.getByLabelText('Linked animal') as HTMLSelectElement).value).toBe('');
    expect((screen.getByLabelText('Task due date') as HTMLInputElement).value).toBe(
      todayDateIso()
    );
  });

  it('shows an alert on the Task title when Add Task is submitted with no title and clears it when a title is typed', () => {
    const { onSaveTask } = renderScreen({ tasks: [] });

    fireEvent.click(screen.getByRole('button', { name: 'Add Task' }));
    fireEvent.submit(screen.getByLabelText('Task title').closest('form') as HTMLFormElement);

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe(
      'Task title is required. Type a title in the Task title box, then press Save Task.'
    );
    const titleInput = screen.getByLabelText('Task title');
    expect(titleInput.getAttribute('aria-invalid')).toBe('true');
    expect(titleInput.getAttribute('aria-describedby')).toBe('err');
    expect(document.getElementById('err')).toBe(alert);
    expect(onSaveTask).not.toHaveBeenCalled();

    fireEvent.change(titleInput, { target: { value: 'Fill water bottles' } });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(titleInput.getAttribute('aria-invalid')).not.toBe('true');
  });

  it('keeps the row and names it when the store refuses or throws on a tick', async () => {
    const openTask = task({ id: 'open-1', title: 'Fill water bottles' });
    const onToggleTaskCompleted = vi
      .fn()
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce(new Error('offline'));
    renderScreen({ tasks: [openTask], onToggleTaskCompleted });

    fireEvent.click(screen.getByRole('button', { name: /Complete Fill water bottles/i }));
    expect(
      await screen.findByText('Could not mark "Fill water bottles" done; it was not saved, so try again.')
    ).toBeTruthy();
    expect(onToggleTaskCompleted).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Fill water bottles')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Complete Fill water bottles/i }));
    await waitFor(() => expect(onToggleTaskCompleted).toHaveBeenCalledTimes(2));
    expect(
      screen.getByText('Could not mark "Fill water bottles" done; it was not saved, so try again.')
    ).toBeTruthy();
  });

  it('names a failed reopen on a completed chore', async () => {
    const doneTask = task({ id: 'done-1', title: 'Clean nest box', completed: true });
    renderScreen({
      tasks: [doneTask],
      onToggleTaskCompleted: vi.fn(async () => false),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    fireEvent.click(screen.getByRole('button', { name: /Reopen Clean nest box/i }));
    expect(
      await screen.findByText('Could not reopen "Clean nest box"; it was not saved, so try again.')
    ).toBeTruthy();
  });

  it('holds a ticked chore with its Done notice until the filter changes', async () => {
    renderScreen({ tasks: [task({ id: 'open-1', title: 'Fill water bottles' })] });

    fireEvent.click(screen.getByRole('button', { name: /Complete Fill water bottles/i }));
    expect(await screen.findByText('Done: Fill water bottles.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Undo Fill water bottles' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Undo Fill water bottles' })).toBeNull()
    );
  });

  it('schedules the next four-month tidy chore when the tidy reminder is ticked off', async () => {
    const tidyTask = task({
      id: 'tidy-1',
      title: TIDY_TASK_TITLE,
      dueDateIso: todayDateIso(),
    });
    const onSaveTask = vi.fn(async () => true);
    renderScreen({ tasks: [tidyTask], onSaveTask });

    fireEvent.click(screen.getByRole('button', { name: /Complete Tidy app data/i }));

    await waitFor(() =>
      expect(onSaveTask).toHaveBeenCalledWith(
        expect.objectContaining({
          title: TIDY_TASK_TITLE,
          species: 'Rabbit',
          dueDateIso: addMonthsToIsoDate(todayDateIso(), 4),
          completed: false,
        })
      )
    );
  });

  it('matches workspaceTidy for the tidy title check and month-end four-month clamp', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date(2026, 9, 31, 12, 0, 0));
      const tidyTask = task({
        id: 'tidy-month-end',
        title: TIDY_TASK_TITLE,
        dueDateIso: todayDateIso(),
      });
      const onSaveTask = vi.fn(async () => true);
      renderScreen({ tasks: [tidyTask], onSaveTask });

      fireEvent.click(screen.getByRole('button', { name: /Complete Tidy app data/i }));

      await waitFor(() =>
        expect(onSaveTask).toHaveBeenCalledWith(
          expect.objectContaining({
            title: TIDY_TASK_TITLE,
            species: 'Rabbit',
            dueDateIso: addMonthsToIsoDate(todayDateIso(), 4),
            completed: false,
          })
        )
      );
      expect(addMonthsToIsoDate(todayDateIso(), 4)).toBe('2027-02-28');
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not send a blank chore and keeps the form open when the save is refused', async () => {
    const onSaveTask = vi.fn(async () => false);
    renderScreen({ tasks: [], onSaveTask });

    fireEvent.click(screen.getByRole('button', { name: /Add Task/i }));
    const title = screen.getByLabelText('Task title');
    fireEvent.change(title, { target: { value: '   ' } });
    fireEvent.submit(title.closest('form') as HTMLFormElement);
    expect(onSaveTask).not.toHaveBeenCalled();

    fireEvent.change(title, { target: { value: 'Weigh the litter' } });
    fireEvent.submit(title.closest('form') as HTMLFormElement);
    await waitFor(() => expect(onSaveTask).toHaveBeenCalledTimes(1));
    expect(screen.getByLabelText('Task title')).toBeTruthy();
    expect((screen.getByLabelText('Task title') as HTMLInputElement).value).toBe('Weigh the litter');
  });

  it('TASKS-44-1: gives the desktop Tasks controls at least a 44 x 44 px hit area', () => {
    renderScreen({
      tasks: [
        task({
          id: 'desk-1',
          title: 'Fill water bottles',
          linkedAnimalId: 'rabbit-1',
          linkedAnimalName: 'Clover',
        }),
      ],
    });
    const classes = (name: string | RegExp) =>
      screen.getByRole('button', { name }).className;
    for (const name of [/^Open$/, /^Done$/, /^All$/, 'Clear outdated and overdue tasks', /^Add Task$/]) {
      const cls = classes(name);
      expect(cls, String(name)).toContain('min-h-11');
    }
    for (const name of [/^Open$/, /^Done$/, /^All$/]) {
      expect(classes(name), String(name)).toContain('min-w-11');
    }
    for (const name of [
      /^Complete Fill water bottles/,
      'Clover',
      'Edit Fill water bottles',
      'Delete Fill water bottles',
    ]) {
      expect(classes(name), String(name)).toContain('min-h-11');
    }
    expect(classes(/^Complete Fill water bottles/)).toContain('min-w-11');
    expect(classes('Edit Fill water bottles')).toContain('min-w-11');
    expect(classes('Delete Fill water bottles')).toContain('min-w-11');

    fireEvent.click(screen.getByRole('button', { name: 'Add Task' }));
    for (const label of ['Task title', 'Task due date', 'Task category', 'Task priority', 'Linked animal']) {
      expect((screen.getByLabelText(label) as HTMLElement).className, label).toContain('min-h-11');
    }
    const form = (screen.getByLabelText('Task title') as HTMLElement).closest('form') as HTMLFormElement;
    for (const name of ['Cancel', 'Save Task']) {
      expect(
        within(form).getByRole('button', { name }).className,
        name
      ).toContain('min-h-11');
    }

    const print = fs.readFileSync('src/components/PrintPreviewButton.tsx', 'utf8');
    expect(print).toMatch(/min-h-11 px-3 py-1 rounded-xl[\s\S]{0,1500}<span>\{label\}<\/span>/);
    expect(fs.readFileSync('src/components/tasks/TasksPrintButton.tsx', 'utf8')).toMatch(
      /label="Print task list"/
    );
    const tick = fs.readFileSync('src/components/breeding/BreedingTickSheetPrintButton.tsx', 'utf8');
    expect(tick).toMatch(/tick-window min-h-11/);
    expect(tick).toMatch(/min-h-11 bg-transparent/);
    expect(tick).toMatch(/label="Breeding Tick Sheet"/);
    const nav = fs.readFileSync('src/components/PrimaryNav.tsx', 'utf8');
    expect(nav).toMatch(/min-h-11 min-w-11 inline-flex items-center justify-center py-1/);
    expect(fs.readFileSync('src/components/ActiveSpeciesSwitcher.tsx', 'utf8')).toContain('min-h-11 min-w-0');
    const app = fs.readFileSync('src/App.tsx', 'utf8');
    expect(app).toMatch(/aria-label="Menu"[\s\S]{0,700}min-h-11|min-h-11[\s\S]{0,700}aria-label="Menu"/);
    expect(app).toMatch(/aria-label="Dismiss save notice"[\s\S]{0,700}min-h-11 min-w-11/);
    expect(app).toMatch(/const APP_FOOTER_LINK =[\s\S]{0,700}min-h-11/);
    expect(app).toMatch(/const APP_ALERT_BUTTON =[\s\S]{0,700}min-h-11 px-2\.5/);
    expect(app).toMatch(/min-h-11 px-3 py-1 rounded-lg bg-\(--workspace-sage\)[\s\S]{0,700}Save a backup/);
    expect(app).toMatch(/min-h-11 px-3 py-1 rounded-lg text-\[11px\][\s\S]{0,700}Open Backups/);
    expect(fs.readFileSync('src/index.css', 'utf8')).toMatch(
      /\.skip-link \{[^}]*min-width: 44px;[^}]*min-height: 44px;/
    );
  });

  it('BIG-HERD-1: renders only a window of rows for a 300-task list, not all 300 at once', () => {
    const many = Array.from({ length: 300 }, (_, index) =>
      task({ id: `bulk-${index + 1}`, title: `Care task ${index + 1}` })
    );
    renderScreen({ tasks: many });

    const completeButtons = screen.queryAllByRole('button', { name: /^Complete Care task / });
    expect(completeButtons.length).toBeGreaterThan(0);
    expect(completeButtons.length).toBeLessThanOrEqual(40);
    expect(screen.getByText('Care task 1')).toBeTruthy();
    expect(screen.queryByText('Care task 300')).toBeNull();
  });
});
