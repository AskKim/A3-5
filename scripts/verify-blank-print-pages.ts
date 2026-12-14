/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prints the blank pedigree template at 3, 4, 5 and 6 generations in both
 * orientations and fails when any one of them comes out as more than one page.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The in-app print path builds the same sheet and zooms `.pedigree-frame` into the printable box
 * measured by `workspace-print-box`. This script does exactly that in headless Chromium, then asks
 * Chromium to make the PDF and counts `/Type /Page`. It also counts the certify line and the table
 * rows in the print layout, so a repeated block fails even if the page count is right.
 *
 * Not in `scripts/gates.json`: it needs Chromium and the rootless libraries, so a host without a
 * browser would turn a real gate red for the wrong reason. Run it on a machine with
 * `npx playwright install chromium` and `sh scripts/setup-browser-libs.sh`:
 *
 *   npm run verify:blank-print-pages
 */

import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { computePrintFitScale } from '../src/domain/printPageBox';
import { generateBlankPedigreeHtml } from '../src/domain/syncExportBuilders';
import { makeSettings, makeSpeciesProfile } from '../src/domain/__tests__/testFixtures';

const libDir = join(homedir(), '.local', 'pw-libs', 'usr', 'lib', 'x86_64-linux-gnu');
if (existsSync(libDir)) {
  process.env.LD_LIBRARY_PATH = [libDir, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':');
}

const settings = makeSettings({
  workspaceName: 'Meadowbrook Rabbitry',
  breederName: 'Kim Breeder',
  breederAddress: '100 Workspace Ln',
  breederLocation: 'Boise, ID',
  breederZip: '83702',
  breederPhone: '555-0100',
});
const profile = makeSpeciesProfile('Rabbit');

const results: string[] = [];
let failures = 0;

const browser = await chromium.launch();
const page = await browser.newPage();

for (const orientation of ['portrait', 'landscape'] as const) {
  for (const generations of [3, 4, 5, 6] as const) {
    const label = `${orientation} ${generations}G`;
    const html = generateBlankPedigreeHtml(
      settings,
      { generations, orientation, includeFarmHeader: true },
      profile
    );
    // Same shape the modal prints: the body content inside #workspace-print-stage, because the
    // page box, not the screen, decides the layout.
    const staged = html.replace(
      /<body([^>]*)>([\s\S]*)<\/body>/i,
      (_match, attrs: string, body: string) =>
        `<body${attrs}><div id="workspace-print-stage">${body}</div></body>`
    );
    await page.setContent(staged, { waitUntil: 'load' });

    const fit = await page.evaluate(() => {
      const sheet = document.querySelector<HTMLElement>('.pedigree-frame');
      if (!sheet) return null;
      const sheetMeta = document.querySelector('meta[name="workspace-print-sheet"]');
      const boxMeta = document.querySelector('meta[name="workspace-print-box"]');
      const sheetWidth = Number(sheetMeta?.getAttribute('content'));
      const box = (boxMeta?.getAttribute('content') ?? '').split('x').map(Number);
      sheet.style.width = sheetWidth + 'px';
      sheet.style.maxWidth = 'none';
      const sheetHeight = Math.ceil(sheet.getBoundingClientRect().height);
      return { sheetWidth, sheetHeight, boxWidth: box[0], boxHeight: box[1] };
    });

    if (!fit) {
      results.push(`FAIL ${label}: no .pedigree-frame in the print layout`);
      failures += 1;
      continue;
    }

    const scale = computePrintFitScale(fit.sheetWidth, fit.sheetHeight, {
      widthPx: fit.boxWidth,
      heightPx: fit.boxHeight,
    });
    await page.evaluate((value) => {
      const sheet = document.querySelector<HTMLElement>('.pedigree-frame');
      if (sheet) sheet.style.zoom = String(value);
    }, scale);

    const layout = await page.evaluate(() => {
      const footerLines = Array.from(document.querySelectorAll('.footer div'));
      let certify = 0;
      for (const line of footerLines) {
        if ((line.textContent ?? '').includes('I hereby certify')) certify += 1;
      }
      return { rows: document.querySelectorAll('table.pedigree tbody tr').length, certify };
    });

    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    const pages = (pdf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;
    const onePage = pages === 1;
    const noRepeat = layout.rows === 1 << generations && layout.certify === 1;

    results.push(
      `${onePage && noRepeat ? 'PASS' : 'FAIL'} ${label}: pages=${pages} ` +
        `rows=${layout.rows}/${1 << generations} certify=${layout.certify} ` +
        `scale=${scale.toFixed(3)} sheet=${fit.sheetWidth}x${fit.sheetHeight}`
    );
    if (!onePage || !noRepeat) failures += 1;
  }
}

await browser.close();

for (const line of results) console.log(`[blank-print-pages] ${line}`);
console.log(
  `[blank-print-pages] ${failures === 0 ? 'PASS' : 'FAIL'} — ${results.length - failures} of ${results.length} templates print on one page with no repeated block.`
);
process.exit(failures === 0 ? 0 : 1);
