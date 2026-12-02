/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Opens the built app at 400% and 200% zoom and fails if any screen overflows, if
 * a screen that claims to be measured turns out to be a different screen, or if the browser dies
 * part-way — naming the route, the viewport and, when the browser will not start, the missing library.
 * A brand-new profile opens Getting Started before any route, so each measurement finishes it the way
 * the screen recommends (blank name, preselected species, empty workspace) and then measures the route.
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
 * Getting Started owns a fresh profile: `src/App.tsx` renders it instead of the requested screen while
 * `evaluateSetupState(snapshot).needsGettingStarted` holds, so every `?route=` link on an unused
 * profile opens the same onboarding page and `document.title` stays the static shell title. Each
 * measurement runs in a browser of its own — that is what keeps one crashed page from taking the
 * sweep with it — so each one finishes setup first, pressing through the screen's own documented
 * defaults (name left blank, the species it preselects, "Start with an empty workspace", which the
 * screen marks Recommended), and only then reads the route. Without that step the sweep measured
 * onboarding twenty-four times and called it a failing sweep of the app.
 *
 * The browser is not vendored, so where it cannot even start this prints `BROWSER: BLOCKED` naming the library
 * or the launch line that failed, plus the command that installs it — the repo's own full-sweep
 * contract for a missing tool, and the static gate still covers the class locally. Under `CI` a launch
 * failure is a hard failure: the workflow installs Chromium and its system libraries, so a browser
 * that will not start there is a broken gate, not a missing one.
 *
 * and exits 2, never 0: a missing browser is an unresolved finding, the same contract the click-through
 * gate follows. A browser that starts and then exits mid-sweep is a failure everywhere, and it names the route and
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
import path from 'node:path';
import type { Browser, Page } from 'playwright';
import {
  applyUserFontConfig,
  browserLaunchProblem,
  BROWSER_INSTALL_HINT,
  finishGettingStarted,
  firstReadableLine,
  fontFailureHint,
  installPageIdentityHelper,
  launchBrowser,
  serveDist,
  settleOnRouteTitle,
} from './browser-harness';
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
    await installPageIdentityHelper(page);
    let crashed = false;
    page.on('crash', () => {
      crashed = true;
    });
    page.on('pageerror', (error) => routeErrors.push(String(error).split('\n')[0].slice(0, 160)));
    await page.goto(`${origin}/?route=${route}`, { waitUntil: 'load', timeout: 30_000 });
    await page.waitForSelector('#main-content', { timeout: 15_000 }).catch(() => undefined);
    // This browser has never loaded the app, so the route under test is behind Getting Started: finish
    // setup first, then give the route screen a bounded moment to answer to its own name before the
    // measurement reads it. A profile that already has a workspace skips straight to the wait.
    if (await finishGettingStarted(page)) {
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
  let browser: Browser;
  try {
    browser = await launchBrowser();
  } catch (error) {
    const reason = browserLaunchProblem(error);
    if (process.env.CI) fail(`headless Chromium will not start under CI: ${reason} — ${BROWSER_INSTALL_HINT}`);
    console.error(`BROWSER: BLOCKED — ${reason}`);
    console.error(`[verify:reflow-browser] BLOCKED — no route was measured; ${BROWSER_INSTALL_HINT}`);
    process.exit(2);
  }

  await browser.close().catch(() => undefined);

  const server = await serveDist();
  const problems: string[] = [];
  const expected = routes.length * VIEWPORTS.length;
  let measured = 0;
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
  } finally {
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
    `[verify:reflow-browser] PASS — ${routes.length} route(s) x ${VIEWPORTS.length} viewport(s) = ${measured} rendered measurements, every route rendered rather than blank, answered to its own ROUTE_TITLES name, kept its content on screen with no horizontal document scroll and nothing unreachable past the viewport. Each measurement finished Getting Started on its fresh profile (blank name, preselected species, empty workspace) before the route was read.${notMeasured}`
  );
};

run().catch((error: unknown) => {
  fail(String(error));
});
