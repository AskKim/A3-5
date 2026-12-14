/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the species task list prints as one paper page: the open chores only,
 * soonest due first, the animal named once, a writing line on every row, and "3 days late" in words.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The print view is the HTML `buildTaskListPrintHtml` returns, so this file parses that document with
 * `DOMParser` and reads it as paper. The one-page claim is measured two ways: the sheet's estimated
 * height against the printable box the stylesheet names, and the same `one-page` markers the print
 * preview uses to zoom the sheet. Real pagination is Chromium's answer, not this test's — see the
 * report and `scripts/verify-blank-print-pages.ts`.
 *
 * @vitest-environment jsdom
 */

import { describe, expect, it } from 'vitest';
import type { WorkspaceTask } from '../models';
import {
  buildTaskListPrintHtml,
  countDaysLate,
  describeTaskLateness,
  estimateTaskListPrintHeightPx,
  selectTaskListPrintTasks,
} from '../taskListPrint';
import { computePrintPageBox } from '../printPageBox';

const PRINTED_ON = '2026-12-14';

function makeTask(overrides: Partial<WorkspaceTask> & Pick<WorkspaceTask, 'id' | 'title'>): WorkspaceTask {
  return {
    species: 'Rabbit',
    category: 'Care',
    priority: 'Normal',
    dueDateIso: '',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

/** Five open chores: one overdue, one long title, one with no animal, one done that must not print. */
const FIXTURE: WorkspaceTask[] = [
  makeTask({
    id: 'task-nestbox',
    title: 'Place nestbox and add clean straw',
    dueDateIso: '2026-12-11',
    priority: 'Normal',
  }),
  makeTask({
    id: 'task-breed',
    title: 'Breed this doe',
    dueDateIso: '2026-12-11',
    priority: 'High',
    linkedAnimalId: 'animal-1',
    linkedAnimalName: 'Chestnut',
  }),
  makeTask({
    id: 'task-long',
    title:
      'Check the water bottles and refill every hutch along the north wall before the evening feed',
    dueDateIso: '2026-12-12',
    priority: 'Normal',
    linkedAnimalId: 'animal-2',
    linkedAnimalName: 'Clover',
  }),
  makeTask({
    id: 'task-weigh',
    title: 'Weigh the junior doe',
    dueDateIso: '2026-12-20',
    priority: 'Low',
    linkedAnimalId: 'animal-3',
    // The title does not name the animal, so paper prints the name once, from the link.
    linkedAnimalName: 'Clover',
  }),
  makeTask({
    id: 'task-groom',
    title: 'Groom Chestnut for the show',
    priority: 'High',
    // The title already names the animal, so the link copy must not print a second time.
    linkedAnimalId: 'animal-1',
    linkedAnimalName: 'Chestnut',
  }),
  makeTask({
    id: 'task-done',
    title: 'Done chore that stays on screen',
    dueDateIso: '2026-12-01',
    completed: true,
  }),
];

const doc = buildTaskListPrintHtml({
  speciesName: 'Rabbit',
  workspaceName: 'Meadowbrook Rabbitry',
  tasks: FIXTURE,
  printedOnIso: PRINTED_ON,
});

const printed = new DOMParser().parseFromString(doc.html, 'text/html');
const rowTexts = (): string[] =>
  Array.from(printed.querySelectorAll('.task-row')).map(
    (row) => row.querySelector('.task-title')?.textContent?.trim() ?? ''
  );

describe('species task list print — one page', () => {
  it('keeps a short list on one sheet with no page count and no note', () => {
    expect(doc.pageCount).toBe(1);
    expect(doc.rowsPerPage).toBe(11);
    expect(doc.note).toBe('');
    expect(printed.querySelector('.page-count')).toBeNull();
  });

  it('names a Letter portrait page and marks itself one page for the print preview', () => {
    expect(doc.html).toContain('@page { size: letter portrait; margin: 10mm; }');
    expect(printed.querySelector('meta[name="workspace-print-fit"]')?.getAttribute('content')).toBe(
      'one-page'
    );
    expect(
      printed.querySelector('meta[name="workspace-page-orientation"]')?.getAttribute('content')
    ).toBe('portrait');
    // One sheet, and no forced break that would empty onto a second sheet.
    expect(printed.querySelectorAll('.task-list-sheet').length).toBe(1);
    expect(doc.html).not.toMatch(/break-before:\s*page|page-break-before:\s*always/i);
  });

  it('keeps the estimated sheet height inside the printable box', () => {
    const pageBox = computePrintPageBox('portrait', 10);
    expect(doc.onePageFit.boxWidthPx).toBeCloseTo(pageBox.widthPx, 5);
    expect(doc.onePageFit.boxHeightPx).toBeCloseTo(pageBox.heightPx, 5);
    expect(doc.onePageFit.estimatedHeightPx).toBe(
      estimateTaskListPrintHeightPx(doc.rows.length)
    );
    expect(doc.onePageFit.estimatedHeightPx).toBeLessThan(doc.onePageFit.boxHeightPx);
    expect(doc.onePageFit.sheetWidthPx).toBeLessThanOrEqual(doc.onePageFit.boxWidthPx);
  });

  it('prints Helvetica only, never Times New Roman', () => {
    expect(doc.html).toContain('font-family: Helvetica, Arial, sans-serif');
    expect(doc.html).not.toContain('Times New Roman');
    expect(doc.html).not.toContain('Georgia');
  });
});

describe('species task list print — the rows', () => {
  it('prints the open rows only', () => {
    expect(doc.openCount).toBe(5);
    expect(printed.querySelectorAll('.task-row').length).toBe(5);
    expect(printed.body.textContent).not.toContain('Done chore that stays on screen');
  });

  it('orders rows by due date, then by priority, with no due date last', () => {
    expect(rowTexts()).toEqual([
      'Breed this doe',
      'Place nestbox and add clean straw',
      'Check the water bottles and refill every hutch along the north wall before the evening feed',
      'Weigh the junior doe',
      'Groom Chestnut for the show',
    ]);
    // The same due date is settled by priority: High before Normal.
    const sorted = selectTaskListPrintTasks(FIXTURE);
    expect(sorted[0].dueDateIso).toBe(sorted[1].dueDateIso);
    expect(sorted[0].priority).toBe('High');
    expect(sorted[1].priority).toBe('Normal');
  });

  it('prints the animal name once, and drops the copy the title already carries', () => {
    const bodyText = printed.body.textContent ?? '';
    // "Chestnut" is the title of one chore and the link of another. Paper must still read once per row.
    const chestnutRows = Array.from(printed.querySelectorAll('.task-row')).filter((row) =>
      (row.textContent ?? '').includes('Chestnut')
    );
    expect(chestnutRows.map((row) => row.getAttribute('data-task-id'))).toEqual([
      'task-breed',
      'task-groom',
    ]);
    for (const row of chestnutRows) {
      const occurrences = (row.textContent ?? '').split('Chestnut').length - 1;
      expect(occurrences).toBe(1);
    }
    expect(bodyText).toContain('Clover');
  });

  it('gives every row a writing line', () => {
    const writingLines = printed.querySelectorAll('[data-writing-line]');
    expect(writingLines.length).toBe(5);
    for (const row of Array.from(printed.querySelectorAll('.task-row'))) {
      expect(row.querySelectorAll('[data-writing-line]').length).toBe(1);
    }
  });

  it('gives every row a wide tick box, a due date and high priority in words', () => {
    expect(printed.querySelectorAll('.tick-box').length).toBe(5);
    const breedRow = printed.querySelector('[data-task-id="task-breed"]');
    expect(breedRow?.querySelector('.due-date')?.textContent).toBe('Dec 11, 2026');
    expect(breedRow?.querySelector('.task-meta')?.textContent).toContain('High priority');
    const weighRow = printed.querySelector('[data-task-id="task-weigh"]');
    expect(weighRow?.querySelector('.task-meta')?.textContent).not.toContain('High priority');
  });

  it('says "3 days late" in words, not just red ink', () => {
    expect(countDaysLate('2026-12-11', PRINTED_ON)).toBe(3);
    expect(describeTaskLateness('2026-12-11', PRINTED_ON)).toBe('3 days late');
    expect(describeTaskLateness('2026-12-14', PRINTED_ON)).toBe('Due today');
    expect(describeTaskLateness('2026-12-20', PRINTED_ON)).toBe('');
    const breedRow = printed.querySelector('[data-task-id="task-breed"]');
    expect(breedRow?.querySelector('.due-note')?.textContent).toBe('3 days late');
    expect(printed.querySelector('[data-task-id="task-weigh"] .due-note')).toBeNull();
  });
});

describe('species task list print — the keeper header and footer', () => {
  it('prints the workspace, the species, the print date and the app footer', () => {
    const bodyText = printed.body.textContent ?? '';
    expect(bodyText).toContain('Meadowbrook Rabbitry');
    expect(bodyText).toContain('Rabbit — Master Task List');
    expect(bodyText).toContain('Printed Dec 14, 2026');
    expect(bodyText).toContain('5 open chores');
    expect(printed.querySelector('.list-footer')?.textContent).toBe(
      'Printed from The Free Pedigree Project on Dec 14, 2026.'
    );
  });

  it('builds a dated file name a keeper can find again', () => {
    expect(doc.filename).toBe('meadowbrook-rabbitry-rabbit-task-list-2026-12-14.htm');
  });
});

describe('species task list print — a long list breaks onto more sheets', () => {
  const chores = (count: number): WorkspaceTask[] =>
    Array.from({ length: count }, (_, index) =>
      makeTask({ id: `chore-${index + 1}`, title: `Chore ${index + 1}` })
    );

  const twoPageDoc = buildTaskListPrintHtml({
    speciesName: 'Rabbit',
    workspaceName: 'Meadowbrook Rabbitry',
    tasks: chores(12),
    printedOnIso: PRINTED_ON,
  });
  const twoPages = new DOMParser().parseFromString(twoPageDoc.html, 'text/html');

  it('prints twelve chores on two sheets at today\'s row size', () => {
    expect(twoPageDoc.rowsPerPage).toBe(11);
    expect(twoPageDoc.pageCount).toBe(2);
    expect(twoPages.querySelectorAll('.task-list-page').length).toBe(2);
    expect(twoPages.querySelectorAll('.task-list-page')[0].querySelectorAll('.task-row').length).toBe(
      11
    );
    expect(twoPages.querySelectorAll('.task-list-page')[1].querySelectorAll('.task-row').length).toBe(
      1
    );
    expect(twoPages.querySelectorAll('[data-writing-line]').length).toBe(12);
    // A full sheet of rows still fits the printable box at today's row size: nothing is shrunk.
    expect(estimateTaskListPrintHeightPx(twoPageDoc.rowsPerPage)).toBeLessThan(
      twoPageDoc.onePageFit.boxHeightPx
    );
  });

  it('repeats the keeper header on every sheet with a page count', () => {
    const headers = twoPages.querySelectorAll('.list-header');
    expect(headers.length).toBe(2);
    expect(headers[0].textContent).toContain('Meadowbrook Rabbitry');
    expect(headers[1].textContent).toContain('Meadowbrook Rabbitry');
    expect(headers[0].querySelector('.page-count')?.textContent).toBe('Page 1 of 2');
    expect(headers[1].querySelector('.page-count')?.textContent).toBe('Page 2 of 2');
    expect(twoPages.querySelectorAll('.list-footer').length).toBe(2);
  });

  it('does not shrink or zoom a long list, and breaks between sheets only', () => {
    expect(twoPages.querySelector('meta[name="workspace-print-fit"]')).toBeNull();
    expect(twoPages.querySelector('.pedigree-frame')).toBeNull();
    expect(twoPageDoc.note).toBe('');
    expect(twoPageDoc.html).toContain('break-after: page');
    expect(twoPageDoc.html).toContain('break-inside: avoid');
  });

  it('tells a keeper to split the job only past three pages', () => {
    const fourPageDoc = buildTaskListPrintHtml({
      speciesName: 'Rabbit',
      workspaceName: 'Meadowbrook Rabbitry',
      tasks: chores(40),
      printedOnIso: PRINTED_ON,
    });
    const fourPages = new DOMParser().parseFromString(fourPageDoc.html, 'text/html');
    expect(fourPageDoc.pageCount).toBe(4);
    expect(fourPages.querySelectorAll('.task-list-page').length).toBe(4);
    expect(fourPageDoc.note).toBe(
      'This list runs to 4 pages. Tick chores off and print again for a shorter list to carry to the barn.'
    );
    expect(
      fourPages.querySelector('meta[name="workspace-print-fit-note"]')?.getAttribute('content')
    ).toBe(fourPageDoc.note);
    // Three pages or fewer carries no sentence: a keeper only hears it when the list is silly.
    expect(twoPageDoc.note).toBe('');
  });
});

describe('species task list print — an empty list still prints one page', () => {
  it('prints a short sentence instead of rows', () => {
    const empty = buildTaskListPrintHtml({
      speciesName: 'Rabbit',
      workspaceName: 'Meadowbrook Rabbitry',
      tasks: [makeTask({ id: 'done-only', title: 'Already done', completed: true })],
      printedOnIso: PRINTED_ON,
    });
    expect(empty.openCount).toBe(0);
    expect(empty.rows.length).toBe(0);
    expect(empty.pageCount).toBe(1);
    expect(empty.html).toContain('No open chores.');
  });
});
