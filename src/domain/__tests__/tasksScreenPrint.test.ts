// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Tasks screen's printed copy: the same filtered and sorted rows in the same order, each with
 * its title, due date, category, priority and linked animal, a tick box each, black ink on white,
 * and a plain empty page when the screen shows no tasks.
 */
import { describe, expect, it } from 'vitest';
import type { Animal, WorkspaceTask } from '../models';
import {
  buildTasksScreenPrintHtml,
  buildTasksScreenPrintRows,
  describeTaskDueLabel,
} from '../tasksScreenPrint';

const PRINTED = '2026-12-20';
const TS = '2026-12-01T00:00:00.000Z';

function makeTask(overrides: Partial<WorkspaceTask> = {}): WorkspaceTask {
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

function makeAnimal(id: string, name: string): Animal {
  return { id, name, tattoo: '', sex: 'Female' } as Animal;
}

describe('tasks screen print rows', () => {
  it('keeps the screen order and prints title, due, category, priority and animal', () => {
    const rows = buildTasksScreenPrintRows(
      [
        makeTask({
          id: 'first',
          title: 'Trim nails',
          dueDateIso: '2026-12-20',
          category: 'Health',
          priority: 'High',
          linkedAnimalId: 'a1',
          linkedAnimalName: 'Clover',
        }),
        makeTask({
          id: 'second',
          title: 'Order feed',
          dueDateIso: '2026-12-18',
          category: 'Other',
          priority: 'Low',
          completed: true,
        }),
      ],
      PRINTED
    );
    expect(rows.map((row) => row.id)).toEqual(['first', 'second']);
    expect(rows[0]).toMatchObject({
      title: 'Trim nails',
      dueLabel: 'Today: Dec 20, 2026',
      category: 'Health',
      priority: 'High',
      animalName: 'Clover',
      completed: false,
    });
    expect(rows[1]).toMatchObject({
      title: 'Order feed',
      dueLabel: 'Dec 18, 2026',
      category: 'Other',
      priority: 'Low',
      animalName: '',
      completed: true,
    });
  });

  it('names an overdue or future due date in words, matching the screen', () => {
    expect(describeTaskDueLabel(makeTask({ dueDateIso: '2026-12-18' }), PRINTED)).toBe(
      'Overdue: Dec 18, 2026'
    );
    expect(describeTaskDueLabel(makeTask({ dueDateIso: '2026-12-20' }), PRINTED)).toBe(
      'Today: Dec 20, 2026'
    );
    expect(describeTaskDueLabel(makeTask({ dueDateIso: '2026-12-25' }), PRINTED)).toBe(
      'Due Dec 25, 2026'
    );
    expect(describeTaskDueLabel(makeTask({ dueDateIso: '' }), PRINTED)).toBe('No due date');
  });

  it('reads a blank stored animal name from the herd, or falls back to the id', () => {
    const herd = new Map<string, Animal>([['a1', makeAnimal('a1', 'Bramble')]]);
    const rows = buildTasksScreenPrintRows(
      [
        makeTask({ id: 'named', linkedAnimalId: 'a1', linkedAnimalName: '' }),
        makeTask({ id: 'missing', linkedAnimalId: 'gone', linkedAnimalName: '' }),
      ],
      PRINTED,
      herd
    );
    expect(rows[0].animalName).toBe('Bramble');
    expect(rows[1].animalName).toBe('gone');
  });
});

describe('tasks screen print page', () => {
  it('prints only the rows handed over, one tick box each, black on white', () => {
    const doc = buildTasksScreenPrintHtml({
      tasks: [
        makeTask({ id: 'shown', title: 'Fill water bottles', dueDateIso: '2026-12-21' }),
      ],
      speciesName: 'Rabbit',
      workspaceName: 'Meadowbrook Rabbitry',
      filterLabel: 'Open',
      printedOnIso: PRINTED,
    });
    expect(doc.rows).toHaveLength(1);
    expect(doc.html).toContain('Fill water bottles');
    expect(doc.html).toContain('Dec 21, 2026');
    expect(doc.html).toContain('Care');
    expect(doc.html).toContain('Normal');
    expect(doc.html).toContain('Rabbit &mdash; Tasks (Open)');
    expect(doc.html).toContain('1 task');
    expect(doc.html.match(/class="tick-box"/g)).toHaveLength(1);
    expect(doc.html).toContain('background: #ffffff');
    expect(doc.html).toContain('color: #000000');
    expect(doc.html).not.toContain('<nav');
    expect(doc.html).not.toContain('<button');
  });

  it('says on the paper when the screen shows no tasks', () => {
    const doc = buildTasksScreenPrintHtml({
      tasks: [],
      speciesName: 'Rabbit',
      printedOnIso: PRINTED,
    });
    expect(doc.rows).toHaveLength(0);
    expect(doc.html).toContain('No tasks to print.');
    expect(doc.html).not.toContain('class="tick-box"');
    expect(doc.html).toContain('0 tasks');
  });

  it('prints one Letter portrait page in the shared print family with its own filename', () => {
    const doc = buildTasksScreenPrintHtml({
      tasks: [makeTask()],
      speciesName: 'Rabbit',
      workspaceName: 'Meadowbrook Rabbitry',
      printedOnIso: PRINTED,
    });
    expect(doc.html).toContain('size: letter portrait');
    expect(doc.html).toContain('margin: 10mm');
    expect(doc.html).toContain('workspace-page-orientation" content="portrait"');
    expect(doc.html).toContain('pedigree-frame');
    expect(doc.title).toBe('Rabbit Tasks');
    expect(doc.filename).toBe('meadowbrook-rabbitry-rabbit-tasks-2026-12-20.htm');
  });

  it('escapes a title that tries to close the markup', () => {
    const doc = buildTasksScreenPrintHtml({
      tasks: [makeTask({ title: 'Bad <script>alert(1)</script>' })],
      speciesName: 'Rabbit',
      printedOnIso: PRINTED,
    });
    expect(doc.html).not.toContain('<script>alert(1)</script>');
  });
});
