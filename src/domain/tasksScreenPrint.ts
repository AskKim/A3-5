/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the printable copy of the tasks the Tasks screen is showing right
 * now: the same filtered and sorted list, one line per task with its tick box, title, due date,
 * category, priority and linked animal. It is paper only: nothing reads it back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure string builder, no DOM, in the same family as `breedingTickSheetPrint.ts`, `stockSheetPrint.ts`
 * and `taskListPrint.ts`: Letter portrait, 10 mm margin, Helvetica, black ink on white, the same
 * `workspace-print-*` meta tags the shared `PrintPreviewModal` reads. It does not filter or re-sort:
 * the screen hands over the rows it is showing, in order. Rows never split across a page and the
 * table header repeats on every printed page, so a long list stays readable on paper without being
 * shrunk.
 */

import { escapeSafeHtml, slugifySegment } from '@engine/primitives';
import { renderHtmlDocument } from '@engine/render/htmlDocument';
import {
  formatReadableDate,
  todayDateIso,
  type Animal,
  type TaskCategory,
  type TaskPriority,
  type WorkspaceTask,
} from './models';
import { computePrintPageBox } from './printPageBox';

/** The app name in the footer, so a page found later can be dated and traced. */
export const TASKS_SCREEN_PRINT_APP_NAME = 'The Free Pedigree Project';

/** The page margin in millimetres; the same 10 mm the tick sheet and task list use. */
export const TASKS_SCREEN_PRINT_MARGIN_MM = 10;

/** The sheet width the print stylesheet locks; the same 740 px the other sheets use. */
export const TASKS_SCREEN_PRINT_SHEET_WIDTH_PX = 740;

/** One printed line: the task's values as the screen shows them. */
export interface TasksScreenPrintRow {
  readonly id: string;
  readonly title: string;
  readonly dueLabel: string;
  readonly category: TaskCategory | string;
  readonly priority: TaskPriority | string;
  readonly animalName: string;
  readonly completed: boolean;
}

export interface TasksScreenPrintInput {
  /** The tasks the screen is showing, already filtered and sorted. Order is kept. */
  readonly tasks: readonly WorkspaceTask[];
  readonly speciesName: string;
  readonly workspaceName?: string;
  /** The filter the screen is on, e.g. `Open`, `Done` or `All`; shown in the sheet subject. */
  readonly filterLabel?: string;
  /** The herd, so a linked task with a blank stored name still prints the animal's name. */
  readonly herdById?: ReadonlyMap<string, Animal>;
  /** Calendar date the sheet is printed, `YYYY-MM-DD`. Defaults to today. */
  readonly printedOnIso?: string;
  readonly appName?: string;
}

export interface TasksScreenPrintDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
  readonly rows: readonly TasksScreenPrintRow[];
  readonly printedOnIso: string;
  readonly onePageFit: {
    readonly sheetWidthPx: number;
    readonly boxWidthPx: number;
    readonly boxHeightPx: number;
  };
}

/** The due label the screen uses, with the printed day standing in for today. */
export function describeTaskDueLabel(
  task: WorkspaceTask,
  printedOnIso: string = todayDateIso()
): string {
  if (!task.dueDateIso) return 'No due date';
  const date = formatReadableDate(task.dueDateIso);
  if (task.completed) return date;
  if (task.dueDateIso < printedOnIso) return `Overdue: ${date}`;
  if (task.dueDateIso === printedOnIso) return `Today: ${date}`;
  return `Due ${date}`;
}

/** The linked animal's name, from the task or the herd; empty when no animal is set. */
function resolveAnimalName(
  task: WorkspaceTask,
  herdById: ReadonlyMap<string, Animal> | undefined
): string {
  const stored = (task.linkedAnimalName || '').trim();
  if (stored) return stored;
  if (!task.linkedAnimalId) return '';
  const animal = herdById?.get(task.linkedAnimalId);
  return (animal?.name || '').trim() || task.linkedAnimalId;
}

/** The rows the sheet prints, in the screen's own order. */
export function buildTasksScreenPrintRows(
  tasks: readonly WorkspaceTask[],
  printedOnIso: string = todayDateIso(),
  herdById?: ReadonlyMap<string, Animal>
): TasksScreenPrintRow[] {
  return tasks.map((task) => ({
    id: task.id,
    title: (task.title || '').trim() || 'Untitled task',
    dueLabel: describeTaskDueLabel(task, printedOnIso),
    category: task.category,
    priority: task.priority,
    animalName: resolveAnimalName(task, herdById),
    completed: Boolean(task.completed),
  }));
}

/** File name for the printed list, e.g. `meadowbrook-rabbitry-rabbit-tasks-2026-12-20.htm`. */
export function buildTasksScreenPrintFileName(
  workspaceName: string | undefined,
  speciesName: string,
  printedOnIso: string
): string {
  const workspaceSlug = slugifySegment((workspaceName || '').trim(), 'pedigree');
  const speciesSlug = slugifySegment(speciesName, 'species');
  return `${workspaceSlug}-${speciesSlug}-tasks-${printedOnIso}.htm`;
}

/** One printed row: tick box, title, due date, category, priority and animal. */
function renderTasksScreenPrintRow(row: TasksScreenPrintRow): string {
  return `<tr class="task-row" data-task-id="${escapeSafeHtml(row.id)}">
      <td class="tick-cell"><span class="tick-box" aria-hidden="true"></span></td>
      <td class="title-cell">${escapeSafeHtml(row.title)}</td>
      <td class="due-cell">${escapeSafeHtml(row.dueLabel)}</td>
      <td class="category-cell">${escapeSafeHtml(String(row.category || ''))}</td>
      <td class="priority-cell">${escapeSafeHtml(String(row.priority || ''))}</td>
      <td class="animal-cell">${escapeSafeHtml(row.animalName)}</td>
    </tr>`;
}

/**
 * Builds the printable copy of the tasks the screen is showing. It keeps the rows exactly as they
 * were handed over: no filter, no re-sort, no done-task hiding.
 */
export function buildTasksScreenPrintHtml(input: TasksScreenPrintInput): TasksScreenPrintDocument {
  const printedOnIso = input.printedOnIso || todayDateIso();
  const appName = (input.appName || TASKS_SCREEN_PRINT_APP_NAME).trim() || TASKS_SCREEN_PRINT_APP_NAME;
  const workspaceName = (input.workspaceName || '').trim() || appName;
  const speciesName = (input.speciesName || '').trim() || 'Species';
  const filterLabel = (input.filterLabel || '').trim();
  const rows = buildTasksScreenPrintRows(input.tasks, printedOnIso, input.herdById);
  const printedLabel = formatReadableDate(printedOnIso);
  const countLabel = `${rows.length} task${rows.length === 1 ? '' : 's'}`;
  const pageBox = computePrintPageBox('portrait', TASKS_SCREEN_PRINT_MARGIN_MM);
  const subject = `${speciesName} &mdash; Tasks${filterLabel ? ` (${escapeSafeHtml(filterLabel)})` : ''}`;

  const rowsHtml =
    rows.length > 0
      ? rows.map(renderTasksScreenPrintRow).join('\n')
      : `<tr><td colspan="6" class="empty-note">No tasks to print.</td></tr>`;

  const html = renderHtmlDocument({
    title: `${speciesName} Tasks - ${workspaceName}`,
    styles: `
  @page { size: letter portrait; margin: ${TASKS_SCREEN_PRINT_MARGIN_MM}mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #000000; }
  body { margin: 0; padding: 0; font-family: Helvetica, Arial, sans-serif; }
  .tasks-sheet { width: ${TASKS_SCREEN_PRINT_SHEET_WIDTH_PX}px; max-width: 100%; margin: 0 auto; background: #ffffff; color: #000000; }
  .sheet-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; border-bottom: 2px solid #000000; padding-bottom: 6px; margin-bottom: 10px; }
  .workspace-name { font-size: 18px; font-weight: bold; margin: 0; line-height: 1.2; }
  .sheet-subject { font-size: 12px; margin: 2px 0 0; }
  .sheet-stamp { font-size: 10.5px; text-align: right; line-height: 1.35; white-space: nowrap; }
  table.tasks-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  table.tasks-table thead { display: table-header-group; }
  table.tasks-table th { font-size: 9.5px; font-weight: bold; letter-spacing: 0.06em; text-transform: uppercase; text-align: left; border-bottom: 1px solid #000000; padding: 0 6px 3px 0; }
  table.tasks-table tr { break-inside: avoid; page-break-inside: avoid; }
  table.tasks-table td { border-bottom: 1px solid #000000; vertical-align: top; font-size: 11.5px; padding: 6px 6px 6px 0; overflow-wrap: anywhere; }
  .tick-cell { width: 34px; padding-left: 2px; }
  .tick-box { display: block; width: 18px; height: 18px; border: 1.5px solid #000000; margin-top: 1px; }
  .title-cell { font-weight: bold; line-height: 1.25; }
  .due-cell { width: 112px; font-size: 10.5px; font-variant-numeric: tabular-nums; }
  .category-cell { width: 84px; font-size: 10.5px; }
  .priority-cell { width: 68px; font-size: 10.5px; }
  .animal-cell { width: 112px; font-size: 10.5px; }
  .empty-note { font-size: 12px; padding: 8px 0; border-bottom: 0; }
  .sheet-footer { border-top: 1px solid #000000; margin-top: 12px; padding-top: 4px; font-size: 9.5px; }
`,
    metaTags: [
      '<meta name="color-scheme" content="light only" />',
      '<meta name="workspace-page-orientation" content="portrait" />',
      `<meta name="workspace-print-sheet" content="${TASKS_SCREEN_PRINT_SHEET_WIDTH_PX}" />`,
    ],
    body: `<div class="pedigree-frame tasks-sheet">
    <header class="sheet-header">
      <div>
        <h1 class="workspace-name">${escapeSafeHtml(workspaceName)}</h1>
        <p class="sheet-subject">${subject}</p>
      </div>
      <div class="sheet-stamp">
        <div>Printed ${escapeSafeHtml(printedLabel)}</div>
        <div>${escapeSafeHtml(countLabel)}</div>
      </div>
    </header>
    <table class="tasks-table">
      <thead>
        <tr>
          <th scope="col" class="tick-cell">Done</th>
          <th scope="col">Task</th>
          <th scope="col" class="due-cell">Due</th>
          <th scope="col" class="category-cell">Category</th>
          <th scope="col" class="priority-cell">Priority</th>
          <th scope="col" class="animal-cell">Animal</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>
    <footer class="sheet-footer">Printed from ${escapeSafeHtml(appName)} on ${escapeSafeHtml(
      printedLabel
    )}.</footer>
  </div>`,
  });

  return {
    title: `${speciesName} Tasks`,
    filename: buildTasksScreenPrintFileName(workspaceName, speciesName, printedOnIso),
    html,
    rows,
    printedOnIso,
    onePageFit: {
      sheetWidthPx: TASKS_SCREEN_PRINT_SHEET_WIDTH_PX,
      boxWidthPx: pageBox.widthPx,
      boxHeightPx: pageBox.heightPx,
    },
  };
}
