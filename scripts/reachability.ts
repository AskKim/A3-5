/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Ask the browser a better question than "is the field there?". This script opens
 * the built app at one width, finds one control, and says whether a keeper can reach it the way a keeper
 * would: on screen, not inside a closed group, not behind a collapsed section, and — when you ask for it
 * — inside the first screen without scrolling. It only reports. It changes nothing and gates nothing.
 *
 * Example: `npx tsx scripts/reachability.ts --url /herd/ --click "Add Rabbit" --selector 'h3:has-text("Parents")' --width 390`
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Report-only probe (`npx tsx scripts/reachability.ts`). A presence check (`locator.count() > 0`) passes on a field
 * that sits inside a collapsed `<details>`, and `isVisible()` alone passes on a control that is 1,300 px
 * down the page. Both were real failures in the first-time keeper's walk: the Sire and Dam pickers were
 * in the DOM and unreachable, and the first-animal button was visible and below the fold at 1280. This
 * script answers the question that catches both — "can a keeper reach it without opening anything?" —
 * and prints the reason when the answer is no.
 *
 * It serves `dist/` with the shared browser harness, so it measures the same build the browser gates
 * measure, and it finishes Getting Started on the documented defaults when the profile is new. It is not
 * in `gates.json`, not in `verify`, and never exits non-zero for a finding: a report is not a verdict.
 * Exit 2 means the probe could not run at all (no `dist/`, or no browser on this machine).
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
} from './browser-harness';

const DIST = path.join(process.cwd(), 'dist');

type Options = {
  url: string;
  selector: string;
  width: number;
  height: number;
  firstScreen: boolean;
  json: boolean;
  clicks: string[];
  upload: string;
  seedHerd: boolean;
  settleMs: number;
};

const usage = `[reachability] usage: tsx scripts/reachability.ts --url <path> --selector <css> --width <px>
  [--height <px>] [--first-screen] [--click "<button name>"]... [--upload <file>] [--seed-herd]
  [--settle <ms>] [--json]`;

const parseArgs = (argv: readonly string[]): Options => {
  const options: Options = {
    url: '/',
    selector: '',
    width: 390,
    height: 844,
    firstScreen: false,
    json: false,
    clicks: [],
    upload: '',
    seedHerd: false,
    settleMs: 8_000,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    const next = (): string => {
      const value = argv[index + 1];
      if (value === undefined) {
        console.error(`[reachability] ${flag} needs a value\n${usage}`);
        process.exit(2);
      }
      index += 1;
      return value;
    };
    if (flag === '--url') options.url = next();
    else if (flag === '--selector') options.selector = next();
    else if (flag === '--width') options.width = Number(next());
    else if (flag === '--height') options.height = Number(next());
    else if (flag === '--click') options.clicks.push(next());
    else if (flag === '--first-screen') options.firstScreen = true;
    else if (flag === '--upload') options.upload = next();
    else if (flag === '--seed-herd') options.seedHerd = true;
    else if (flag === '--settle') options.settleMs = Number(next());
    else if (flag === '--json') options.json = true;
    else {
      console.error(`[reachability] unknown flag ${flag}\n${usage}`);
      process.exit(2);
    }
  }
  if (options.selector === '') {
    console.error(`[reachability] --selector is required\n${usage}`);
    process.exit(2);
  }
  return options;
};

/** Press a button or link by name, the way a keeper would; false when it is not on the page. */
const press = async (page: Page, name: string): Promise<boolean> => {
  for (const role of ['button', 'link'] as const) {
    const target = page.getByRole(role, { name, exact: false }).first();
    if ((await target.count().catch(() => 0)) === 0) continue;
    if (!(await target.isVisible().catch(() => false))) continue;
    await target.click({ timeout: 8_000 }).catch(() => { /* Best-effort walk step: continue to the next target. */ });
    await page.waitForTimeout(900);
    return true;
  }
  return false;
};

/** Two rabbits through the UI, so a screen that needs a herd can be measured at all. */
const seedHerd = async (page: Page, origin: string): Promise<void> => {
  await page.goto(`${origin}/herd/`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1_200);
  for (const [name, sex] of [
    ['Reachability Buck', 'Buck'],
    ['Reachability Doe', 'Doe'],
  ] as const) {
    const opened = (await press(page, 'Register First Rabbit')) || (await press(page, 'Add Rabbit'));
    if (!opened) return;
    const dialog = page.locator('[role="dialog"]').first();
    await dialog.locator('input[id$="-name"]').first().fill(name).catch(() => { /* Best-effort walk step: continue to the next target. */ });
    await dialog.getByRole('button', { name: sex, exact: true }).first().click().catch(() => { /* Best-effort walk step: continue to the next target. */ });
    await press(page, 'Save Rabbit');
    await page.waitForTimeout(1_400);
  }
};

type Finding = {
  found: number;
  visible: boolean;
  y: number | null;
  inFirstScreen: boolean | null;
  blockers: string[];
};

/**
 * Measure the first match of a Playwright selector, so `:has-text()` and CSS both work.
 *
 * The element is measured inside the page: a closed `<details>` hides its children from layout but not
 * from the DOM, and only the DOM walk can name the group that is holding the control.
 */
const measure = async (page: Page, selector: string): Promise<Finding> => {
  const locator = page.locator(selector);
  const found = await locator.count().catch(() => 0);
  if (found === 0) return { found: 0, visible: false, y: null, inFirstScreen: null, blockers: [] };
  const handle = await locator.first().elementHandle();
  if (handle === null) return { found, visible: false, y: null, inFirstScreen: null, blockers: [] };
  const measured = await handle.evaluate((element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    const own = getComputedStyle(element);
    const blockers: string[] = [];
    let node: HTMLElement | null = element;
    while (node !== null) {
      if (node.tagName === 'DETAILS' && !(node as HTMLDetailsElement).open) {
        const summary = node.querySelector('summary');
        const label = (summary?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 90);
        blockers.push(`inside a closed <details>: ${label}`);
      }
      if (node.hasAttribute('hidden')) blockers.push('inside a hidden element');
      if (node.getAttribute('aria-hidden') === 'true') blockers.push('inside aria-hidden="true"');
      const style = getComputedStyle(node);
      if (style.display === 'none') blockers.push('inside display:none');
      if (style.visibility === 'hidden') blockers.push('inside visibility:hidden');
      node = node.parentElement;
    }
    return {
      visible: rect.width > 0 && rect.height > 0 && own.visibility !== 'hidden',
      y: Math.round(rect.top + window.scrollY),
      inFirstScreen: rect.top >= 0 && rect.bottom <= window.innerHeight,
      blockers: Array.from(new Set(blockers)),
    };
  });
  return { found, ...measured };
};

/**
 * Wait for the screen a first run has to mount before it can be measured.
 *
 * `finishGettingStarted` returns as soon as the setup heading detaches; the home route renders a moment
 * later, so a probe that measures at that instant reports NOT FOUND on a cold cache and REACHABLE on a
 * warm one. That was this probe's first false negative. Wait for the page heading to arrive and for the
 * selector to be attached, bounded, so a control that is absent is still reported as absent.
 */
const waitForScreen = async (page: Page, timeoutMs: number): Promise<boolean> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const ready = await page
      .evaluate(() => {
        const heading = document.querySelector('#page-title');
        const setup = document.querySelector('[data-getting-started-heading]');
        return heading !== null && (heading.textContent ?? '').trim() !== '' && setup === null;
      })
      .catch(() => false);
    if (ready) return true;
    await page.waitForTimeout(150);
  }
  return false;
};

const main = async (): Promise<void> => {
  const options = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error('[reachability] no dist/index.html — this probe reads the built app, so run `npm run build` first');
    process.exit(2);
  }
  applyUserFontConfig();
  const served = await serveDist(DIST);
  const browser = await launchBrowser().catch((error: unknown) => {
    console.error(`BROWSER: BLOCKED — ${browserLaunchProblem(error)}`);
    console.error(`[reachability] BLOCKED — nothing was measured; ${BROWSER_INSTALL_HINT}`);
    process.exit(2);
  });
  try {
    const context = await browser.newContext({
      viewport: { width: options.width, height: options.height },
      isMobile: options.width < 500,
      hasTouch: options.width < 500,
    });
    const page = await context.newPage();
    await installPageIdentityHelper(page);
    await page.goto(`${served.origin}${options.url}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1_200);
    await finishGettingStarted(page).catch((error: unknown) => {
      console.error(`[reachability] setup could not finish: ${firstReadableLine(error)}`);
    });
    const screenReady = await waitForScreen(page, options.settleMs);
    if (!screenReady) {
      console.error(`[reachability] the screen did not mount within ${options.settleMs} ms — the report below is about whatever was on the page`);
    }
    if (options.seedHerd) await seedHerd(page, served.origin);
    if (options.clicks.length > 0) {
      await page.goto(`${served.origin}${options.url}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1_200);
    }
    for (const name of options.clicks) {
      const pressed = await press(page, name);
      if (!pressed) console.error(`[reachability] could not press "${name}" — measuring anyway`);
    }
    // A screen that only shows a photo once one exists: a keeper presses Add Photos, picks a file,
    // and the probe then measures the photo itself rather than the button that made it.
    if (options.upload !== '') {
      const picker = page.locator('input[type=file]').first();
      if ((await picker.count().catch(() => 0)) === 0) {
        console.error('[reachability] --upload: no file input on this screen');
      } else {
        await picker.setInputFiles(options.upload).catch((error: unknown) => {
          console.error(`[reachability] --upload failed: ${firstReadableLine(error)}`);
        });
        await page.waitForTimeout(6_000);
      }
    }
    const appeared = await page
      .locator(options.selector)
      .first()
      .waitFor({ state: 'attached', timeout: options.settleMs })
      .then(() => true)
      .catch(() => false);
    const finding = await measure(page, options.selector);
    const reachable = finding.found > 0 && finding.visible && finding.blockers.length === 0;
    const firstScreenOk = options.firstScreen ? finding.inFirstScreen === true : null;
    if (options.json) {
      console.log(
        JSON.stringify(
          { url: options.url, selector: options.selector, width: options.width, reachable, firstScreenOk, ...finding },
          null,
          1
        )
      );
    } else {
      console.log(`[reachability] ${options.url} at ${options.width}px — ${options.selector}`);
      console.log(
        `[reachability] found ${finding.found}, visible ${finding.visible ? 'yes' : 'no'}, y ${finding.y ?? '—'}` +
          (options.firstScreen ? `, first screen ${finding.inFirstScreen ? 'yes' : 'no'}` : '')
      );
      if (reachable) {
        console.log('[reachability] REACHABLE — a keeper can use it without opening anything');
      } else if (finding.found === 0) {
        console.log('[reachability] NOT FOUND — no element matches that selector');
      } else {
        console.log(`[reachability] NOT REACHABLE — ${finding.blockers.join('; ') || 'not visible'}`);
      }
      if (!appeared) console.log(`[reachability] note: the selector was not attached after ${options.settleMs} ms`);
    }
    await context.close();
  } finally {
    await browser.close();
    await served.close();
  }
};

await main();
