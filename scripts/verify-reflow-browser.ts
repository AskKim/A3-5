/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Opens the built app at 400% and 200% zoom and fails if any screen overflows, if
 * a screen that claims to be measured turns out to be a different screen, or if the browser dies
 * part-way — naming the route, the viewport and, when the browser will not start, the missing library.
 * A brand-new profile opens Getting Started before any route, so each measurement finishes it the way
 * the screen recommends (blank name, preselected species, empty workspace) and then requests the route
 * again, because first run lands on Home after setup, and measures it.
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
 * A module switched to `hidden` in `src/app/moduleHiderIds.ts` is out of the sweep, because its screen
 * is not in the build: `economics`, `reports` and `journal` stayed deep-linkable names after they were
 * hidden, and the app answers `?route=economics` with the dashboard, so demanding their own title made
 * this gate red on every run that reached it while no screen was broken. The route set is the same
 * `visibleDeepLinkRoutes(HIDDEN_MODULE_IDS)` list `scripts/prerender.ts` writes pages from, and the
 * pass line names the hidden screens it did not measure, so a hide can never silently shrink the
 * sweep. A hidden screen's disappearance from the build stays `verify:hidden-omission`'s job.
 *
 * Getting Started owns a fresh profile: `src/App.tsx` renders it instead of the requested screen while
 * `evaluateSetupState(snapshot).needsGettingStarted` holds, so every `?route=` link on an unused
 * profile opens the same onboarding page and `document.title` stays the static shell title. The shell
 * also holds Getting Started on every route while setup is unfinished and lands on Home after Finish
 * setup (`firstRunLandingRoute` in `src/hooks/workspaceStore/workspaceRoutes.ts`). Each measurement
 * runs in a browser of its own — that is what keeps one crashed page from taking the sweep with it —
 * so each one finishes setup first, pressing through the screen's own documented defaults (name left
 * blank, the species it preselects, "Start with an empty workspace", which the screen marks
 * Recommended), then requests the route under test again and only then reads it. Without that step
 * the sweep measured onboarding twenty-four times and called it a failing sweep of the app.
 *
 * Twelve screens are deliberately outside that allowlist, and a skip is not a pass: a second half
 * (`scripts/reflow-app-routes.ts`) imports the small workspace in `scripts/fixtures/reflow-seed.json`
 * through the app's own Merge input, opens each screen through its own door, and measures it at 320,
 * 640 and 390 CSS pixels. Each route gets a browser of its own and nothing else, so the run leaves no
 * record behind. A route with no door is named in one line with the reason and is never counted as
 * measured; the five that had none on 2026-12-12 are recorded in `AskKim/staging`
 * `plans/workorder-unreachable-screens.yaml`.
 *
 * The browser is not vendored, so where it cannot even start this prints `BROWSER: BLOCKED` naming the
 * library or the launch line that failed, plus the command that installs it, and exits `2` so the
 * blocked path can never read as a pass — the same marker `verify:click-through` emits. Under `CI` a
 * launch failure is a hard failure: the workflow installs Chromium and its system libraries, so a
 * browser that will not start there is a broken gate, not a missing one.
 *
 * A browser that starts and then exits mid-sweep is a failure everywhere, and it names the route and
 * the viewport it died on instead of Playwright's bare "Target page, context or browser has been
 * closed" — that sentence used to be the whole report, which reads as a broken gate rather than as a
 * screen that killed the process.
 *
 * A crash is not allowed to end the sweep. Every measurement gets its own browser process, launched
 * with `--no-sandbox --disable-dev-shm-usage --disable-gpu` and given one bounded retry, so a page
 * that kills the process costs that route the retry rather than the remaining twenty. A route that
 * still dies is reported with the route, the viewport, the attempt count and the decisive line, and
 * the sweep continues; only a launch that never succeeds at all is `BLOCKED`.
 *
 * The crash this sweep kept taking was not the page: a minimal Linux container can carry Chromium
 * and its shared libraries but no fontconfig at all, and then Skia aborts on the first screen that
 * asks for a font fallback — `FATAL SkFontMgr_FontConfigInterface.cpp Not implemented`, SIGTRAP —
 * which killed bench, breeding, reports, memo and journal while home and settings rendered. When
 * `/etc/fonts/fonts.conf` is missing the gate now uses the user's `fonts.conf` if one exists, and a
 * Skia font FATAL is reported with the install that fixes it rather than as a bare closed browser.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { Browser, Page } from 'playwright';
import { HIDDEN_MODULE_IDS, MODULE_OWNERS, MODULE_STATUS } from '../src/app/moduleHiderIds.ts';
import { visibleDeepLinkRoutes } from './hidden-omission-plan.ts';
import { resolveBuiltBase } from './siteIdentity.ts';
import { blankRouteProblem, type RenderSample } from './reflow-browser-sample';
import { APP_ROUTE_PLANS, measureAppRoute } from './reflow-app-routes';
import { applyPrivateBrowserLibs, applyUserFontConfig, launchBrowser } from './browser-harness';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const ROUTE_SOURCE = path.join(ROOT, 'src/hooks/workspaceStore/workspaceRoutes.ts');
const DEEP_LINK_SOURCE = path.join(ROOT, 'src/domain/deepLinkRoutes.ts');

type Viewport = { label: string; cssWidth: number; cssHeight: number; devicePixelRatio: number };

const VIEWPORTS: readonly Viewport[] = [
  { label: '400 percent (320x512 @2x)', cssWidth: 320, cssHeight: 512, devicePixelRatio: 2 },
  // The 360px–639px band is where a phone-width screen cuts content off, and 360 is its narrowest
  // width: the smallest phone CSS width in circulation, and the width most budget Android screens
  // report before the browser chrome takes its share. 320 was measured, 360 never was.
  { label: '360 px phone (360x640 @2x)', cssWidth: 360, cssHeight: 640, devicePixelRatio: 2 },
  { label: '200 percent (640x512 @2x)', cssWidth: 640, cssHeight: 512, devicePixelRatio: 2 },
];

/**
 * The in-app half measures three widths, because a phone at 390 is the width the owner actually uses
 * and it is not a zoom level: a screen can pass both WCAG widths and still clip in a real phone
 * browser.
 */
const APP_VIEWPORTS: readonly Viewport[] = [
  ...VIEWPORTS,
  { label: 'phone (390x844 @2x)', cssWidth: 390, cssHeight: 844, devicePixelRatio: 2 },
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
// Quoted keys (`'e-legs'`) are the same route ids as bare ones (`herd`), so read both forms.
const titleEntries = [
  ...titlesBlock.matchAll(
    /^\s{2}(?:'([^']+)'|"([^"]+)"|([A-Za-z][\w]*)):\s*(?:'([^']*)'|"([^"]*)")/gm
  ),
];
const routeTitles = new Map(
  titleEntries.map((entry) => [entry[1] ?? entry[2] ?? entry[3], entry[4] ?? entry[5]] as const)
);
const titleLines = titlesBlock
  .split('\n')
  .filter((line) => /^\s{2}(?:'[^']+'|"[^"]+"|[A-Za-z][\w]*)\s*:/.test(line)).length;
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
 * `home` plus every screen a `?route=` link may open in *this* build. The rest of `ROUTE_TITLES` needs
 * a species, an animal or a shell entry that a fresh profile does not have, so the app serves the
 * request with the dashboard and the screen under test is never on the page to measure.
 *
 * A deep-linkable name whose module is `hidden` is also out: `visibleDeepLinkRoutes` is the same list
 * `scripts/prerender.ts` writes pages from, so the sweep measures the screens the build ships and
 * never demands a title from a screen that is not in it.
 */
const servedRoutes = new Set<string>(visibleDeepLinkRoutes(HIDDEN_MODULE_IDS));
const routes = [...routeTitles.keys()].filter(
  (route) => route === 'home' || (linkable.has(route) && servedRoutes.has(route))
);
const hiddenRoutes = [...routeTitles.keys()].filter(
  (route) => route !== 'home' && linkable.has(route) && !servedRoutes.has(route)
);
const unmeasured = [...routeTitles.keys()].filter((route) => !routes.includes(route) && !hiddenRoutes.includes(route));

/**
 * The base the build was made for, read back from `dist/index.html`'s own canonical link.
 *
 * A development copy builds for `/<repo>/` (`/A3-5/` here), so every script, style and image URL in
 * the page carries that prefix while the files sit at the root of `dist/`. Serving `dist/` at `/`
 * without stripping the prefix answered each asset with `index.html`, the browser refused the module
 * for its MIME type and nothing mounted, which the sweep then reported as every route blank. The
 * build's own base is the truth for a gate that reads `dist/`.
 */
const builtBase = (resolveBuiltBase(DIST) ?? '/').replace(/\/$/, '');

const serve = (): Promise<{ origin: string; close: () => Promise<void> }> =>
  new Promise((resolvePromise, rejectPromise) => {
    const server = http.createServer((request, response) => {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1');
      let relative = decodeURIComponent(url.pathname);
      if (builtBase !== '' && (relative === builtBase || relative.startsWith(`${builtBase}/`))) {
        relative = relative.slice(builtBase.length) || '/';
      }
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

/** The install, not the symptom, when Chromium died in Skia's font layer. */
const fontFailureHint = (reason: string): string =>
  /SkFontMgr_FontConfigInterface|Skia[^\n]*Not implemented/i.test(reason)
    ? ' — the container has no usable fontconfig (/etc/fonts/fonts.conf is missing and no font directory was found); install fonts (fonts-dejavu-core) or set FONTCONFIG_FILE to a fonts.conf that points at a font directory, then re-run'
    : '';

/**
 * The Getting Started presses that leave it on its documented defaults, in order.
 *
 * Step 1 keeps the name blank (the store stamps `DEFAULT_WORKSPACE_NAME`), step 2 keeps the species the
 * screen preselects and then picks the empty workspace on purpose: the screen recommends the starter
 * herd (Kim's ruling of 2026-12-14,
 * `docs/decisions/decisions.json`), and the sweep measures an empty workspace rather than a sample herd
 * the gate never asked for. The click is deliberate, never a default the screen happens to carry.
 * Step 3 names the farm and is left blank, so `SETUP_MODE_STEP` is the step that carries the choice,
 * never a press count.
 */
const SETUP_MODE_STEP = 2;

/**
 * Finish Getting Started when this fresh profile is showing it; false when the route is already up.
 *
 * The heading is mounted by all three steps (`[data-getting-started-heading]`, the page heading the
 * setup screen marks), so its appearance is what
 * says "this profile has never finished setup" and its removal is what says the write landed and the
 * route beneath can be measured. A failure names the step it could not press, so a FAIL points at the
 * onboarding screen part that changed instead of reporting twenty-four bare timeouts.
 */
const finishGettingStarted = async (page: Page): Promise<boolean> => {
  const heading = page.locator('#page-title[data-getting-started-heading], #getting-started-heading');
  const shown = await heading
    .waitFor({ state: 'visible', timeout: 8_000 })
    .then(() => true)
    .catch(() => false);
  if (!shown) return false;
  await page
    .getByRole('button', { name: /^Continue$/ })
    .click({ timeout: 15_000 })
    .catch((error: unknown) => {
      throw new Error(`could not leave Getting Started step 1: ${firstReadableLine(error)}`);
    });
  await page
    .locator('input[name="getting-started-mode"][value="empty"]')
    .check({ timeout: 15_000 })
    .catch((error: unknown) => {
      throw new Error(
        `could not choose the empty workspace on step ${SETUP_MODE_STEP}: ${firstReadableLine(error)}`,
      );
    });
  await page
    .getByRole('button', { name: /^Continue$/ })
    .click({ timeout: 15_000 })
    .catch((error: unknown) => {
      throw new Error(`could not leave Getting Started step ${SETUP_MODE_STEP}: ${firstReadableLine(error)}`);
    });
  await page
    .getByRole('button', { name: /^Finish setup$/ })
    .click({ timeout: 15_000 })
    .catch((error: unknown) => {
      throw new Error(`could not press Finish setup: ${firstReadableLine(error)}`);
    });
  await heading.waitFor({ state: 'detached', timeout: 30_000 }).catch((error: unknown) => {
    throw new Error(`Getting Started did not close after Finish setup: ${firstReadableLine(error)}`);
  });
  return true;
};

/** Poll until the page answers to its own screen name, bounded, so a slow lazy route is not a mismatch. */
const settleOnRouteTitle = async (page: Page, screen: string, timeoutMs: number): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await page.title()).startsWith(screen)) return;
    await page.waitForTimeout(100);
  }
};

/**
 * One route at one viewport in a browser of its own.
 *
 * This used to be a single browser and two long-lived contexts for the whole sweep: one page that
 * killed the process took the other twenty measurements with it, which is how this gate reported
 * `3 of 24` on a different route each run. The browser is closed whether the measurement succeeds,
 * crashes or times out, so the next route starts from a clean process; the caller retries once and
 * then reports the route rather than stopping the sweep.
 */
const measureRoute = async (
  origin: string,
  route: string,
  viewport: Viewport
): Promise<{ routeErrors: string[]; result: Awaited<ReturnType<typeof measure>> }> => {
  const browser = await launchBrowser();
  const routeErrors: string[] = [];
  try {
    const context = await browser.newContext({
      viewport: { width: viewport.cssWidth, height: viewport.cssHeight },
      deviceScaleFactor: viewport.devicePixelRatio,
      // The service worker precaches this build on first load, and a navigation that arrives while
      // it is still installing is served a shell that points at assets it has not cached yet — the
      // app then never mounts, which the blank-render half reports as a broken screen. That is a
      // cache race, not a layout, so each measurement serves the build with the worker off.
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    // tsx transpiles this file with named-function wrappers (`__name(...)`). The wrapper is looked
    // up inside the page for anything handed to `page.evaluate`, where it does not exist, so define
    // the identity helper there before the first measurement.
    await page.addInitScript('globalThis.__name = globalThis.__name || ((fn) => fn);');
    let crashed = false;
    page.on('crash', () => {
      crashed = true;
    });
    page.on('pageerror', (error) => routeErrors.push(String(error).split('\n')[0].slice(0, 160)));
    await page.goto(`${origin}/?route=${route}`, { waitUntil: 'load', timeout: 30_000 });
    await page.waitForSelector('#main-content', { timeout: 15_000 }).catch(() => undefined);
    // This browser has never loaded the app, so the route under test is behind Getting Started: finish
    // setup first, then request the route again because first run lands on Home after Finish setup.
    // Give the route screen a bounded moment to answer to its own name before the measurement reads
    // it. A profile that already has a workspace skips straight to the wait.
    if (await finishGettingStarted(page)) {
      await page.goto(`${origin}/?route=${route}`, { waitUntil: 'load', timeout: 30_000 });
      await page.waitForSelector('#main-content', { timeout: 15_000 }).catch(() => undefined);
      await settleOnRouteTitle(page, routeTitles.get(route) ?? route, 10_000);
    }
    await page.waitForTimeout(250);
    if (crashed) throw new Error('the page crashed while rendering this route');
    return { result: await measure(page), routeErrors };
  } finally {
    await browser.close().catch(() => undefined);
  }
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
  applyUserFontConfig();
  // A rootless host that ran `scripts/setup-browser-libs.sh` keeps the browser's libraries under
  // `~/.local/pw-libs`; this points Chromium's loader at them before the launch below.
  applyPrivateBrowserLibs();
  // A hidden screen has no card and no shortcut in the shipping build by design. With
  // `REFLOW_AUDIT=1` the half runs against `npm run build:audit` and turns the five hidden modules on
  // through the app's own browser-local override, so each such screen is measured and named as an
  // AUDIT reading — a run against the audit build can never be read as a pass of the shipped app.
  const auditBuild = process.env.REFLOW_AUDIT === '1';

  let browser: Browser;
  try {
    browser = await launchBrowser();
  } catch (error) {
    const missing = /error while loading shared libraries: ([^:]+):/.exec(String(error))?.[1] ?? null;
    const reason = `${missing === null ? '' : `system library ${missing} is missing — `}${firstReadableLine(error)}`;
    const hint =
      'install the browser first with `npx playwright install chromium` (no root needed), then its OS libraries with `npx playwright install --with-deps chromium` (needs root, or an image that ships them); on a rootless host `docs/agent/rules/BROWSER_EVIDENCE.md` has the recipe that made this sweep run, and a browser that is not installed is not a pass';
    if (process.env.CI) fail(`headless Chromium will not start under CI: ${reason} — ${hint}`);
    console.error(`BROWSER: BLOCKED — ${reason}`);
    console.error(`[verify:reflow-browser] BLOCKED — no route was measured; ${hint}`);
    process.exit(2);
  }

  await browser.close().catch(() => undefined);

  if (auditBuild) {
    // The flag is the promise that this build carries the hidden modules; a release build under the
    // same flag would report a clean sweep of a smaller app, so refuse instead of measuring.
    const markerPath = path.join(DIST, 'hidden-omitted.json');
    const marker = fs.existsSync(markerPath) ? fs.readFileSync(markerPath, 'utf8') : '';
    if (!/"auditBuild":\s*true/.test(marker)) {
      fail(
        'REFLOW_AUDIT=1 needs the audit build: run `npm run build:audit` first (dist/hidden-omitted.json must say auditBuild: true), then this gate, then `npm run build` to put the release build back'
      );
    }
  }

  const server = await serve();
  const problems: string[] = [];
  const expected = routes.length * VIEWPORTS.length;
  let measured = 0;
  const appPlans = APP_ROUTE_PLANS.filter((plan) => unmeasured.includes(plan.route));
  const appMeasured: string[] = [];
  const appBlocked: string[] = [];
  try {
    for (const viewport of VIEWPORTS) {
      for (const route of routes) {
        const where = `${route} @ ${viewport.label}`;
        const screen = routeTitles.get(route) ?? route;
        let attempt = 0;
        let failure = '';
        while (attempt < 2) {
          attempt += 1;
          try {
            const { result, routeErrors } = await measureRoute(server.origin, route, viewport);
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
            failure = '';
            break;
          } catch (error) {
            failure = firstReadableLine(error);
            if (attempt < 2) {
              console.warn(`[verify:reflow-browser] retry ${where} — ${failure}`);
            }
          }
        }
        if (failure !== '') {
          problems.push(
            `${where}: the browser process exited or the page could not be measured after ${attempt} attempt(s) — ${failure}${fontFailureHint(failure)}`
          );
        }
      }
    }
    // The screens a link cannot open. Each one is opened through its own door on a workspace seeded
    // from the small fixture, measured at both zoom levels and a phone width, and thrown away with
    // its browser: nothing the sweep seeds is written to the repo or kept between routes.
    for (const plan of appPlans) {
      const screen = routeTitles.get(plan.route) ?? plan.route;
      // A screen whose module is switched off is not shipped and has no door on purpose: the module
      // hider removes its route, card and shortcut together. Measuring it would need its module on,
      // so the sweep names the switch instead of calling the screen broken.
      const owner = MODULE_OWNERS[plan.route as keyof typeof MODULE_OWNERS];
      const moduleId = (owner ?? plan.route) as keyof typeof MODULE_STATUS;
      if (MODULE_STATUS[moduleId] === 'hidden' && !auditBuild) {
        appBlocked.push(
          `${plan.route}: module "${moduleId}" is hidden in src/app/moduleHiderIds.ts, so this build ships no screen, card or shortcut to measure — turn the module on, or run with REFLOW_AUDIT=1 against an audit build`
        );
        continue;
      }
      if (plan.limit) {
        appBlocked.push(`${plan.route}: ${plan.limit}`);
        continue;
      }
      try {
        // A door can lose a race with a lazy chunk or a hydration pass, so it gets the same single
        // retry the link half gets; the second failure is reported, never retried again.
        let attempt = await measureAppRoute(server.origin, plan, screen, APP_VIEWPORTS, auditBuild);
        if (attempt.opened) {
          console.warn(`[verify:reflow-browser] retry ${plan.route} (in-app door) — ${attempt.opened}`);
          attempt = await measureAppRoute(server.origin, plan, screen, APP_VIEWPORTS, auditBuild);
        }
        const { opened, readings } = attempt;
        if (opened) {
          appBlocked.push(`${plan.route}: ${opened} (fixture record: ${plan.uses})`);
          continue;
        }
        for (const reading of readings) {
          const where = `${plan.route} @ ${reading.viewportLabel}`;
          measured += 1;
          if (!reading.title.startsWith(screen)) {
            problems.push(`${where}: the app served "${reading.title}" instead of the "${screen}" screen`);
          }
          for (const problem of reading.problems) problems.push(`${where}: ${problem}`);
        }
        appMeasured.push(plan.route);
      } catch (error) {
        // Any failure here is reported as a blocked route with its reason, never swallowed.
        appBlocked.push(`${plan.route}: could not be measured — ${firstReadableLine(error)}`);
      }
    }
  } finally {
    await server.close();
  }

  const expectedApp = appMeasured.length * APP_VIEWPORTS.length;
  if (problems.length === 0 && measured !== expected + expectedApp) {
    problems.push(
      `only ${measured} of ${expected + expectedApp} measurement(s) were taken — this run does not cover ${routes.length + appMeasured.length} route(s) at ${VIEWPORTS.length} viewport(s)`
    );
  }

  if (problems.length > 0) {
    console.error(`[verify:reflow-browser] FAIL — ${problems.length} problem(s):`);
    for (const problem of problems.slice(0, 30)) console.error(`  - ${problem}`);
    if (problems.length > 30) console.error(`  … ${problems.length - 30} more`);
    process.exit(1);
  }

  const auditMeasured = auditBuild
    ? appMeasured.filter((route) => {
        const owner = MODULE_OWNERS[route as keyof typeof MODULE_OWNERS];
        const id = (owner ?? route) as keyof typeof MODULE_STATUS;
        return MODULE_STATUS[id] === 'hidden';
      })
    : [];
  const auditNote =
    auditMeasured.length === 0
      ? ''
      : ` AUDIT BUILD ONLY: ${auditMeasured.length} screen(s) whose module is hidden in the shipping build (${auditMeasured.join(', ')}) were measured with the module turned on through the browser-local override, so this PASS says nothing about those screens in the release build.`;
  const appNote =
    appMeasured.length === 0
      ? ''
      : ` ${appMeasured.length} screen(s) a ?route= link cannot open (${appMeasured.join(', ')}) were opened through their own door on a workspace seeded from scripts/fixtures/reflow-seed.json and measured at 3 widths (320x512, 640x512, 390x844), each in a browser thrown away after the route.`;
  const appBlockedNote =
    appBlocked.length === 0
      ? ''
      : ` ${appBlocked.length} screen(s) a ?route= link cannot open were NOT measured, so they are not a pass: ${appBlocked.join('; ')}.`;
  const unplanned = unmeasured.filter((route) => !APP_ROUTE_PLANS.some((plan) => plan.route === route));
  const unplannedNote =
    unplanned.length === 0 ? '' : ` No door is known for ${unplanned.join(', ')} — add a plan to scripts/reflow-app-routes.ts.`;
  const hiddenNote =
    hiddenRoutes.length === 0
      ? ''
      : ` ${hiddenRoutes.length} deep-linkable screen(s) are hidden modules this build does not ship, so they are not measured (${hiddenRoutes.join(', ')}).`;
  console.log(
    `[verify:reflow-browser] ${auditBuild ? 'PASS (AUDIT BUILD — hidden modules on, not the shipping build)' : 'PASS'} — ${routes.length} link-openable route(s) x ${VIEWPORTS.length} viewport(s) plus ${appMeasured.length} in-app route(s) x ${APP_VIEWPORTS.length} widths = ${measured} rendered measurements, every route rendered rather than blank, answered to its own ROUTE_TITLES name, kept its content on screen with no horizontal document scroll and nothing unreachable past the viewport. Each measurement finished Getting Started on its fresh profile (blank name, preselected species, empty workspace) before the route was read.${appNote}${auditNote}${hiddenNote}${appBlockedNote}${unplannedNote}`
  );
};

run().catch((error: unknown) => {
  fail(String(error));
});
