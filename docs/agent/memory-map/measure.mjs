/**
 * PART 1 — FOR HUMANS: Reads the app's heap at eight steps of real use, at one screen width, and
 * writes the numbers the memory map page shows.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Keeper build served at http://127.0.0.1:3001 (base `/`); one copied browser profile per width so
 * every run starts from the same 427-animal workspace. Forced collection before each reading.
 */
// Run from a clean state: rm -rf /tmp/mm-seed /tmp/mm-run-390 && node docs/agent/memory-map/measure.mjs 390
// The seed holds 427 animals (300 active + 127 deep-tree ancestors). `seed.mjs` builds it with no
// click: `seed-backup.ts` writes the herd as one backup JSON, and `seed.mjs` writes that JSON into
// the app's own IndexedDB fallback record on the app origin, so the keeper build's boot recovery
// builds its SQLite image itself. Each run copies that profile so every step starts the same way.
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync, existsSync, rmSync, cpSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, SEED, SCRATCH, browserEnv, buildSeed, startServer } from './seed.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const width = Number(process.argv[2] ?? 390);
const height = width < 700 ? 844 : 900;
const PROFILE = join(SCRATCH, `mm-run-${width}`);

// The seed is built here when it is missing, so a clean checkout runs the map without a hand-made
// profile: the data set is generated from the committed CSVs and nothing in /tmp has to survive.
const server = await startServer();
if (!existsSync(SEED)) await buildSeed();
if (existsSync(PROFILE)) rmSync(PROFILE, { recursive: true, force: true });
cpSync(SEED, PROFILE, { recursive: true });

const browser = await chromium.launchPersistentContext(PROFILE, {
  headless: true,
  viewport: { width, height },
  acceptDownloads: true,
  args: ['--enable-precise-memory-info'],
  env: browserEnv(),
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

// Every reading is a fresh page load, and the app's boot guard counts a load that moves on without
// its "boot is stable" mark as an interrupted startup; three of those inside 60 seconds trip the
// crash-loop card and hide the screen behind it. A keeper sees the same card and presses its one
// button, so the harness does the same: mark the boot stable when the page offers it, and if the
// card is already up, press "Reload Clean App" and wait for the app.
const settleBoot = async () => {
  await page.evaluate(() => {
    try {
      window.__PEDIGREE_MARK_BOOT_STABLE__?.();
    } catch {
      // A page without the guard has nothing to mark.
    }
  });
  const reload = page.getByRole('button', { name: /Reload Clean App/i });
  if (await reload.count()) {
    await reload.first().click({ timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(7000);
    await page.evaluate(() => {
      try {
        window.__PEDIGREE_MARK_BOOT_STABLE__?.();
      } catch {
        // Nothing to mark after a reload that did not finish.
      }
    });
  }
};

const go = async (path, ms = 6000) => {
  await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(ms);
  await settleBoot();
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

// Import: 100 more animals through the hub. The hub is a long page and this step runs after five
// screens have loaded, so the control is waited for with a generous timeout and one retry: a slow
// paint under a busy machine must not fail a measurement that is about memory, not speed.
const pickCsvFile = async (pattern, file) => {
  // With a herd already in the workspace the hub draws the native restore section first and the
  // staged-import control is further down the same page, sometimes as plain text inside a label, so
  // the button role is tried first and the visible text second.
  const byRole = page.getByRole('button', { name: pattern }).first();
  const byText = page.getByText(pattern).first();
  let control = byRole;
  if ((await byRole.count()) === 0 && (await byText.count()) > 0) control = byText;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await control.waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser', { timeout: 60000 }).catch(() => null),
      control.click({ timeout: 30000 }).catch(() => {}),
    ]);
    if (chooser) {
      await chooser.setFiles(file);
      return;
    }
    await page.waitForTimeout(2000);
  }
  throw new Error(`the Import / Export hub showed no ${pattern} control`);
};
await go('import-export/', 6000);
// The staged-import file input is the spreadsheet reader's: it is the only one whose accept list
// names `.csv`. Setting the file on that input skips a click that a long hub page under load
// sometimes swallows.
try {
  await page.getByText(/Import \/ Export Hub/i).first().waitFor({ timeout: 60000 });
  await page
    .locator('input[type=file][accept*=".csv"]')
    .last()
    .setInputFiles(join(here, 'import-100.csv'), { timeout: 60000 });
} catch (error) {
  const seen = await page.evaluate(() => ({
    path: location.pathname,
    inputs: [...document.querySelectorAll('input[type=file]')].map((i) => i.accept),
    text: document.body.innerText.slice(0, 600),
  }));
  console.log('step 6 could not stage the CSV:', JSON.stringify(seen, null, 1));
  throw error;
}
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
await pickCsvFile(/Restore \/ Replace/i, backup);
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
server.stop();
