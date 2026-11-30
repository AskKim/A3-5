/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads `src/App.tsx` and works out which screen belongs to each route, so a
 * hidden module's screen can be swapped for an empty one at build time.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The pure half of `vite-plugin-omit-hidden-screens.ts`: parse App.tsx once, map route id →
 * `{ component, modulePath, exportName }`, and decide which hidden ids can be omitted.
 *
 * Parsing the file (rather than keeping a second route→screen table) is the owner's decision
 * recorded in the handoff: `ROUTES` is the one source of truth for route ids, and
 * `src/app/__tests__/hiddenOmissionPlan.test.ts` fails when a route has no parseable screen, so a
 * new screen cannot be silently un-omittable.
 *
 * `src/App.tsx` is never edited: it is read at build time precisely so the boot-entry lock and its
 * SHA-256 stay untouched.
 */

import path from 'node:path';
import { CONTENT_MODULE_IDS, isRouteVisibleWithHidden } from '../src/app/moduleHiderIds.ts';

const CONTENT_IDS: ReadonlySet<string> = new Set(CONTENT_MODULE_IDS);

/** One screen as declared in App.tsx: the lazy const, its module and the export it renders. */
export interface RouteScreen {
  /** The `lazyNamedRoute` const the JSX renders, e.g. `JudgeNotebookScreen`. */
  readonly component: string;
  /** The import specifier as written, e.g. `./components/JudgeNotebookScreen`. */
  readonly modulePath: string;
  /** Named export of that module, e.g. `JudgeNotebookScreen`. */
  readonly exportName: string;
}

/** What `parseRouteScreens` reads out of App.tsx. */
export interface ParsedRouteScreens {
  /** Every route id in the `ROUTES` map, in declaration order. */
  readonly routeIds: readonly string[];
  /** Route id → screen, for every route whose JSX element could be resolved. */
  readonly screens: Readonly<Partial<Record<string, RouteScreen>>>;
}

/** A hidden route whose screen is replaced by a stub in the build. */
export interface OmittedScreen extends RouteScreen {
  /** The hidden module id that asked for it. */
  readonly id: string;
}

/** Virtual module prefix the plugin answers with the stub source. */
export const HIDDEN_STUB_PREFIX = '\0hidden-screen:';

const ROUTES_BLOCK = /const ROUTES = \{([\s\S]*?)\} as const satisfies/;
const ROUTE_ENTRY = /^\s*([A-Za-z_$][\w$]*):\s*'([^']+)',?\s*$/gm;
const LAZY_SCREEN =
  /const ([A-Za-z_$][\w$]*) = lazyNamedRoute<[\s\S]*?>\(\s*\(\) => import\('([^']+)'\),\s*'([^']+)'/g;
const ROUTE_RENDER_ANCHOR = /route === ROUTES\.([A-Za-z_$][\w$]*)\s*&&\s*\(/g;

/**
 * Reads the route table and the route→screen JSX out of App.tsx.
 *
 * @param source Contents of `src/App.tsx`
 * @returns Route ids, and the screen for every route that could be resolved
 */
export function parseRouteScreens(source: string): ParsedRouteScreens {
  const routesBlock = ROUTES_BLOCK.exec(source);
  if (!routesBlock) {
    throw new Error('hidden-omission: could not find the `const ROUTES = {...}` map in App.tsx');
  }

  // The map is `key: 'value'` with the value spelling the route; the key is what the JSX compares.
  const routeKeys: string[] = [];
  ROUTE_ENTRY.lastIndex = 0;
  for (let match = ROUTE_ENTRY.exec(routesBlock[1]); match; match = ROUTE_ENTRY.exec(routesBlock[1])) {
    const [, key, value] = match;
    if (key !== value) {
      throw new Error(`hidden-omission: ROUTES.${key} is '${value}', so the route id is ambiguous`);
    }
    routeKeys.push(value);
  }
  if (routeKeys.length === 0) {
    throw new Error('hidden-omission: the ROUTES map parsed as empty, so no screen could be checked');
  }

  const lazyScreens = new Map<string, RouteScreen>();
  LAZY_SCREEN.lastIndex = 0;
  for (let match = LAZY_SCREEN.exec(source); match; match = LAZY_SCREEN.exec(source)) {
    const [, component, modulePath, exportName] = match;
    lazyScreens.set(component, { component, modulePath, exportName });
  }

  // Some routes open with a provider wrapper before the screen, so each anchor's slice of the file
  // is searched for the first lazy screen it renders rather than requiring `<Screen` immediately.
  const anchors: { routeKey: string; start: number }[] = [];
  ROUTE_RENDER_ANCHOR.lastIndex = 0;
  for (let match = ROUTE_RENDER_ANCHOR.exec(source); match; match = ROUTE_RENDER_ANCHOR.exec(source)) {
    anchors.push({ routeKey: match[1], start: match.index + match[0].length });
  }

  const screens: Record<string, RouteScreen> = {};
  anchors.forEach((anchor, index) => {
    const slice = source.slice(anchor.start, anchors[index + 1]?.start ?? source.length);
    for (const [component, screen] of lazyScreens) {
      if (new RegExp(`<${component}\\b`).test(slice)) {
        screens[anchor.routeKey] = screen;
        return;
      }
    }
  });

  return { routeIds: Object.freeze(routeKeys), screens: Object.freeze(screens) };
}

/**
 * Route ids whose screen could not be resolved — the coverage test's failure list.
 *
 * @param parsed Result of `parseRouteScreens`
 * @returns Route ids with no `{ modulePath, exportName }`
 */
export function missingRouteScreens(parsed: ParsedRouteScreens): readonly string[] {
  return parsed.routeIds.filter((routeId) => parsed.screens[routeId] === undefined);
}

/**
 * Route ids that are hidden once ownership is applied.
 *
 * Hiding `admin` also takes `prompts`, `suggestions` and `modules` off the app, so a build that only
 * dropped ids named individually would keep those screens while the runtime gate refused to open
 * them. Uses the same rule as the shell, from `moduleHiderIds`.
 *
 * @param routeIds Every route id in App.tsx
 * @param hiddenIds Module ids whose status is `hidden`
 * @returns Route ids the build must stub
 */
export function hiddenRouteIdsFor(
  routeIds: readonly string[],
  hiddenIds: readonly string[]
): readonly string[] {
  return routeIds.filter((routeId) => !isRouteVisibleWithHidden(hiddenIds, routeId));
}

/**
 * Hidden content modules that no route renders.
 *
 * Hiding one is legal — its launchers disappear and the Admin chart says so — but the build cannot
 * drop a screen the route table never mounts, so `hidden-omitted.json` legitimately lists fewer
 * screens than `MODULE_STATUS` hides. Naming them is what stops that from reading as a bug; the
 * measured case is `genetics`, whose panel is imported by Herd and Pedigree, which stay.
 *
 * @param routeIds Every route id in App.tsx
 * @param hiddenIds Module ids whose status is `hidden`
 * @returns Hidden content ids with no route, in the order `hiddenIds` gives them
 */
export function hiddenContentModulesWithoutRoute(
  routeIds: readonly string[],
  hiddenIds: readonly string[]
): readonly string[] {
  return hiddenIds.filter((id) => CONTENT_IDS.has(id) && !routeIds.includes(id));
}

/**
 * The screens a build must drop, given the ids whose status word is `hidden`.
 *
 * A hidden id that is not a route (framework plumbing such as `ocr-parser`) is skipped: its code is
 * shared with screens that stay. A hidden **route** id with no parseable screen is an error, because
 * the silent alternative is a build that keeps shipping the module it promised to drop.
 *
 * @param parsed Result of `parseRouteScreens`
 * @param hiddenIds Module ids whose status is `hidden`
 * @returns Omitted screens, in route order
 */
export function planHiddenOmission(
  parsed: ParsedRouteScreens,
  hiddenIds: readonly string[]
): readonly OmittedScreen[] {
  const omitted: OmittedScreen[] = [];
  for (const routeId of parsed.routeIds) {
    if (!hiddenIds.includes(routeId)) continue;
    const screen = parsed.screens[routeId];
    if (!screen) {
      throw new Error(
        `hidden-omission: "${routeId}" is hidden but App.tsx has no parseable screen for it, so the build cannot drop it. Add \`route === ROUTES.${routeId} && <YourScreen\` to App.tsx's render tree.`
      );
    }
    omitted.push({ id: routeId, ...screen });
  }
  return Object.freeze(omitted);
}

/** The virtual module id a stub is served under. */
export function hiddenStubId(exportName: string): string {
  return `${HIDDEN_STUB_PREFIX}${exportName}`;
}

/**
 * Source of the empty stand-in for an omitted screen.
 *
 * It keeps the named export the route imports and ignores props, so the entry graph and the route
 * table are untouched — only the screen's own module (and its exclusive imports) leaves the build.
 *
 * @param exportName Named export the route imports
 * @returns Module source for the virtual stub
 */
export function hiddenStubSource(exportName: string): string {
  return `// Hidden at build time (IMP: hidden module omission).\nexport const ${exportName} = () => null;\nexport default ${exportName};\n`;
}

/**
 * Absolute path a stubbed screen's module would have resolved to.
 *
 * @param root Project root (`process.cwd()` from the plugin)
 * @param importer Absolute path of the importing file (App.tsx)
 * @param modulePath Specifier as written, e.g. `./components/JudgeNotebookScreen`
 * @returns Absolute path, without an extension
 */
export function resolveScreenPath(root: string, importer: string, modulePath: string): string {
  return path.resolve(path.dirname(importer), modulePath).startsWith(root)
    ? path.resolve(path.dirname(importer), modulePath)
    : path.resolve(root, modulePath.replace(/^\.?\//, ''));
}
