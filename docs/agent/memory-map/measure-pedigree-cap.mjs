/**
 * PART 1 — FOR HUMANS: Measures what the pedigree screen draws when 8 generations are asked for, so
 * the seven-generation cut can be shown with numbers at both widths.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Keeper build on http://127.0.0.1:3001. It copies the seeded profile `/tmp/mm-ped-390-before`
 * (the 427-animal herd with `herd-deep8-511.csv` merged once through the hub), opens `Deep Root 8G`,
 * presses 8 Gen then 7 Gen with every Gen 4+ branch expanded, and reads DOM nodes and heap after a
 * forced collection. Run: `node docs/agent/memory-map/measure-pedigree-cap.mjs 390 before`.
 */
import { chromium } from 'playwright';
import { writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const width = Number(process.argv[2] ?? 390);
const label = process.argv[3] ?? 'before';
const seed = '/tmp/mm-ped-390-before';
const profile = `/tmp/mm-ped2-${width}-${label}`;
if (existsSync(profile)) execFileSync('rm', ['-rf', profile]);
execFileSync('cp', ['-a', seed, profile]);

const browser = await chromium.launchPersistentContext(profile, {
  headless: true,
  viewport: { width, height: width < 700 ? 844 : 900 },
  env: { ...process.env, LD_LIBRARY_PATH: '/tmp/root/usr/lib/x86_64-linux-gnu' },
  args: ['--enable-precise-memory-info'],
});
const page = browser.pages()[0] ?? (await browser.newPage());
const cdp = await browser.newCDPSession(page);
await cdp.send('Performance.enable');
await cdp.send('HeapProfiler.enable');
await cdp.send('Memory.enable').catch(() => {});

const rows = [];
async function read(tag) {
  await cdp.send('HeapProfiler.collectGarbage');
  await page.waitForTimeout(800);
  const r = await page.evaluate(() => ({
    used: performance.memory.usedJSHeapSize,
    allNodes: document.querySelectorAll('*').length,
    text: document.body.innerText,
  }));
  const dom = await cdp.send('Memory.getDOMCounters').catch(() => ({ nodes: 0 }));
  const note = r.text.match(/Deeper generations are not drawn[^.]*\./);
  const row = {
    tag,
    width,
    heapMB: +(r.used / 1048576).toFixed(1),
    domNodes: dom.nodes,
    allNodes: r.allNodes,
    cutNote: note ? note[0] : null,
    subjectVisible: /Deep Root 8G/.test(r.text),
  };
  rows.push(row);
  console.log(
    `${width}px ${tag.padEnd(22)} heap ${row.heapMB} MB | DOM ${row.domNodes} | page nodes ${row.allNodes} | subject ${row.subjectVisible} | note ${row.cutNote ? 'YES' : 'no'}`
  );
  return row;
}

await page.goto('http://127.0.0.1:3001/pedigree/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(6000);
const sel = page.locator('select').last();
const v = await sel.locator('option').evaluateAll((o) => o.filter((x) => /Deep Root 8G/.test(x.textContent ?? '')).map((x) => x.value));
await sel.selectOption(v[0]);
await page.waitForTimeout(6000);

await page.getByRole('button', { name: '8 Gen', exact: true }).click();
await page.waitForTimeout(4000);
await page.getByRole('button', { name: /Expand All Gen 4\+/ }).click({ timeout: 20000 }).catch(() => {});
await page.waitForTimeout(14000);
await read('8 Gen, all expanded');

await page.getByRole('button', { name: '7 Gen', exact: true }).click();
await page.waitForTimeout(4000);
await page.getByRole('button', { name: /Expand All Gen 4\+/ }).click({ timeout: 20000 }).catch(() => {});
await page.waitForTimeout(14000);
await read('7 Gen, all expanded');

const out = `/tmp/ped2-${label}-${width}.json`;
writeFileSync(out, JSON.stringify(rows, null, 2));
console.log('wrote', out);
await browser.close();
