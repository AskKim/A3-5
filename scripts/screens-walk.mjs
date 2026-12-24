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
 * The steps, in the order they must run (see docs/agent/rules/BROWSER_EVIDENCE.md):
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
const WIDTH = Number(arg('width', '1280'));
const PROFILE = arg('profile', path.join(os.homedir(), '.local', 'share', 'pedigree-screens', 'default'));
const todayIso = new Date().toISOString().slice(0, 10);

/**
 * The private library folder `scripts/setup-browser-libs.sh` unpacks under `$HOME`. Chromium is a
 * child process, so its loader reads `LD_LIBRARY_PATH` from this environment; without it a rootless
 * host dies on `libglib-2.0.so.0`.
 */
function applyPrivateLibs() {
  if (process.platform !== 'linux' || !process.env.HOME) return null;
  const triplet = process.arch === 'arm64' ? 'aarch64-linux-gnu' : 'x86_64-linux-gnu';
  const dir = path.join(process.env.HOME, '.local', 'pw-libs', 'usr', 'lib', triplet);
  if (!fs.existsSync(dir)) return null;
  const current = process.env.LD_LIBRARY_PATH ?? '';
  if (!current.split(':').includes(dir)) process.env.LD_LIBRARY_PATH = current ? `${dir}:${current}` : dir;
  return dir;
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.txt': 'text/plain', '.ico': 'image/x-icon' };

function fail(message) {
  console.error(`FAIL — ${message}`);
  process.exit(1);
}

/** The entry chunk and its digest, read from the build this run serves. */
function entryDigest(dir) {
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  // The entry script carries the build's base path (`/A3-5/assets/index-x.js`); `/` is a valid base.
  const src = /src="([^"]*assets\/index-[A-Za-z0-9_-]+\.js)"/.exec(html)?.[1];
  if (!src) fail(`${dir}/index.html has no assets/index-*.js; run npm run build first`);
  const entry = src.slice(src.lastIndexOf('assets/'));
  const base = src.slice(0, src.lastIndexOf('/assets/'));
  const body = fs.readFileSync(path.join(dir, entry));
  return { entry, digest: createHash('sha256').update(body).digest('hex').slice(0, 12), base };
}

/** A fresh copy of the build, so a later rebuild cannot change what this run measures. */
function stageBuild() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'screens-'));
  fs.cpSync(DIST, dir, { recursive: true });
  return dir;
}

function serve(dir, base) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(url.pathname);
      const rest = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
      let file = path.join(dir, rest);
      if (!file.startsWith(dir)) return res.writeHead(403).end();
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dir, 'index.html');
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' });
      res.end(fs.readFileSync(file));
    });
    server.listen(PORT, '0.0.0.0', () => resolve(server));
  });
}

/** A screen counts as empty only after the server answers 200. */
async function proveServer(host, base = '') {
  const res = await fetch(`http://127.0.0.1:${PORT}${base}/herd/`, { headers: host ? { host } : {} });
  if (res.status !== 200) fail(`the server answered ${res.status} for /herd/; a screen is not empty until it answers 200`);
}

/** Worker and caches only: IndexedDB is the seeded herd and must survive. */
async function resetWorker(page) {
  // A first load can still be navigating (the worker claims the page and reloads it); try again there.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await page.evaluate(async () => {
        for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
        for (const k of await caches.keys()) await caches.delete(k);
        return { workers: (await navigator.serviceWorker.getRegistrations()).length, caches: (await caches.keys()).length };
      });
    } catch {
      await page.waitForLoadState('domcontentloaded').catch(() => { /* Best-effort walk step: continue the walk. */ });
      await page.waitForTimeout(1500);
    }
  }
  return { workers: -1, caches: -1 };
}

async function dismissOffers(page) {
  const dialogOpen = async () => (await page.locator('[role="dialog"]').count()) > 0;
  if (!(await dialogOpen())) return;
  // The wiped-storage offer confirms in two steps: "Reload Sample Data", then "Confirm ...".
  for (const name of ['Dismiss install offer', 'Reload Sample Data']) {
    const b = page.getByRole('button', { name });
    if (await b.count()) await b.first().click({ timeout: 5000 }).catch(() => { /* Best-effort walk step: continue the walk. */ });
    await page.waitForTimeout(800);
  }
  const confirm = page.getByRole('button', { name: 'Confirm Reload Sample Data' });
  if (await confirm.count()) await confirm.first().click({ timeout: 5000 }).catch(() => { /* Best-effort walk step: continue the walk. */ });
  await page.waitForTimeout(1500);
}

/**
 * Wait until React has mounted. Before it does, `index.html` shows a static shell
 * (`div.pedigree-static-intro` with "Loading… please wait."), which is not a screen and has no control
 * to press: this build loads a worker and a WASM driver first, so the wait is long. If the shell is
 * still there at the end, the app did not boot and the guard's own words are printed instead.
 */
async function waitForApp(page, timeoutMs = 60000) {
  const up = await page
    .waitForFunction(
      () => {
        const intro = document.querySelector('.pedigree-static-intro');
        const visible = intro !== null && getComputedStyle(intro).display !== 'none' && intro.textContent.trim() !== '';
        return !visible && document.querySelector('#page-title') !== null;
      },
      null,
      { timeout: timeoutMs }
    )
    .then(() => true)
    .catch(() => false);
  if (up) return true;
  const guard = await page
    .evaluate(() => (document.querySelector('#pedigree-preflight-guard')?.textContent ?? 'no guard text').replace(/\s+/g, ' ').trim().slice(0, 160))
    .catch(() => 'unreadable');
  record('app-boot', false, `static intro still on screen after ${timeoutMs}ms — the app did not boot; guard: ${guard}`);
  return false;
}

async function seed(page, origin) {
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  if (!(await waitForApp(page))) return false;
  await dismissOffers(page);
  const heading = page.locator('#page-title[data-getting-started-heading], #getting-started-heading');
  if (!(await heading.count())) return true;
  const btn = (n) => page.getByRole('button', { name: new RegExp(`^${n}$`) }).first();
  // Step 1 is the workspace name; step 2 needs at least one species ticked before Continue works.
  await advance(page, 2);
  await page.locator('input[type="checkbox"]').first().check({ timeout: 20000 });
  await advance(page, 3);
  // Step 3: the sample radio stays disabled until its estimate replaces "Calculating sample herd size…".
  const estimated = await page
    .waitForFunction(
      () => {
        const text = document.body.innerText;
        return !/Calculating sample herd size/.test(text) && /sample animals ·/.test(text);
      },
      null,
      { timeout: 60000 }
    )
    .then(() => true)
    .catch(() => false);
  if (!estimated) {
    const row = await page
      .evaluate(() => (document.body.innerText.match(/Calculating sample herd size…[^\n]*/) ?? ['no row text'])[0])
      .catch(() => 'no page');
    record('sample-estimate', false, `still pending after 60s (${row}); seeding empty instead; console: ${consoleLines.slice(-3).join(' | ') || 'quiet'}`);
    await page.locator('input[name="getting-started-mode"][value="empty"]').check({ timeout: 10000 }).catch(() => { /* Best-effort walk step: continue the walk. */ });
  } else {
    await page.locator('input[name="getting-started-mode"][value="sample"]').check({ timeout: 20000 });
    const over = page.getByRole('button', { name: 'Keep only the smallest sample herd' });
    if (await over.count()) await over.first().click({ timeout: 10000 }).catch(() => { /* Best-effort walk step: continue the walk. */ });
  }
  await btn('Finish setup').click({ timeout: 30000 });
  await heading.waitFor({ state: 'detached', timeout: 45000 }).catch(() => { /* Best-effort walk step: continue the walk. */ });
  return true;
}

/** A tab with nothing in storage: the wizard's own door, cold, with no profile to inherit. */
async function withCleanTab(origin, run) {
  // A fresh *persistent* profile, not an incognito context: the app keeps its workspace in OPFS,
  // and an ephemeral context loses that file on reload, which reads exactly like a broken save.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'screens-setup-'));
  const context = await chromium.launchPersistentContext(dir, {
    headless: true,
    viewport: { width: WIDTH, height: WIDTH >= 1000 ? 900 : 844 },
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  });
  const page = context.pages()[0] ?? (await context.newPage());
  page.on('console', (m) => consoleLines.push(`${m.type()}: ${m.text().slice(0, 100)}`));
  try {
    return await run(page);
  } finally {
    await context.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** Steps 1 to 3 with one chosen mode. Returns the mode it pressed, or `absent` if the build lacks it. */
async function finishSetup(page, origin, mode) {
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  if (!(await waitForApp(page))) return null;
  await dismissOffers(page);
  const heading = page.locator('#page-title[data-getting-started-heading], #getting-started-heading');
  if (!(await heading.count())) return 'already';
  const radio = page.locator(`input[name="getting-started-mode"][value="${mode}"]`);
  await advance(page, 2);
  await page.locator('input[type="checkbox"]').first().check({ timeout: 20000 });
  await advance(page, 3);
  // The mode radios only exist on step 3, so the presence test belongs here, not before step 1.
  if (!(await radio.count())) return 'absent';
  if (mode === 'sample') {
    // The radio is disabled until the estimate replaces "Calculating sample herd size…".
    await page
      .waitForFunction(
        () => !/Calculating sample herd size/.test(document.body.innerText) && /sample animals ·/.test(document.body.innerText),
        null,
        { timeout: 60000 }
      )
      .catch(() => { /* Best-effort walk step: continue the walk. */ });
  }
  await radio.check({ timeout: 20000 });
  const over = page.getByRole('button', { name: 'Keep only the smallest sample herd' });
  if ((await over.count()) > 0) await over.first().click({ timeout: 10000 }).catch(() => { /* Best-effort walk step: continue the walk. */ });
  const finishName = mode === 'import' ? 'Finish and open Import' : 'Finish setup';
  const finish = page.getByRole('button', { name: new RegExp(`^${finishName}$`) });
  const finishBtn = finish.first();
  const disabled = await finishBtn.evaluate((b) => b.disabled).catch(() => 'missing');
  const enabledCount = await finish.evaluateAll((bs) => bs.filter((b) => !b.disabled).length).catch(() => -1);
  const stepText = await page.evaluate(() => (document.body.innerText.match(/Step \d of 3[^\n]*/) ?? ['no step text'])[0]);
  const animals = await page.evaluate(() => (document.body.innerText.match(/\d+ of \d+ selected/) ?? ['no species count'])[0]);
  console.log(
    `PRESS ${finishName} — disabled=${disabled}, enabled controls=${enabledCount}, step "${stepText}", ${animals}, console: ${consoleLines.slice(-2).join(' | ') || 'quiet'}`
  );
  let gone = false;
  for (let attempt = 0; attempt < 20 && !gone; attempt += 1) {
    gone = await heading.waitFor({ state: 'detached', timeout: 3000 }).then(() => true).catch(() => false);
    if (gone) break;
    if (attempt === 2) console.log(`STILL ${mode} — the wizard did not close in 9s; waiting up to 60s`);
    await page.waitForTimeout(3000);
  }
  if (!gone) {
    const now = await page.evaluate(() => (document.body.innerText.match(/Step \d of 3[^\n]*/) ?? ['no step text'])[0]).catch(() => 'unreadable');
    console.log(`STUCK ${mode} — after 60s: "${now}", console: ${consoleLines.slice(-3).join(' | ') || 'quiet'}`);
    return mode;
  }
  // The stamp question: the wizard closed in this tab; does it stay closed after a reload?
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(4000);
  const backWizard = (await page.locator('#page-title[data-getting-started-heading]').count()) > 0;
  console.log(
    `STAMP ${mode} — wizard closed in the session, after a reload it is ${backWizard ? 'BACK (the stamp did not reach storage)' : 'gone (the stamp reached storage)'}`
  );
  if (backWizard) record(`stamp-${mode}`, false, 'the finished setup is back at step 1 after a reload');
  return mode;
}

/** The sample herd's best-known animal: one row on a seeded herd, none on an empty one. */
const firestorms = (page) => page.getByRole('button', { name: /Copper Creek Firestorm/ }).count().catch(() => -1);
const addControls = (page) =>
  page.evaluate(() => {
    const nodes = Array.from(document.querySelectorAll('button, a'));
    return nodes.filter((n) => /^add \w+$/i.test((n.textContent ?? '').trim())).length;
  }).catch(() => -1);

async function herdNumbers(page, origin) {
  await page.goto(origin + '/herd/', { waitUntil: 'domcontentloaded' });
  if (!(await waitForApp(page))) return null;
  await dismissOffers(page);
  await page.getByRole('textbox', { name: /Search .* by name/ }).first().waitFor({ state: 'visible', timeout: 25000 }).catch(() => { /* Best-effort walk step: continue the walk. */ });
  const search = page.getByRole('textbox', { name: /Search .* by name/ }).first();
  if (await search.count()) await search.fill('', { timeout: 10000 }).catch(() => { /* Best-effort walk step: continue the walk. */ });
  await page.waitForTimeout(1500);
  const words = await page.evaluate(() => (document.querySelector('main')?.innerText ?? document.body.innerText).replace(/\s+/g, ' ').slice(0, 220)).catch(() => 'unreadable');
  return { firestorms: await firestorms(page), adds: await addControls(page), words, path: new URL(page.url()).pathname };
}

async function checkSetupEmpty(origin) {
  await withCleanTab(origin, async (page) => {
    if ((await finishSetup(page, origin, 'empty')) === null) return;
    const herd = await herdNumbers(page, origin);
    if (!herd) return;
    record('setup-empty', herd.firestorms === 0 && herd.adds > 0, `${herd.firestorms} "Copper Creek Firestorm" rows on the empty herd at ${herd.path}, ${herd.adds} "Add <species>" control(s): ${herd.words}`);
  });
}

async function checkSetupSample(origin) {
  await withCleanTab(origin, async (page) => {
    if ((await finishSetup(page, origin, 'sample')) === null) return;
    const herd = await herdNumbers(page, origin);
    if (!herd) return;
    record('setup-sample', herd.firestorms > 0, `${herd.firestorms} "Copper Creek Firestorm" row(s) on the seeded herd at ${herd.path}: ${herd.words}`);
  });
}

async function checkSetupImport(origin) {
  await withCleanTab(origin, async (page) => {
    const mode = await finishSetup(page, origin, 'import');
    if (mode === null) return;
    if (mode === 'absent') {
      record('setup-import', true, 'no import door in this build — the mode radio is absent, 0 file inputs');
      return;
    }
    await page.waitForTimeout(3000);
    const files = await page.evaluate(() => document.querySelectorAll('input[type="file"]').length).catch(() => -1);
    const path = new URL(page.url()).pathname;
    const onImport = /import/i.test(path) || /import/i.test(await page.evaluate(() => document.body.innerText.slice(0, 400)));
    record('setup-import', onImport || files > 0, `${onImport ? 'Import screen open' : 'no Import screen'} at ${path}, ${files} file input(s)`);
  });
}

/** Wiped storage: the two-step offer, then a herd that loads and no pre-boot shell. */
async function checkWipedRecovery(page, origin) {
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  if (!(await waitForApp(page))) return;
  await page.evaluate(async () => {
    for (const db of await indexedDB.databases()) indexedDB.deleteDatabase(db.name);
    for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
  }).catch(() => { /* Best-effort walk step: continue the walk. */ });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  const before = await firestorms(page);
  const first = page.getByRole('button', { name: 'Reload Sample Data' }).first();
  if (!(await first.count())) {
    record('wiped-recovery', false, `no "Reload Sample Data" offer after a wipe — ${before} animal row(s) on screen`);
    return;
  }
  await first.click({ timeout: 15000 }).catch(() => { /* Best-effort walk step: continue the walk. */ });
  await page.waitForTimeout(1200);
  const confirm = page.getByRole('button', { name: 'Confirm Reload Sample Data' }).first();
  if (!(await confirm.count())) {
    record('wiped-recovery', false, 'the offer never showed its "Confirm Reload Sample Data" step');
    return;
  }
  await confirm.click({ timeout: 15000 }).catch(() => { /* Best-effort walk step: continue the walk. */ });
  const herd = await herdNumbers(page, origin);
  if (!herd) return;
  const shell = await page.evaluate(() => !!document.querySelector('.pedigree-static-intro')).catch(() => true);
  record(
    'wiped-recovery',
    herd.firestorms > 0 && !shell,
    `${herd.firestorms} animal row(s) after the two-step confirm, static shell ${shell ? 'still on screen' : 'gone'}`
  );
}

/** Press Continue until the wizard says it is on step `n`; a press before the step is ready is lost. */
async function advance(page, n) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.getByRole('button', { name: /^Continue$/ }).first().click({ timeout: 10000 }).catch(() => { /* Best-effort walk step: continue the walk. */ });
    const ok = await page
      .waitForFunction((k) => document.body.innerText.includes(`Step ${k} of 3`), n, { timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    if (ok) return true;
  }
  return false;
}

const results = [];
const consoleLines = [];
function record(name, ok, words) {
  results.push({ name, ok, words });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} — ${words}`);
}

/**
 * Open one animal from the herd list. The list remembers the last filter between runs, so the name is
 * typed into the herd search box first; a row that is filtered out is not a missing animal.
 */
async function openAnimal(page, origin, name) {
  await page.goto(origin + '/herd/', { waitUntil: 'domcontentloaded' });
  if (!(await waitForApp(page))) return;
  await dismissOffers(page);
  const search = page.getByRole('textbox', { name: /Search .* by name/ }).first();
  if (await search.count()) await search.fill(name, { timeout: 15000 }).catch(() => { /* Best-effort walk step: continue the walk. */ });
  await page.waitForTimeout(1200);
  const row = page.getByRole('button', { name: new RegExp(name) }).first();
  await row.waitFor({ state: 'visible', timeout: 25000 });
  await row.click({ timeout: 25000 });
  await page.waitForTimeout(2000);
}

/** Herd row → Edit → one field → Save → the change is on the page. */
async function checkHerdEdit(page, origin) {
  await openAnimal(page, origin, 'Copper Creek Firestorm');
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
  await page.goto(origin + '/herd/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  const chip = async () => page.evaluate(() => (document.body.innerText.match(/Kits \((\d+)\)/) ?? [])[1] ?? '0');
  const before = await chip();
  await page.goto(origin + '/breeding/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  await dismissOffers(page);
  await page.getByRole('button', { name: /Log Kindling \/ Counts/ }).first().click({ timeout: 25000 });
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
  await page.goto(origin + '/herd/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  const after = await chip();
  const want = String(Number(before) + 3);
  const ok = ticked && closed && after === want;
  record('kindling-save', ok, `box ${ticked}, dialog ${closed ? 'closed' : 'open'}, Kits ${before}→${after} (want ${want})`);
}

/**
 * A second litter from the same dam: the Kits count rises by three and no tattoo repeats on the page.
 * The herd list pages at eleven rows, so the rows on screen are checked for repeats, not every row.
 */
async function checkSecondLitter(page, origin) {
  const kitCount = async () => {
    await page.goto(origin + '/herd/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    await dismissOffers(page);
    return page.evaluate(() => (document.body.innerText.match(/Kits \((\d+)\)/) ?? [])[1] ?? '0');
  };
  const tattoosOnPage = async () =>
    page.evaluate(() =>
      Array.from(document.querySelectorAll('button, [role="link"]'))
        .map((b) => (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' '))
        .filter((t) => /Kit #\d/.test(t))
        .map((t) => t.split(' ').find((w) => /-K\d+(?:-\d+)?$/.test(w)) ?? '')
        .filter(Boolean)
    );
  const before = await kitCount();
  await page.goto(origin + '/breeding/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  await dismissOffers(page);
  await page.getByRole('button', { name: /Log Kindling \/ Counts/ }).first().click({ timeout: 25000 });
  await page.waitForTimeout(1500);
  const d = page.locator('[role="dialog"]').first();
  await d.locator('input[id$="-out-birth"]').fill(todayIso, { timeout: 15000 });
  await d.locator('input[id$="-out-live"]').fill('3', { timeout: 15000 });
  await d.locator('input[id$="-out-stillborn"]').fill('2', { timeout: 15000 });
  const cb = d.locator('input[type="checkbox"]').first();
  if (!(await cb.isChecked())) await cb.check({ timeout: 8000 });
  await d.getByRole('button', { name: /Save Outcome/ }).click({ timeout: 20000 });
  await page.waitForTimeout(3000);
  const after = await kitCount();
  const seen = await tattoosOnPage();
  const repeats = seen.filter((t, i) => seen.indexOf(t) !== i);
  const ok = Number(after) === Number(before) + 3 && repeats.length === 0 && seen.length > 0;
  record('second-litter', ok, `Kits ${before}→${after} (want +3), ${seen.length} tattoos on the page, repeated ${repeats.length}${seen[0] ? `, e.g. ${seen[0]}` : ''}`);
}

/** A certificate download: the file arrives and is not empty. */
async function checkCertificate(page, origin) {
  await openAnimal(page, origin, 'Copper Creek Firestorm');
  const downloadPromise = page.waitForEvent('download', { timeout: 25000 }).catch(() => null);
  await page.getByRole('button', { name: /\.HTM \/ PDF/ }).first().click({ timeout: 15000 }).catch(() => { /* Best-effort walk step: continue the walk. */ });
  await page.waitForTimeout(2500);
  await page.getByRole('button', { name: /Download \.HTM|Download PDF|\.HTM/ }).last().click({ timeout: 10000 }).catch(() => { /* Best-effort walk step: continue the walk. */ });
  const download = await downloadPromise;
  const file = download ? await download.path() : null;
  const size = file && fs.existsSync(file) ? fs.statSync(file).size : 0;
  record('certificate-download', size > 0, download ? `${download.suggestedFilename()} arrived, ${size} bytes` : 'no download arrived');
}

const main = async () => {
  const dir = stageBuild();
  const { entry, digest, base } = entryDigest(dir);
  const origin = ORIGIN || `http://127.0.0.1:${PORT}${base}`;
  console.log(`build ${entry} sha256 ${digest} from ${dir} at ${WIDTH}px, base ${base || '/'}`);
  const server = await serve(dir, base);
  // Same host, so the preview tunnel and its ticket are not in the path.
  await proveServer('', base);

  fs.mkdirSync(PROFILE, { recursive: true });
  const libs = applyPrivateLibs();
  console.log(`libs ${libs ?? 'system'}`);
  const context = await chromium.launchPersistentContext(PROFILE, {
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  });
  const page = context.pages()[0] ?? (await context.newPage());
  page.on('console', (m) => consoleLines.push(`${m.type()}: ${m.text().slice(0, 100)}`));
  await page.setViewportSize({ width: WIDTH, height: WIDTH >= 1000 ? 900 : 844 });

  let reset = { workers: -1, caches: -1 };
  try {
    if (!(await seed(page, origin))) throw new Error('the app did not boot');
    await dismissOffers(page);
    reset = await resetWorker(page);
    // Unregistering the worker can detach the page handle; a fresh load re-attaches it.
    try {
      await page.reload({ waitUntil: 'domcontentloaded' });
    } catch {
      await page.goto(origin + '/', { waitUntil: 'domcontentloaded' }).catch(() => { /* Best-effort walk step: continue the walk. */ });
    }
    await page.waitForTimeout(3000);
    await dismissOffers(page);
    const scripts = await page.evaluate(() => Array.from(document.scripts).map((s) => s.src).filter((s) => /assets\/index-/.test(s)));
    const same = scripts.some((s) => s.endsWith(entry));
    record('bundle-hash', same, `${scripts.map((s) => s.split('/').pop()).join(', ') || 'no entry seen'} vs ${entry}`);
    if (!same) fail('the tab is running another build; reload once and run again');

    const wanted = (name) => ONLY.includes('all') || ONLY.includes(name);
    if (wanted('herd-edit')) await checkHerdEdit(page, origin);
    if (wanted('kindling')) await checkKindling(page, origin);
    if (wanted('second-litter')) await checkSecondLitter(page, origin);
    if (wanted('certificate')) await checkCertificate(page, origin);
    if (wanted('setup-empty')) await checkSetupEmpty(origin);
    if (wanted('setup-sample')) await checkSetupSample(origin);
    if (wanted('setup-import')) await checkSetupImport(origin);
    if (wanted('wiped-recovery')) await checkWipedRecovery(page, origin);
  } catch (error) {
    await page.waitForLoadState('domcontentloaded').catch(() => { /* Best-effort walk step: continue the walk. */ });
    const where = await page.evaluate(() => `${location.pathname} :: ${(document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 120)}`).catch(() => 'no page');
    record('run', false, `${String(error).split('\n')[0].slice(0, 120)} @ ${where}`);
  } finally {
    console.log(`worker ${reset.workers}, caches ${reset.caches}, profile ${PROFILE}`);
    await context.close().catch(() => { /* Best-effort walk step: continue the walk. */ });
    server.close();
  }
  const bad = results.filter((r) => !r.ok);
  console.log(bad.length === 0 ? 'PASS — every screen check ran' : `FAIL — ${bad.length} of ${results.length} screen check(s) failed`);
  process.exit(bad.length === 0 ? 0 : 1);
};

main();
