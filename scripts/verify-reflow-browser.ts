/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Opens the built app at 400% and 200% zoom and fails if any screen overflows.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WCAG 1.4.10 reflow gate, measured in a real browser.
 *
 * `verify:reflow` guards the contract from source — a `flex-1` form control that states no shrink
 * policy — because the sweep that found the bench weight shortcut needed a rendered layout. This is
 * the rendered half, and it is a build-only gate: it serves `dist/` and drives headless Chromium, so
 * it runs after `npm run build` and never inside the `verify` chain.
 *
 * Geometry: a 1280x1024 window at 400% and at 200% browser zoom is the same layout as a 320x512 and
 * a 640x512 CSS viewport at `devicePixelRatio` 2. Each route asserts both numbers, so a viewport that
 * silently stops applying cannot pass as a sweep.
 *
 * What it fails on, per route and per viewport:
 *   1. the route rendered nothing — no `#main-content`, an empty shell, or an uncaught error that
 *      stopped the mount. A blank page has no overflow, so without this half the gate would report a
 *      clean sweep of empty screens. The floors live in `scripts/reflow-browser-sample.ts` and sit
 *      far below the emptiest real route (see that file's header),
 *   2. the document scrolls horizontally (`scrollWidth` past `clientWidth`), and
 *   3. an element reaches past the viewport without a horizontally scrollable ancestor, which is where
 *      content becomes unreachable instead of merely contained.
 *
 * A region that scrolls on its own is a pass: the pedigree canvas is wider than the screen by design,
 * and WCAG 1.4.10 asks that content stay reachable, not that nothing scroll inside its own box.
 *
 * Routes come from `ROUTE_TITLES`, so a new screen is measured the moment it ships — this is the
 * authoritative sweep; `verify:reflow`'s pinned list is the browser-free stand-in that shares its
 * viewport record.
 *
 * The browser is not vendored, so where it cannot even start this prints `BLOCKED` with the command
 * that installs it — the repo's own full-sweep contract for a missing tool, and the static gate still
 * covers the class locally. Under `CI` a launch failure is a hard failure: the workflow installs
 * Chromium and its system libraries, so a browser that will not start there is a broken gate, not a
 * missing one.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { blankRouteProblem, type RenderSample } from './reflow-browser-sample';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const ROUTE_SOURCE = path.join(ROOT, 'src/hooks/workspaceStore/workspaceRoutes.ts');

type Viewport = { label: string; cssWidth: number; cssHeight: number; devicePixelRatio: number };

const VIEWPORTS: readonly Viewport[] = [
  { label: '400 percent (320x512 @2x)', cssWidth: 320, cssHeight: 512, devicePixelRatio: 2 },
  { label: '200 percent (640x512 @2x)', cssWidth: 640, cssHeight: 512, devicePixelRatio: 2 },
];

const MIME: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
};

const fail = (message: string): never => {
  console.error(`[verify:reflow-browser] FAIL — ${message}`);
  process.exit(1);
};

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  fail('no dist/index.html — this gate reads the production build, so run `npm run build` first (or `npm run verify:build`)');
}

const routeSource = fs.readFileSync(ROUTE_SOURCE, 'utf8');
const titlesBlock = /export const ROUTE_TITLES[^=]*=\s*\{([\s\S]*?)\n\};/.exec(routeSource)?.[1] ?? '';
const routes = [...titlesBlock.matchAll(/^\s{2}([A-Za-z][\w]*):/gm)].map((entry) => entry[1]);
if (routes.length === 0) fail(`could not read ROUTE_TITLES from ${path.relative(ROOT, ROUTE_SOURCE)}`);

const serve = (): Promise<{ origin: string; close: () => Promise<void> }> =>
  new Promise((resolvePromise, rejectPromise) => {
    const server = http.createServer((request, response) => {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1');
      const relative = decodeURIComponent(url.pathname);
      let filePath = path.join(DIST, relative);
      if (!filePath.startsWith(DIST)) {
        response.writeHead(403).end();
        return;
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST, 'index.html');
      }
      const body = fs.readFileSync(filePath);
      response.writeHead(200, { 'content-type': MIME[path.extname(filePath)] ?? 'application/octet-stream' });
      response.end(body);
    });
    server.on('error', rejectPromise);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      resolvePromise({
        origin: `http://127.0.0.1:${port}`,
        close: () => new Promise((done) => server.close(() => done())),
      });
    });
  });

/** The one measurement: did this page render, and does it keep its content on screen at this width? */
const measure = async (
  page: Page
): Promise<{ clipped: string[]; scroll: [number, number]; viewport: number; render: RenderSample }> =>
  page.evaluate(() => {
    const doc = document.documentElement;
    const viewport = window.innerWidth;
    const scrollable = (element: Element): boolean => {
      let node = element.parentElement;
      while (node) {
        const style = getComputedStyle(node);
        if ((style.overflowX === 'auto' || style.overflowX === 'scroll') && node.scrollWidth > node.clientWidth) return true;
        node = node.parentElement;
      }
      return false;
    };
    const clipped = Array.from(document.querySelectorAll('body *'))
      .filter((element) => {
        if (element.classList.contains('sr-only')) return false;
        const rect = element.getBoundingClientRect();
        return rect.width > 1 && rect.right > viewport + 1;
      })
      .filter((element) => !scrollable(element))
      .slice(0, 3)
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return `<${element.tagName.toLowerCase()} class="${String(element.className).split(' ').slice(0, 3).join(' ')}" right=${Math.round(rect.right)}>`;
      });
    const main = document.querySelector('#main-content');
    const render = main
      ? {
          present: true,
          textLength: (main as HTMLElement).innerText.replace(/\s+/g, ' ').trim().length,
          visibleElements: Array.from(main.querySelectorAll('*')).filter((element) => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          }).length,
          height: main.getBoundingClientRect().height,
        }
      : { present: false, textLength: 0, visibleElements: 0, height: 0 };
    return { clipped, scroll: [doc.scrollWidth, doc.clientWidth], viewport, render };
  });

const run = async (): Promise<void> => {
  let browser: Browser;
  try {
    browser = await chromium.launch();
  } catch (error) {
    const reason = `${String(error).split('\n')[0]} — run \`npx playwright install --with-deps chromium\``;
    if (process.env.CI) fail(`headless Chromium will not start under CI: ${reason}`);
    console.warn(`[verify:reflow-browser] BLOCKED — headless Chromium will not start here: ${reason}`);
    console.warn('[verify:reflow-browser] BLOCKED — no measurements taken; CI installs the browser and enforces this gate.');
    process.exit(0);
  }

  const server = await serve();
  const problems: string[] = [];
  let measured = 0;
  try {
    for (const viewport of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: viewport.cssWidth, height: viewport.cssHeight },
        deviceScaleFactor: viewport.devicePixelRatio,
        // The service worker precaches this build on first load, and a navigation that arrives while
        // it is still installing is served a shell that points at assets it has not cached yet — the
        // app then never mounts, which the blank-render half reports as a broken screen. That is a
        // cache race, not a layout, so each context measures the served build with the worker off.
        serviceWorkers: 'block',
      });
      const page = await context.newPage();
      // tsx transpiles this file with named-function wrappers (`__name(...)`). The wrapper is
      // looked up inside the page for anything handed to `page.evaluate`, where it does not exist,
      // so define the identity helper there once before the first measurement.
      await page.addInitScript('globalThis.__name = globalThis.__name || ((fn) => fn);');
      let routeErrors: string[] = [];
      page.on('pageerror', (error) => routeErrors.push(String(error).split('\n')[0].slice(0, 160)));
      for (const route of routes) {
        routeErrors = [];
        await page.goto(`${server.origin}/?route=${route}`, { waitUntil: 'load', timeout: 30_000 });
        await page.waitForSelector('#main-content', { timeout: 15_000 }).catch(() => undefined);
        await page.waitForTimeout(250);
        const result = await measure(page);
        measured += 1;
        const blank = blankRouteProblem(result.render);
        if (blank) problems.push(`${route} @ ${viewport.label}: rendered nothing — ${blank}`);
        if (routeErrors.length > 0) {
          problems.push(`${route} @ ${viewport.label}: uncaught error while rendering — ${routeErrors[0]}`);
        }
        if (result.scroll[0] > result.scroll[1] + 1) {
          problems.push(
            `${route} @ ${viewport.label}: the document scrolls horizontally (${result.scroll[0]}px of content in ${result.scroll[1]}px)`
          );
        }
        if (result.clipped.length > 0) {
          problems.push(`${route} @ ${viewport.label}: content past the viewport — ${result.clipped.join(', ')}`);
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }

  if (problems.length > 0) {
    console.error(`[verify:reflow-browser] FAIL — ${problems.length} problem(s):`);
    for (const problem of problems.slice(0, 30)) console.error(`  - ${problem}`);
    if (problems.length > 30) console.error(`  … ${problems.length - 30} more`);
    process.exit(1);
  }

  console.log(
    `[verify:reflow-browser] PASS — ${routes.length} route(s) x ${VIEWPORTS.length} viewport(s) = ${measured} rendered measurements, every route rendered rather than blank, no horizontal document scroll and nothing unreachable past the viewport.`
  );
};

run().catch((error: unknown) => {
  fail(String(error));
});
