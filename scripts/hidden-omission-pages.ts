/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: decides the offline story for the app's own pages from the build itself. The
 * build says which page documents it emitted; the route list says which ones were expected; the
 * service worker says what it precaches. Nothing here reads `vite.config.ts`, so a config written in
 * any form — a spread, a `flatMap`, a helper function — changes none of these answers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `verify:hidden-omission` used to read `vite.config.ts` as text to work out the page exclusions.
 * That broke the moment the config wrote the same list as `new Set(DEEP_LINKABLE_ROUTE_NAMES.flatMap(…))`:
 * the reader recognised only `...DEEP_LINKABLE_ROUTE_NAMES.map(…)`, so it saw no exclusions and
 * reported ten real exclusions as missing. The four checks below need no config text at all:
 *
 * 1. Every page the route list expects is in the build (a prerender step that did not run).
 * 2. No page document is in the precache (the exclusion 2a23169d9 introduced is the one that
 *    matters, and a page that returns to the precache pays the install budget again).
 * 3. No page document the route list does not name (the prerender step and the route list disagree).
 * 4. Every precache entry exists on disk, so nothing here is compared against a spelling.
 *
 * The gate still reads two strings out of the config: `globPatterns`, and `globIgnores` minus its
 * page entries. The build cannot say which file it left out on purpose, so that read stays, and it
 * stays honest because the page list — the only spread entry in that array — is no longer read there.
 */

/** `['herd', …]` -> `['herd/index.html', 'import-export/index.html', 'importExport/index.html', …]`. */
export function pageDocumentPaths(routeNames: readonly string[], slugOf: (name: string) => string): string[] {
  const pages = new Set<string>();
  for (const name of routeNames) {
    pages.add(`${name}/index.html`);
    pages.add(`${slugOf(name)}/index.html`);
  }
  return [...pages].sort();
}

export interface PageDocumentView {
  /** Every file in `dist/`, relative and slash-separated. */
  readonly distFiles: readonly string[];
  /** The service worker's precache list, already stripped of a leading `./` or `/` and a query. */
  readonly precacheUrls: readonly string[];
  /** The page documents the route list expects, from `pageDocumentPaths`. */
  readonly expectedPages: readonly string[];
}

export interface PageDocumentVerdict {
  readonly failures: readonly string[];
}

/** A page document the prerender step writes: `<segment>/index.html`, one level deep. */
const PAGE_DOCUMENT = /^[^/]+\/index\.html$/;

export function checkPageDocuments(view: PageDocumentView): PageDocumentVerdict {
  const failures: string[] = [];
  const onDisk = new Set(view.distFiles);
  const cached = new Set(view.precacheUrls);
  const expected = new Set(view.expectedPages);

  for (const page of [...expected].sort()) {
    if (!onDisk.has(page)) {
      failures.push(
        `${page} is a prerendered page the route list expects, but the build did not emit it — the prerender step did not run, or a route left the list.`
      );
    }
  }

  for (const url of [...cached].sort()) {
    if (expected.has(url) || PAGE_DOCUMENT.test(url)) {
      failures.push(
        `\`${url}\` is a prerendered page and it is back in the service-worker precache — an installed copy would download text no offline open can read, and the install budget pays for it.`
      );
    }
  }

  for (const file of [...onDisk].sort()) {
    if (PAGE_DOCUMENT.test(file) && !expected.has(file)) {
      failures.push(
        `the build emitted \`${file}\`, which no route in DEEP_LINKABLE_ROUTE_NAMES accounts for — the prerender step and the route list disagree, so nothing decided that page's offline answer.`
      );
    }
  }

  for (const url of [...cached].sort()) {
    if (!onDisk.has(url)) {
      failures.push(
        `the service-worker precache lists \`${url}\`, which is not in dist/ — an installed copy would 404 on it.`
      );
    }
  }

  return { failures };
}
