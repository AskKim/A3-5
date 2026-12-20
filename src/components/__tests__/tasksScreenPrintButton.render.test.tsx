// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the keeper sees the "Print task list" button on the Tasks screen, and
 * that pressing it prints the rows the screen is showing right now — the same filter, the same
 * order — without changing the count of tasks on screen.
 * PART 2 — FOR AI / DEVELOPERS: The sheet's contents are proven in
 * `src/domain/__tests__/tasksScreenPrint.test.ts`. The preview modal is imported statically, so the
 * click is found through `findByRole`, and the sheet is read from the frame's `srcdoc`.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceTask } from '../../domain/models';
import { makeSettings } from '../../domain/__tests__/testFixtures';
import { TasksPrintButton } from '../tasks/TasksPrintButton';
import { TasksScreen } from '../TasksScreen';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';

const TS = '2026-12-01T00:00:00.000Z';

function task(overrides: Partial<WorkspaceTask>): WorkspaceTask {
  return {
    id: 'task-1',
    species: 'Rabbit',
    title: 'Check water bottles',
    category: 'Care',
    priority: 'Normal',
    dueDateIso: '2026-12-21',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const SETTINGS = makeSettings({ workspaceName: 'Meadowbrook Rabbitry' });

async function readSheet() {
  fireEvent.click(screen.getByRole('button', { name: /Print task list/i }));
  const dialog = await screen.findByRole('dialog', {}, { timeout: 5000 });
  const frame = await screen.findByTitle('Rabbit Tasks', {}, { timeout: 5000 });
  return { dialog, html: (frame as HTMLIFrameElement).getAttribute('srcdoc') ?? '' };
}

describe('TasksPrintButton', () => {
  it('prints exactly the rows handed over, with every field', async () => {
    render(
      <TasksPrintButton
        tasks={[
          task({
            id: 'a',
            title: 'Trim nails',
            category: 'Health',
            priority: 'High',
            dueDateIso: '2099-01-02',
            linkedAnimalId: 'rabbit-1',
            linkedAnimalName: 'Clover',
          }),
          task({ id: 'b', title: 'Order feed', category: 'Other', priority: 'Low', dueDateIso: '' }),
        ]}
        speciesName="Rabbit"
        settings={SETTINGS}
        filterLabel="All"
      />
    );

    expect(screen.queryByRole('dialog')).toBeNull();
    const { dialog, html } = await readSheet();
    expect(dialog.textContent).toContain('Rabbit Tasks');
    expect(html).toContain('Rabbit &mdash; Tasks (All)');
    expect(html).toContain('Trim nails');
    expect(html).toContain('Clover');
    expect(html).toContain('High');
    expect(html).toContain('Health');
    expect(html).toContain('Order feed');
    expect(html).toContain('No due date');
    expect(html.indexOf('Trim nails')).toBeLessThan(html.indexOf('Order feed'));
    expect(html.match(/class="task-row"/g)).toHaveLength(2);
  });

  it('prints the empty sentence when there are no tasks, and never disables the button', async () => {
    render(
      <TasksPrintButton tasks={[]} speciesName="Rabbit" settings={SETTINGS} filterLabel="Done" />
    );
    const button = screen.getByRole('button', { name: /Print task list/i });
    expect(button.hasAttribute('disabled')).toBe(false);
    const { html } = await readSheet();
    expect(html).toContain('No tasks to print.');
    expect(html).not.toContain('class="task-row"');
  });
});

describe('Tasks screen print integration', () => {
  it('prints the filtered list, and the on-screen count does not change', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const tasks = [
      task({ id: 'open-1', title: 'Open chore', priority: 'High', dueDateIso: '2099-01-01' }),
      task({
        id: 'done-1',
        title: 'Done chore',
        priority: 'Low',
        dueDateIso: '2099-01-02',
        completed: true,
        category: 'Rebreed',
        linkedAnimalId: 'rabbit-1',
        linkedAnimalName: 'Clover',
      }),
    ];
    const activeData = activeDataFrom(snapshot, undefined, { tasks });
    render(
      <TasksScreen
        activeData={activeData}
        settings={SETTINGS}
        onBackToHub={vi.fn()}
        onOpenAnimal={vi.fn()}
        onSaveTask={vi.fn(async () => true)}
        onToggleTaskCompleted={vi.fn(() => true)}
        onDeleteTask={vi.fn()}
      />
    );

    expect(screen.getByText('1 open · 1 done. Overdue tasks first; tick one off or link it to an animal.')).toBeTruthy();

    // Default Open filter: only the open chore prints.
    const first = await readSheet();
    expect(first.html).toContain('Open chore');
    expect(first.html).not.toContain('Done chore');
    expect(first.html).toContain('Rabbit &mdash; Tasks (Open)');
    expect(
      screen.getByText('1 open · 1 done. Overdue tasks first; tick one off or link it to an animal.')
    ).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: 'Close preview' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    // Done filter: only the completed chore prints, with its category, priority and animal.
    const second = await readSheet();
    expect(second.html).toContain('Done chore');
    expect(second.html).not.toContain('Open chore');
    expect(second.html).toContain('Rabbit &mdash; Tasks (Done)');
    expect(second.html).toContain('Rebreed');
    expect(second.html).toContain('Low');
    expect(second.html).toContain('Clover');
    expect(
      screen.getByText('1 open · 1 done. Overdue tasks first; tick one off or link it to an animal.')
    ).toBeTruthy();
  });
});
