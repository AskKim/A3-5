/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Twelve screens cannot be opened from a link. Each one is opened here the way a
 * keeper opens it: the sweep imports one small workspace, clicks the screen's own door, and measures it
 * at 400% zoom, at 200% zoom and on a 390px phone. The browser is thrown away after the route, so no
 * record outlives the run.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * In-app half of `scripts/verify-reflow-browser.ts`.
 *
 * `DEEP_LINKABLE_ROUTE_NAMES` is deliberately narrow, so `?route=` cannot open a screen that needs a
 * record. Those routes are not unreachable — they have doors — so this module opens each one through
 * its own control and measures it. Every route is opened on a workspace seeded from
 * `scripts/fixtures/reflow-seed.json`, one small backup in the app's own export format (2 animals and
 * one record per family, ~12 KB). The fixture is imported through Import / Export's own Merge input,
 * so nothing here builds sample data or assumes the sample herd exists.
 *
 * A route whose door is not on the screen is a failure with the step named, not a skip: the sweep
 * counts only the routes it measured, and the summary names any route it could not open, with why.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Page } from 'playwright';
import {
  blankRouteProblem,
  type RenderSample,
} from './reflow-browser-sample';
import { finishGettingStarted, firstReadableLine, launchBrowser } from './browser-harness';

export const SEED_FIXTURE = path.join(process.cwd(), 'scripts/fixtures/reflow-seed.json');

/**
 * A copy of the seed with every animal lifted out, written beside the run and never into the repo.
 *
 * Some doors live on a species that holds no animals — Genetics Lab is one — so a sweep that only
 * seeds animals can never press them. The records that are not animals stay, so the screen under
 * test still has its species, settings and cages.
 */
export const emptySpeciesSeed = (): string => {
  const seed = JSON.parse(fs.readFileSync(SEED_FIXTURE, 'utf8')) as Record<string, unknown>;
  const out = path.join(os.tmpdir(), 'reflow-seed-empty-species.json');
  fs.writeFileSync(
    out,
    JSON.stringify(
      { ...seed, animals: [], animalPhotos: [], breedings: [], tasks: [], shows: [], journalEntries: [] },
      null,
      2
    )
  );
  return out;
};

/**
 * The browser-local module overrides the audit half turns on.
 *
 * `npm run build:audit` ships these five screens, but runtime gating still reads `MODULE_STATUS`, so
 * the audit build answers `?route=` with the dashboard and mounts no card until the app's own sandbox
 * override (`pedigree.dev.moduleStatusOverrides.v1`) says `active`. The key and the `active` word are
 * the app's, not the gate's: `setSandboxModuleOverride` writes exactly this shape.
 */
export const AUDIT_MODULE_OVERRIDES: Readonly<Record<string, 'active'>> = Object.freeze({
  feed: 'active',
  crm: 'active',
  judge: 'active',
  genetics: 'active',
  calendar: 'active',
  // The Admin cluster needs the same word, or the sweep cannot open the room it is about: its four
  // doors (Admin itself, Prompts directory, Suggestion backlog, Workflows) render only while `admin`
  // reads `active`, and the audit build ships their code without switching them on. This is the
  // measuring build only — the switch in `src/app/moduleHiderIds.ts` and every keeper build keep
  // `admin` hidden, and `prompts`, `suggestions` and `workflows` are already `active` modules whose
  // routes are gated by their owner.
  admin: 'active',
});

export const MODULE_OVERRIDE_STORAGE_KEY = 'pedigree.dev.moduleStatusOverrides.v1';

/** One press in a route's door: a key, or a control found by its visible name. */
export type DoorStep = { key: string } | { text: RegExp };

export type AppRoutePlan = {
  route: string;
  /** The steps that open the screen from a workspace that is already on Home. */
  steps: readonly DoorStep[];
  /** What the record in the fixture is there for. */
  uses: string;
  /**
   * Which seeded state this screen's door needs. `empty-species` imports the same fixture with its
   * animals lifted out, because some doors exist only on a species that holds no animals — the
   * Genetics Lab button is one of them, and the sweep cannot press a door the app is not showing.
   */
  seed?: 'default' | 'empty-species';
  /**
   * Set when the app has no working door for this screen. The sweep then names the limit in one line
   * instead of pressing a control that is not there, and never counts the route as measured.
   */
  limit?: string;
};

/**
 * The twelve screens `?route=` will not open, and the door each one actually has.
 *
 * Order matters: a key press runs on the current screen, a text step clicks the first control whose
 * text matches. `calendar` is listed with the steps a keeper would try; if the app has no door for it,
 * the sweep says so in one line instead of counting it.
 */
export const APP_ROUTE_PLANS: readonly AppRoutePlan[] = [
  { route: 'tasks', steps: [{ text: /^Open Chores/ }], uses: 'one open chore' },
  { route: 'shows', steps: [{ text: /^Cages \/ Shows/ }], uses: 'one show with one entry' },
  { route: 'feed', steps: [{ text: /^Feed & Lot Ledger/ }], uses: 'one feed batch and one allocation' },
  { route: 'crm', steps: [{ text: /^Client CRM & Deposits/ }], uses: 'one client and one waitlist entry' },
  { route: 'judge', steps: [{ text: /^Judge's Notebook/ }], uses: 'one judging assignment' },
  { route: 'development', steps: [{ key: 's' }, { text: /^Developer$/ }], uses: 'no record — a tool screen' },
  { route: 'admin', steps: [{ key: 's' }, { text: /^Admin$/ }], uses: 'no record — a tool screen' },
  {
    route: 'prompts',
    steps: [{ key: 's' }, { text: /^Admin$/ }, { text: /^Prompts directory/ }],
    uses: 'no record — a tool screen',
  },
  {
    route: 'suggestions',
    steps: [{ key: 's' }, { text: /^Admin$/ }, { text: /^Suggestion backlog/ }],
    uses: 'no record — a tool screen',
  },
  {
    route: 'workflows',
    steps: [{ key: 's' }, { text: /^Admin$/ }, { text: /^Workflows/ }],
    uses: 'no record — a tool screen',
  },
  {
    route: 'calendar',
    steps: [{ text: /^Cages \/ Shows/ }, { text: /Calendar/i }],
    uses: 'one dated chore',
    limit:
      'not shipped, by decision — Calendar stays `hidden` with the other four MVP-cut screens. Those five are not a bundle and nothing requires them to return together (`2026-12-14-five-hidden-modules-are-not-a-bundle` in `docs/decisions/decisions.json`), so this one returns only with its own proof. It has no door on purpose, so this is a cut screen and not a hole; the door arrives with the module',
  },
  {
    route: 'genetics',
    steps: [{ text: /^Genetics Lab$/ }],
    uses: 'no animals, so the hub shows the empty-species panel that carries the door',
    seed: 'empty-species',
  },
];

/** The same layout measurement the deep-link half takes, in one place so the two halves agree. */
export const measureLayout = (page: Page): Promise<{
  clipped: string[];
  scroll: [number, number];
  viewport: number;
  render: RenderSample;
  title: string;
}> =>
  page.evaluate(() => {
    const doc = document.documentElement;
    const viewport = window.innerWidth;
    const scrollable = (element: Element): boolean => {
      let node = element.parentElement;
      while (node) {
        const style = getComputedStyle(node);
        if ((style.overflowX === 'auto' || style.overflowX === 'scroll') && node.scrollWidth > node.clientWidth) {
          return true;
        }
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

/**
 * Import the seed fixture through Import / Export's Merge input and wait for the merge to land.
 *
 * A merge reports itself in the hub's own banner (`… sync complete: +N added …`), which is a better
 * signal than a fixed wait: the records exist before the door is pressed.
 */
export const seedWorkspace = async (page: Page, origin: string, fixture: string = SEED_FIXTURE): Promise<void> => {
  await page.goto(`${origin}/?route=importExport`, { waitUntil: 'load', timeout: 30_000 });
  // The hub may still be mounting; the import input below is the real readiness check.
  await page.waitForSelector('#main-content', { timeout: 15_000 }).catch(() => undefined);
  await finishGettingStarted(page);
  const input = page.locator('input[type="file"][accept*=".json"]').first();
  await input.setInputFiles(fixture, { timeout: 15_000 });
  const confirm = page.getByRole('button', { name: /Confirm & Merge Into Workspace/i }).first();
  await confirm.click({ timeout: 15_000 });
  // The banner is a courtesy, not the contract: the door's own title check proves the merge landed.
  await page
    .getByText(/sync complete/i)
    .first()
    .waitFor({ state: 'visible', timeout: 20_000 })
    .catch(() => undefined);
};

/**
 * Run a route's door from Home. Returns null when the screen under test is showing, or the step that
 * failed so the report names the door rather than a timeout.
 */
export const openAppRoute = async (page: Page, plan: AppRoutePlan, screen: string, origin: string): Promise<string | null> => {
  // No dialog is open on arrival, so a failed Escape costs nothing.
  await page.keyboard.press('Escape').catch(() => undefined);
  // The species dashboard is where the doors live: it carries the pulse strip, and a click keeps the
  // species this workspace has selected, which a fresh `?route=dashboard` load does not.
  const dashboardButton = page.getByRole('button', { name: 'Dashboard', exact: true }).first();
  if ((await dashboardButton.count()) > 0) {
    // A header that does not answer is followed by the URL load below, so this press is best-effort.
    await dashboardButton.click({ timeout: 8_000 }).catch(() => undefined);
  } else {
    // A refused load is reported by the door step that then fails, which names the screen it saw.
    await page.goto(`${origin}/?route=dashboard`, { waitUntil: 'load', timeout: 30_000 }).catch(() => undefined);
  }
  // Readiness is the door's own title check; a missing shell shows up there by name.
  await page.waitForSelector('#main-content', { timeout: 15_000 }).catch(() => undefined);
  await page.waitForTimeout(900);
  for (const [index, step] of plan.steps.entries()) {
    try {
      if ('key' in step) {
        await page.keyboard.press(step.key);
      } else {
        await page.getByRole('button', { name: step.text }).first().click({ timeout: 8_000 });
      }
    } catch (error) {
      // Reported by name below with the screen and its buttons, so nothing is swallowed here.
      const seen = await page
        .evaluate(() =>
          Array.from(document.querySelectorAll('#main-content button'))
            .map((el) => (el.textContent ?? '').replace(/\s+/g, ' ').trim())
            .filter((text) => text.length > 1 && text.length < 40)
            .slice(0, 8)
        )
        .catch(() => [] as string[]);
      return `door step ${index + 1} of ${plan.steps.length} did not run on "${await page.title()}" (buttons there: ${seen.join(' | ')}) — ${firstReadableLine(error)}`;
    }
    await page.waitForTimeout(900);
  }
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    if ((await page.title()).startsWith(screen)) return null;
    await page.waitForTimeout(150);
  }
  return `the app stayed on "${await page.title()}" instead of the "${screen}" screen`;
};

/** What one route reported at one width. */
export type AppRouteReading = {
  viewportLabel: string;
  title: string;
  problems: string[];
};

/** Open one route once and measure it at each width, then throw the browser away. */
export const measureAppRoute = async (
  origin: string,
  plan: AppRoutePlan,
  screen: string,
  viewports: readonly { label: string; cssWidth: number; cssHeight: number; devicePixelRatio: number }[],
  audit = false
): Promise<{ opened: string | null; readings: AppRouteReading[] }> => {
  const fixture = plan.seed === 'empty-species' ? emptySpeciesSeed() : SEED_FIXTURE;
  const browser = await launchBrowser();
  const readings: AppRouteReading[] = [];
  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    await page.addInitScript('globalThis.__name = globalThis.__name || ((fn) => fn);');
    if (audit) {
      await page.addInitScript(
        (payload) => {
          window.localStorage.setItem(payload.key, JSON.stringify(payload.overrides));
        },
        { key: MODULE_OVERRIDE_STORAGE_KEY, overrides: AUDIT_MODULE_OVERRIDES }
      );
    }
    const routeErrors: string[] = [];
    page.on('pageerror', (error) => routeErrors.push(String(error).split('\n')[0].slice(0, 160)));
    await seedWorkspace(page, origin, fixture);
    const opened = await openAppRoute(page, plan, screen, origin);
    if (opened) return { opened, readings };
    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.cssWidth, height: viewport.cssHeight });
      await page.waitForTimeout(500);
      const result = await measureLayout(page);
      const problems: string[] = [];
      const blank = blankRouteProblem(result.render);
      if (blank) problems.push(`rendered nothing — ${blank}`);
      if (routeErrors.length > 0) problems.push(`uncaught error while rendering — ${routeErrors[0]}`);
      if (result.scroll[0] > result.scroll[1] + 1) {
        problems.push(`the document scrolls horizontally (${result.scroll[0]}px of content in ${result.scroll[1]}px)`);
      }
      if (result.clipped.length > 0) problems.push(`content past the viewport — ${result.clipped.join(', ')}`);
      readings.push({ viewportLabel: viewport.label, title: result.title, problems });
    }
    return { opened: null, readings };
  } finally {
    // The browser is thrown away either way; a close failure on a crashed page says nothing new.
    await browser.close().catch(() => undefined);
  }
};
