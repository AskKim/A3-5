/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Opens the built app at 400% and 200% zoom and fails if any screen overflows, if
 * a screen that claims to be measured turns out to be a different screen, or if the browser dies
 * part-way — naming the route, the viewport and, when the browser will not start, the missing library.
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
 * Routes come from `ROUTE_TITLES` narrowed to the ones a link can actually open: `home` plus
 * `DEEP_LINKABLE_ROUTE_NAMES` in `src/domain/deepLinkRoutes.ts`. The rest of `ROUTE_TITLES` needs a
 * species, an animal or a shell entry a fresh profile does not have, so the app answers the request
 * with the dashboard and the screen under test never mounts — loading those names anyway is how this
 * sweep used to report twenty screens while measuring the dashboard eight extra times. Each route
 * therefore also asserts the screen it landed on: a page whose title is not its own `ROUTE_TITLES`
 * name fails instead of counting as a pass. This is the authoritative sweep; `verify:reflow`'s pinned
 * list is the browser-free stand-in that shares its viewport record and its route set.
 *
 * The browser is not vendored, so where it cannot even start this prints `BLOCKED` naming the library
 * or the launch line that failed, plus the command that installs it — the repo's own full-sweep
 * contract for a missing tool, and the static gate still covers the class locally. Under `CI` a launch
 * failure is a hard failure: the workflow installs Chromium and its system libraries, so a browser
 * that will not start there is a broken gate, not a missing one.
 *
 * A browser that starts and then exits mid-sweep is a failure everywhere, and it names the route and
 * the viewport it died on instead of Playwright's bare "Target page, context or browser has been
 * closed" — that sentence used to be the whole report, which reads as a broken gate rather than as a
 * screen that killed the process.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { blankRouteProblem, type RenderSample } from './reflow-browser-sample';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const ROUTE_SOURCE = path.join(ROOT, 'src/hooks/workspaceStore/workspaceRoutes.ts');
const DEEP_LINK_SOURCE = path.join(ROOT, 'src/domain/deepLinkRoutes.ts');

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
const titleEntries = [...titlesBlock.matchAll(/^\s{2}([A-Za-z][\w]*):\s*(?:'([^']*)'|"([^"]*)")/gm)];
const routeTitles = new Map(titleEntries.map((entry) => [entry[1], entry[2] ?? entry[3]] as const));
const titleLines = titlesBlock.split('\n').filter((line) => /^\s{2}[A-Za-z][\w]*\s*:/.test(line)).length;
if (routeTitles.size === 0) fail(`could not read ROUTE_TITLES from ${path.relative(ROOT, ROUTE_SOURCE)}`);
if (routeTitles.size !== titleLines) {
  // A title written in a form this reader does not understand would take its route off the sweep
  // silently — `judge` did exactly that with a double-quoted "Judge's Notebook" — so count the keys
  // and refuse to run rather than measure a smaller app than the one that ships.
  fail(
    `read ${routeTitles.size} of ${titleLines} ROUTE_TITLES entries in ${path.relative(ROOT, ROUTE_SOURCE)} — ` +
      'a title that is not a plain quoted string hides its route from this sweep'
  );
}

const deepLinkSource = fs.readFileSync(DEEP_LINK_SOURCE, 'utf8');
const linkableBlock =
  /export const DEEP_LINKABLE_ROUTE_NAMES\s*=\s*\[([\s\S]*?)\]\s*as const/.exec(deepLinkSource)?.[1] ?? '';
const linkable = new Set([...linkableBlock.matchAll(/'([^']+)'/g)].map((entry) => entry[1]));
if (linkable.size === 0) fail(`could not read DEEP_LINKABLE_ROUTE_NAMES from ${path.relative(ROOT, DEEP_LINK_SOURCE)}`);

/**
 * `home` plus every screen a `?route=` link may open. The rest of `ROUTE_TITLES` needs a species, an
 * animal or a shell entry that a fresh profile does not have, so the app serves the request with the
 * dashboard and the screen under test is never on the page to measure.
 */
const routes = [...routeTitles.keys()].filter((route) => route === 'home' || linkable.has(route));
const unmeasured = [...routeTitles.keys()].filter((route) => !routes.includes(route));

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

/**
 * The most informative line of a Playwright failure.
 *
 * A missing shared library, a Chromium `FATAL` or a killed process says what happened; the wrapper
 * sentence Playwright puts first (`browserType.launch: Target page, context or browser has been
 * closed`) says only that something did. This picks the decisive line when there is one, so a launch
 * failure names `libglib-2.0.so.0` rather than asking the reader to scroll a browser log.
 */
const firstReadableLine = (error: unknown): string => {
  const lines = String(error)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const decisive = lines.find((line) =>
    /error while loading shared libraries|cannot open shared object file|FATAL|SIGSEGV|SIGTRAP|out of memory/i.test(line)
  );
  return (decisive ?? lines[0] ?? 'no message').slice(0, 240);
};

/** The one measurement: did this page render, and does it keep its content on screen at this width? */
const measure = async (
  page: Page
): Promise<{ clipped: string[]; scroll: [number, number]; viewport: number; render: RenderSample; title: string }> =>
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
    return { clipped, scroll: [doc.scrollWidth, doc.clientWidth], viewport, render, title: document.title };
  });

const run = async (): Promise<void> => {
  let browser: Browser;
  try {
    browser = await chromium.launch();
  } catch (error) {
    const missing = /error while loading shared libraries: ([^:]+):/.exec(String(error))?.[1] ?? null;
    const reason = `${missing === null ? '' : `system library ${missing} is missing — `}${firstReadableLine(error)}`;
    const hint =
      'install the browser\'s OS dependencies with `npx playwright install --with-deps chromium` (needs root, or an image that ships them)';
    if (process.env.CI) fail(`headless Chromium will not start under CI: ${reason} — ${hint}`);
    console.warn(`[verify:reflow-browser] BLOCKED — headless Chromium will not start here: ${reason}`);
    console.warn(`[verify:reflow-browser] BLOCKED — ${hint}; no measurements were taken, and CI installs the browser and enforces this gate.`);
    process.exit(0);
  }

  const server = await serve();
  const problems: string[] = [];
  const expected = routes.length * VIEWPORTS.length;
  let measured = 0;
  try {
    sweep: for (const viewport of VIEWPORTS) {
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
        const where = `${route} @ ${viewport.label}`;
        const screen = routeTitles.get(route) ?? route;
        let result: Awaited<ReturnType<typeof measure>>;
        try {
          await page.goto(`${server.origin}/?route=${route}`, { waitUntil: 'load', timeout: 30_000 });
          await page.waitForSelector('#main-content', { timeout: 15_000 }).catch(() => undefined);
          await page.waitForTimeout(250);
          result = await measure(page);
        } catch (error) {
          // The browser exiting mid-sweep used to abort the whole run with Playwright's bare
          // "Target page, context or browser has been closed" — no route, no viewport, no count, and
          // nothing to act on. Name the screen it died on and stop: the rest were never measured, so
          // a PASS line must not be reachable from here.
          const reason = firstReadableLine(error);
          problems.push(
            browser.isConnected()
              ? `${where}: the page could not be measured — ${reason}`
              : `${where}: the browser process exited while measuring this route, so the sweep stopped after ${measured} of ${expected} measurement(s) — ${reason}`
          );
          break sweep;
        }
        measured += 1;
        if (!result.title.startsWith(screen)) {
          problems.push(
            `${where}: the app served "${result.title}" instead of the "${screen}" screen — the ?route= link did not select this route, so this measurement is not about it`
          );
        }
        const blank = blankRouteProblem(result.render);
        if (blank) problems.push(`${where}: rendered nothing — ${blank}`);
        if (routeErrors.length > 0) {
          problems.push(`${where}: uncaught error while rendering — ${routeErrors[0]}`);
        }
        if (result.scroll[0] > result.scroll[1] + 1) {
          problems.push(
            `${where}: the document scrolls horizontally (${result.scroll[0]}px of content in ${result.scroll[1]}px)`
          );
        }
        if (result.clipped.length > 0) {
          problems.push(`${where}: content past the viewport — ${result.clipped.join(', ')}`);
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }

  if (problems.length === 0 && measured !== expected) {
    problems.push(
      `only ${measured} of ${expected} measurement(s) were taken — this run does not cover ${routes.length} route(s) at ${VIEWPORTS.length} viewport(s)`
    );
  }

  if (problems.length > 0) {
    console.error(`[verify:reflow-browser] FAIL — ${problems.length} problem(s):`);
    for (const problem of problems.slice(0, 30)) console.error(`  - ${problem}`);
    if (problems.length > 30) console.error(`  … ${problems.length - 30} more`);
    process.exit(1);
  }

  const notMeasured =
    unmeasured.length === 0
      ? ''
      : ` Not measured: ${unmeasured.length} route(s) no ?route= link can open without a preselected record (${unmeasured.join(', ')}).`;
  console.log(
    `[verify:reflow-browser] PASS — ${routes.length} route(s) x ${VIEWPORTS.length} viewport(s) = ${measured} rendered measurements, every route rendered rather than blank, answered to its own ROUTE_TITLES name, kept its content on screen with no horizontal document scroll and nothing unreachable past the viewport.${notMeasured}`
  );
};

run().catch((error: unknown) => {
  fail(String(error));
});
