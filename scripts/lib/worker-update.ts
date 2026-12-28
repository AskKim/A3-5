/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The rules behind "does a keeper's copy pick up a new build?". They read the
 * two versions' pages and caches and say, in a table, whether the update arrived, whether the old
 * copy came back, and what a first visit does when the worker cannot install. Pure on purpose, so a
 * test can prove each answer without a browser.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure half of `npm run check:worker-update` (`scripts/check-worker-update.ts` drives the browser).
 *
 * The marker: version B is the same tree with one visible word changed, the Getting Started heading
 * gaining ` (second build)`. A fresh profile opens that screen first, so the word is on the page
 * before any route is chosen, and it reaches the `h1`, the `document.title` and the precache.
 *
 * One reload serving the old build is correct, not a defect: that navigation's response comes from
 * the old worker, and the new worker installs after it. The check therefore fails only on what is
 * actually wrong — still old after the second reload, the old build returning after the new one is up,
 * two revisions of the shell left in the cache, a deep link that no longer opens, or a blank page when
 * the worker cannot install.
 */

/** One line of the update table. */
export interface UpdateRow {
  question: string;
  answer: string;
  pass: boolean;
}

/** The Getting Started heading, with the build marker added; nothing else in the file changes. */
export function markSecondBuild(source: string, marker = '(second build)'): string {
  return source.replace('Welcome to The Free Pedigree Project', `Welcome to The Free Pedigree Project ${marker}`);
}

/** True when the page in hand is the second build's page. */
export function isSecondBuild(text: string, marker = 'second build'): boolean {
  return text.includes(marker);
}

/** The caches workbox-precaching owns; the app's own runtime caches are not update proof. */
export function precacheCacheNames(keys: string[]): string[] {
  return keys.filter((key) => /workbox-precache/.test(key));
}

/** What the update set was observed to contain after the update. */
export interface UpdateSetObservation {
  /** The origin both builds are served from, e.g. `http://127.0.0.1:47831`. */
  origin: string;
  /** The build base; `/` for this repo (the checklist's `/app/` becomes `/`). */
  basePath?: string;
  /** The app shell entry chunk from the second build's `build.json`. */
  shellEntry: string;
  /** Precache entry URLs read from Cache storage after the update. */
  precacheEntryUrls: string[];
  /** Every cache name the page can see after the update. */
  cacheNames: string[];
  /** `navigator.serviceWorker.controller.scriptURL` after the update. */
  controllerScriptUrl: string;
  /** True when the landing route opened on the second build after the update. */
  landingRouteOpened: boolean;
  /** True when the second build emitted its own `sw.js`. */
  workerFilePresent: boolean;
}

/**
 * The seven update-set items this repo must keep. The checklist names `/app/` and `offline.html`;
 * this repo builds at `/` and serves `404.html` as its offline fallback (`src/sw.ts`), so these are
 * the repo's real names. Returns the missing items; an empty list means all seven are present.
 */
export function missingUpdateSetItems(observation: UpdateSetObservation): string[] {
  const base = observation.basePath ?? '/';
  const scope = base.endsWith('/') ? base : `${base}/`;
  const pathOf = (url: string): string => {
    try {
      return new URL(url).pathname;
    } catch {
      // A key that is not a URL cannot be any required entry; it is reported as missing, not hidden.
      return '';
    }
  };
  const precached = new Set(observation.precacheEntryUrls.map(pathOf));
  const expectedCache = `workbox-precache-v2-${observation.origin}${scope}`;
  const workerScript = `${scope}sw.js`;
  const entry = observation.shellEntry.trim().replace(/^\/+/, '');
  const missing: string[] = [];
  if (!observation.landingRouteOpened) missing.push(scope);
  if (!precached.has(`${scope}index.html`)) missing.push(`${scope}index.html`);
  if (!observation.workerFilePresent || pathOf(observation.controllerScriptUrl) !== workerScript) {
    missing.push(workerScript);
  }
  if (!precached.has(`${scope}manifest.webmanifest`)) missing.push(`${scope}manifest.webmanifest`);
  if (!precached.has(`${scope}404.html`)) missing.push(`${scope}404.html`);
  if (entry === '' || !precached.has(`${scope}${entry}`)) {
    missing.push(entry === '' ? 'app shell entry' : `${scope}${entry}`);
  }
  if (!observation.cacheNames.includes(expectedCache)) missing.push(expectedCache);
  return missing;
}

/**
 * How many distinct revisions one URL holds. Workbox keys an entry as
 * `<url>?__WB_REVISION__=<hash>`, so two builds' copies of the same file appear as two keys.
 */
export function revisionsOf(entryUrls: string[], url: string): number {
  const wanted = entryUrls.filter((entry) => entry.split('?')[0].endsWith(url));
  return new Set(wanted.map((entry) => entry.split('__WB_REVISION__=')[1] ?? '')).size;
}

/**
 * Revisions of the landing shell only. A deep link's prerendered page (`import-export/index.html`)
 * is a different page that happens to end the same way, so counting it would report a cache that
 * grew when nothing had.
 */
export function landingShellRevisions(entryUrls: string[], basePath = '/'): number {
  const shellPath = `${basePath.endsWith('/') ? basePath : `${basePath}/`}index.html`;
  const candidate = (entry: string): boolean => {
    try {
      return new URL(entry).pathname === shellPath;
    } catch {
      // A key that is not a URL cannot be the shell; it is not a claim about the cache either.
      return false;
    }
  };
  return new Set(
    entryUrls.filter(candidate).map((entry) => entry.split('__WB_REVISION__=')[1] ?? '')
  ).size;
}

/** The table's rows, with the verdict each answer earns. */
export function updateRows(input: {
  /** The heading after each reload, in order, once the second build is being served. */
  headingsAfterUpdate: string[];
  precacheRevisionsOfShell: number;
  /** Requirements of the update set that were absent after the update. */
  missingUpdateEntries: string[];
  offlineRoutesOpen: number;
  offlineRoutesTried: number;
  offlineOnSecondBuild: boolean;
  firstVisitRendered: boolean;
  firstVisitConsoleErrors: string[];
}): UpdateRow[] {
  const seen = input.headingsAfterUpdate;
  const firstNew = seen.findIndex((heading) => isSecondBuild(heading));
  const secondReloadNew = seen.length > 1 && isSecondBuild(seen[1]);
  const afterFirstNew = firstNew === -1 ? [] : seen.slice(firstNew);
  const returnedOld = afterFirstNew.some((heading) => !isSecondBuild(heading));
  const reloadAnswer = seen
    .map((heading, index) => `reload ${index + 1}: ${isSecondBuild(heading) ? 'new' : 'old'}`)
    .join(', ');
  return [
    {
      question: 'New version on a normal reload, then on a second reload',
      answer: reloadAnswer || 'no reload recorded',
      pass: secondReloadNew,
    },
    {
      question: 'Old version after the new one has arrived',
      answer:
        firstNew === -1
          ? 'never arrived'
          : returnedOld
            ? `yes — the old build came back on reload ${seen.indexOf(seen[afterFirstNew.findIndex((heading) => !isSecondBuild(heading))]) + 1}`
            : 'no',
      pass: firstNew !== -1 && !returnedOld,
    },
    {
      question: 'Precache after the update',
      answer:
        input.precacheRevisionsOfShell > 1
          ? `${input.precacheRevisionsOfShell} revisions of the shell — the old one stayed`
          : input.missingUpdateEntries.length > 0
            ? `one revision of the shell, but the update set is missing: ${input.missingUpdateEntries.join(', ')}`
            : 'one revision of the shell — the old one was cleaned out',
      pass: input.precacheRevisionsOfShell <= 1 && input.missingUpdateEntries.length === 0,
    },
    {
      question: 'Offline deep links after the update',
      answer:
        input.offlineRoutesTried === 0
          ? 'no route tried'
          : `${input.offlineRoutesOpen} of ${input.offlineRoutesTried} open, all on the ${
              input.offlineOnSecondBuild ? 'second' : 'first'
            } build`,
      pass: input.offlineRoutesTried > 0 && input.offlineRoutesOpen === input.offlineRoutesTried,
    },
    {
      question: 'First visit when the worker cannot install',
      answer: input.firstVisitRendered
        ? `page renders; ${input.firstVisitConsoleErrors.length} console error(s) named`
        : `page does not render${
            input.firstVisitConsoleErrors[0] ? ` — ${input.firstVisitConsoleErrors[0]}` : ''
          }`,
      pass: input.firstVisitRendered,
    },
  ];
}

/** A fixed-width table a reader can scan without a Markdown renderer. */
export function renderTable(rows: UpdateRow[]): string {
  const width = Math.max(...rows.map((row) => row.question.length));
  const header = `${'question'.padEnd(width)}  answer`;
  const lines = [header, `${'-'.repeat(width)}  ${'-'.repeat(40)}`];
  for (const row of rows) {
    lines.push(`${row.question.padEnd(width)}  ${row.pass ? 'PASS' : 'FAIL'} — ${row.answer}`);
  }
  return lines.join('\n');
}

/** The pass or fail line, mine to word once. */
export function summary(rows: UpdateRow[]): { ok: boolean; line: string } {
  const failed = rows.filter((row) => !row.pass);
  if (failed.length === 0) {
    return { ok: true, line: 'PASS — a keeper picks up the new build and nothing old is kept' };
  }
  return {
    ok: false,
    line: `FAIL — ${failed.length} of ${rows.length} update question(s) answered wrongly: ${failed
      .map((row) => row.question)
      .join('; ')}`,
  };
}
