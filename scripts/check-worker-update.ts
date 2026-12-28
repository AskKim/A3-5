/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests what a keeper's copy does when a new build ships. It builds two
 * versions of the same tree, the second with one visible word changed, serves the first, loads it so
 * the worker installs, then serves the second at the same address and reloads. The table says
 * whether the new version arrived, whether the old one stayed in the cache, which version opens the
 * deep links with the network cut, and what a first visit does when the worker cannot install.
 * Run `npm run check:worker-update`.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Worker-update report (`scripts/check-worker-update.ts`). Read-only; exits 1 when an answer fails.
 *
 * What the build actually changes in the cache: `src/sw.ts` is `injectManifest`, so `dist/sw.js`
 * carries `self.__WB_MANIFEST` with one `{ url, revision }` per precached file. A new build writes a
 * new `sw.js`, so the browser installs it; this worker calls `skipWaiting()` on install and
 * `clients.claim()` on activate, and `cleanupOutdatedCaches()` drops the previous revision, so the
 * expected path is: reload once, the new shell is served, and the precache holds one revision.
 *
 * Version B is a copy of `HEAD` (`git archive`) with `ROUTE_TITLES.home` gaining ` (second build)`,
 * built with the repo's own `npm run build` and its `node_modules`. Both builds are served from the
 * harness's `serveDist` on one fixed port, because a worker update needs one origin.
 *
 * **Not in the gates.** It costs two production builds and a browser run, and every landing would
 * pay it. It is the check a person or a chat runs when the worker, the precache, the update path or
 * `vite.config.ts` changes.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Browser, BrowserContext, Page } from 'playwright';
import { visibleDeepLinkRoutes } from './hidden-omission-plan';
import { HIDDEN_MODULE_IDS } from '../src/app/moduleHiderIds';
import {
  applyPrivateBrowserLibs,
  applyUserFontConfig,
  BROWSER_INSTALL_HINT,
  firstReadableLine,
  launchBrowser,
  serveDist,
} from './browser-harness';
import {
  isSecondBuild,
  markSecondBuild,
  missingUpdateSetItems,
  precacheCacheNames,
  renderTable,
  landingShellRevisions,
  revisionsOf,
  summary,
  updateRows,
} from './lib/worker-update';

const TAG = '[check:worker-update]';
const REPO = process.cwd();
const ROUTES_SOURCE = 'src/components/GettingStartedScreen.tsx';
const PORT = 47831;

function log(message: string): void {
  console.log(`${TAG} ${message}`);
}

function fail(code: number, message: string): never {
  console.error(`${TAG} FAIL — ${message}`);
  process.exit(code);
}

function run(command: string, args: string[], cwd: string): void {
  try {
    execFileSync(command, args, { cwd, stdio: 'ignore' });
  } catch (error) {
    // The build's own output is silent above; the exit code is the fact a reader acts on.
    fail(1, `${command} ${args.join(' ')} failed in ${cwd}: ${firstReadableLine(error)}`);
  }
}

/** The app shell entry chunk the second build names in its own `build.json`. */
function shellEntryFrom(distDir: string): string {
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(path.join(distDir, 'build.json'), 'utf8'));
    if (parsed && typeof parsed === 'object' && 'entry' in parsed) {
      const entry = (parsed as { entry?: unknown }).entry;
      if (typeof entry === 'string') return entry;
    }
  } catch {
    // A missing or unreadable build.json is a missing shell entry, reported by the update-set row.
  }
  return '';
}

/** A copy of the current tree with one visible word changed: the second build. */
function buildSecondVersion(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'worker-update-'));
  const tree = path.join(root, 'tree');
  fs.mkdirSync(tree);
  const archive = execFileSync('git', ['archive', 'HEAD'], { cwd: REPO, maxBuffer: 512 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', tree], { input: archive });
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(tree, 'node_modules'), 'dir');
  const target = path.join(tree, ROUTES_SOURCE);
  const patched = markSecondBuild(fs.readFileSync(target, 'utf8'));
  if (!isSecondBuild(patched, 'second build')) {
    fail(1, `could not write the build marker into ${ROUTES_SOURCE}; its heading changed`);
  }
  fs.writeFileSync(target, patched);
  log(`building the second version in ${tree}`);
  run('npm', ['run', 'build'], tree);
  return tree;
}

/** Every cache the page can see, with the URL of each entry. */
async function cacheEntries(page: Page): Promise<Record<string, string[]>> {
  return page.evaluate(async () => {
    const out: Record<string, string[]> = {};
    for (const key of await caches.keys()) {
      const cache = await caches.open(key);
      out[key] = (await cache.keys()).map((request) => request.url);
    }
    return out;
  });
}

/** The heading and title after a load has settled; the marker lives in both. */
async function pageIdentity(page: Page): Promise<{ title: string; heading: string }> {
  const heading = await page
    .locator('h1')
    .first()
    .textContent({ timeout: 15_000 })
    .catch(() => '');
  return { title: await page.title(), heading: (heading ?? '').trim() };
}

async function waitForController(page: Page): Promise<void> {
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), undefined, {
    timeout: 60_000,
  });
}

async function main(): Promise<void> {
  applyUserFontConfig();
  applyPrivateBrowserLibs();
  let browser: Browser;
  try {
    browser = await launchBrowser();
  } catch (error) {
    // Silent on purpose: the launch error becomes the install message and an exit, so its stack
    // adds nothing a reader can act on.
    fail(1, `Chromium did not start: ${firstReadableLine(error)}. ${BROWSER_INSTALL_HINT}`);
  }

  const secondTree = buildSecondVersion();
  log('building the current tree');
  run('npm', ['run', 'build'], REPO);

  let served = await serveDist(path.join(REPO, 'dist'), { port: PORT });
  const origin = served.origin;
  const context = await browser.newContext({ serviceWorkers: 'allow' });
  const page = await context.newPage();
  const rows: Parameters<typeof updateRows>[0] = {
    headingsAfterUpdate: [],
    precacheRevisionsOfShell: 0,
    missingUpdateEntries: [],
    offlineRoutesOpen: 0,
    offlineRoutesTried: 0,
    offlineOnSecondBuild: false,
    firstVisitRendered: false,
    firstVisitConsoleErrors: [],
  };

  await page.goto(`${origin}/`, { waitUntil: 'load', timeout: 60_000 });
  await page.reload({ waitUntil: 'load', timeout: 60_000 }).catch(() => undefined);
  await waitForController(page);
  const firstBuild = await pageIdentity(page);
  log(`version one loaded: "${firstBuild.heading}" (${firstBuild.title})`);

  // Same origin, new build: the only way a worker update can be tested at all.
  await served.close();
  served = await serveDist(path.join(secondTree, 'dist'), { port: PORT });

  for (const attempt of [1, 2, 3] as const) {
    await page.reload({ waitUntil: 'load', timeout: 60_000 });
    // Give the new worker time to install, skip waiting, claim and clean the old revision.
    await page.waitForTimeout(4_000);
    const seen = await pageIdentity(page);
    rows.headingsAfterUpdate.push(seen.heading);
    log(`reload ${attempt}: "${seen.heading}" (${seen.title})`);
  }

  const cachesAfter = await cacheEntries(page);
  const precache = precacheCacheNames(Object.keys(cachesAfter));
  const entries = precache.flatMap((name) => cachesAfter[name]);
  rows.precacheRevisionsOfShell = landingShellRevisions(entries);
  log(
    `precache caches: ${precache.join(', ') || '(none)'}; ${entries.length} entries; ` +
      `${rows.precacheRevisionsOfShell} revision(s) of index.html`
  );
  for (const entry of entries.filter((url) => url.split('?')[0].endsWith('index.html'))) {
    log(`  shell entry: ${entry}`);
  }

  const routes = visibleDeepLinkRoutes(HIDDEN_MODULE_IDS);
  await context.setOffline(true);
  // The landing page's heading says which build's shell the worker is serving now, so the route
  // results below are tied to a build instead of guessed from a screen that has no marker.
  const landingResponse = await page
    .goto(`${origin}/`, { waitUntil: 'load', timeout: 30_000 })
    .catch(() => null);
  const offlineLanding = await pageIdentity(page);
  rows.offlineOnSecondBuild = landingResponse !== null && isSecondBuild(offlineLanding.heading);
  const controllerScriptUrl = await page.evaluate(
    () => navigator.serviceWorker?.controller?.scriptURL ?? ''
  );
  rows.missingUpdateEntries = missingUpdateSetItems({
    origin,
    basePath: '/',
    shellEntry: shellEntryFrom(path.join(secondTree, 'dist')),
    precacheEntryUrls: entries,
    cacheNames: Object.keys(cachesAfter),
    controllerScriptUrl,
    landingRouteOpened: rows.offlineOnSecondBuild,
    workerFilePresent: fs.existsSync(path.join(secondTree, 'dist', 'sw.js')),
  });
  if (rows.missingUpdateEntries.length > 0) {
    log(`update set missing: ${rows.missingUpdateEntries.join(', ')}`);
  }
  for (const route of routes) {
    rows.offlineRoutesTried += 1;
    const response = await page
      .goto(`${origin}/${route}/`, { waitUntil: 'domcontentloaded', timeout: 30_000 })
      .catch(() => null);
    const seen = response ? await pageIdentity(page) : { title: '', heading: '' };
    if (seen.heading && !/not here/i.test(seen.heading)) rows.offlineRoutesOpen += 1;
  }
  log(
    `offline: ${rows.offlineRoutesOpen} of ${rows.offlineRoutesTried} routes opened, on the ${
      rows.offlineOnSecondBuild ? 'second' : 'first'
    } build`
  );

  // A first-ever visit whose worker cannot install: the page must still render, and the console
  // error is the only trace the reader has.
  const fresh = await browser.newContext({ serviceWorkers: 'allow' });
  const freshPage = await fresh.newPage();
  const errors: string[] = [];
  freshPage.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text().slice(0, 200));
  });
  await fresh.route('**/sw.js', (route) => route.abort());
  await freshPage.goto(`${origin}/`, { waitUntil: 'load', timeout: 60_000 }).catch(() => undefined);
  await freshPage.waitForTimeout(3_000);
  const freshIdentity = await pageIdentity(freshPage).catch(() => ({ heading: '', title: '' }));
  rows.firstVisitRendered = freshIdentity.heading !== '' && !/not here/i.test(freshIdentity.heading);
  rows.firstVisitConsoleErrors = errors;
  log(
    `first visit with a blocked worker: ${
      rows.firstVisitRendered ? 'page rendered' : 'page did not render'
    }; console: ${errors.length === 0 ? 'no error' : errors[0]}`
  );

  const table = updateRows(rows);
  console.log(renderTable(table));
  const result = summary(table);
  await fresh.close();
  await context.close();
  await browser.close();
  await served.close();
  fs.rmSync(path.dirname(secondTree), { recursive: true, force: true });
  if (result.ok) log(result.line);
  else {
    console.error(`${TAG} ${result.line}`);
    process.exit(1);
  }
}

main().catch((error) => {
  fail(1, `the check itself threw: ${firstReadableLine(error)}`);
});
