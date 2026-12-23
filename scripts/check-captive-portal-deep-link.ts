/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `npm run check:captive-portal-deep-link` reproduces a record deep link on
 * Wi-Fi behind a sign-in portal without a real portal. It serves the built app, installs the service
 * worker, adds one rabbit, then switches the server to answer every request with a 200 HTML sign-in
 * page. It opens the animal's deep link and fails when the portal page appears instead of the
 * record, or when the app shell is no longer cached and the portal page appears instead of the app's
 * own "This page is not here" / "Page not found" sentence.
 *
 * It is not a gate: it needs a browser and a built `dist/`. Run `npm run build` first.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reads `dist/` (so run `npm run build` first), `assetBaseFromIndex` and the shared harness
 * (`launchBrowser`, `finishGettingStarted`, `installPageIdentityHelper`). The portal server is a
 * loopback `http` server in this file for the same reason the idle shape 74 walk used one:
 * Playwright route interception does not sit in front of a service worker's own `fetch()`.
 *
 * Two cases run on one profile:
 *   1. a cached app shell — the deep link must show the animal's record (`Herd`, animal name);
 *   2. no cached app shell (the `index.html` entries are deleted while the worker stays active) —
 *      the deep link must show the app's own existing error page, not the portal.
 *
 * Exit: 0 both cases passed · 1 a case failed or the browser could not start · 2 no build.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { Browser, BrowserContext, Page } from 'playwright';
import {
  applyPrivateBrowserLibs,
  applyUserFontConfig,
  BROWSER_INSTALL_HINT,
  finishGettingStarted,
  firstReadableLine,
  installPageIdentityHelper,
  launchBrowser,
} from './browser-harness';
import { assetBaseFromIndex } from './lib/offline-deep-links';

const TAG = '[check:captive-portal-deep-link]';
const DIST = path.join(process.cwd(), 'dist');
const ANIMAL_NAME = 'Portal Deep Link Doe';
const VIEWPORT = { width: 390, height: 844 };
const PORTAL_HTML =
  '<!doctype html><html lang="en-US"><head><meta charset="utf-8"><title>Wi-Fi Sign In</title></head>' +
  '<body><h1>Wi-Fi sign-in required</h1><p>This network needs a sign-in page. Connect to continue.</p></body></html>';

const MIME: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
};

type PortalServer = {
  origin: string;
  setPortal: (on: boolean) => void;
  hits: string[];
  close: () => Promise<void>;
};

type Row = {
  scenario: string;
  status: number | null;
  title: string;
  headings: string[];
  body: string;
  pass: boolean;
  reason: string;
};

function fail(code: number, message: string): never {
  process.stderr.write(`${TAG} FAIL — ${message}\n`);
  process.exit(code);
}

function normalise(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/** Serves `dist/` until `setPortal(true)`, then answers every request with the portal page. */
function serveWithPortal(distPath: string, base: string): Promise<PortalServer> {
  const root = path.resolve(distPath);
  let portal = false;
  const hits: string[] = [];
  return new Promise((resolvePromise, rejectPromise) => {
    const server = http.createServer((request, response) => {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1');
      if (portal) {
        hits.push(`${request.method ?? 'GET'} ${url.pathname}${url.search}`);
        response.writeHead(200, {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
        });
        response.end(PORTAL_HTML);
        return;
      }
      let relative = decodeURIComponent(url.pathname);
      if (base !== '' && (relative === base || relative.startsWith(`${base}/`))) {
        relative = relative.slice(base.length) || '/';
      }
      let filePath = path.resolve(root, `.${relative}`);
      if (!filePath.startsWith(root)) {
        response.writeHead(403).end();
        return;
      }
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        const indexInside = path.join(filePath, 'index.html');
        filePath = fs.existsSync(indexInside) ? indexInside : path.join(root, 'index.html');
      }
      if (!fs.existsSync(filePath)) filePath = path.join(root, 'index.html');
      const body = fs.readFileSync(filePath);
      response.writeHead(200, {
        'content-type': MIME[path.extname(filePath)] ?? 'application/octet-stream',
      });
      response.end(body);
    });
    server.on('error', rejectPromise);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      resolvePromise({
        origin: `http://127.0.0.1:${port}`,
        setPortal: (on: boolean) => {
          portal = on;
        },
        hits,
        close: () =>
          new Promise((done) => {
            server.close(() => done());
          }),
      });
    });
  });
}

async function savedAnimalId(page: Page, name: string): Promise<string> {
  return page.evaluate(async (wantedName: string) => {
    const databases = await indexedDB.databases();
    const dbName =
      databases.find((entry) => (entry.name ?? '').includes('pedigree_sync_v1'))?.name ??
      'pedigree_sync_v1';
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(dbName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const rows = await new Promise<Array<Record<string, unknown>>>((resolve, reject) => {
      const transaction = db.transaction('sync_outbox', 'readonly');
      const request = transaction.objectStore('sync_outbox').getAll();
      request.onsuccess = () => resolve(request.result as Array<Record<string, unknown>>);
      request.onerror = () => reject(request.error);
    });
    db.close();
    for (const row of rows) {
      const entity = row.new_value;
      const rowName =
        typeof entity === 'object' && entity !== null
          ? (entity as Record<string, unknown>).name
          : undefined;
      if (row.entity_type === 'animal' && rowName === wantedName && typeof row.entity_uuid === 'string') {
        return row.entity_uuid;
      }
    }
    return '';
  }, name);
}

async function clearShellEntries(page: Page): Promise<number> {
  return page.evaluate(async () => {
    let deleted = 0;
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        if (new URL(request.url).pathname.endsWith('/index.html')) {
          if (await cache.delete(request)) deleted += 1;
        }
      }
    }
    return deleted;
  });
}

async function openDeepLink(
  context: BrowserContext,
  url: string,
  expectedText: string
): Promise<Omit<Row, 'scenario' | 'pass' | 'reason'>> {
  const page = await context.newPage();
  await installPageIdentityHelper(page);
  let status: number | null = null;
  try {
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    status = response?.status() ?? null;
  } catch {
    // Silent on purpose: the row records what the page showed, which is the finding.
  }
  await page
    .waitForFunction(
      ({ wanted, portal }: { wanted: string; portal: string }) => {
        const text = document.body?.innerText ?? '';
        return text.includes(wanted) || text.includes(portal);
      },
      { wanted: expectedText, portal: 'Wi-Fi sign-in required' },
      { timeout: 10_000 }
    )
    .catch(() => undefined);
  await page.waitForTimeout(300);
  const title = await page.title();
  const headings = (await page.locator('h1, h2').allInnerTexts()).map(normalise);
  const body = normalise(await page.locator('body').innerText());
  await page.close();
  return { status, title, headings, body };
}

async function main(): Promise<void> {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    fail(2, 'no dist/index.html — run `npm run build` first; this check reads the production build');
  }
  const indexHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const base = (assetBaseFromIndex(indexHtml) ?? '').replace(/\/$/, '');
  const server = await serveWithPortal(DIST, base);

  applyUserFontConfig();
  applyPrivateBrowserLibs();
  let browser: Browser;
  try {
    browser = await launchBrowser();
  } catch (error) {
    // The launch error becomes the missing-browser message; its stack adds nothing a reader can act on.
    await server.close();
    fail(1, `Chromium did not start: ${readable(error)}. ${BROWSER_INSTALL_HINT}`);
  }

  const rows: Row[] = [];
  try {
    const context = await browser.newContext({ viewport: VIEWPORT, serviceWorkers: 'allow' });
    const page = await context.newPage();
    await installPageIdentityHelper(page);

    await page.goto(`${server.origin}${base}/`, { waitUntil: 'load', timeout: 60_000 });
    await page.reload({ waitUntil: 'load', timeout: 60_000 }).catch(() => undefined);
    await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), undefined, {
      timeout: 60_000,
    });
    if (!(await finishGettingStarted(page))) {
      throw new Error('a fresh browser profile did not show Getting Started');
    }
    await page.waitForFunction(
      async () => {
        for (const name of await caches.keys()) {
          const cache = await caches.open(name);
          const keys = await cache.keys();
          if (keys.some((request) => new URL(request.url).pathname.endsWith('/index.html'))) return true;
        }
        return false;
      },
      undefined,
      { timeout: 30_000 }
    );

    await page.goto(`${server.origin}${base}/?route=herd`, { waitUntil: 'load', timeout: 30_000 });
    await page.getByRole('button', { name: 'Add Rabbit', exact: true }).click({ timeout: 20_000 });
    await page.getByLabel('Animal Name *').fill(ANIMAL_NAME);
    await page.getByRole('button', { name: 'Save Rabbit', exact: true }).click({ timeout: 20_000 });
    await page
      .getByText(ANIMAL_NAME, { exact: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20_000 });
    const animalId = await savedAnimalId(page, ANIMAL_NAME);
    if (animalId === '') throw new Error(`could not read the saved id for "${ANIMAL_NAME}"`);

    const deepLink = `${server.origin}${base}/?route=herd&species=Rabbit&animalId=${encodeURIComponent(animalId)}`;
    server.setPortal(true);

    const cached = await openDeepLink(context, deepLink, ANIMAL_NAME);
    const cachedPass =
      cached.status === 200 &&
      cached.title.startsWith('Herd') &&
      cached.headings.some((heading) => heading.toLowerCase() === 'herd') &&
      cached.headings.some((heading) => heading.includes(ANIMAL_NAME)) &&
      !cached.body.includes('Wi-Fi sign-in required') &&
      !cached.body.includes('Wi-Fi Sign In');
    rows.push({
      scenario: 'deep link with cached app shell',
      ...cached,
      pass: cachedPass,
      reason: cachedPass
        ? ''
        : `expected the Herd record for "${ANIMAL_NAME}", saw title "${cached.title}" and headings "${cached.headings.join(' | ')}"`,
    });

    const deleted = await clearShellEntries(page);
    if (deleted === 0) throw new Error('could not clear the cached app shell entries before case 2');
    const uncached = await openDeepLink(context, deepLink, 'This page is not here');
    const uncachedPass =
      uncached.status === 404 &&
      (/this page is not here/i.test(uncached.body) || /page not found/i.test(uncached.body)) &&
      !uncached.body.includes('Wi-Fi sign-in required') &&
      !uncached.body.includes('Wi-Fi Sign In');
    rows.push({
      scenario: 'deep link with no cached app shell',
      ...uncached,
      pass: uncachedPass,
      reason: uncachedPass
        ? ''
        : `expected the app's own error sentence, saw status ${uncached.status ?? 'none'}, title "${uncached.title}" and headings "${uncached.headings.join(' | ')}"`,
    });

    await context.close();
  } finally {
    await browser.close();
    await server.close();
  }

  process.stdout.write(`${TAG} served dist/ at base "${base || '/'}" at ${VIEWPORT.width} x ${VIEWPORT.height}\n`);
  for (const row of rows) {
    process.stdout.write(
      `${row.pass ? 'PASS' : 'FAIL'} — ${row.scenario}: status ${row.status ?? 'none'}, title "${row.title}", ` +
        `headings "${row.headings.join(' | ')}"${row.pass ? '' : ` — ${row.reason}`}\n`
    );
  }
  process.stdout.write(
    `${TAG} portal server answered ${server.hits.length} request(s): ${server.hits.join(', ') || '(none)'}\n`
  );
  const failed = rows.filter((row) => !row.pass);
  if (failed.length > 0) {
    fail(1, `${failed.length} of ${rows.length} case(s) failed: ${failed.map((row) => row.scenario).join('; ')}`);
  }
  process.stdout.write(`${TAG} PASS — ${rows.length} case(s) passed\n`);
}

function readable(error: unknown): string {
  return firstReadableLine(error);
}

main().catch((error: unknown) => {
  fail(1, `the check itself threw: ${firstReadableLine(error)}`);
});
