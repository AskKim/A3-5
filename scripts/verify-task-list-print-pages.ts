/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prints the species task list in headless Chromium and fails when the paper
 * comes out as more than one sheet, or when a row or its writing line goes missing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The unit test (`src/domain/__tests__/taskListPrint.test.ts`) judges the sheet's estimated height
 * against the printable box; only Chromium can say how the page actually paginates. This script does
 * what the print preview does — stage the body, measure the `.pedigree-frame` sheet at the width the
 * stylesheet locks, zoom it into `workspace-print-box` — then asks Chromium for the PDF and counts
 * `/Type /Page`. Same shape as `verify-blank-print-pages.ts`, and not in `scripts/gates.json` for the
 * same reason: it needs Chromium and the rootless libraries.
 *
 *   npx playwright install chromium && sh scripts/setup-browser-libs.sh
 *   npm run verify:task-list-print-pages
 */

import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { computePrintFitScale } from '../src/domain/printPageBox';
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

/** The same five-task shape the unit test uses: overdue, long title, no animal, done not printed. */
const FIXTURE: WorkspaceTask[] = [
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

const doc = buildTaskListPrintHtml({
  speciesName: 'Rabbit',
  workspaceName: 'Meadowbrook Rabbitry',
  tasks: FIXTURE,
  printedOnIso: '2026-12-14',
});

const staged = doc.html.replace(
  /<body([^>]*)>([\s\S]*)<\/body>/i,
  (_match, attrs: string, body: string) =>
    `<body${attrs}><div id="workspace-print-stage">${body}</div></body>`
);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(staged, { waitUntil: 'load' });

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
    feetTallest: (() => {
      const rows = Array.from(document.querySelectorAll<HTMLElement>('.task-row'));
      return rows.reduce((tallest, row) => Math.max(tallest, Math.ceil(row.getBoundingClientRect().height)), 0);
    })(),
  };
});

const failures: string[] = [];
if (!measured) {
  failures.push('no .task-list-sheet in the print layout');
} else {
  const scale = computePrintFitScale(measured.sheetWidth, measured.sheetHeight, {
    widthPx: measured.boxWidth,
    heightPx: measured.boxHeight,
  });
  await page.evaluate((value) => {
    const sheet = document.querySelector<HTMLElement>('.task-list-sheet');
    if (sheet) sheet.style.zoom = String(value);
  }, scale);
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  const pages = (pdf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;
  console.log(
    `[task-list-print-pages] pages=${pages} rows=${measured.rows} writingLines=${measured.writingLines} ` +
      `scale=${scale.toFixed(3)} sheet=${measured.sheetWidth}x${measured.sheetHeight} ` +
      `box=${measured.boxWidth}x${measured.boxHeight} tallestRow=${measured.feetTallest}px`
  );
  if (pages !== 1) failures.push(`printed ${pages} pages, expected 1`);
  if (measured.rows !== 5) failures.push(`${measured.rows} rows printed, expected 5`);
  if (measured.writingLines !== 5) {
    failures.push(`${measured.writingLines} writing lines printed, expected 5`);
  }
}

await browser.close();
if (failures.length > 0) {
  console.error(`[task-list-print-pages] FAIL — ${failures.join('; ')}`);
  process.exit(1);
}
console.log('[task-list-print-pages] PASS — one page, five open rows, a writing line on each.');
