/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A check that a switched-off screen is really gone from the built app — not
 * just from the menu.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `verify:hidden-omission` — reads the build, not the intent. Run after `npm run build`, beside
 * `verify:chunks` (both need `dist/`).
 *
 * Checks:
 * 1. `dist/hidden-omitted.json` lists exactly the hidden route ids `MODULE_STATUS` asks to drop,
 *    so a build made before the switch, or one whose plugin never ran, fails.
 * 2. No emitted asset carries an omitted screen's module name, so the screen's chunk is not served.
 * 3. The generated service worker does not precache it either, so an installed copy cannot hold
 *    the code the build was told to leave out.
 * 4. The precache entry count did not grow, and the weight it caches drops when anything is
 *    omitted — the measured numbers live in `scripts/chunk-budget.json`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { HIDDEN_MODULE_IDS } from '../src/app/moduleHiderIds';
import {
  hiddenContentModulesWithoutRoute,
  hiddenRouteIdsFor,
  parseRouteScreens,
  planHiddenOmission,
} from './hidden-omission-plan';

interface OmittedManifest {
  readonly omitted: readonly { id: string; modulePath: string; exportName: string }[];
}

interface ChunkBudget {
  readonly chunkCount: number;
  readonly precacheEntries: number;
  readonly precacheKiB: number;
}

const DIST = path.resolve('dist');
const failures: string[] = [];

function fail(message: string): void {
  failures.push(message);
}

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch {
    return null;
  }
}

const manifest = readJson<OmittedManifest>(path.join(DIST, 'hidden-omitted.json'));
const budget = readJson<ChunkBudget>(path.resolve('scripts/chunk-budget.json'));
const screenless: string[] = [];

if (!manifest) {
  fail('dist/hidden-omitted.json is missing — run `npm run build` first, or the plugin did not run.');
} else if (!budget) {
  fail('scripts/chunk-budget.json could not be read, so the precache count has no baseline.');
} else {
  const appSource = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  const parsed = parseRouteScreens(appSource);
  const expected = planHiddenOmission(
    parsed,
    hiddenRouteIdsFor(parsed.routeIds, HIDDEN_MODULE_IDS)
  );
  screenless.push(...hiddenContentModulesWithoutRoute(parsed.routeIds, HIDDEN_MODULE_IDS));
  const expectedIds = expected.map((screen) => screen.id).sort();
  const actualIds = manifest.omitted.map((screen) => screen.id).sort();

  if (expectedIds.join(',') !== actualIds.join(',')) {
    fail(
      `hidden-omitted.json lists [${actualIds.join(', ')}] but MODULE_STATUS hides [${expectedIds.join(', ')}] — rebuild after switching a module.`
    );
  }

  const assets = fs
    .readdirSync(path.join(DIST, 'assets'))
    .filter((file) => file.endsWith('.js'));
  const serviceWorker = fs.existsSync(path.join(DIST, 'sw.js'))
    ? fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8')
    : '';

  // A route imports its screen dynamically, so the stub is a chunk of its own: it carries the
  // screen's name but is a few dozen bytes. Name checks skip it; weight is the real measure below.
  const STUB_CHUNK = '_hidden-screen_';
  const precacheUrls = [...serviceWorker.matchAll(/"url":"([^"]+)"/g)].map((match) => match[1]);

  for (const screen of manifest.omitted) {
    const base = path.basename(screen.modulePath);
    const chunk = assets.find(
      (file) => !file.includes(STUB_CHUNK) && (file === `${base}.js` || file.startsWith(`${base}-`))
    );
    if (chunk) fail(`\`${screen.id}\` is hidden but its chunk still ships: assets/${chunk}`);
    const cached = precacheUrls.find(
      (url) =>
        !url.includes(STUB_CHUNK) &&
        (path.basename(url).startsWith(`${base}-`) || path.basename(url) === `${base}.js`)
    );
    if (cached) {
      fail(`\`${screen.id}\` is hidden but its chunk is still in the service-worker precache: ${cached}`);
    }
  }

  // Same reading as `verify-chunk-graph.ts`, so a run of either gate reports the same number.
  const precacheCount = precacheUrls.length;
  const precacheBytes = precacheUrls.reduce((sum, url) => {
    const file = path.join(DIST, url);
    return sum + (fs.existsSync(file) ? fs.statSync(file).size : 0);
  }, 0);
  const precacheKiB = Math.round(precacheBytes / 1024);

  if (precacheCount > budget.precacheEntries) {
    fail(
      `precache grew to ${precacheCount} entries (budget ${budget.precacheEntries}) — re-record with \`npx tsx scripts/verify-chunk-graph.ts --write-budget\` if that is intended.`
    );
  }
  if (manifest.omitted.length > 0 && precacheKiB >= budget.precacheKiB) {
    fail(
      `nothing dropped from the precache (${precacheKiB} KiB vs budget ${budget.precacheKiB} KiB): an omitted screen's weight is still being cached.`
    );
  }
  if (assets.length > budget.chunkCount) {
    fail(`emitted ${assets.length} js assets (budget ${budget.chunkCount}) — re-record the budget.`);
  }

  if (failures.length === 0) {
    // Key the summary off the hide list, not the manifest: a hidden id with no route omits no
    // screen, and calling that build "all-active" would hide a real flip in the log.
    const dropped = manifest.omitted.length;
    let outcome: string;
    if (HIDDEN_MODULE_IDS.length === 0) {
      outcome = 'nothing hidden; the build is the all-active one';
    } else if (dropped === 0) {
      outcome = `all ${HIDDEN_MODULE_IDS.length} hidden module(s) are route-less, so no screen was dropped and every screen still ships (see the WARNINGs above)`;
    } else {
      outcome = `${dropped} hidden screen(s) absent from dist and the precache (${precacheKiB} KiB precached, budget ${budget.precacheKiB})`;
    }
    console.log(
      `[verify:hidden-omission] PASS — ${outcome}; ${precacheCount}/${budget.precacheEntries} precache entries, ${assets.length}/${budget.chunkCount} chunks.`
    );
  }
}

for (const id of screenless) {
  console.warn(
    `[verify:hidden-omission] WARNING — \`${id}\` is a hidden content module with no route: its launchers are gone, but its code still ships. Only a route-backed screen can be dropped from the build.`
  );
}

if (failures.length > 0) {
  console.error(`[verify:hidden-omission] FAIL — ${failures.length} problem(s):`);
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}
