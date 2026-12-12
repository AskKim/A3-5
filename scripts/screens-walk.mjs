#!/usr/bin/env node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One command that drives the app in a real browser and prints what it saw:
 * a herd row edited and saved, a litter saved with the Kits chip checked, and a certificate
 * downloaded. It serves its own copy of the build, so a rebuild cannot mix into a run.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `npm run screens:walk -- --origin https://pv-<chat>.freebuff.site [--port 3008] [--checks all]`
 *
 * The steps, in the order they must run (see docs/agent/BROWSER_SCREEN_CHECKS.md):
 * 1. copy `dist/` to a fresh temp folder and serve it with an SPA fallback on `--port`;
 * 2. prove the server answers 200 for the preview hostname before anything is measured;
 * 3. launch Chromium with a persistent profile, so the seeded herd survives between runs;
 * 4. on every check: unregister the workers and clear only their caches, then compare the page's
 *    entry chunk with the build just made;
 * 5. dismiss the install offer and the wiped-recovery modal by their own controls;
 * 6. run named checks and print `PASS`/`FAIL` with the words the screen showed.
 *
 * It is NOT a gate: it needs a browser, so it runs by hand and never fails a merge.
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};

const DIST = path.resolve(arg('dist', 'dist'));
const PORT = Number(arg('port', '3008'));
const ORIGIN = arg('origin', '');
const ONLY = arg('checks', 'all').split(',');
const PROFILE = arg('profile', path.join(os.homedir(), '.local', 'share', 'pedigree-screens', 'default'));
const todayIso = new Date().toISOString().slice(0, 10);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.txt': 'text/plain', '.ico': 'image/x-icon' };

function fail(message) {
  console.error(`FAIL — ${message}`);
  process.exit(1);
}

/** The entry chunk and its digest, read from the build this run serves. */
function entryDigest(dir) {
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const entry = /assets\/index-[A-Za-z0-9_-]+\.js/.exec(html)?.[0];
  if (!entry) fail(`${dir}/index.html has no assets/index-*.js; run npm run build first`);
  const body = fs.readFileSync(path.join(dir, entry));
  return { entry, digest: createHash('sha256').update(body).digest('hex').slice(0, 12) };
}

/** A fresh copy of the build, so a later rebuild cannot change what this run measures. */
function stageBuild() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'screens-'));
  fs.cpSync(DIST, dir, { recursive: true });
  return dir;
}

function serve(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      let file = path.join(dir, decodeURIComponent(url.pathname));
      if (!file.startsWith(dir)) return res.writeHead(403).end();
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dir, 'index.html');
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' });
      res.end(fs.readFileSync(file));
    });
    server.listen(PORT, '0.0.0.0', () => resolve(server));
  });
}

/** A screen counts as empty only after the server answers 200. */
async function proveServer(host) {
  const res = await fetch(`http://127.0.0.1:${PORT}/herd/`, { headers: host ? { host } : {} });
  if (res.status !== 200) fail(`the server answered ${res.status} for /herd/; a screen is not empty until it answers 200`);
}

/** Worker and caches only: IndexedDB is the seeded herd and must survive. */
async function resetWorker(page) {
  return page.evaluate(async () => {
    for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    for (const k of await caches.keys()) await caches.delete(k);
    return { workers: (await navigator.serviceWorker.getRegistrations()).length, caches: (await caches.keys()).length };
  });
}

async function dismissOffers(page) {
  for (const name of ['Dismiss install offer', 'Confirm Reload Sample Data']) {
    const b = page.getByRole('button', { name });
    if (await b.count()) await b.first().click({ timeout: 5000 }).catch(() => {});
  }
}

async function seed(page, origin) {
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  await dismissOffers(page);
  const heading = page.locator('#page-title[data-getting-started-heading], #getting-started-heading');
  if (!(await heading.count())) return;
  const btn = (n) => page.getByRole('button', { name: new RegExp(`^${n}$`) }).first();
  await btn('Continue').click({ timeout: 15000 });
  await page.waitForTimeout(700);
  await btn('Continue').click({ timeout: 15000 });
  await page.waitForTimeout(700);
  await page.locator('input[name="getting-started-mode"][value="sample"]').check({ timeout: 15000 });
  await btn('Finish setup').click({ timeout: 15000 });
  await heading.waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
}

const results = [];
function record(name, ok, words) {
  results.push({ name, ok, words });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} — ${words}`);
}

/** Herd row → Edit → one field → Save → the change is on the page. */
async function checkHerdEdit(page, origin) {
  await page.goto(origin + '/herd/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  const row = page.getByRole('button', { name: /Copper Creek Firestorm/ }).first();
  await row.click({ timeout: 20000 });
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click({ timeout: 15000 });
  await page.waitForTimeout(1200);
  const cage = page.locator('[role="dialog"] input[id$="-cage"]').first();
  const value = `Hutch S-${Date.now() % 1000}`;
  await cage.fill(value, { timeout: 15000 });
  await page.getByRole('button', { name: 'Save Rabbit' }).click({ timeout: 15000 });
  await page.waitForTimeout(2500);
  const seen = (await page.evaluate(() => document.body.innerText)).includes(value);
  record('herd-edit', seen, seen ? `animal page reads ${value}` : `animal page never showed ${value}`);
}

/** Kindling: 3 live, 2 stillborn, box ticked, date set, then the Kits chip reads 3. */
async function checkKindling(page, origin) {
  await page.goto(origin + '/breeding/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  const before = await page.evaluate(() => (document.body.innerText.match(/Kits \((\d+)\)/) ?? [])[1] ?? '0');
  await page.getByRole('button', { name: /Log Kindling \/ Counts/ }).first().click({ timeout: 20000 });
  await page.waitForTimeout(1500);
  const d = page.locator('[role="dialog"]').first();
  await d.locator('input[id$="-out-birth"]').fill(todayIso, { timeout: 15000 });
  await d.locator('input[id$="-out-live"]').fill('3', { timeout: 15000 });
  await d.locator('input[id$="-out-stillborn"]').fill('2', { timeout: 15000 });
  const cb = d.locator('input[type="checkbox"]').first();
  if (!(await cb.isChecked())) await cb.check({ timeout: 8000 });
  const ticked = await cb.isChecked();
  await d.getByRole('button', { name: /Save Outcome/ }).click({ timeout: 20000 });
  await page.waitForTimeout(3000);
  const closed = (await page.locator('[role="dialog"]').count()) === 0;
  const after = await page.evaluate(() => (document.body.innerText.match(/Kits \((\d+)\)/) ?? [])[1] ?? '0');
  const want = String(Number(before) + 3);
  const ok = ticked && closed && after === want;
  record('kindling-save', ok, `box ${ticked}, dialog ${closed ? 'closed' : 'open'}, Kits ${before}→${after} (want ${want})`);
}

/** A certificate download: the file arrives and is not empty. */
async function checkCertificate(page, origin) {
  await page.goto(origin + '/herd/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  await page.getByRole('button', { name: /Copper Creek Firestorm/ }).first().click({ timeout: 20000 });
  await page.waitForTimeout(1500);
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }).catch(() => null),
    page.getByRole('button', { name: /Birth Cert|\.HTM \/ PDF/ }).first().click({ timeout: 15000 }).catch(() => {}),
  ]);
  const file = download ? await download.path() : null;
  const size = file && fs.existsSync(file) ? fs.statSync(file).size : 0;
  record('certificate-download', size > 0, download ? `${download.suggestedFilename()} arrived, ${size} bytes` : 'no download arrived');
}

const main = async () => {
  if (!ORIGIN) fail('pass --origin https://pv-<chat>.freebuff.site; the tunnel sends that host');
  const dir = stageBuild();
  const { entry, digest } = entryDigest(dir);
  console.log(`build ${entry} sha256 ${digest} from ${dir}`);
  const server = await serve(dir);
  await proveServer(new URL(ORIGIN).host);

  fs.mkdirSync(PROFILE, { recursive: true });
  const context = await chromium.launchPersistentContext(PROFILE, {
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  });
  const page = context.pages()[0] ?? (await context.newPage());
  await page.setViewportSize({ width: 1280, height: 900 });

  let reset = { workers: -1, caches: -1 };
  try {
    await seed(page, ORIGIN);
    await dismissOffers(page);
    reset = await resetWorker(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);
    await dismissOffers(page);
    const scripts = await page.evaluate(() => Array.from(document.scripts).map((s) => s.src).filter((s) => /assets\/index-/.test(s)));
    const same = scripts.some((s) => s.endsWith(entry));
    record('bundle-hash', same, `${scripts.map((s) => s.split('/').pop()).join(', ') || 'no entry seen'} vs ${entry}`);
    if (!same) fail('the tab is running another build; reload once and run again');

    const wanted = (name) => ONLY.includes('all') || ONLY.includes(name);
    if (wanted('herd-edit')) await checkHerdEdit(page, ORIGIN);
    if (wanted('kindling')) await checkKindling(page, ORIGIN);
    if (wanted('certificate')) await checkCertificate(page, ORIGIN);
  } catch (error) {
    record('run', false, String(error).split('\n')[0].slice(0, 200));
  } finally {
    console.log(`worker ${reset.workers}, caches ${reset.caches}, profile ${PROFILE}`);
    await context.close().catch(() => {});
    server.close();
  }
  const bad = results.filter((r) => !r.ok);
  console.log(bad.length === 0 ? 'PASS — every screen check ran' : `FAIL — ${bad.length} of ${results.length} screen check(s) failed`);
  process.exit(bad.length === 0 ? 0 : 1);
};

main();
