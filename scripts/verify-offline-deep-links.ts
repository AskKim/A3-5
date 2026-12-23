/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `npm run check:offline-deep-links` answers "does a deep link still open with
 * the network off" from a real build, in a real browser, for every address the app lets an outside
 * link open. It loads the site once so the service worker installs, cuts the network, then opens
 * each route by its published path and checks the page rendered, the title and the page-title
 * heading are the expected ones, and nothing was fetched from the network.
 *
 * It is not a gate: a browser on every landing is a cost this does not ask for. A person or a chat
 * runs it when the service worker, the precache, the routes or the base path change.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reads: `dist/` (so run `npm run build` first), `DEEP_LINKABLE_ROUTE_NAMES`,
 * `visibleDeepLinkRoutes(HIDDEN_MODULE_IDS)`, `routeSlugFor` and `ROUTE_TITLES`. Serves `dist/` at the
 * build's own base with `serveDist` and drives it with `launchBrowser`, both from the one harness
 * `verify:reflow-browser` uses. The pure half — the list, the URL, the verdict and the table — is
 * `scripts/lib/offline-deep-links.ts`, tested by `src/app/__tests__/offlineDeepLinks.test.ts`.
 *
 * Flags: `--base=/<repo>/` overrides the base the build's own canonical link reports.
 * Exit: 0 every route passed · 1 a route failed or a browser is missing · 2 usage or no build.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Browser } from 'playwright';
import { HIDDEN_MODULE_IDS } from '../src/app/moduleHiderIds';
import { DEEP_LINKABLE_ROUTE_NAMES } from '../src/domain/deepLinkRoutes';
import { visibleDeepLinkRoutes } from './hidden-omission-plan';
import {
  assetBaseFromIndex,
  deepLinkPath,
  missingBrowserMessage,
  parseRouteTitles,
  renderOfflineTable,
  rowPasses,
  type OfflineRow,
} from './lib/offline-deep-links';
import { applyPrivateBrowserLibs, applyUserFontConfig, finishGettingStarted, firstReadableLine, launchBrowser, serveDist } from './browser-harness';
import { resolveBuiltBase } from './siteIdentity';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const ROUTE_SOURCE = path.join(ROOT, 'src/hooks/workspaceStore/workspaceRoutes.ts');
const PAGE_TITLE_WAIT_MS = 10_000;

function fail(code: number, message: string): never {
  process.stderr.write(`[check:offline-deep-links] FAIL — ${message}\n`);
  process.exit(code);
}

function baseArgument(): string | undefined {
  const flag = process.argv.find((argument) => argument.startsWith('--base='));
  return flag?.slice('--base='.length);
}

async function main(): Promise<void> {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    fail(2, 'no dist/index.html — run `npm run build` first; this command reads the production build');
  }
  const titles = parseRouteTitles(fs.readFileSync(ROUTE_SOURCE, 'utf8'));
  const names = visibleDeepLinkRoutes(HIDDEN_MODULE_IDS).filter((name) => titles.has(name));
  if (names.length === 0) fail(2, 'no deep-linkable route is both visible in this build and titled');
  const missingTitle = DEEP_LINKABLE_ROUTE_NAMES.filter((name) => !titles.has(name));
  if (missingTitle.length > 0) fail(2, `ROUTE_TITLES holds no title for: ${missingTitle.join(', ')}`);

  const assetBase = assetBaseFromIndex(fs.readFileSync(path.join(DIST, 'index.html'), 'utf8'));
  const base = (baseArgument() ?? assetBase ?? resolveBuiltBase(DIST) ?? '/').replace(/\/$/, '');
  const served = await serveDist(DIST, { base });
  const prefix = base === '' ? '' : base;

  applyUserFontConfig();
  const libsWarning = applyPrivateBrowserLibs();
  let browser: Browser;
  try {
    browser = await launchBrowser();
  } catch (error) {
    // Silent on purpose: the launch error is turned into the install message and an exit, so the
    // stack it came from adds nothing a reader can act on.
    await served.close();
    fail(1, missingBrowserMessage(firstReadableLine(error)));
  }

  const rows: OfflineRow[] = [];
  try {
    const context = await browser.newContext({ serviceWorkers: 'allow' });
    const page = await context.newPage();
    // One online load: the service worker installs and precaches, which is the state this checks.
    await page.goto(`${served.origin}${prefix}/`, { waitUntil: 'load', timeout: 60_000 });
    // The first visit registers the worker; it only controls the page after one reload, and that
    // reload is what makes the offline open below a fair test.
    try {
      await page.reload({ waitUntil: 'load', timeout: 60_000 });
    } catch {
      // Silent on purpose: a reload that races the worker's activation is expected here, and the
      // wait below is what proves the page is controlled — a failure there names the route.
    }
    await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), undefined, {
      timeout: 60_000,
    });
    // The check needs a profile that has finished setup, because the setup screen covers every route.
    await finishGettingStarted(page);
    await context.setOffline(true);

    for (const name of names) {
      const routePath = deepLinkPath(base, name);
      let networkHits = 0;
      const onResponse = (response: { fromServiceWorker: () => boolean; url: () => string }) => {
        if (!response.fromServiceWorker() && response.url().startsWith(served.origin)) networkHits += 1;
      };
      page.on('response', onResponse);
      let rendered = false;
      let heading = '(none)';
      let documentTitle = '(none)';
      try {
        await page.goto(`${served.origin}${routePath}`, { waitUntil: 'domcontentloaded', timeout: 30_000 });
        await page.waitForSelector('h1', { timeout: PAGE_TITLE_WAIT_MS });
        rendered = true;
        heading = (await page.locator('h1').first().innerText()).replace(/\s+/g, ' ').trim();
        documentTitle = await page.title();
      } catch {
        // Silent on purpose: the failed load is the finding, and it is printed as this row's FAIL
        // with `rendered: no` — the error text adds nothing a reader can act on.
      }
      page.off('response', onResponse);
      rows.push({ name, path: routePath, title: titles.get(name) as string, heading, documentTitle, networkHits, rendered });
    }

    await context.close();
  } finally {
    await browser.close();
    await served.close();
  }

  const failed = rows.filter((row) => !rowPasses(row));
  process.stdout.write(`[check:offline-deep-links] served dist/ at base "${prefix || '/'}"\n`);
  if (libsWarning) process.stdout.write(`[check:offline-deep-links] ${libsWarning}\n`);
  process.stdout.write(`${renderOfflineTable(rows)}\n`);
  if (failed.length > 0) {
    process.stderr.write(
      `[check:offline-deep-links] FAIL — ${failed.length} of ${rows.length} deep link(s) did not open offline: ${failed
        .map((row) => row.name)
        .join(', ')}\n`
    );
    process.exit(1);
  }
  process.stdout.write(`[check:offline-deep-links] PASS — ${rows.length} deep link(s) opened offline\n`);
}

await main();
