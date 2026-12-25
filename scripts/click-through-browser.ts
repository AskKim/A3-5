/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Opens the built app in a headless browser and does what a keeper actually
 * does: finishes the first-run setup, adds a rabbit, reloads and checks it is still there, then edits
 * that rabbit, reloads again and checks the edit survived. Every journey starts from a brand-new
 * profile, so nothing is left over from the journey before it. If the browser will not start, this
 * says `BROWSER: BLOCKED` and exits 2 — the preflight step turns that into an unresolved finding
 * instead of a green run with nothing clicked.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Click-through gate (`npm run verify:click-through`), the rendered half of "the app still works".
 *
 * `verify:reflow-browser` proves every route renders at 320px; the 55 jsdom render suites click with
 * stubbed stores; neither proves that a form submission reaches IndexedDB/OPFS and comes back after a
 * reload. This gate drives three real journeys against `dist/` in headless Chromium:
 *
 *   1. first run — a fresh profile shows Getting Started, its documented defaults finish it, and the
 *      app lands on Home (no deep link held);
 *   2. add — `?route=herd` → `Add Rabbit` → name → `Save Rabbit` → the row is visible → reload → the
 *      row is still visible (a save that only lives in memory fails here);
 *   3. edit — the same fresh profile adds a seed record, opens it from the herd list, presses
 *      `Edit Details`, renames it, saves, reloads, and the new name is still on the page.
 *
 * One browser process per journey: a crash costs that journey, not the other two, and each journey
 * owns its context so getting-started state and storage cannot leak between them. The service worker
 * is blocked for the same reason the reflow gate blocks it — a navigation that arrives while the
 * precache is installing is served a shell pointing at assets it has not cached yet.
 *
 * This gate reads `dist/` and a browser, so it is build-only: never inside `verify` or
 * `verify:build`, where a browserless machine must still compile. On a machine with the browser
 * binary but not its shared libraries, exit 2 names the missing library and the install that fixes it.
 * Under `CI` a launch failure is a hard failure, exactly as the reflow gate treats it: CI installs
 * Chromium, so a browser that will not start there is a broken gate, not a missing one.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Page } from 'playwright';
import {
  applyUserFontConfig,
  browserLaunchProblem,
  BROWSER_INSTALL_HINT,
  finishGettingStarted,
  firstReadableLine,
  installPageIdentityHelper,
  launchBrowser,
  serveDist,
  settleOnRouteTitle,
} from './browser-harness';

const DIST = path.join(process.cwd(), 'dist');
const ADD_NAME = 'Click Through Doe';
const EDIT_SEED = 'Click Through Edit Seed';
const EDIT_NAME = 'Click Through Edited';

/** Exit 1 is a journey failure; exit 2 is "this machine could not drive a browser at all". */
const fail = (message: string): never => {
  console.error(`[verify:click-through] FAIL — ${message}`);
  process.exit(1);
};

const blocked = (reason: string): never => {
  console.error(`BROWSER: BLOCKED — ${reason}`);
  console.error(`[verify:click-through] BLOCKED — no journey was driven; ${BROWSER_INSTALL_HINT}`);
  process.exit(2);
};

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  fail('no dist/index.html — this gate drives the production build, so run `npm run build` first');
}

/** Thrown when the page never showed what a journey expected; carries the element, not a stack. */
const missing = (what: string, error: unknown): Error =>
  new Error(`${what} never appeared — ${firstReadableLine(error)}`);

/** Wait for a locator, then say which part of the journey failed when it does not arrive. */
const expectVisible = async (page: Page, what: string, selector: () => ReturnType<Page['locator']>): Promise<void> => {
  await selector()
    .first()
    .waitFor({ state: 'visible', timeout: 20_000 })
    .catch((error: unknown) => {
      throw missing(what, error);
    });
};

/** The three presses that leave Getting Started on its documented defaults, then wait for a route. */
const startFreshProfile = async (page: Page, origin: string, route: string, screen: string): Promise<void> => {
  await page.goto(`${origin}/?route=${route}`, { waitUntil: 'load', timeout: 30_000 });
  await page.waitForSelector('#main-content', { timeout: 20_000 });
  if (!(await finishGettingStarted(page))) {
    throw new Error('a fresh browser profile did not show Getting Started, so this is not a first-run journey');
  }
  await settleOnRouteTitle(page, screen, 15_000);
  if (!(await page.title()).startsWith(screen)) {
    throw new Error(`after setup the app showed "${await page.title()}" instead of the "${screen}" screen`);
  }
};

/** Add one rabbit through the real editor and wait until its name is on the page. */
const addRabbit = async (page: Page, name: string): Promise<void> => {
  await page
    .getByRole('button', { name: 'Add Rabbit', exact: true })
    .click({ timeout: 20_000 })
    .catch((error: unknown) => {
      throw missing('the "Add Rabbit" button on the herd screen', error);
    });
  const nameField = page.getByLabel('Animal Name *');
  await expectVisible(page, 'the animal editor\'s name field', () => nameField);
  await nameField.fill(name);
  await page
    .getByRole('button', { name: 'Save Rabbit', exact: true })
    .click({ timeout: 20_000 })
    .catch((error: unknown) => {
      throw missing('the editor\'s "Save Rabbit" button', error);
    });
  await expectVisible(page, `the saved rabbit "${name}"`, () => page.getByText(name, { exact: true }));
};

/** A page that throws during a journey is a finding even when the expected element happens to appear. */
const assertNoPageErrors = (pageErrors: string[]): void => {
  if (pageErrors.length > 0) throw new Error(`the page threw while the journey ran — ${pageErrors[0]}`);
};

/** Journey 1: a brand-new profile finishes Getting Started and lands on Home. */
const firstRunJourney = async (origin: string): Promise<void> => {
  const browser = await launchBrowser();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    const pageErrors: string[] = [];
    page.on('pageerror', (error: Error) => pageErrors.push(String(error).split('\n')[0].slice(0, 160)));
    await installPageIdentityHelper(page);

    await page.goto(`${origin}/`, { waitUntil: 'load', timeout: 30_000 });
    await page.waitForSelector('#main-content', { timeout: 20_000 });
    if (!(await finishGettingStarted(page))) {
      throw new Error('a fresh browser profile did not show Getting Started, so the first-run journey never started');
    }
    // With no held deep link the app now lands on Home after setup (ROUTE_TITLES.home =
    // 'All Species' in src/hooks/workspaceStore/workspaceRoutes.ts); `Dashboard` is only the
    // menu label for the Species Hub route, which a held deep link would open instead.
    await settleOnRouteTitle(page, 'All Species', 15_000);
    if (!(await page.title()).startsWith('All Species')) {
      throw new Error(`after setup the app showed "${await page.title()}" instead of Home (All Species)`);
    }
    const text = (await page.locator('#main-content').innerText()).replace(/\s+/g, ' ').trim();
    if (text.length < 8) {
      throw new Error(`the Dashboard mounted but rendered ${text.length} character(s) of text`);
    }
    assertNoPageErrors(pageErrors);
  } finally {
    await browser.close().catch(() => undefined);
  }
};

/** Journey 2: adding a rabbit survives a reload, which is the part jsdom cannot prove. */
const addJourney = async (origin: string): Promise<void> => {
  const browser = await launchBrowser();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    const pageErrors: string[] = [];
    page.on('pageerror', (error: Error) => pageErrors.push(String(error).split('\n')[0].slice(0, 160)));
    await installPageIdentityHelper(page);

    await startFreshProfile(page, origin, 'herd', 'Herd');
    await addRabbit(page, ADD_NAME);
    assertNoPageErrors(pageErrors);

    await page.reload({ waitUntil: 'load', timeout: 30_000 });
    await page.waitForSelector('#main-content', { timeout: 20_000 });
    await expectVisible(page, `"${ADD_NAME}" after a reload (the save did not survive storage)`, () =>
      page.getByText(ADD_NAME, { exact: true })
    );
    assertNoPageErrors(pageErrors);
  } finally {
    await browser.close().catch(() => undefined);
  }
};

/** Journey 3: open the record, edit it, save, reload — the edit survives, not just the create. */
const editJourney = async (origin: string): Promise<void> => {
  const browser = await launchBrowser();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    const pageErrors: string[] = [];
    page.on('pageerror', (error: Error) => pageErrors.push(String(error).split('\n')[0].slice(0, 160)));
    await installPageIdentityHelper(page);

    await startFreshProfile(page, origin, 'herd', 'Herd');
    await addRabbit(page, EDIT_SEED);

    // Reloading clears the selected record, so the herd list is the surface the keeper actually taps.
    await page.reload({ waitUntil: 'load', timeout: 30_000 });
    await page.waitForSelector('#main-content', { timeout: 20_000 });
    await expectVisible(page, `the herd row for "${EDIT_SEED}"`, () => page.getByText(EDIT_SEED, { exact: true }));

    // Match on the row's text rather than an accessible-name prefix: the row button carries the name,
    // sex and identifiers in an order this gate should not pin. The selection checkbox is an input,
    // so it cannot be matched here.
    await page
      .getByRole('button')
      .filter({ hasText: EDIT_SEED })
      .first()
      .click({ timeout: 20_000 })
      .catch((error: unknown) => {
        throw missing(`the herd row button for "${EDIT_SEED}"`, error);
      });
    await page
      .getByRole('button', { name: 'Edit', exact: true })
      .first()
      .click({ timeout: 20_000 })
      .catch((error: unknown) => {
        throw missing('the record\'s "Edit" button', error);
      });

    const nameField = page.getByLabel('Animal Name *');
    await expectVisible(page, 'the editor\'s name field', () => nameField);
    await nameField.fill(EDIT_NAME);
    await page
      .getByRole('button', { name: 'Save Rabbit', exact: true })
      .click({ timeout: 20_000 })
      .catch((error: unknown) => {
        throw missing('the editor\'s "Save Rabbit" button', error);
      });
    await expectVisible(page, `the edited name "${EDIT_NAME}" after saving`, () =>
      page.getByText(EDIT_NAME, { exact: true })
    );
    assertNoPageErrors(pageErrors);

    await page.reload({ waitUntil: 'load', timeout: 30_000 });
    await page.waitForSelector('#main-content', { timeout: 20_000 });
    await expectVisible(page, `"${EDIT_NAME}" after a reload (the edit did not survive storage)`, () =>
      page.getByText(EDIT_NAME, { exact: true })
    );
    assertNoPageErrors(pageErrors);
  } finally {
    await browser.close().catch(() => undefined);
  }
};

const JOURNEYS: readonly { name: string; run: (origin: string) => Promise<void> }[] = [
  { name: 'first-run', run: firstRunJourney },
  { name: 'add-record', run: addJourney },
  { name: 'edit-record', run: editJourney },
];

const run = async (): Promise<void> => {
  applyUserFontConfig();
  // Probe the browser before serving anything, so a machine without a usable Chromium reports one
  // precise BLOCKED line instead of a timeout inside the first journey.
  try {
    const probe = await launchBrowser();
    await probe.close();
  } catch (error) {
    // A launch failure is this gate's own verdict: turn it into one BLOCKED line, never a stack trace.
    const reason = browserLaunchProblem(error);
    if (process.env.CI) fail(`headless Chromium will not start under CI: ${reason} — ${BROWSER_INSTALL_HINT}`);
    blocked(reason);
  }

  const server = await serveDist();
  const failures: string[] = [];
  const passed: string[] = [];
  try {
    for (const journey of JOURNEYS) {
      try {
        await journey.run(server.origin);
        passed.push(journey.name);
        console.log(`JOURNEY ${journey.name} PASS`);
      } catch (error) {
        const reason = firstReadableLine(error);
        failures.push(`${journey.name}: ${reason}`);
        console.error(`JOURNEY ${journey.name} FAIL — ${reason}`);
      }
    }
  } finally {
    await server.close();
  }

  if (failures.length > 0) {
    fail(
      `${failures.length} of ${JOURNEYS.length} journey(s) failed: ${failures.join(' | ')} — ` +
        'the app was served from dist/ and driven in headless Chromium; this is a product finding, not a missing tool'
    );
  }

  console.log(
    `OK [verify:click-through] journeys=${passed.length} failed=0 passed=${passed.join(',')} — ` +
      'a fresh profile finished Getting Started onto Home, a new rabbit survived a reload, and an edit survived a reload, in headless Chromium against dist/'
  );
};

run().catch((error: unknown) => {
  fail(String(error));
});
