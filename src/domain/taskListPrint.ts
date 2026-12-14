/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the paper copy of a species task list — one portrait page a keeper
 * carries to the barn. It prints the open chores only, soonest due date first, with a wide tick box
 * and a blank line to write on. Overdue chores say "3 days late" in words, because a printer drops
 * colour.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One-page printable task list (`taskListPrint.ts`). Pure string builder, no DOM, in the same family
 * as `batchPrint.ts` and `generateBlankPedigreeHtml`: `renderHtmlDocument`, Letter page, Helvetica,
 * black ink on white and the `workspace-print-*` meta tags the print preview reads. The modal measures
 * the `.pedigree-frame` sheet against `workspace-print-box` and zooms it, so this sheet must carry that
 * class as its one-page hook.
 *
 * The paper is a dead end by design: nothing here reads a printed page back, and no import, scan or
 * tick-back path exists (Kim settled this).
 */

import { escapeSafeHtml, slugifySegment } from '@engine/primitives';
import { renderHtmlDocument } from '@engine/render/htmlDocument';
import {
  formatReadableDate,
  isTaskOpen,
  todayDateIso,
  type TaskPriority,
  type WorkspaceTask,
} from './models';
import { computePrintPageBox } from './printPageBox';

/** The app name in the footer, so a page found later can be dated and traced. */
export const TASK_LIST_PRINT_APP_NAME = 'The Free Pedigree Project';

/** Page margin in millimetres; the same 10 mm the portrait blank pedigree template uses. */
export const TASK_LIST_PRINT_MARGIN_MM = 10;

/** The sheet width the print stylesheet locks; the modal reads it from `workspace-print-sheet`. */
export const TASK_LIST_PRINT_SHEET_WIDTH_PX = 740;

const HEADER_HEIGHT_PX = 96;
const FOOTER_HEIGHT_PX = 34;
const ROW_HEIGHT_PX = 74;
/** Past this many pages, the list is too long to carry and the preview says so. */
export const TASK_LIST_PRINT_MAX_PAGES_BEFORE_NOTE = 3;
/** A task with no due date sorts after every dated task. */
const NO_DUE_SORT_KEY = '9999-12-31';
const PRIORITY_RANK: Record<TaskPriority, number> = { High: 0, Normal: 1, Low: 2 };
const HIGH_PRIORITY_LABEL = 'High priority';

/** One printed row: the title, the animal named once, the due date and its plain-words note. */
export interface TaskListPrintRow {
  readonly id: string;
  readonly title: string;
  /** Empty when the task has no animal, or when the title already carries the name. */
  readonly animalName: string;
  readonly dueLabel: string;
  /** `3 days late`, `Due today`, or empty for a future date. */
  readonly dueNote: string;
  readonly highPriority: boolean;
}

export interface TaskListPrintInput {
  readonly speciesName: string;
  readonly workspaceName?: string;
  readonly tasks: readonly WorkspaceTask[];
  /** Calendar date the sheet is printed, `YYYY-MM-DD`. Defaults to today. */
  readonly printedOnIso?: string;
  readonly appName?: string;
}

/** The printable document plus the numbers a test needs to judge the one-page fit. */
export interface TaskListPrintDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
  readonly rows: readonly TaskListPrintRow[];
  readonly printedOnIso: string;
  readonly openCount: number;
  /** Rows a single sheet holds at today's row size. */
  readonly rowsPerPage: number;
  /** Sheets the open rows print on; 1 for a short list. */
  readonly pageCount: number;
  /** The long-list sentence the preview shows, or empty when the list is three pages or fewer. */
  readonly note: string;
  readonly onePageFit: {
    readonly sheetWidthPx: number;
    readonly estimatedHeightPx: number;
    readonly boxWidthPx: number;
    readonly boxHeightPx: number;
  };
}

/** Whole days a due date sits before the print date; 0 when it is not overdue. */
export function countDaysLate(dueDateIso: string, printedOnIso: string): number {
  if (!dueDateIso || !printedOnIso) return 0;
  const due = Date.parse(`${dueDateIso}T00:00:00Z`);
  const printed = Date.parse(`${printedOnIso}T00:00:00Z`);
  if (!Number.isFinite(due) || !Number.isFinite(printed)) return 0;
  return Math.max(0, Math.round((printed - due) / 86_400_000));
}

/** The overdue sentence, in words: `3 days late`. */
export function describeTaskLateness(dueDateIso: string, printedOnIso: string): string {
  const daysLate = countDaysLate(dueDateIso, printedOnIso);
  if (daysLate === 0) return dueDateIso && dueDateIso === printedOnIso ? 'Due today' : '';
  return daysLate === 1 ? '1 day late' : `${daysLate} days late`;
}

/**
 * The open chores, soonest due date first, then high priority first. That is the only ordering rule:
 * no completion state, no category, and input order kept for a full tie.
 */
export function selectTaskListPrintTasks(tasks: readonly WorkspaceTask[]): WorkspaceTask[] {
  return [...tasks].filter(isTaskOpen).sort((a, b) => {
    const dueCompare = (a.dueDateIso || NO_DUE_SORT_KEY).localeCompare(
      b.dueDateIso || NO_DUE_SORT_KEY
    );
    if (dueCompare !== 0) return dueCompare;
    return (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1);
  });
}

/** Turns the open chores into the rows the paper repeats, one row per open task. */
export function buildTaskListPrintRows(
  tasks: readonly WorkspaceTask[],
  printedOnIso: string = todayDateIso()
): TaskListPrintRow[] {
  return selectTaskListPrintTasks(tasks).map((task) => {
    const title = (task.title || '').trim() || 'Untitled chore';
    const linkedName = (task.linkedAnimalName || '').trim();
    // The screen shows the animal twice, in the title and as a link. Paper shows it once, so the
    // second copy is dropped when the title already names the animal.
    const animalOnce =
      linkedName && !title.toLowerCase().includes(linkedName.toLowerCase()) ? linkedName : '';
    return {
      id: task.id,
      title,
      animalName: animalOnce,
      dueLabel: task.dueDateIso ? formatReadableDate(task.dueDateIso) : 'No due date',
      dueNote: task.dueDateIso ? describeTaskLateness(task.dueDateIso, printedOnIso) : '',
      highPriority: task.priority === 'High',
    };
  });
}

/** Estimated sheet height before the modal measures it; used by the one-page test. */
export function estimateTaskListPrintHeightPx(rowCount: number): number {
  const rows = Math.max(1, Math.floor(rowCount));
  return HEADER_HEIGHT_PX + rows * ROW_HEIGHT_PX + FOOTER_HEIGHT_PX;
}

/**
 * How many rows fit on one sheet at today's row size. The row, header and footer heights are the
 * estimates the one-page fit already used, so the rows keep their current size and a sheet holds as
 * much as it always did. A longer list spills onto the next sheet instead of shrinking.
 */
export function computeTaskListRowsPerPage(
  boxHeightPx: number = computePrintPageBox('portrait', TASK_LIST_PRINT_MARGIN_MM).heightPx
): number {
  const available = boxHeightPx - HEADER_HEIGHT_PX - FOOTER_HEIGHT_PX;
  return Math.max(1, Math.floor(available / ROW_HEIGHT_PX));
}

/** Sheets a list of this many open chores needs; an empty list is still one sheet. */
export function countTaskListPrintPages(
  rowCount: number,
  rowsPerPage: number = computeTaskListRowsPerPage()
): number {
  const rows = Math.max(0, Math.floor(rowCount));
  if (rows === 0) return 1;
  return Math.ceil(rows / Math.max(1, rowsPerPage));
}

/** The sentence above the preview when the list runs past three pages. */
export function buildTaskListPrintLongListNote(pageCount: number): string {
  const pages = Math.max(0, Math.floor(pageCount));
  return `This list runs to ${pages} pages. Tick chores off and print again for a shorter list to carry to the barn.`;
}

function chunkTaskListRows(
  rows: readonly TaskListPrintRow[],
  rowsPerPage: number
): TaskListPrintRow[][] {
  const size = Math.max(1, rowsPerPage);
  const pages: TaskListPrintRow[][] = [];
  for (let i = 0; i < rows.length; i += size) pages.push(rows.slice(i, i + size));
  return pages.length > 0 ? pages : [[]];
}

/** File name for the printed list, e.g. `meadowbrook-rabbitry-rabbit-task-list-2026-12-14.htm`. */
export function buildTaskListPrintFileName(
  workspaceName: string | undefined,
  speciesName: string,
  printedOnIso: string
): string {
  const workspaceSlug = slugifySegment((workspaceName || '').trim(), 'pedigree');
  const speciesSlug = slugifySegment(speciesName, 'species');
  return `${workspaceSlug}-${speciesSlug}-task-list-${printedOnIso}.htm`;
}

/** One printed row: a wide tick box, title, animal once, due date, and the writing line. */
function renderTaskListPrintRow(row: TaskListPrintRow): string {
  const metaBits = [
    row.animalName ? escapeSafeHtml(row.animalName) : '',
    row.highPriority ? HIGH_PRIORITY_LABEL : '',
  ].filter(Boolean);

  return `<tr class="task-row" data-task-id="${escapeSafeHtml(row.id)}">
      <td class="tick-cell"><span class="tick-box" aria-hidden="true"></span></td>
      <td class="task-cell">
        <div class="task-title">${escapeSafeHtml(row.title)}</div>
        ${metaBits.length > 0 ? `<div class="task-meta">${metaBits.join(' &middot; ')}</div>` : ''}
        <div class="writing-line" data-writing-line="1"></div>
      </td>
      <td class="due-cell">
        <div class="due-date">${escapeSafeHtml(row.dueLabel)}</div>
        ${row.dueNote ? `<div class="due-note">${escapeSafeHtml(row.dueNote)}</div>` : ''}
      </td>
    </tr>`;
}

function renderTaskListPrintHeader(params: {
  workspaceName: string;
  speciesName: string;
  printedLabel: string;
  countLabel: string;
  pageLabel: string;
}): string {
  const { workspaceName, speciesName, printedLabel, countLabel, pageLabel } = params;
  return `<header class="list-header">
      <div>
        <h1 class="workspace-name">${escapeSafeHtml(workspaceName)}</h1>
        <p class="list-subject">${escapeSafeHtml(speciesName)} &mdash; Master Task List</p>
      </div>
      <div class="list-stamp">
        <div>Printed ${escapeSafeHtml(printedLabel)}</div>
        <div>${escapeSafeHtml(countLabel)}</div>
        ${pageLabel ? `<div class="page-count">${escapeSafeHtml(pageLabel)}</div>` : ''}
      </div>
    </header>`;
}

function renderTaskListPrintTable(rowsHtml: string): string {
  return `<table class="task-table">
      <thead>
        <tr>
          <th scope="col" class="tick-cell">Done</th>
          <th scope="col">Chore</th>
          <th scope="col" class="due-cell">Due</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>`;
}

function renderTaskListPrintFooter(appName: string, printedLabel: string): string {
  return `<footer class="list-footer">Printed from ${escapeSafeHtml(appName)} on ${escapeSafeHtml(
    printedLabel
  )}.</footer>`;
}

/**
 * Builds the paper copy of a species task list.
 *
 * A short list is one sheet, woven exactly as before: the shared `PrintPreviewModal` zooms the
 * `.pedigree-frame` sheet to the printable box named in the meta tags. A longer list keeps today's
 * row size and breaks onto as many sheets as it needs, each with the keeper header repeated and a
 * `Page 2 of 3` count; nothing is shrunk to fit, because the writing line is the point of the paper.
 * Past three pages the document carries its own long-list sentence for the preview.
 */
export function buildTaskListPrintHtml(input: TaskListPrintInput): TaskListPrintDocument {
  const printedOnIso = input.printedOnIso || todayDateIso();
  const appName = (input.appName || TASK_LIST_PRINT_APP_NAME).trim() || TASK_LIST_PRINT_APP_NAME;
  const workspaceName = (input.workspaceName || '').trim() || appName;
  const speciesName = (input.speciesName || '').trim() || 'Species';
  const rows = buildTaskListPrintRows(input.tasks, printedOnIso);
  const printedLabel = formatReadableDate(printedOnIso);
  const countLabel = `${rows.length} open chore${rows.length === 1 ? '' : 's'}`;

  const pageBox = computePrintPageBox('portrait', TASK_LIST_PRINT_MARGIN_MM);
  const rowsPerPage = computeTaskListRowsPerPage(pageBox.heightPx);
  const pageCount = countTaskListPrintPages(rows.length, rowsPerPage);
  const onePage = pageCount === 1;
  const longListNote =
    pageCount > TASK_LIST_PRINT_MAX_PAGES_BEFORE_NOTE
      ? buildTaskListPrintLongListNote(pageCount)
      : '';
  const estimatedHeightPx = estimateTaskListPrintHeightPx(
    Math.min(Math.max(rows.length, 1), rowsPerPage)
  );

  const rowsHtml =
    rows.length > 0
      ? rows.map(renderTaskListPrintRow).join('\n')
      : `<tr><td colspan="3" class="empty-note">No open chores. Every task on this list is done.</td></tr>`;

  const singlePageBody = `<div class="pedigree-frame task-list-sheet">
    ${renderTaskListPrintHeader({ workspaceName, speciesName, printedLabel, countLabel, pageLabel: '' })}
    ${renderTaskListPrintTable(rowsHtml)}
    ${renderTaskListPrintFooter(appName, printedLabel)}
  </div>`;

  const multiPageBody = chunkTaskListRows(rows, rowsPerPage)
    .map((pageRows, index) => {
      const pageRowsHtml =
        pageRows.length > 0
          ? pageRows.map(renderTaskListPrintRow).join('\n')
          : `<tr><td colspan="3" class="empty-note">No open chores. Every task on this list is done.</td></tr>`;
      return `<section class="task-list-page task-list-sheet" data-page="${index + 1}">
    ${renderTaskListPrintHeader({
      workspaceName,
      speciesName,
      printedLabel,
      countLabel,
      pageLabel: `Page ${index + 1} of ${pageCount}`,
    })}
    ${renderTaskListPrintTable(pageRowsHtml)}
    ${renderTaskListPrintFooter(appName, printedLabel)}
  </section>`;
    })
    .join('\n');

  const fitMetaTags = [
    '<meta name="workspace-print-fit" content="one-page" />',
    `<meta name="workspace-print-box" content="${Math.floor(pageBox.widthPx)}x${Math.floor(
      pageBox.heightPx
    )}" />`,
    `<meta name="workspace-print-sheet" content="${TASK_LIST_PRINT_SHEET_WIDTH_PX}" />`,
  ];

  const html = renderHtmlDocument({
    title: `${speciesName} Master Task List - ${workspaceName}`,
    styles: `
  @page { size: letter portrait; margin: ${TASK_LIST_PRINT_MARGIN_MM}mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #000000; }
  body { margin: 0; padding: 0; font-family: Helvetica, Arial, sans-serif; }
  .task-list-sheet { width: ${TASK_LIST_PRINT_SHEET_WIDTH_PX}px; max-width: 100%; margin: 0 auto; background: #ffffff; color: #000000; }
  .list-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; border-bottom: 2px solid #000000; padding-bottom: 6px; margin-bottom: 10px; }
  .workspace-name { font-size: 19px; font-weight: bold; margin: 0; line-height: 1.2; }
  .list-subject { font-size: 12px; margin: 2px 0 0; }
  .list-stamp { font-size: 10.5px; text-align: right; line-height: 1.35; white-space: nowrap; }
  table.task-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  table.task-table th { font-size: 9.5px; font-weight: bold; letter-spacing: 0.06em; text-transform: uppercase; text-align: left; border-bottom: 1px solid #000000; padding: 0 0 3px; }
  table.task-table tr { break-inside: avoid; page-break-inside: avoid; }
  .tick-cell { width: 40px; vertical-align: top; padding: 6px 0 6px 2px; }
  .tick-box { display: block; width: 22px; height: 22px; border: 2px solid #000000; }
  .task-cell { vertical-align: top; padding: 4px 12px 4px 0; }
  .task-title { font-size: 12.5px; font-weight: bold; line-height: 1.25; }
  .task-meta { font-size: 10.5px; margin-top: 1px; }
  .writing-line { height: 22px; border-bottom: 1px solid #000000; margin-top: 4px; }
  .due-cell { width: 120px; vertical-align: top; padding: 4px 0; }
  .due-date { font-size: 10.5px; line-height: 1.3; }
  .due-note { font-size: 10.5px; font-weight: bold; line-height: 1.3; }
  .empty-note { font-size: 12px; padding: 8px 0; }
  .list-footer { border-top: 1px solid #000000; margin-top: 12px; padding-top: 4px; font-size: 9.5px; }
  .task-list-page:not(:last-child) { break-after: page; page-break-after: always; }
`,
    metaTags: [
      '<meta name="color-scheme" content="light only" />',
      '<meta name="workspace-page-orientation" content="portrait" />',
      ...(onePage ? fitMetaTags : []),
      // A long list is not shrunk, so the preview reads the keeper's own sentence instead of its
      // blank-pedigree wording, which would tell a keeper to choose fewer generations.
      longListNote
        ? `<meta name="workspace-print-fit-note" content="${escapeSafeHtml(longListNote)}" />`
        : '',
    ],
    body: onePage ? singlePageBody : multiPageBody,
  });

  return {
    title: `${speciesName} Master Task List`,
    filename: buildTaskListPrintFileName(workspaceName, speciesName, printedOnIso),
    html,
    rows,
    printedOnIso,
    openCount: rows.length,
    rowsPerPage,
    pageCount,
    note: longListNote,
    onePageFit: {
      sheetWidthPx: TASK_LIST_PRINT_SHEET_WIDTH_PX,
      estimatedHeightPx,
      boxWidthPx: pageBox.widthPx,
      boxHeightPx: pageBox.heightPx,
    },
  };
}
