/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The reading half of `npm run verify:offline-deep-links`. It builds the list of
 * addresses to open from the repo's own files — the deep-link allowlist, the route slugs and the
 * route titles — and turns each browser result into a pass or a named failure. No browser here, so a
 * test can check every rule without one.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helpers for `scripts/verify-offline-deep-links.ts`. The route names come from
 * `src/domain/deepLinkRoutes.ts`, the slugs from `src/domain/routePaths.ts` and the titles from
 * `ROUTE_TITLES` in `src/hooks/workspaceStore/workspaceRoutes.ts`, so a new deep link is measured by
 * the same list the app and the prerenderer use.
 */
import { routeSlugFor } from '../../src/domain/routePaths';

export interface RouteExpectation {
  /** The route name the app knows, e.g. `importExport`. */
  readonly name: string;
  /** The published path under the build's base, e.g. `/A3-5/import-export/`. */
  readonly path: string;
  /** The title `ROUTE_TITLES` gives this route. */
  readonly title: string;
}

/** `ROUTE_TITLES` as written in `workspaceRoutes.ts`; a route with no plain title is refused. */
export function parseRouteTitles(source: string): Map<string, string> {
  const block = /export const ROUTE_TITLES[^=]*=\s*\{([\s\S]*?)\n\};/.exec(source)?.[1];
  if (!block) throw new Error('src/hooks/workspaceStore/workspaceRoutes.ts has no ROUTE_TITLES block');
  const entries = [...block.matchAll(/^\s{2}'?([A-Za-z][\w-]*)'?:\s*(?:'([^']*)'|"([^"]*)")/gm)].map(
    (match) => [match[1], match[2] ?? match[3]] as const
  );
  if (entries.length === 0) throw new Error('ROUTE_TITLES holds no plain quoted title');
  return new Map(entries);
}

/** `/A3-5` + `importExport` → `/A3-5/import-export/`, the address the deploy publishes. */
export function deepLinkPath(base: string, routeName: string): string {
  const prefix = base === '' || base === '/' ? '' : `/${base.replace(/^\/+|\/+$/g, '')}`;
  return `${prefix}/${routeSlugFor(routeName)}/`;
}

/**
 * The base the build really uses, read from the asset URLs in its own `index.html`.
 *
 * The canonical link names the public site (`https://askkim.github.io/Pedigree/`), which is not the
 * same fact: a local `npm run build` writes `/assets/…` while that canonical still says `/Pedigree/`.
 * Serving at the canonical's path handed every deep link to the 404 page, so the asset prefix — the
 * thing the browser must fetch — decides where `dist/` is mounted.
 */
export function assetBaseFromIndex(html: string): string {
  const src = /<script[^>]+src="([^"]*)\/assets\//.exec(html)?.[1] ?? '';
  return src === '/' ? '' : src.replace(/\/$/, '');
}

/** Whitespace and case are not what a page's title is about; the words are. */
export function normaliseText(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}

export interface OfflineRow {
  readonly name: string;
  readonly path: string;
  readonly title: string;
  /** The `page-title` heading the page actually rendered, or `(none)`. */
  readonly heading: string;
  /** `document.title` the page actually set, or `(none)`. */
  readonly documentTitle: string;
  /** Responses that reached the network for this load. Offline, any of them is a failure. */
  readonly networkHits: number;
  readonly rendered: boolean;
}

/**
 * Why this row fails, in the words a reader acts on; empty means it passed.
 *
 * `document.title` is the route's title plus the app name, so it must start with the title. The
 * heading is the screen's own words: most screens use the title, but `Bench` reads `Bench · Rabbit`
 * and `memo` reads `Rabbit Memo Pad`, so the check asks whether the heading is that screen's — it
 * must contain the title's first word — rather than demanding one wording that the app never kept.
 */
export function rowProblems(row: OfflineRow): string[] {
  const problems: string[] = [];
  if (!row.rendered) problems.push('no page-title heading rendered');
  const title = normaliseText(row.title);
  const heading = normaliseText(row.heading);
  const firstWord = title.split(' ')[0] ?? title;
  if (row.rendered && !heading.includes(firstWord)) {
    problems.push(`heading is "${row.heading}", expected a "${row.title}" screen`);
  }
  if (row.rendered && !normaliseText(row.documentTitle).startsWith(title)) {
    problems.push(`title is "${row.documentTitle}", expected it to start with "${row.title}"`);
  }
  if (row.networkHits > 0) problems.push(`${row.networkHits} request(s) reached the network`);
  return problems;
}

export const rowPasses = (row: OfflineRow): boolean => rowProblems(row).length === 0;

/** The table the script prints, one line per deep-linkable route. */
export function renderOfflineTable(rows: readonly OfflineRow[]): string {
  const header = ['route', 'path', 'loaded', 'title', 'result'];
  const body = rows.map((row) => [
    row.name,
    row.path,
    row.rendered ? 'yes' : 'no',
    row.documentTitle || '(none)',
    rowPasses(row) ? 'PASS' : `FAIL — ${rowProblems(row).join('; ')}`,
  ]);
  const widths = header.map((cell, index) =>
    Math.max(cell.length, ...body.map((line) => line[index].length))
  );
  const line = (cells: readonly string[]) =>
    cells.map((cell, index) => (index === cells.length - 1 ? cell : cell.padEnd(widths[index]))).join('  ');
  return [line(header), line(widths.map((width) => '-'.repeat(width))), ...body.map(line)].join('\n');
}

/** The message a missing browser gets: the install command, never a skip. */
export function missingBrowserMessage(reason: string): string {
  return (
    `Chromium did not start: ${reason}. ` +
    'Install it with `npx playwright install chromium`, then its OS libraries with ' +
    '`npx playwright install --with-deps chromium`; on a host without root, ' +
    '`docs/agent/BROWSER_GATES_ROOTLESS.md` has the recipe. A missing browser is a failure, not a skip.'
  );
}
