/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds a crisp black-and-white printable wall schedule of upcoming barn
 * work for a 2-week or 30-day window. Each row prints the full task title, its text dates and a
 * solid black hatched bar on a day track, so a cheap black-and-white printer stays readable.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure UTC date math and string builder (`ganttPrintSheet.ts`), no DOM. `buildGanttPrintWindow`
 * clips each event to the window in whole UTC day offsets, drops events wholly outside the window
 * and sorts chronologically. `buildGanttPrintSheetHtml` renders a Letter landscape sheet in the
 * same family as `withdrawalHoldPoster.ts` and `taskListPrint.ts`. No `toISOString` on parsed
 * dates: all day offsets come from `Date.UTC` day numbers.
 */

import { escapeSafeHtml } from '@engine/primitives/index';
import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';
import { buildPrintFileName } from './printPageBox';

const SHEET_APP_NAME = 'The Free Pedigree Project';
const SHEET_MARGIN_MM = 8;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export type GanttPrintDays = 14 | 30;

export interface GanttPrintEvent {
  readonly id: string;
  readonly label: string;
  /** Start calendar date (`YYYY-MM-DD`). Invalid dates are skipped. */
  readonly startIso: string;
  /** End calendar date (`YYYY-MM-DD`). Omitted means a single-day event. */
  readonly endIso?: string;
}

export interface GanttPrintBar {
  readonly id: string;
  readonly label: string;
  /** Whole UTC days from the window start to the clipped bar start (0-based). */
  readonly startOffsetDays: number;
  /** Whole UTC days the clipped bar covers (at least 1). */
  readonly spanDays: number;
  /** Clipped bar start date (`YYYY-MM-DD`). */
  readonly startIso: string;
  /** Clipped bar end date (`YYYY-MM-DD`). */
  readonly endIso: string;
  /** Text dates shown beside every bar, e.g. `Dec 29, 2026 – Jan 5, 2027`. */
  readonly dateRangeText: string;
  readonly clippedStart: boolean;
  readonly clippedEnd: boolean;
}

export interface GanttPrintWindow {
  readonly startIso: string;
  readonly endIso: string;
  readonly days: GanttPrintDays;
  readonly dateRangeText: string;
  readonly bars: readonly GanttPrintBar[];
}

export interface BuildGanttPrintWindowInput {
  readonly events: readonly GanttPrintEvent[];
  readonly startIso: string;
  readonly days: 14 | 30;
}

export interface BuildGanttPrintSheetHtmlInput extends BuildGanttPrintWindowInput {
  readonly speciesName?: string;
  readonly workspaceName?: string;
  readonly appName?: string;
  readonly printedOnIso?: string;
}

export interface GanttPrintSheetDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
  readonly window: GanttPrintWindow;
  readonly printedOnIso: string;
  readonly empty: boolean;
}

/** Whole UTC day number for a valid `YYYY-MM-DD`, or null when the date is not real. */
function utcDayNumber(iso: string | undefined): number | null {
  if (typeof iso !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return Math.floor(utc / DAY_MS);
}

/** `YYYY-MM-DD` from a whole UTC day number, without `toISOString`. */
function isoFromUtcDayNumber(dayNumber: number): string {
  const date = new Date(dayNumber * DAY_MS);
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Text date for a whole UTC day number, e.g. `Dec 29, 2026`. */
export function formatGanttPrintDate(dayNumber: number): string {
  const date = new Date(dayNumber * DAY_MS);
  const month = MONTH_SHORT[date.getUTCMonth()] ?? '';
  return `${month} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

function dateRangeTextFor(startDay: number, endDay: number): string {
  if (startDay === endDay) return formatGanttPrintDate(startDay);
  return `${formatGanttPrintDate(startDay)} – ${formatGanttPrintDate(endDay)}`;
}

/**
 * Clips every event to a `days`-long window starting at `startIso`, in whole UTC day offsets.
 * Events wholly outside the window are excluded. Bars are sorted chronologically.
 */
export function buildGanttPrintWindow(input: BuildGanttPrintWindowInput): GanttPrintWindow {
  const windowStartDay = utcDayNumber(input.startIso) ?? 0;
  const days: GanttPrintDays = input.days === 30 ? 30 : 14;
  const windowEndDay = windowStartDay + days - 1;

  const clipped: Array<{ startDay: number; endDay: number; bar: GanttPrintBar }> = [];

  for (const event of input.events) {
    const startDay = utcDayNumber(event.startIso);
    if (startDay === null) continue;
    const rawEndDay = utcDayNumber(event.endIso ?? event.startIso);
    const endDay = rawEndDay === null ? startDay : Math.max(rawEndDay, startDay);

    if (endDay < windowStartDay || startDay > windowEndDay) continue;

    const clippedStartDay = Math.max(startDay, windowStartDay);
    const clippedEndDay = Math.min(endDay, windowEndDay);
    const startOffsetDays = clippedStartDay - windowStartDay;
    const spanDays = clippedEndDay - clippedStartDay + 1;
    const label = (event.label || '').trim() || 'Untitled task';

    clipped.push({
      startDay,
      endDay,
      bar: {
        id: event.id,
        label,
        startOffsetDays,
        spanDays,
        startIso: isoFromUtcDayNumber(clippedStartDay),
        endIso: isoFromUtcDayNumber(clippedEndDay),
        dateRangeText: dateRangeTextFor(clippedStartDay, clippedEndDay),
        clippedStart: startDay < windowStartDay,
        clippedEnd: endDay > windowEndDay,
      },
    });
  }

  clipped.sort(
    (a, b) =>
      a.startDay - b.startDay ||
      a.endDay - b.endDay ||
      a.bar.label.localeCompare(b.bar.label) ||
      a.bar.id.localeCompare(b.bar.id)
  );

  return {
    startIso: isoFromUtcDayNumber(windowStartDay),
    endIso: isoFromUtcDayNumber(windowEndDay),
    days,
    dateRangeText: dateRangeTextFor(windowStartDay, windowEndDay),
    bars: clipped.map((entry) => entry.bar),
  };
}

function renderAxis(startDay: number, days: GanttPrintDays): string {
  const cells: string[] = [];
  for (let offset = 0; offset < days; offset += 1) {
    const date = new Date((startDay + offset) * DAY_MS);
    const weekday = WEEKDAY_SHORT[date.getUTCDay()] ?? '';
    const dayOfMonth = String(date.getUTCDate());
    cells.push(
      `<div class="axis-cell${offset % 7 === 0 ? ' axis-week' : ''}"><span class="axis-dow">${weekday.slice(
        0,
        1
      )}</span><span class="axis-day">${dayOfMonth}</span></div>`
    );
  }
  return `<div class="axis" style="--days:${days}">${cells.join('')}</div>`;
}

function renderBarRow(bar: GanttPrintBar, days: GanttPrintDays): string {
  const clipNote =
    bar.clippedStart || bar.clippedEnd
      ? `<span class="clip-note">${bar.clippedStart ? 'starts before window' : ''}${
          bar.clippedStart && bar.clippedEnd ? ' · ' : ''
        }${bar.clippedEnd ? 'runs past window' : ''}</span>`
      : '';
  return `<li class="event-row" data-event-id="${escapeSafeHtml(bar.id)}">
      <div class="event-head">
        <span class="event-label">${escapeSafeHtml(bar.label)}</span>
        <span class="event-dates">${escapeSafeHtml(bar.dateRangeText)} (${bar.spanDays} day${
          bar.spanDays === 1 ? '' : 's'
        })${clipNote ? ` · ${escapeSafeHtml(clipNote.replace(/<[^>]*>/g, ''))}` : ''}</span>
      </div>
      <div class="track" style="--days:${days}">
        <span class="bar" style="grid-column:${bar.startOffsetDays + 1} / span ${bar.spanDays}"></span>
      </div>
    </li>`;
}

/** Builds the grayscale-safe landscape Gantt wall sheet, including its clean empty state. */
export function buildGanttPrintSheetHtml(
  input: BuildGanttPrintSheetHtmlInput
): GanttPrintSheetDocument {
  const printedDay = utcDayNumber(input.printedOnIso) ?? utcDayNumber(input.startIso) ?? 0;
  const printedOnIso = isoFromUtcDayNumber(printedDay);
  const printedLabel = formatGanttPrintDate(printedDay);
  const window = buildGanttPrintWindow(input);
  const appName = (input.appName || SHEET_APP_NAME).trim() || SHEET_APP_NAME;
  const workspaceName = (input.workspaceName || '').trim() || appName;
  const speciesName = (input.speciesName || '').trim() || 'Species';
  const rangeLabel = window.days === 14 ? '2-Week' : '30-Day';
  const title = `Gantt Wall Schedule — ${speciesName} (${rangeLabel})`;
  const windowStartDay = utcDayNumber(window.startIso) ?? printedDay;
  const countLabel = `${window.bars.length} scheduled item${window.bars.length === 1 ? '' : 's'} · ${window.dateRangeText}`;

  const bodyContent =
    window.bars.length > 0
      ? `${renderAxis(windowStartDay, window.days)}
    <ul class="event-list">
      ${window.bars.map((bar) => renderBarRow(bar, window.days)).join('\n      ')}
    </ul>`
      : `<p class="empty-message">No scheduled tasks in this ${rangeLabel.toLowerCase()} window (${escapeSafeHtml(
          window.dateRangeText
        )}).</p>`;

  const html = renderHtmlDocument({
    title: escapeSafeHtml(`${title} - ${workspaceName}`),
    styles: `
  @page { size: letter landscape; margin: ${SHEET_MARGIN_MM}mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #000000; }
  body { margin: 0; padding: 16px; font-family: Helvetica, Arial, sans-serif; }
  .sheet { width: 100%; max-width: 1040px; margin: 0 auto; background: #ffffff; color: #000000; }
  .sheet-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 10px 18px; border-bottom: 5px solid #000000; padding-bottom: 8px; margin-bottom: 12px; }
  .sheet-kicker { font-size: 13px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; margin: 0 0 3px; }
  .sheet-title { font-size: 30px; font-weight: bold; line-height: 1.08; margin: 0; overflow-wrap: anywhere; }
  .sheet-stamp { font-size: 13px; line-height: 1.4; text-align: right; }
  .axis { display: grid; grid-template-columns: repeat(var(--days), minmax(0, 1fr)); border-top: 2px solid #000000; border-bottom: 2px solid #000000; margin-bottom: 4px; }
  .axis-cell { text-align: center; font-size: 9px; line-height: 1.2; padding: 2px 0; border-left: 1px solid #cccccc; overflow-wrap: anywhere; }
  .axis-cell:first-child { border-left: 0; }
  .axis-week { border-left: 2px solid #000000; }
  .axis-dow { display: block; font-weight: bold; }
  .event-list { list-style: none; margin: 0; padding: 0; }
  .event-row { break-inside: avoid; page-break-inside: avoid; border-bottom: 2px solid #000000; padding: 6px 0; }
  .event-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 2px 12px; margin-bottom: 4px; }
  .event-label { font-size: 15px; font-weight: bold; line-height: 1.2; overflow-wrap: anywhere; word-break: break-word; }
  .event-dates { font-size: 12px; line-height: 1.25; white-space: normal; overflow-wrap: anywhere; }
  .track { display: grid; grid-template-columns: repeat(var(--days), minmax(0, 1fr)); height: 22px; border: 2px solid #000000; background-image: linear-gradient(to right, #cccccc 1px, transparent 1px); background-size: calc(100% / var(--days)) 100%; }
  .bar { display: block; height: 100%; border: 2px solid #000000; background-color: #ffffff; background-image: repeating-linear-gradient(45deg, #000000 0, #000000 2px, #ffffff 2px, #ffffff 6px); box-sizing: border-box; }
  .empty-message { border: 4px solid #000000; padding: 20px; margin: 18px 0; font-size: 22px; font-weight: bold; line-height: 1.25; overflow-wrap: anywhere; }
  .sheet-footer { border-top: 2px solid #000000; margin-top: 12px; padding-top: 6px; font-size: 12px; overflow-wrap: anywhere; }
  @media print and (orientation: portrait) {
    body { padding: 8px; }
    .sheet-title { font-size: 24px; }
    .event-label { font-size: 13px; }
    .track { height: 18px; }
  }
`,
    metaTags: defaultHtmlMetaTags({
      orientation: 'landscape',
      extra: ['<meta name="viewport" content="width=device-width, initial-scale=1" />'],
    }),
    body: `<main class="sheet">
    <header class="sheet-header">
      <div>
        <p class="sheet-kicker">${escapeSafeHtml(workspaceName)} · ${escapeSafeHtml(
          speciesName
        )}</p>
        <h1 class="sheet-title">${escapeSafeHtml(title)}</h1>
      </div>
      <div class="sheet-stamp">
        <div>Printed <time datetime="${escapeSafeHtml(printedOnIso)}">${escapeSafeHtml(
          printedLabel
        )}</time></div>
        <div>${escapeSafeHtml(countLabel)}</div>
      </div>
    </header>
    ${bodyContent}
    <footer class="sheet-footer">Printed from ${escapeSafeHtml(
      appName
    )} on ${escapeSafeHtml(printedLabel)}. Pin this sheet where helpers can see it.</footer>
  </main>`,
  });

  return {
    title,
    filename: buildPrintFileName(
      workspaceName,
      speciesName,
      `gantt-${window.days}-day`,
      printedOnIso
    ),
    html,
    window,
    printedOnIso,
    empty: window.bars.length === 0,
  };
}
