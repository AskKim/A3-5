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
 * 5. No `public/` payload a hidden module owns is still in `dist/`, and the manifest records what
 *    the payload plugin removed — so a module hidden for its size is checked, not assumed.
 * 6. Every module stub the manifest records replaced a real chunk with a trivial one, and no chunk of
 *    the stubbed module is emitted or precached — so hiding a route-less module's panel is checked
 *    the same way its screen is.
 */

import fs from 'node:fs';
import path from 'node:path';
import { HIDDEN_MODULE_IDS, hiddenBuildPayloads, hiddenBuildStubs } from '../src/app/moduleHiderIds';
import { DEEP_LINKABLE_ROUTE_NAMES } from '../src/domain/deepLinkRoutes';
import { routeSlugFor } from '../src/domain/routePaths';
import { checkPageDocuments, pageDocumentPaths } from './hidden-omission-pages';
import {
  hiddenContentModulesWithoutRoute,
  hiddenRouteIdsFor,
  loadRouteSources,
  moduleKey,
  offlinePageAnswer,
  parseRouteScreens,
  planHiddenOmission,
  visibleDeepLinkRoutes,
} from './hidden-omission-plan';

interface OmittedManifest {
  readonly omitted: readonly { id: string; modulePath: string; exportName: string }[];
  readonly stubs?: readonly { id: string; modulePath: string; exportName: string }[];
  readonly payloads?: readonly { moduleId: string; path: string; bytes: number }[];
  /** `true` when `npm run build:audit` shipped every hidden module on purpose. */
  readonly auditBuild?: boolean;
  /** `true` when this build carried the dev-preview identity (`DEV_PAGES_REPO`). */
  readonly devPreview?: boolean;
}

/** A stub chunk this size or larger is carrying the module it was meant to replace. */
const STUB_MAX_BYTES = 2 * 1024;

interface ChunkBudget {
  readonly chunkCount: number;
  readonly precacheEntries: number;
  readonly precacheKiB: number;
  /** Base names (hash stripped) of chunks whose bytes are data, not code; see `verify-chunk-graph.ts`. */
  readonly dataChunks?: readonly string[];
}

const DIST = path.resolve('dist');
const failures: string[] = [];
const fileTextCache = new Map<string, string>();
function readFileOnce(file: string): string {
  const cached = fileTextCache.get(file);
  if (cached !== undefined) return cached;
  const text = fs.readFileSync(file, 'utf8');
  fileTextCache.set(file, text);
  return text;
}

function fail(message: string): void {
  failures.push(message);
}

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch {
    // Absence is the answer: missing or invalid JSON returns null.
    return null;
  }
}

/**
 * The precache was only ever a count, so a worker that precached 151 entries while missing a boot
 * chunk (or holding a stale one) passed. The set is compared against the PWA config itself —
 * `injectManifest.globPatterns` minus `globIgnores`, minus the worker — so the two declarations
 * cannot drift: a file the config says to cache but the worker does not is a screen that fails
 * offline, and a cached file the config does not intend is a stale `dist/` or an edited ignore list.
 * `maximumFileSizeToCacheInBytes` is read too, because Workbox silently skips an oversized match.
 */
function verifyPrecacheSetEquality(precacheUrls: readonly string[]): void {
  const configFile = path.resolve('vite.config.ts');
  if (!fs.existsSync(configFile)) {
    fail('vite.config.ts is missing, so the precache set cannot be compared with the PWA glob.');
    return;
  }
  const config = fs.readFileSync(configFile, 'utf8');
  // A `// …` comment inside the array carries prose, and prose carries apostrophes. A quote scan that
  // read the comments would pair a comment's apostrophe with the opening quote of the next entry and
  // silently drop that entry: a comment added beside `assets/DevelopmentRouteView-*` did exactly that
  // and this gate then reported a live chunk as intended-but-absent. Comments are stripped first, so
  // only the list's own strings are read.
  const withoutLineComments = (text: string): string =>
    text
      .split('\n')
      .map((line) => line.replace(/\/\/.*$/, ''))
      .join('\n');
  const configList = (key: string): string[] => {
    const match = new RegExp(`${key}:\\s*\\[([^\\]]*)\\]`).exec(config);
    return match
      ? [...withoutLineComments(match[1]).matchAll(/['"]([^'"]+)['"]/g)].map((entry) => entry[1])
      : [];
  };
  const globPatterns = configList('globPatterns');
  const globIgnores = configList('globIgnores');
  // The prerendered pages are decided from the build (`checkPageDocuments`), never from the config
  // text: a spread, a `flatMap` or a helper produces the same page answers, and a config written in
  // a form this reader cannot follow can no longer report a real exclusion as a missing one. What
  // stays here is the one question the build cannot answer — which dist file the config meant to
  // leave out — and it is safe to ask because the page list, the only spread entry in that array, is
  // no longer read through this reader.
  // Only the visible routes get a document: `scripts/prerender.ts` writes its pages from the same
  // list, so a hidden screen's route is expected in `dist/` by nobody.
  const pageDocuments = pageDocumentPaths(visibleDeepLinkRoutes(HIDDEN_MODULE_IDS), routeSlugFor);
  const pageSet = new Set(pageDocuments);
  for (const failure of checkPageDocuments({
    distFiles: listDistFiles(DIST),
    precacheUrls,
    expectedPages: pageDocuments,
  }).failures) {
    fail(failure);
  }
  if (globPatterns.length === 0) {
    fail('vite.config.ts declares no `injectManifest.globPatterns` — the precache contract is unreadable.');
    return;
  }
  const sizeMatch = /maximumFileSizeToCacheInBytes:\s*([\d*\s]+)/.exec(config);
  const sizeLimit = sizeMatch
    ? sizeMatch[1].split('*').reduce((product, part) => product * Number(part.trim()), 1)
    : Number.POSITIVE_INFINITY;

  const include = globPatterns.map(globToRegExp);
  const ignore = globIgnores.map(globToRegExp);
  // The plugin precaches three things the glob cannot match: the manifest it generates, and the
  // `includeAssets` entries it adds by hand (the icons and the apple-touch plate).
  const pluginAssets = new Set(['manifest.webmanifest', ...configList('includeAssets')]);
  const intended: string[] = [];
  const oversized: string[] = [];
  for (const file of listDistFiles(DIST)) {
    // The worker never precaches itself, and Workbox adds it after the manifest is injected.
    if (file === 'sw.js') continue;
    // A page document is answered by `checkPageDocuments`, including its own absence from the
    // precache: reading it here as "intended but absent" is what the config text used to decide.
    if (pageSet.has(file)) continue;
    if (!pluginAssets.has(file) && !include.some((pattern) => pattern.test(file))) continue;
    if (!pluginAssets.has(file) && ignore.some((pattern) => pattern.test(file))) continue;
    const bytes = fs.statSync(path.join(DIST, file)).size;
    if (bytes > sizeLimit) oversized.push(`${file} (${Math.round(bytes / 1024)} KiB)`);
    else intended.push(file);
  }

  const actual = precacheUrls.map((url) => url.replace(/^\.?\//, '').split('?')[0]);
  const intendedSet = new Set(intended);
  const actualSet = new Set(actual);

  for (const file of intended) {
    if (!actualSet.has(file)) {
      fail(
        `\`${file}\` matches the PWA precache glob but is not in the service-worker precache — it would not work offline.`
      );
    }
  }
  for (const url of actualSet) {
    if (!intendedSet.has(url)) {
      fail(
        `the service-worker precache holds \`${url}\`, which the PWA glob does not intend (a stale dist/ or an edited globIgnores) — rebuild and check.`
      );
    }
    if (!fs.existsSync(path.join(DIST, url))) {
      fail(
        `the service-worker precache lists \`${url}\`, which is not in dist/ — an installed copy would 404 on it.`
      );
    }
  }
  for (const file of oversized) {
    console.warn(
      `[verify:hidden-omission] WARNING — \`${file}\` matches the precache glob but exceeds maximumFileSizeToCacheInBytes, so Workbox skips it.`
    );
  }
  // Every excluded page still has to be answerable offline. Its own document is the first answer;
  // the precached landing shell the worker resolves a route from is the second. Neither is a fail.
  const workerFile = path.join(DIST, 'sw.js');
  const worker = fs.existsSync(workerFile) ? readFileOnce(workerFile) : '';
  const navigationFallback =
    worker.includes('registerRoute') && worker.includes('navigate') && worker.includes('404.html');
  const landingShell = actualSet.has('index.html');
  for (const page of pageDocuments) {
    const answer = offlinePageAnswer(page, actual, landingShell, navigationFallback);
    if (answer === 'unanswered') {
      fail(
        `\`${page}\` is left out of the precache, and neither the landing shell nor the worker's navigation fallback answers it — an offline open of that page would fail.`
      );
    }
  }

  if (intended.length === 0) {
    fail('the PWA precache glob matches no file in dist/ — the glob or the build output changed.');
  }
}

function listDistFiles(dir: string, prefix = ''): string[] {
  const found: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...listDistFiles(path.join(dir, entry.name), relative));
    else found.push(relative);
  }
  return found;
}

/** The subset of glob syntax vite-plugin-pwa's glob list uses: `**`, `*`, `?` and `{a,b}`. */
function globToRegExp(glob: string): RegExp {
  let source = '';
  for (let index = 0; index < glob.length; index += 1) {
    const char = glob[index];
    if (char === '*') {
      if (glob[index + 1] === '*') {
        index += 1;
        if (glob[index + 1] === '/') {
          index += 1;
          source += '(?:.*/)?';
        } else {
          source += '.*';
        }
      } else {
        source += '[^/]*';
      }
      continue;
    }
    if (char === '{') {
      const end = glob.indexOf('}', index);
      // An unmatched brace is escaped rather than swallowed: without this the loop would step back
      // to `index = -1` and never finish, hanging the gate on a config typo.
      if (end === -1) {
        source += '\\{';
        continue;
      }
      const alternatives = glob.slice(index + 1, end).split(',');
      source += `(?:${alternatives.map((part) => part.replace(/[.+^$()|[\]\\]/g, '\\$&')).join('|')})`;
      index = end;
      continue;
    }
    if (char === '?') {
      source += '[^/]';
      continue;
    }
    source += /[.+^$()|[\]\\]/.test(char) ? `\\${char}` : char;
  }
  return new RegExp(`^${source}$`);
}

const manifest = readJson<OmittedManifest>(path.join(DIST, 'hidden-omitted.json'));
const budget = readJson<ChunkBudget>(path.resolve('scripts/chunk-budget.json'));
const screenless: string[] = [];

if (!manifest) {
  fail('dist/hidden-omitted.json is missing — run `npm run build` first, or the plugin did not run.');
} else if (!budget) {
  fail('scripts/chunk-budget.json could not be read, so the precache count has no baseline.');
} else {
  // `npm run build:audit` ships hidden modules on purpose so they stay auditable. Assert the
  // opposite of an omission build — nothing omitted, every declared payload present — and say so
  // loudly: the precache and budget numbers belong to the release build and are not asserted here.
  if (manifest.auditBuild === true) {
    if (manifest.omitted.length > 0 || (manifest.stubs ?? []).length > 0) {
      fail(
        'hidden-omitted.json marks an audit build but also records omitted screens or stubs — a build cannot be both.'
      );
    }
    for (const payload of hiddenBuildPayloads(HIDDEN_MODULE_IDS)) {
      if (!fs.existsSync(path.join(DIST, payload.path))) {
        fail(
          `audit build: \`${payload.moduleId}\` is still hidden, so its payload should be present for inspection, but ${payload.path}/ is missing.`
        );
      }
    }
    if (failures.length > 0) {
      console.error(`[verify:hidden-omission] FAIL — ${failures.length} problem(s):`);
      for (const message of failures) console.error(`  - ${message}`);
      process.exit(1);
    }
    console.log(
      `[verify:hidden-omission] PASS — AUDIT build: ${HIDDEN_MODULE_IDS.length} hidden module(s) shipped on purpose (${HIDDEN_MODULE_IDS.join(', ') || 'none'}) so they stay auditable; omission and precache budgets are not asserted.`
    );
    process.exit(0);
  }

  const parsed = parseRouteScreens(loadRouteSources(process.cwd()));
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
    ? readFileOnce(path.join(DIST, 'sw.js'))
    : '';

  // A route imports its screen dynamically, so the placeholder is a chunk of its own: every omitted
  // screen in a build shares one, so this is one few-dozen-byte file whatever the hide list. Name
  // checks skip it; weight is the real measure below.
  const STUB_CHUNK = '_hidden-screen_';
  const precacheUrls = [...serviceWorker.matchAll(/"url":"([^"]+)"/g)].map((match) => match[1]);

  for (const screen of manifest.omitted) {
    const base = moduleKey(path.basename(screen.modulePath));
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

  // The asset half: a hidden module's own `public/` files must be gone from `dist/`, and the
  // manifest must say so, so a folder that was never generated cannot pass as "removed".
  const declaredPayloads = hiddenBuildPayloads(HIDDEN_MODULE_IDS);
  const recordedPayloads = manifest.payloads ?? [];
  for (const payload of declaredPayloads) {
    if (fs.existsSync(path.join(DIST, payload.path))) {
      fail(`\`${payload.moduleId}\` is hidden but its build payload still ships: ${payload.path}/`);
    }
    if (!recordedPayloads.some((record) => record.path === payload.path)) {
      fail(
        `hidden-omitted.json does not record the removed payload "${payload.path}" — rebuild after switching \`${payload.moduleId}\`.`
      );
    }
  }

  // The code half for a route-less module: its panel is redirected to a stub, so the module's own
  // chunk must be gone and the stand-in must be trivial. The panel merges into its importer's chunk
  // rather than emitting one of its own, so "the chunk is absent" only proves the redirect ran when
  // the module used to have a chunk — the applied-stub record is what proves it for an inlined panel.
  const declaredStubs = hiddenBuildStubs(HIDDEN_MODULE_IDS);
  const recordedStubs = manifest.stubs ?? [];
  const declaredStubKeys = new Set(
    declaredStubs.map((stub) => `${stub.moduleId}:${stub.modulePath}`)
  );

  for (const recorded of recordedStubs) {
    if (!declaredStubKeys.has(`${recorded.id}:${recorded.modulePath}`)) {
      fail(
        `hidden-omitted.json records a stub for "${recorded.modulePath}" that MODULE_BUILD_STUBS no longer declares for \`${recorded.id}\` — rebuild.`
      );
    }
    const base = moduleKey(path.basename(recorded.modulePath));
    const chunk = assets.find(
      (file) => !file.includes(STUB_CHUNK) && (file === `${base}.js` || file.startsWith(`${base}-`))
    );
    if (chunk) {
      fail(`\`${recorded.id}\` names "${base}" as a stub, but its chunk still ships: assets/${chunk}`);
    }
    const cached = precacheUrls.find(
      (url) =>
        !url.includes(STUB_CHUNK) &&
        (path.basename(url).startsWith(`${base}-`) || path.basename(url) === `${base}.js`)
    );
    if (cached) {
      fail(`\`${recorded.id}\` names "${base}" as a stub, but its chunk is still precached: ${cached}`);
    }
    // A lazy import (every route screen) gets a stub chunk of its own; a static one (a panel mounted by
    // an active screen) is inlined into its importer, so absence proves nothing and the applied-stub
    // record above is the proof. When a stub chunk does exist it must be trivial.
    const stubChunk = assets.find((file) =>
      file.startsWith(`${STUB_CHUNK}${recorded.exportName}-`)
    );
    if (stubChunk !== undefined) {
      const stubBytes = fs.statSync(path.join(DIST, 'assets', stubChunk)).size;
      if (stubBytes > STUB_MAX_BYTES) {
        fail(
          `the stub standing in for ${recorded.exportName} is ${stubBytes} bytes — a stub that size is carrying the module it replaced.`
        );
      }
    }
  }

  for (const declared of declaredStubs) {
    if (recordedStubs.some((recorded) => recorded.modulePath === declared.modulePath)) continue;
    console.warn(
      `[verify:hidden-omission] WARNING — "${declared.modulePath}" is declared in MODULE_BUILD_STUBS for \`${declared.moduleId}\`, but nothing imported it in this build, so no stub was applied (its importer may itself be omitted).`
    );
  }

  // The crawl half: a hidden deep-linkable screen must leave the public surface too. The screen
  // chunk can be gone while `dist/<id>/index.html`, its sitemap entry and a nav link on every other
  // page still advertise it — hiding nothing on this build, so the checks are skipped then.
  const hiddenDeepLinks = HIDDEN_MODULE_IDS.filter((id) =>
    (DEEP_LINKABLE_ROUTE_NAMES as readonly string[]).includes(id)
  );
  if (hiddenDeepLinks.length > 0) {
    const sitemapText = fs.existsSync(path.join(DIST, 'sitemap.xml'))
      ? fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8')
      : '';
    const htmlPages = [
      'index.html',
      ...fs
        .readdirSync(DIST, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(DIST, entry.name, 'index.html')))
        .map((entry) => `${entry.name}/index.html`),
    ];
    const htmlText = new Map(
      htmlPages.map((page) => [page, fs.readFileSync(path.join(DIST, page), 'utf8')])
    );
    for (const id of hiddenDeepLinks) {
      if (fs.existsSync(path.join(DIST, id, 'index.html'))) {
        fail(`\`${id}\` is hidden but its prerendered page still ships: ${id}/index.html`);
      }
      if (sitemapText.includes(`/${id}/</loc>`)) {
        fail(`\`${id}\` is hidden but the sitemap still lists ${id}/`);
      }
      const linkPattern = new RegExp(`href="[^"]*/${id}/`);
      for (const page of htmlPages) {
        const html = htmlText.get(page) ?? '';
        if (linkPattern.test(html)) {
          fail(`\`${id}\` is hidden but ${page} still links to its path`);
        }
      }
    }
  }

  // Same reading as `verify-chunk-graph.ts`, so a run of either gate reports the same number: a
  // declared data chunk is bounded by its own derived ceiling, so its bytes stay out of the code
  // budget here too. Comparing the raw total against the code-only budget failed every flip that
  // omitted a screen, by the size of the prompt prose alone.
  const dataChunkNames = budget.dataChunks ?? [];
  const chunkBaseName = (file: string) => file.replace(/-[A-Za-z0-9_-]{8}\.js$/, '');
  const isDataChunkUrl = (url: string) =>
    dataChunkNames.some((name) => chunkBaseName(path.basename(url)).startsWith(name));
  const precacheCount = precacheUrls.length;
  const precacheBytes = precacheUrls.reduce((sum, url) => {
    if (isDataChunkUrl(url)) return sum;
    const file = path.join(DIST, url);
    return sum + (fs.existsSync(file) ? fs.statSync(file).size : 0);
  }, 0);
  const precacheKiB = Math.round(precacheBytes / 1024);

  verifyPrecacheSetEquality(precacheUrls);

  if (precacheCount > budget.precacheEntries) {
    fail(
      `precache grew to ${precacheCount} entries (budget ${budget.precacheEntries}) — re-record with \`npx tsx scripts/verify-chunk-graph.ts --write-budget\` if that is intended.`
    );
  }
  if (manifest.omitted.length > 0 && precacheKiB > budget.precacheKiB) {
    fail(
      `hiding added weight: the precache is ${precacheKiB} KiB against the all-active budget of ${budget.precacheKiB} KiB, so the stub moved shared code into duplicated chunks instead of removing it — measure this flip before shipping it.`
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
    } else if (dropped === 0 && declaredPayloads.length > 0) {
      const payloadKiB = Math.round(
        recordedPayloads.reduce((sum, record) => sum + record.bytes, 0) / 1024
      );
      const stubbed = recordedStubs.length === 0 ? '' : `, and ${recordedStubs.length} module stub(s) replaced code`;
      outcome = `no hidden module owns a screen, but ${declaredPayloads.length} hidden payload(s) left dist/ (${payloadKiB} KiB: ${declaredPayloads.map((payload) => payload.path).join(', ')})${stubbed}`;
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
