/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads the route modules and works out which screen belongs to each route,
 * so a hidden module's screen can be swapped for an empty one at build time.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The pure half of `vite-plugin-omit-hidden-screens.ts`: parse `src/components/routes/*.tsx` once,
 * map route id → `{ component, modulePath, exportName, importer }`, and decide which hidden ids can
 * be omitted.
 *
 * One route, one module, and the file name is the route id — that is the table. Reading the folder
 * (rather than keeping a second route→screen list) means a new screen is omittable the moment its
 * module lands, and `src/app/__tests__/hiddenOmissionPlan.test.ts` fails when a route module has no
 * parseable screen, so a new screen cannot be silently un-omittable.
 *
 * `src/App.tsx` is never read or edited here: screens live outside the boot-locked shell, so the
 * boot-entry lock and its SHA-256 stay untouched.
 */

import fs from 'node:fs';
import path from 'node:path';
import { CONTENT_MODULE_IDS, isRouteVisibleWithHidden } from '../src/app/moduleHiderIds.ts';
import {
  DEEP_LINKABLE_ROUTE_NAMES,
  type DeepLinkableRouteName,
} from '../src/domain/deepLinkRoutes.ts';

const CONTENT_IDS: ReadonlySet<string> = new Set(CONTENT_MODULE_IDS);

/** Directory holding one module per route; the file name (`<routeId>.tsx`) is the route id. */
const ROUTE_DIRECTORY = 'src/components/routes';

/** One route module as read from disk: its id, its path and its source. */
interface RouteSourceFile {
  /** Route id, e.g. `herd` — the module's file name without its `.tsx` extension. */
  readonly routeId: string;
  /** Path relative to the project root, e.g. `src/components/routes/herd.tsx`. */
  readonly file: string;
  /** Contents of that file. */
  readonly source: string;
}

/** One screen as declared in its route module: the lazy const, its module and the export. */
interface RouteScreen {
  /** The `lazyNamedRoute` const the module renders, e.g. `JudgeNotebookScreen`. */
  readonly component: string;
  /** The import specifier as written, e.g. `../JudgeNotebookScreen`. */
  readonly modulePath: string;
  /** Named export of that module, e.g. `JudgeNotebookScreen`. */
  readonly exportName: string;
  /** The route module that imports it, e.g. `src/components/routes/judge.tsx`. */
  readonly importer: string;
}

/** What `parseRouteScreens` reads out of the route modules. */
interface ParsedRouteScreens {
  /** Every route id, in the order the modules were read. */
  readonly routeIds: readonly string[];
  /** Route id → screen, for every route module that declared one. */
  readonly screens: Readonly<Partial<Record<string, RouteScreen>>>;
}

/** A hidden route whose screen is replaced by a stub in the build. */
export interface OmittedScreen extends RouteScreen {
  /** The hidden module id that asked for it. */
  readonly id: string;
}

/** Virtual module prefix the plugin answers with the stub source. */
export const HIDDEN_STUB_PREFIX = '\0hidden-screen:';

const DECLARED_ROUTE_ID = /\bid:\s*'([^']+)'/;
const LAZY_SCREEN =
  /const ([A-Za-z_$][\w$]*) = lazyNamedRoute<[\s\S]*?>\(\s*\(\) => import\('([^']+)'\),\s*'([^']+)'/;

/**
 * Reads every route module under `src/components/routes/`, sorted by route id.
 *
 * `index.tsx` is the registry itself and `types.ts` holds the shared contract; neither names a
 * screen, so both are skipped.
 *
 * @param root Project root (`process.cwd()` from the plugin)
 * @returns One entry per route module
 */
export function loadRouteSources(root: string): readonly RouteSourceFile[] {
  const directory = path.resolve(root, ROUTE_DIRECTORY);
  const names = fs
    .readdirSync(directory)
    .filter((name) => name.endsWith('.tsx') && name !== 'index.tsx')
    .sort();
  return names.map((name) => ({
    routeId: name.slice(0, -'.tsx'.length),
    file: `${ROUTE_DIRECTORY}/${name}`,
    source: fs.readFileSync(path.join(directory, name), 'utf8'),
  }));
}

/**
 * Reads one screen out of each route module.
 *
 * The module's file name is the route id and its `id: '<routeId>'` field must agree, so a renamed
 * module cannot quietly detach a screen from its route. A module with no lazy screen is an error:
 * the silent alternative is a build that keeps shipping the module it promised to drop.
 *
 * @param files Route modules, usually from `loadRouteSources`
 * @returns Route ids and their screens, in the order the modules were read
 */
export function parseRouteScreens(files: readonly RouteSourceFile[]): ParsedRouteScreens {
  if (files.length === 0) {
    throw new Error(
      `hidden-omission: no route modules found in ${ROUTE_DIRECTORY}, so no screen could be checked`
    );
  }

  const routeKeys: string[] = [];
  const screens: Record<string, RouteScreen> = {};

  for (const file of files) {
    const declared = DECLARED_ROUTE_ID.exec(file.source);
    if (!declared) {
      throw new Error(
        `hidden-omission: ${file.file} declares no \`id: '<routeId>'\`, so its route is ambiguous`
      );
    }
    if (declared[1] !== file.routeId) {
      throw new Error(
        `hidden-omission: ${file.file} declares id '${declared[1]}' but its file names route '${file.routeId}'`
      );
    }
    if (routeKeys.includes(file.routeId)) {
      throw new Error(`hidden-omission: route '${file.routeId}' is declared by more than one module`);
    }

    const lazy = LAZY_SCREEN.exec(file.source);
    if (!lazy) {
      throw new Error(
        `hidden-omission: ${file.file} has no \`lazyNamedRoute(...)\` screen, so the build cannot drop it`
      );
    }

    const [, component, modulePath, exportName] = lazy;
    routeKeys.push(file.routeId);
    screens[file.routeId] = { component, modulePath, exportName, importer: file.file };
  }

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
 * @param routeIds Every route id in the route directory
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
 * The deep-linkable screens a build may still prerender.
 *
 * The crawl surface has to follow the switch the same way the bundle does: a hidden route must not
 * keep a prerendered page, a sitemap entry or a paginated nav link, or the site advertises a screen
 * the shell refuses to open. Prerender, the sitemap rewrite and `verify:indexability` all read this
 * one list, so a page cannot exist without a sitemap entry or the other way round.
 *
 * @param hiddenIds Module ids whose status word is `hidden`
 * @returns Deep-linkable route names that stay in the build
 */
export function visibleDeepLinkRoutes(
  hiddenIds: readonly string[]
): readonly DeepLinkableRouteName[] {
  return Object.freeze(
    DEEP_LINKABLE_ROUTE_NAMES.filter((name) => isRouteVisibleWithHidden(hiddenIds, name))
  );
}

/**
 * How an offline visit to one prerendered page is answered.
 *
 * The build leaves the `<page>/index.html` documents out of the install set on purpose — they exist so
 * a crawler sees a real page, and a crawler is always online — and `respondToNavigation` in
 * `src/sw.ts` answers a navigation to a prerendered path from the precached landing shell, which
 * boots the app and resolves the route from the path. So "is the document precached" is the wrong
 * question for those pages, and "is the offline visit answered" is the right one.
 *
 * @param page The document a visit resolves to, e.g. `herd/index.html`
 * @param precached Precache entries as the worker lists them, e.g. `herd/index.html` or `/herd/index.html`
 * @param landingShell Whether the landing `index.html` is precached
 * @param navigationFallback Whether the built worker registers a navigation handler that falls back to `404.html`
 * @returns `precached` for its own document, `landing-shell` for the shell route, `unanswered` when neither exists
 */
export function offlinePageAnswer(
  page: string,
  precached: readonly string[],
  landingShell: boolean,
  navigationFallback: boolean
): 'precached' | 'landing-shell' | 'unanswered' {
  const normalise = (entry: string): string => entry.replace(/^\.?\//, '').split('?')[0];
  const wanted = normalise(page);
  if (precached.some((entry) => normalise(entry) === wanted)) return 'precached';
  if (landingShell && navigationFallback) return 'landing-shell';
  return 'unanswered';
}

/**
 * Removes a hidden screen's URL from a sitemap document.
 *
 * `public/sitemap.xml` is authored once with every deep-linkable screen, and `siteIdentity` fills
 * its `%SITE_URL%` tokens in `closeBundle` — after prerender runs. So the prune lives here, as a
 * pure text transform both callers share: prerender prunes its own pass, and the identity plugin
 * prunes again after substitution, which is what makes the final file match the emitted pages.
 * Matching is on the trailing `/<name>/`, so it works before or after token substitution.
 *
 * @param sitemap The sitemap document, tokenised or not
 * @param hiddenRoutes Deep-linkable route names whose module is hidden
 * @returns The document without those `<url>` blocks, byte-identical when nothing is hidden
 */
export function pruneSitemapRoutes(sitemap: string, hiddenRoutes: readonly string[]): string {
  if (hiddenRoutes.length === 0) return sitemap;
  let next = sitemap;
  for (const routeName of hiddenRoutes) {
    const block = new RegExp(`\\n?\\s*<url>\\s*<loc>[^<]*/${routeName}/</loc>[\\s\\S]*?</url>`, 'g');
    next = next.replace(block, '');
  }
  // The authored comment spells the count as a word; match any word so adding a screen does not
  // silently leave a stale number in the shipped sitemap.
  return next.replace(
    /\b[A-Za-z]+ indexable URLs/,
    `${DEEP_LINKABLE_ROUTE_NAMES.length + 1 - hiddenRoutes.length} indexable URLs`
  );
}

/**
 * Hidden content modules that no route renders.
 *
 * Hiding one is legal — its launchers disappear and the Admin chart says so — but the build cannot
 * drop a screen the route table never mounts, so `hidden-omitted.json` legitimately lists fewer
 * screens than `MODULE_STATUS` hides. Naming them is what stops that from reading as a bug; the
 * measured case is `genetics`, whose panel is imported by Herd and Pedigree, which stay.
 *
 * @param routeIds Every route id in the route directory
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
        `hidden-omission: "${routeId}" is hidden but ${ROUTE_DIRECTORY}/${routeId}.tsx has no parseable screen for it, so the build cannot drop it. Export its \`lazyNamedRoute(...)\` screen from that module.`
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
  const names = exportName
    .split(',')
    .map((n) => n.trim())
    .filter(Boolean);
  const exports = names.map((name) => `export const ${name} = () => null;`).join('\n');
  return `// Hidden at build time (IMP: hidden module omission).\n${exports}\nexport default ${names[0]};\n`;
}

/**
 * Absolute path a stubbed screen's module would have resolved to.
 *
 * @param root Project root (`process.cwd()` from the plugin)
 * @param importer Absolute path of the importing route module
 * @param modulePath Specifier as written, e.g. `./components/JudgeNotebookScreen`
 * @returns Absolute path, without an extension
 */
export function resolveScreenPath(root: string, importer: string, modulePath: string): string {
  return path.resolve(path.dirname(importer), modulePath).startsWith(root)
    ? path.resolve(path.dirname(importer), modulePath)
    : path.resolve(root, modulePath.replace(/^\.?\//, ''));
}

/** Extensions a module file can carry: host source first, then compiled package output. */
const MODULE_EXTENSIONS = ['.tsx', '.ts', '.js', '.jsx', '.mjs', '.cjs'] as const;

/** Type-only declaration suffix: it names a module but is never the runtime file. */
const TYPE_DECLARATION_SUFFIX = '.d.ts';

/**
 * The match key one module file and its import specifier share: the path without its extension.
 *
 * `src/components/X.tsx` reads `src/components/X`; a compiled package file reads
 * `node_modules/@askkim/wool/dist/index` for `index.js`, and a `.d.ts` declaration reads the same
 * key as the runtime module it describes.
 *
 * @param file Path of a module file
 * @returns The path without its module or declaration extension
 */
export function moduleKey(file: string): string {
  if (file.endsWith(TYPE_DECLARATION_SUFFIX)) {
    return file.slice(0, -TYPE_DECLARATION_SUFFIX.length);
  }
  const extension = MODULE_EXTENSIONS.find((candidate) => file.endsWith(candidate));
  return extension === undefined ? file : file.slice(0, -extension.length);
}

/** A declared module stub resolved against the tree. */
interface ResolvedStubModule {
  /** Absolute path without its extension — the key an import specifier resolves to. */
  readonly key: string;
  /** Absolute path of the file on disk. */
  readonly file: string;
}

/**
 * Resolves a `MODULE_BUILD_STUBS` entry to a real file.
 *
 * The plugin's `resolveId` hook sees an extensionless path (`./PedigreeOcrScannerPanel`), so the key it
 * matches is the resolved path without its extension. A package under `node_modules/@askkim/*`
 * ships compiled `.js`/`.mjs`/`.cjs` beside its `.d.ts`, so those files and `index.*` entries are
 * candidates too, and a declared `.d.ts` path resolves to the runtime module beside it. `null` means
 * nothing is at that path, which the plugin turns into a build error: a stub that names no file
 * would silently stub nothing.
 *
 * @param root Project root
 * @param modulePath Path from the project root, extension optional
 * @returns The match key and the file, or `null`
 */
export function resolveStubModule(root: string, modulePath: string): ResolvedStubModule | null {
  const base = path.resolve(root, moduleKey(modulePath));
  const candidates = [
    base,
    ...MODULE_EXTENSIONS.map((extension) => `${base}${extension}`),
    ...MODULE_EXTENSIONS.map((extension) => path.join(base, `index${extension}`)),
  ];
  const file = candidates.find(
    (candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile()
  );
  if (file === undefined) return null;
  return { key: moduleKey(file), file };
}
