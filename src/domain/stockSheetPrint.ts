/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds a printable tick sheet for the animals a keeper ticks in the herd — one
 * portrait page, one line per animal, twelve animals to a sheet. Each line is a tick box for the pen,
 * the animal as the keeper names it, its number, its date of birth, a blank about twelve characters
 * wide for a show class and one short ruled line for a note. It is paper only: nothing reads it back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure string builder, no DOM, in the same family as `taskListPrint.ts` and `batchPrint.ts`. US Letter
 * portrait, 10 mm margin, Helvetica, black ink on white, and the `workspace-print-*` meta tags the
 * shared `PrintPreviewModal` reads; the sheet carries `pedigree-frame` as its one-page hook so the
 * modal measures it against the printable box and zooms it. The columns are `STOCK_SHEET_COLUMNS`,
 * one list, so a later "choose which fields show" job edits that list and its renderer only.
 */

import { escapeSafeHtml, slugifySegment } from '@engine/primitives';
import { renderHtmlDocument } from '@engine/render/htmlDocument';
import { formatReadableDate, todayDateIso, type Animal } from './models';
import type { CalendarImportSettings } from './calendarImportSettings';
import { computePrintPageBox } from './printPageBox';

/** The app name in the footer, so a page found later can be dated and traced. */
export const STOCK_SHEET_APP_NAME = 'The Free Pedigree Project';

/** The page margin in millimetres; the same 10 mm the task list and blank pedigree use. */
export const STOCK_SHEET_MARGIN_MM = 10;

/** The sheet width the print stylesheet locks; the modal reads it from `workspace-print-sheet`. */
export const STOCK_SHEET_WIDTH_PX = 740;

/** One sheet holds twelve animals. A thirteenth animal starts a second sheet, and this sheet stops. */
export const STOCK_SHEET_ANIMALS_PER_SHEET = 12;

/** The show-class blank is about twelve characters wide, as a light dotted rule. */
export const STOCK_SHEET_SHOW_CLASS_CHARS = 12;

/**
 * The fields a line shows, in order — the one place a later "choose which fields show" option edits.
 * `required` is a field the keeper said must never vanish; a future field picker greys it on, it
 * cannot turn it off.
 */
export interface StockSheetColumn {
  readonly id: 'tick' | 'animal' | 'number' | 'birthDate' | 'showClass' | 'note';
  readonly label: string;
  readonly required: boolean;
}

export const STOCK_SHEET_COLUMNS: ReadonlyArray<StockSheetColumn> = [
  { id: 'tick', label: 'Done', required: true },
  { id: 'animal', label: 'Animal', required: true },
  { id: 'number', label: 'Number', required: true },
  { id: 'birthDate', label: 'Born', required: true },
  { id: 'showClass', label: 'Show class', required: false },
  { id: 'note', label: 'Note', required: false },
];

/** One printed line: the animal as the keeper names it, its number, its birth date. */
export interface StockSheetRow {
  readonly id: string;
  readonly name: string;
  readonly number: string;
  readonly birthDateLabel: string;
  readonly birthDateIso: string;
}

export interface StockSheetPrintInput {
  readonly animals: readonly Animal[];
  readonly speciesName: string;
  readonly workspaceName?: string;
  /** The keeper's naming setting: `name`, `tattoo` or `full`. Defaults to `name`. */
  readonly naming?: CalendarImportSettings['identifierField'];
  /** Calendar date the sheet is printed, `YYYY-MM-DD`. Defaults to today. */
  readonly printedOnIso?: string;
  readonly appName?: string;
}

export interface StockSheetPrintDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
  readonly rows: readonly StockSheetRow[];
  readonly printedOnIso: string;
  /** Animals the keeper selected; the sheet prints at most twelve of them. */
  readonly selectedCount: number;
  readonly animalsPerSheet: number;
  readonly onePageFit: {
    readonly sheetWidthPx: number;
    readonly estimatedHeightPx: number;
    readonly boxWidthPx: number;
    readonly boxHeightPx: number;
  };
}

/**
 * The animal as the keeper already names it, read from their own setting: `name` (the default),
 * `tattoo` when they name animals by number, or `full` for name and number together. The number
 * column is separate and always prints, so a field never vanishes from the paper.
 */
export function stockSheetDisplayName(
  animal: Animal,
  naming: CalendarImportSettings['identifierField'] = 'name'
): string {
  const name = (animal.name || '').trim();
  const tattoo = (animal.tattoo || '').trim();
  if (naming === 'tattoo') return tattoo || name;
  if (naming === 'full') {
    if (name && tattoo) return `${name} (${tattoo})`;
    return name || tattoo;
  }
  return name || tattoo;
}

/** The rows the sheet prints: the first twelve selected animals, in the keeper's order. */
export function buildStockSheetRows(
  animals: readonly Animal[],
  naming: CalendarImportSettings['identifierField'] = 'name'
): StockSheetRow[] {
  return animals.slice(0, STOCK_SHEET_ANIMALS_PER_SHEET).map((animal) => ({
    id: animal.id,
    name: stockSheetDisplayName(animal, naming),
    number: (animal.tattoo || '').trim(),
    birthDateLabel: animal.birthDateIso ? formatReadableDate(animal.birthDateIso) : '',
    birthDateIso: animal.birthDateIso || '',
  }));
}

/** Estimated sheet height before the modal measures it; used by the one-page test. */
export function estimateStockSheetHeightPx(rowCount: number): number {
  const rows = Math.max(1, Math.floor(rowCount));
  return 96 + 22 + rows * 64 + 30;
}

/** File name for the printed sheet, e.g. `meadowbrook-rabbitry-rabbit-stock-sheet-2026-12-14.htm`. */
export function buildStockSheetFileName(
  workspaceName: string | undefined,
  speciesName: string,
  printedOnIso: string
): string {
  const workspaceSlug = slugifySegment((workspaceName || '').trim(), 'pedigree');
  const speciesSlug = slugifySegment(speciesName, 'species');
  return `${workspaceSlug}-${speciesSlug}-stock-sheet-${printedOnIso}.htm`;
}

/** One line: tick box, animal, number, born, a show-class blank and a note rule. */
function renderStockSheetRow(row: StockSheetRow): string {
  return `<tr class="stock-row" data-animal-id="${escapeSafeHtml(row.id)}">
      <td class="tick-cell"><span class="tick-box" aria-hidden="true"></span></td>
      <td class="animal-cell">${escapeSafeHtml(row.name || 'Unnamed animal')}</td>
      <td class="number-cell">${escapeSafeHtml(row.number)}</td>
      <td class="born-cell">${escapeSafeHtml(row.birthDateLabel)}</td>
      <td class="class-cell"><span class="class-blank" aria-hidden="true"></span></td>
      <td class="note-cell"><span class="note-line" aria-hidden="true"></span></td>
    </tr>`;
}

/**
 * Builds the printable tick sheet. Twelve animals, one portrait page, or the first twelve of a
 * larger selection with a plain sentence saying so. Nothing is shrunk by this builder: the shared
 * preview measures the sheet and fits it to the printable box.
 */
export function buildStockSheetPrintHtml(input: StockSheetPrintInput): StockSheetPrintDocument {
  const printedOnIso = input.printedOnIso || todayDateIso();
  const appName = (input.appName || STOCK_SHEET_APP_NAME).trim() || STOCK_SHEET_APP_NAME;
  const workspaceName = (input.workspaceName || '').trim() || appName;
  const speciesName = (input.speciesName || '').trim() || 'Species';
  const rows = buildStockSheetRows(input.animals, input.naming);
  const selectedCount = input.animals.length;
  const printedLabel = formatReadableDate(printedOnIso);
  const countLabel =
    selectedCount > STOCK_SHEET_ANIMALS_PER_SHEET
      ? `First ${rows.length} of ${selectedCount} selected`
      : `${rows.length} animal${rows.length === 1 ? '' : 's'}`;
  const pageBox = computePrintPageBox('portrait', STOCK_SHEET_MARGIN_MM);
  const estimatedHeightPx = estimateStockSheetHeightPx(Math.max(rows.length, 1));

  const rowsHtml =
    rows.length > 0
      ? rows.map(renderStockSheetRow).join('\n')
      : `<tr><td colspan="6" class="empty-note">No animals selected. Tick animals in the herd, then print this sheet.</td></tr>`;

  const html = renderHtmlDocument({
    title: `${speciesName} Tick Sheet - ${workspaceName}`,
    styles: `
  @page { size: letter portrait; margin: ${STOCK_SHEET_MARGIN_MM}mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #000000; }
  body { margin: 0; padding: 0; font-family: Helvetica, Arial, sans-serif; }
  .stock-sheet { width: ${STOCK_SHEET_WIDTH_PX}px; max-width: 100%; margin: 0 auto; background: #ffffff; color: #000000; }
  .sheet-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; border-bottom: 2px solid #000000; padding-bottom: 6px; margin-bottom: 10px; }
  .workspace-name { font-size: 18px; font-weight: bold; margin: 0; line-height: 1.2; }
  .sheet-subject { font-size: 12px; margin: 2px 0 0; }
  .sheet-stamp { font-size: 10.5px; text-align: right; line-height: 1.35; white-space: nowrap; }
  table.stock-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  table.stock-table th { font-size: 9.5px; font-weight: bold; letter-spacing: 0.06em; text-transform: uppercase; text-align: left; border-bottom: 1px solid #000000; padding: 0 0 3px; }
  table.stock-table tr { break-inside: avoid; page-break-inside: avoid; }
  table.stock-table td { border-bottom: 1px solid #000000; height: 64px; vertical-align: middle; font-size: 12px; padding: 0 8px 0 0; }
  .tick-cell { width: 36px; padding-left: 2px; }
  .tick-box { display: block; width: 20px; height: 20px; border: 1.5px solid #000000; }
  .animal-cell { font-weight: bold; line-height: 1.2; overflow-wrap: anywhere; }
  .number-cell { width: 96px; font-family: 'Courier New', monospace; font-size: 11px; }
  .born-cell { width: 104px; font-size: 11px; }
  .class-cell { width: 108px; }
  .class-blank { display: inline-block; width: ${STOCK_SHEET_SHOW_CLASS_CHARS}ch; border-bottom: 1px dotted #555555; height: 13px; }
  .note-cell { width: 172px; padding-right: 2px; }
  .note-line { display: block; border-bottom: 1px dotted #555555; height: 13px; }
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
      `<meta name="workspace-print-sheet" content="${STOCK_SHEET_WIDTH_PX}" />`,
    ],
    body: `<div class="pedigree-frame stock-sheet">
    <header class="sheet-header">
      <div>
        <h1 class="workspace-name">${escapeSafeHtml(workspaceName)}</h1>
        <p class="sheet-subject">${escapeSafeHtml(speciesName)} &mdash; Tick Sheet</p>
      </div>
      <div class="sheet-stamp">
        <div>Printed ${escapeSafeHtml(printedLabel)}</div>
        <div>${escapeSafeHtml(countLabel)}</div>
      </div>
    </header>
    <table class="stock-table">
      <thead>
        <tr>
          <th scope="col" class="tick-cell">Done</th>
          <th scope="col">Animal</th>
          <th scope="col" class="number-cell">Number</th>
          <th scope="col" class="born-cell">Born</th>
          <th scope="col" class="class-cell">Show class</th>
          <th scope="col" class="note-cell">Note</th>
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
    title: `${speciesName} Tick Sheet`,
    filename: buildStockSheetFileName(workspaceName, speciesName, printedOnIso),
    html,
    rows,
    printedOnIso,
    selectedCount,
    animalsPerSheet: STOCK_SHEET_ANIMALS_PER_SHEET,
    onePageFit: {
      sheetWidthPx: STOCK_SHEET_WIDTH_PX,
      estimatedHeightPx,
      boxWidthPx: pageBox.widthPx,
      boxHeightPx: pageBox.heightPx,
    },
  };
}
