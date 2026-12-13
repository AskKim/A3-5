/**
 * PART 1 — FOR HUMANS: Reads the app's heap at eight steps of real use, at one screen width, and
 * writes the numbers the memory map page shows.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Keeper build served at http://127.0.0.1:3001 (base `/`); one copied browser profile per width so
 * every run starts from the same 427-animal workspace. Forced collection before each reading.
 */
// Run: node docs/agent/memory-map/measure.mjs 390
// The seeded profile `/tmp/mm-profile` holds 427 animals (300 active + 127 deep-tree ancestors);
// each run copies it so the steps start from the same workspace.
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const width = Number(process.argv[2] ?? 390);
const height = width < 700 ? 844 : 900;
const BASE = 'http://127.0.0.1:3001/';
const PROFILE = `/tmp/mm-run-${width}`;
const SEED = '/tmp/mm-profile';

if (existsSync(PROFILE)) execFileSync('rm', ['-rf', PROFILE]);
execFileSync('cp', ['-a', SEED, PROFILE]);

const browser = await chromium.launchPersistentContext(PROFILE, {
  headless: true,
  viewport: { width, height },
  acceptDownloads: true,
  env: { ...process.env, LD_LIBRARY_PATH: '/tmp/root/usr/lib/x86_64-linux-gnu' },
  args: ['--enable-precise-memory-info'],
});
const page = browser.pages()[0] ?? (await browser.newPage());
const cdp = await browser.newCDPSession(page);
await cdp.send('Performance.enable');
await cdp.send('HeapProfiler.enable');
await cdp.send('Memory.enable').catch(() => {});

const results = [];
async function readHeap(label, marker) {
  await cdp.send('HeapProfiler.collectGarbage');
  await page.waitForTimeout(800);
  const perf = await page.evaluate(() => ({
    used: performance.memory.usedJSHeapSize,
    total: performance.memory.totalJSHeapSize,
  }));
  const metrics = await cdp.send('Performance.getMetrics');
  const js = metrics.metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? 0;
  const dom = await cdp.send('Memory.getDOMCounters').catch(() => ({ nodes: null }));
  const seen = await page.evaluate(() => ({
    path: location.pathname,
    text: document.body.innerText,
    imgs: document.querySelectorAll('img').length,
  }));
  const row = {
    step: label,
    width,
    path: seen.path,
    heapMB: +(perf.used / 1048576).toFixed(1),
    cdpHeapMB: +(js / 1048576).toFixed(1),
    nodes: dom.nodes,
    imgs: seen.imgs,
    verified: marker ? marker.test(seen.text) : null,
  };
  results.push(row);
  console.log(
    `${width}px | ${label.padEnd(32)} | ${String(row.heapMB).padStart(5)} MB (CDP ${row.cdpHeapMB}) nodes ${row.nodes} imgs ${row.imgs} ${marker ? (row.verified ? 'seen' : 'MISSING') : ''}`
  );
  if (marker && !row.verified) console.log('  text:', seen.text.slice(0, 300).replace(/\n/g, ' | '));
  return row;
}

const go = async (path, ms = 6000) => {
  await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(ms);
};

await go('', 9000);
await readHeap('1. first paint, home', /Herd Doe|Your Livestock/);

await go('herd/', 7000);
await readHeap('2. herd list, 427 animals', /Active \(300\)/);

await page.getByText('Herd Doe 001', { exact: false }).first().click();
await page.waitForTimeout(5000);
await readHeap('3. animal profile open', /Registration \/ GC/);

// Photos: add one and let the profile show it.
const addPhotos = page.getByRole('button', { name: /\+ Add Photos/i }).first();
await addPhotos.click({ timeout: 20000 }).catch(() => {});
await page.waitForTimeout(1500);
const photoInput = page.locator('input[type=file]').first();
if (await photoInput.count()) await photoInput.setInputFiles(join(here, 'photo.jpg')).catch(() => {});
await page.waitForTimeout(7000);
await readHeap('4. photo added and shown', /1 photo|Photos \(1\)|Remove/i);

await go('pedigree/', 5000);
const subject = page.locator('select').last();
await subject.selectOption({ label: /Deep Root 001/ }).catch(async () => {
  const values = await subject.locator('option').evaluateAll((opts) =>
    opts.filter((o) => /Deep Root 001/.test(o.textContent ?? '')).map((o) => o.value)
  );
  if (values[0]) await subject.selectOption(values[0]);
});
await page.waitForTimeout(7000);
await readHeap('5. pedigree, 6 generations deep', /Deep Root 001/);

// Import: 100 more animals through the hub.
await go('import-export/', 6000);
const [fc] = await Promise.all([
  page.waitForEvent('filechooser', { timeout: 30000 }),
  page.getByRole('button', { name: /Select CSV/i }).click(),
]);
await fc.setFiles(join(here, 'import-100.csv'));
await page.waitForTimeout(9000);
await page.getByRole('button', { name: /Merge 100 Animals/i }).click({ timeout: 30000 });
await page.waitForTimeout(12000);
await readHeap('6. import of 100 run', /527 animals|Import/);

// Restore: export the full .JSON, then replace from it.
const [download] = await Promise.all([
  page.waitForEvent('download', { timeout: 90000 }),
  page.getByRole('button', { name: /Timestamped Full Backup/i }).click(),
]);
const backup = '/tmp/memory-map-backup.json';
await download.saveAs(backup);
console.log('exported', download.suggestedFilename());
await page.waitForTimeout(2500);
const [fc2] = await Promise.all([
  page.waitForEvent('filechooser', { timeout: 30000 }),
  page.getByRole('button', { name: /Restore \/ Replace/i }).click(),
]);
await fc2.setFiles(backup);
await page.waitForTimeout(9000);
await page.getByRole('button', { name: /Restore|Replace|Confirm|Apply/i }).last().click({ timeout: 20000 }).catch(() => {});
await page.waitForTimeout(18000);
await readHeap('7. restore from the JSON backup', /animals|Herd/);

await go('import-export/', 6000);
await readHeap('8. hub, after everything', /Import \/ Export Hub/);

const out = join(here, `measure-${width}.json`);
writeFileSync(out, JSON.stringify({ width, height, base: BASE, build: 'npm run build, base /', results }, null, 2));
console.log('wrote', out);
await browser.close();
