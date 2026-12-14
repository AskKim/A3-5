/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prints the species task list in headless Chromium twice — a short list and a
 * long one — and fails if the short list is not one sheet, if the long list does not break cleanly,
 * or if a chore row or its writing line is cut by a sheet edge.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The unit test (`src/domain/__tests__/taskListPrint.test.ts`) judges the page split by arithmetic;
 * only Chromium can say how the paper actually paginates. This script does what the print preview
 * does — stage the body, and for a one-page sheet measure and zoom it into `workspace-print-box` —
 * then asks Chromium for the PDF and counts `/Type /Page`. For the long list it also measures every
 * page section against the printable box and every row and writing line against its own section, so
 * a cut row or a split line fails even when the page count looks right. Same shape as
 * `verify-blank-print-pages.ts`, and not in `scripts/gates.json` for the same reason: it needs
 * Chromium and the rootless libraries.
 *
 *   npx playwright install chromium && sh scripts/setup-browser-libs.sh
 *   npm run verify:task-list-print-pages
 */

import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { computePrintPageBox, computePrintFitScale } from '../src/domain/printPageBox';
import { buildTaskListPrintHtml } from '../src/domain/taskListPrint';
import type { WorkspaceTask } from '../src/domain/models';

const libDir = join(homedir(), '.local', 'pw-libs', 'usr', 'lib', 'x86_64-linux-gnu');
if (existsSync(libDir)) {
  process.env.LD_LIBRARY_PATH = [libDir, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':');
}

const TS = '2026-12-01T00:00:00.000Z';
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
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

/** The short case: overdue, long title, no animal, and one done chore that must not print. */
const SHORT_FIXTURE: WorkspaceTask[] = [
  makeTask({ id: 'breed', title: 'Breed this doe', dueDateIso: '2026-12-11', priority: 'High', linkedAnimalId: 'a1', linkedAnimalName: 'Chestnut' }),
  makeTask({ id: 'nestbox', title: 'Place nestbox and add clean straw', dueDateIso: '2026-12-11' }),
  makeTask({
    id: 'long',
    title: 'Check the water bottles and refill every hutch along the north wall before the evening feed',
    dueDateIso: '2026-12-12',
    linkedAnimalId: 'a2',
    linkedAnimalName: 'Clover',
  }),
  makeTask({ id: 'weigh', title: 'Weigh the junior doe', dueDateIso: '2026-12-20', priority: 'Low' }),
  makeTask({ id: 'groom', title: 'Groom Chestnut for the show', priority: 'High', linkedAnimalId: 'a1', linkedAnimalName: 'Chestnut' }),
  makeTask({ id: 'done', title: 'Done chore that stays on screen', dueDateIso: '2026-12-01', completed: true }),
];

/** The long case: twenty open chores, so the rows must break onto a second sheet. */
const LONG_FIXTURE: WorkspaceTask[] = Array.from({ length: 20 }, (_, index) =>
  makeTask({
    id: `chore-${index + 1}`,
    title: `Chore ${index + 1}: feed, water and check the hutch`,
    dueDateIso: `2026-12-${String(index + 1).padStart(2, '0')}`,
  })
);

const failures: string[] = [];
const browser = await chromium.launch();
const page = await browser.newPage();

function stage(html: string): string {
  return html.replace(
    /<body([^>]*)>([\s\S]*)<\/body>/i,
    (_match, attrs: string, body: string) =>
      `<body${attrs}><div id="workspace-print-stage">${body}</div></body>`
  );
}

async function pdfPages(): Promise<number> {
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  return (pdf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;
}

// Case 1 — a short list is one sheet, unchanged: the fit zoom brings the sheet into the box.
{
  const label = 'short list';
  const doc = buildTaskListPrintHtml({
    speciesName: 'Rabbit',
    workspaceName: 'Meadowbrook Rabbitry',
    tasks: SHORT_FIXTURE,
    printedOnIso: '2026-12-14',
  });
  await page.setContent(stage(doc.html), { waitUntil: 'load' });
  const measured = await page.evaluate(() => {
    const sheet = document.querySelector<HTMLElement>('.task-list-sheet');
    if (!sheet) return null;
    const sheetMeta = document.querySelector('meta[name="workspace-print-sheet"]');
    const boxMeta = document.querySelector('meta[name="workspace-print-box"]');
    const sheetWidth = Number(sheetMeta?.getAttribute('content'));
    const box = (boxMeta?.getAttribute('content') ?? '').split('x').map(Number);
    sheet.style.width = `${sheetWidth}px`;
    sheet.style.maxWidth = 'none';
    const sheetHeight = Math.ceil(sheet.getBoundingClientRect().height);
    return {
      sheetWidth,
      sheetHeight,
      boxWidth: box[0],
      boxHeight: box[1],
      rows: document.querySelectorAll('.task-row').length,
      writingLines: document.querySelectorAll('[data-writing-line]').length,
      pages: document.querySelectorAll('.task-list-page').length,
    };
  });
  if (!measured) {
    failures.push(`${label}: no .task-list-sheet in the print layout`);
  } else {
  const scale = computePrintFitScale(measured.sheetWidth, measured.sheetHeight, {
    widthPx: measured.boxWidth,
    heightPx: measured.boxHeight,
  });
  await page.evaluate((value) => {
    const sheet = document.querySelector<HTMLElement>('.task-list-sheet');
    if (sheet) sheet.style.zoom = String(value);
  }, scale);
  const pages = await pdfPages();
  console.log(
    `[task-list-print-pages] ${label}: pages=${pages} rows=${measured.rows} ` +
      `writingLines=${measured.writingLines} scale=${scale.toFixed(3)} ` +
      `sheet=${measured.sheetWidth}x${measured.sheetHeight} box=${measured.boxWidth}x${measured.boxHeight}`
  );
  if (pages !== 1) failures.push(`${label}: printed ${pages} pages, expected 1`);
  if (measured.pages !== 0) failures.push(`${label}: expected no page sections, got ${measured.pages}`);
  if (measured.rows !== 5) failures.push(`${label}: ${measured.rows} rows printed, expected 5`);
  if (measured.writingLines !== 5) {
    failures.push(`${label}: ${measured.writingLines} writing lines printed, expected 5`);
  }
  }
}

// Case 2 — twenty chores keep today's row size and break between sheets, never through a row.
{
  const label = 'long list';
  const doc = buildTaskListPrintHtml({
    speciesName: 'Rabbit',
    workspaceName: 'Meadowbrook Rabbitry',
    tasks: LONG_FIXTURE,
    printedOnIso: '2026-12-14',
  });
  await page.setContent(stage(doc.html), { waitUntil: 'load' });
  // A multi-page sheet is never zoomed, so its own section heights are measured against the same
  // printable box the one-page stylesheet names, built here rather than read from a meta tag.
  const boxHeight = computePrintPageBox('portrait', 10).heightPx;
  const measured = await page.evaluate((boxHeightPx: number) => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('.task-list-page'));
    return {
      boxHeight: boxHeightPx,
      declaredPages: sections.length,
      rows: document.querySelectorAll('.task-row').length,
      writingLines: document.querySelectorAll('[data-writing-line]').length,
      pageCounts: sections.map((section) => section.querySelectorAll('.task-row').length),
      sectionHeights: sections.map((section) => Math.ceil(section.getBoundingClientRect().height)),
      pageLabels: sections.map(
        (section) => section.querySelector('.page-count')?.textContent ?? ''
      ),
      cutRows: sections.reduce((count, section) => {
        const bounds = section.getBoundingClientRect();
        return (
          count +
          Array.from(section.querySelectorAll<HTMLElement>('.task-row')).filter((row) => {
            const rect = row.getBoundingClientRect();
            return rect.top < bounds.top - 0.5 || rect.bottom > bounds.bottom + 0.5;
          }).length
        );
      }, 0),
      splitLines: sections.reduce(
        (count, section) =>
          count +
          Array.from(section.querySelectorAll<HTMLElement>('[data-writing-line]')).filter(
            (line) => line.getClientRects().length > 1
          ).length,
        0
      ),
    };
  }, boxHeight);
  const pages = await pdfPages();
  const tallest = Math.max(...measured.sectionHeights);
  console.log(
    `[task-list-print-pages] ${label}: pages=${pages} sections=${measured.declaredPages} ` +
      `rowsPerPage=[${measured.pageCounts.join(',')}] rows=${measured.rows} ` +
      `writingLines=${measured.writingLines} labels=[${measured.pageLabels.join('|')}] ` +
      `boxHeight=${measured.boxHeight} tallestSection=${tallest} ` +
      `cutRows=${measured.cutRows} splitLines=${measured.splitLines}`
  );
  if (pages !== measured.declaredPages) {
    failures.push(`${label}: printed ${pages} pages for ${measured.declaredPages} sections`);
  }
  if (pages < 2) failures.push(`${label}: printed ${pages} page(s), expected at least 2`);
  if (measured.rows !== 20) failures.push(`${label}: ${measured.rows} rows printed, expected 20`);
  if (measured.writingLines !== 20) {
    failures.push(`${label}: ${measured.writingLines} writing lines printed, expected 20`);
  }
  if (measured.cutRows !== 0) failures.push(`${label}: ${measured.cutRows} row(s) crossed a sheet edge`);
  if (measured.splitLines !== 0) {
    failures.push(`${label}: ${measured.splitLines} writing line(s) split across a sheet edge`);
  }
  if (measured.boxHeight > 0 && tallest > measured.boxHeight) {
    failures.push(`${label}: a sheet is ${tallest}px tall against a ${measured.boxHeight}px box`);
  }
  if (measured.pageLabels[0] !== `Page 1 of ${pages}`) {
    failures.push(`${label}: first sheet does not say "Page 1 of ${pages}"`);
  }
}

await browser.close();
if (failures.length > 0) {
  console.error(`[task-list-print-pages] FAIL — ${failures.join('; ')}`);
  process.exit(1);
}
console.log(
  '[task-list-print-pages] PASS — a short list stays one page; twenty chores break onto two sheets with the header repeated, no row cut and no writing line split.'
);
