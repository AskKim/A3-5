/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds a printable tick sheet of the breedings from the last 35 or 60 days —
 * one portrait page, one line per breeding. Each line is a tick box, the sire's name, the dam's
 * name, the bred date and the due date. It is paper only: nothing reads it back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure string builder, no DOM, in the same family as `stockSheetPrint.ts` and `taskListPrint.ts`:
 * the same Letter portrait box, 10 mm margin, Helvetica, black ink on white, the same tick box and
 * the same `workspace-print-*` meta tags the shared `PrintPreviewModal` reads. The sheet carries
 * `pedigree-frame` as its one-page hook, so the modal measures it against the printable box and
 * zooms it when a full page of rows would spill.
 *
 * Page fill: the row height is one rule, `resolveBreedingTickSheetRowHeightPx`. It shares the room
 * left after the header and footer across the rows and clamps that share between a minimum and a
 * maximum. A full page of rows reaches the bottom of the page; a short list keeps the same
 * comfortable row height and simply ends early, because the sheet is never stretched. It is never
 * cramped either: the clamp stops the share at the minimum.
 */

import { escapeSafeHtml, slugifySegment } from '@engine/primitives';
import { renderHtmlDocument } from '@engine/render/htmlDocument';
import {
  addDaysIso,
  formatReadableDate,
  todayDateIso,
  type Animal,
  type BreedingRecord,
} from './models';
import { computePrintPageBox } from './printPageBox';

/** The app name in the footer, so a page found later can be dated and traced. */
export const BREEDING_TICK_SHEET_APP_NAME = 'The Free Pedigree Project';

/** The page margin in millimetres; the same 10 mm the tick sheet and task list use. */
export const BREEDING_TICK_SHEET_MARGIN_MM = 10;

/** The sheet width the print stylesheet locks; the modal reads it from `workspace-print-sheet`. */
export const BREEDING_TICK_SHEET_WIDTH_PX = 740;

/** The two windows Kim accepts, shortest first. 35 is about the shortest useful window for rabbits. */
export const BREEDING_TICK_WINDOW_DAYS_OPTIONS = [35, 60] as const;

/** The window the button starts on. */
export const BREEDING_TICK_WINDOW_DAYS_DEFAULT = 35;

/** The shortest row height: a 20 px tick box still fits and the line still reads. */
export const BREEDING_TICK_ROW_MIN_PX = 26;

/**
 * The tallest row height: a short list uses this and the sheet ends there. It is the height at
 * which twelve breedings — a full 35-day page for rabbits — reach the bottom of the page, and it is
 * close to the 64 px line this app's other printed sheets use.
 */
export const BREEDING_TICK_ROW_MAX_PX = 68;

/** Header, column headings and footer, in px. The rows share what the printable box leaves. */
const BREEDING_TICK_SHEET_CHROME_PX = 132;

export type BreedingTickWindowDays = (typeof BREEDING_TICK_WINDOW_DAYS_OPTIONS)[number];

/** One printed line: the pair as the keeper sees them, the bred date and the due date. */
export interface BreedingTickSheetRow {
  readonly id: string;
  readonly sire: string;
  readonly dam: string;
  readonly bredDateIso: string;
  readonly bredDateLabel: string;
  readonly dueDateIso: string;
  readonly dueDateLabel: string;
}

export interface BreedingTickSheetPrintInput {
  readonly breedings: readonly BreedingRecord[];
  readonly speciesName: string;
  readonly workspaceName?: string;
  /** `35` or `60`; any other value falls back to 35. */
  readonly windowDays?: number;
  /** The herd, so a bred row with a blank typed name still prints the animal's name. */
  readonly herdById?: ReadonlyMap<string, Animal>;
  /** Calendar date the sheet is printed, `YYYY-MM-DD`. Defaults to today. */
  readonly printedOnIso?: string;
  readonly appName?: string;
}

export interface BreedingTickSheetPrintDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
  readonly rows: readonly BreedingTickSheetRow[];
  readonly printedOnIso: string;
  readonly windowDays: BreedingTickWindowDays;
  readonly rowHeightPx: number;
  readonly onePageFit: {
    readonly sheetWidthPx: number;
    readonly estimatedHeightPx: number;
    readonly boxWidthPx: number;
    readonly boxHeightPx: number;
  };
}

/** Reads the window choice: only 35 and 60 are offered, and 35 is the answer for anything else. */
export function normalizeBreedingTickWindowDays(value: number | undefined): BreedingTickWindowDays {
  return value === 60 ? 60 : BREEDING_TICK_WINDOW_DAYS_DEFAULT;
}

/** True when the breeding was made on or after the first day of the window, up to today. */
export function isBreedingInTickWindow(
  bredDateIso: string,
  printedOnIso: string,
  windowDays: number
): boolean {
  const bred = (bredDateIso || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bred)) return false;
  const cutoff = addDaysIso(printedOnIso, -windowDays);
  if (!cutoff) return false;
  return bred >= cutoff && bred <= printedOnIso;
}

/**
 * The row height, in one rule. The room under the header and above the footer is shared across the
 * rows, then clamped: a full page fills the page, a short list stays comfortable and stops, and a
 * long list never squeezes below the minimum height.
 */
export function resolveBreedingTickSheetRowHeightPx(
  rowCount: number,
  boxHeightPx: number
): number {
  const rows = Math.max(0, Math.floor(rowCount));
  if (rows === 0) return BREEDING_TICK_ROW_MAX_PX;
  const room = Math.max(0, boxHeightPx - BREEDING_TICK_SHEET_CHROME_PX);
  const share = room / rows;
  return Math.round(
    Math.min(BREEDING_TICK_ROW_MAX_PX, Math.max(BREEDING_TICK_ROW_MIN_PX, share))
  );
}

/** The pair as the keeper sees it: the recorded name, else the herd's name for that parent. */
function resolveParentName(
  recorded: string,
  animalId: string,
  herdById: ReadonlyMap<string, Animal> | undefined,
  fallback: string
): string {
  const typed = (recorded || '').trim();
  if (typed) return typed;
  const animal = animalId ? herdById?.get(animalId) : undefined;
  return (animal?.name || '').trim() || fallback;
}

/** The rows the sheet prints: breedings inside the window, newest bred first. */
export function buildBreedingTickSheetRows(
  breedings: readonly BreedingRecord[],
  printedOnIso: string,
  windowDays: number,
  herdById?: ReadonlyMap<string, Animal>
): BreedingTickSheetRow[] {
  return breedings
    .filter((breeding) => isBreedingInTickWindow(breeding.bredDateIso, printedOnIso, windowDays))
    .slice()
    .sort((a, b) => b.bredDateIso.localeCompare(a.bredDateIso))
    .map((breeding) => ({
      id: breeding.id,
      sire: resolveParentName(breeding.sireName, breeding.sireId, herdById, 'No sire'),
      dam: resolveParentName(breeding.damName, breeding.damId, herdById, 'No dam'),
      bredDateIso: breeding.bredDateIso,
      bredDateLabel: formatReadableDate(breeding.bredDateIso),
      dueDateIso: breeding.expectedDueDateIso,
      dueDateLabel: breeding.expectedDueDateIso
        ? formatReadableDate(breeding.expectedDueDateIso)
        : '',
    }));
}

/** File name for the printed sheet, e.g. `meadowbrook-rabbitry-rabbit-breeding-tick-sheet-2026-12-14.htm`. */
export function buildBreedingTickSheetFileName(
  workspaceName: string | undefined,
  speciesName: string,
  printedOnIso: string
): string {
  const workspaceSlug = slugifySegment((workspaceName || '').trim(), 'pedigree');
  const speciesSlug = slugifySegment(speciesName, 'species');
  return `${workspaceSlug}-${speciesSlug}-breeding-tick-sheet-${printedOnIso}.htm`;
}

/** One line: tick box, sire, dam, bred date, due date. */
function renderBreedingTickSheetRow(row: BreedingTickSheetRow): string {
  return `<tr class="breeding-row" data-breeding-id="${escapeSafeHtml(row.id)}">
      <td class="tick-cell"><span class="tick-box" aria-hidden="true"></span></td>
      <td class="sire-cell">${escapeSafeHtml(row.sire)}</td>
      <td class="dam-cell">${escapeSafeHtml(row.dam)}</td>
      <td class="date-cell">${escapeSafeHtml(row.bredDateLabel)}</td>
      <td class="date-cell">${escapeSafeHtml(row.dueDateLabel)}</td>
    </tr>`;
}

/**
 * Builds the printable tick sheet of recent breedings. One portrait page: rows at a comfortable
 * height that fills the page when the list is long, and stops early when the list is short.
 */
export function buildBreedingTickSheetPrintHtml(
  input: BreedingTickSheetPrintInput
): BreedingTickSheetPrintDocument {
  const printedOnIso = input.printedOnIso || todayDateIso();
  const appName = (input.appName || BREEDING_TICK_SHEET_APP_NAME).trim() || BREEDING_TICK_SHEET_APP_NAME;
  const workspaceName = (input.workspaceName || '').trim() || appName;
  const speciesName = (input.speciesName || '').trim() || 'Species';
  const windowDays = normalizeBreedingTickWindowDays(input.windowDays);
  const rows = buildBreedingTickSheetRows(
    input.breedings,
    printedOnIso,
    windowDays,
    input.herdById
  );
  const printedLabel = formatReadableDate(printedOnIso);
  const countLabel = `${rows.length} breeding${rows.length === 1 ? '' : 's'}`;
  const pageBox = computePrintPageBox('portrait', BREEDING_TICK_SHEET_MARGIN_MM);
  const rowHeightPx = resolveBreedingTickSheetRowHeightPx(rows.length, pageBox.heightPx);
  const estimatedHeightPx =
    BREEDING_TICK_SHEET_CHROME_PX + Math.max(rows.length, 1) * rowHeightPx;

  const rowsHtml =
    rows.length > 0
      ? rows.map(renderBreedingTickSheetRow).join('\n')
      : `<tr><td colspan="5" class="empty-note">No breedings in the last ${windowDays} days.</td></tr>`;

  const html = renderHtmlDocument({
    title: `${speciesName} Breeding Tick Sheet - ${workspaceName}`,
    styles: `
  @page { size: letter portrait; margin: ${BREEDING_TICK_SHEET_MARGIN_MM}mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #000000; }
  body { margin: 0; padding: 0; font-family: Helvetica, Arial, sans-serif; }
  .breeding-tick-sheet { width: ${BREEDING_TICK_SHEET_WIDTH_PX}px; max-width: 100%; margin: 0 auto; background: #ffffff; color: #000000; }
  .sheet-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; border-bottom: 2px solid #000000; padding-bottom: 6px; margin-bottom: 10px; }
  .workspace-name { font-size: 18px; font-weight: bold; margin: 0; line-height: 1.2; }
  .sheet-subject { font-size: 12px; margin: 2px 0 0; }
  .sheet-stamp { font-size: 10.5px; text-align: right; line-height: 1.35; white-space: nowrap; }
  table.breeding-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  table.breeding-table th { font-size: 9.5px; font-weight: bold; letter-spacing: 0.06em; text-transform: uppercase; text-align: left; border-bottom: 1px solid #000000; padding: 0 0 3px; }
  table.breeding-table tr { break-inside: avoid; page-break-inside: avoid; }
  table.breeding-table td { border-bottom: 1px solid #000000; height: var(--row-h); vertical-align: middle; font-size: 12px; padding: 0 8px 0 0; }
  .tick-cell { width: 36px; padding-left: 2px; }
  .tick-box { display: block; width: 20px; height: 20px; border: 1.5px solid #000000; }
  .sire-cell, .dam-cell { font-weight: bold; line-height: 1.2; overflow-wrap: anywhere; }
  .date-cell { width: 118px; font-size: 11px; font-variant-numeric: tabular-nums; }
  .empty-note { font-size: 12px; padding: 8px 0; border-bottom: 0; }
  .sheet-footer { border-top: 1px solid #000000; margin-top: 12px; padding-top: 4px; font-size: 9.5px; }
`,
    metaTags: [
      '<meta name="color-scheme" content="light only" />',
      '<meta name="workspace-page-orientation" content="portrait" />',
      '<meta name="workspace-print-fit" content="one-page" />',
      `<meta name="workspace-print-box" content="${Math.floor(pageBox.widthPx)}x${Math.floor(
        pageBox.heightPx
      )}" />`,
      `<meta name="workspace-print-sheet" content="${BREEDING_TICK_SHEET_WIDTH_PX}" />`,
    ],
    body: `<div class="pedigree-frame breeding-tick-sheet">
    <header class="sheet-header">
      <div>
        <h1 class="workspace-name">${escapeSafeHtml(workspaceName)}</h1>
        <p class="sheet-subject">${escapeSafeHtml(
          speciesName
        )} &mdash; Breedings, last ${windowDays} days</p>
      </div>
      <div class="sheet-stamp">
        <div>Printed ${escapeSafeHtml(printedLabel)}</div>
        <div>${escapeSafeHtml(countLabel)}</div>
      </div>
    </header>
    <table class="breeding-table" style="--row-h: ${rowHeightPx}px">
      <thead>
        <tr>
          <th scope="col" class="tick-cell">Done</th>
          <th scope="col">Sire</th>
          <th scope="col">Dam</th>
          <th scope="col" class="date-cell">Bred</th>
          <th scope="col" class="date-cell">Due</th>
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
    title: `${speciesName} Breeding Tick Sheet`,
    filename: buildBreedingTickSheetFileName(workspaceName, speciesName, printedOnIso),
    html,
    rows,
    printedOnIso,
    windowDays,
    rowHeightPx,
    onePageFit: {
      sheetWidthPx: BREEDING_TICK_SHEET_WIDTH_PX,
      estimatedHeightPx,
      boxWidthPx: pageBox.widthPx,
      boxHeightPx: pageBox.heightPx,
    },
  };
}
