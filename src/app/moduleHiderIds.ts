/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one list of modules and the one word per module that says whether it is
 * on. `active` keeps a module; `hidden` takes its screens off the app and keeps its screen module out
 * of the release build — and, for a module that also owns files under `public/` for itself alone, drops
 * those files from `dist/` too (`MODULE_BUILD_PAYLOADS`). Code the rest of the app shares
 * (`judgeNotebook`, `carrierGenetics`, the importers behind the hub) still ships, because boot,
 * storage or a staying screen imports it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The leaf half of the Module Hider: module ids, their status word, the ownership map and the pure
 * visibility rule — with **no imports at all**.
 *
 * It is dependency-free on purpose. `vite.config.ts` and `scripts/vite-plugin-omit-hidden-screens.ts`
 * run in Node before the app's aliases exist, so a hidden route has to be readable from a plain
 * module resolution; importing `./ModuleHider` there would drag `@engine/*` into the build config.
 * `./ModuleHider` re-exports everything here, so no consumer had to change.
 *
 * Flipping one module to `hidden` is a one-word edit in `MODULE_STATUS` below:
 *
 *   judge: 'active',
 *
 * That removes the screen at runtime (route, nav, shortcut, cards — see `MODULE_HIDER_BEHAVIOUR`)
 * and, because the build plugin reads `HIDDEN_MODULE_IDS`, stops the screen's module being emitted
 * or precached. Hiding an id that is not a route (framework plumbing such as `ocr-parser`) removes its
 * launchers and its declared build payloads (`MODULE_BUILD_PAYLOADS`), so nothing it owns alone reaches
 * the release: only its code stays, because screens that remain import it.
 */

/**
 * Plumbing the shell ships: importers, exporters, sync transports and the export hub.
 *
 * Import and export formats are registered one logical family at a time, so a half-finished format
 * can be hidden without taking its neighbours with it. HerdBoss is deliberately a single module:
 * its importer and its transfer-table bundle are one round trip, so they switch together.
 */
export const FRAMEWORK_MODULE_IDS = [
  'herdboss',
  'csv-importer',
  'evans-importer',
  'csv-exporter',
  'evans-export',
  'pedigree-cards',
  'binder-export',
  'report-dto',
  'backup-vault',
  'ics-calendar',
  'ocr-parser',
  'p2p-sync',
  'cloud-sync',
  'importExport',
  'admin',
  'prompts',
  'suggestions',
  'modules',
] as const;

/** Screens and feature packs the owner can switch off; each screen id matches its route id. */
export const CONTENT_MODULE_IDS = [
  'dashboard',
  'herd',
  'bench',
  'breeding',
  'pedigree',
  'feed',
  'economics',
  'crm',
  'reports',
  'memo',
  'journal',
  'judge',
  'genetics',
  'healthReference',
  'binder',
] as const;

/**
 * Every id the registry can hold — framework first, then content.
 *
 * `@app/adminModuleReference` keys its copy by this union, so a module added to either list above
 * fails the typecheck until its row in the Admin chart exists as well.
 */
export type AppModuleId =
  | (typeof FRAMEWORK_MODULE_IDS)[number]
  | (typeof CONTENT_MODULE_IDS)[number];

/** The switch word: `active` ships the module, `hidden` takes it off the app and out of the build. */
export type AppModuleStatus = 'active' | 'hidden';

/**
 * The status of every registered module — the only place a module is switched off.
 *
 * Hiding is a one-word edit here. The record is `Record<AppModuleId, …>`, so a new id is a compile
 * error until it has a status, and a typo is a compile error too.
 */
export const MODULE_STATUS: Readonly<Record<AppModuleId, AppModuleStatus>> = Object.freeze({
  herdboss: 'active',
  'csv-importer': 'active',
  'evans-importer': 'active',
  'csv-exporter': 'active',
  'evans-export': 'active',
  'pedigree-cards': 'active',
  'binder-export': 'active',
  'report-dto': 'active',
  'backup-vault': 'active',
  'ics-calendar': 'active',
  'ocr-parser': 'hidden',
  'p2p-sync': 'active',
  'cloud-sync': 'active',
  importExport: 'active',
  admin: 'active',
  prompts: 'active',
  suggestions: 'active',
  modules: 'active',
  dashboard: 'active',
  herd: 'active',
  bench: 'active',
  breeding: 'active',
  pedigree: 'active',
  feed: 'active',
  economics: 'active',
  crm: 'active',
  reports: 'active',
  memo: 'active',
  journal: 'active',
  judge: 'active',
  genetics: 'active',
  healthReference: 'active',
  binder: 'active',
});

/** Every module whose status word is `hidden`; what the build plugin reads to drop a screen. */
export const HIDDEN_MODULE_IDS: readonly AppModuleId[] = Object.freeze(
  (Object.keys(MODULE_STATUS) as AppModuleId[]).filter((id) => MODULE_STATUS[id] === 'hidden')
);

/**
 * Files under `public/` that exist only for one module.
 *
 * Vite copies `public/` verbatim, so a screen stub cannot reach them: a module that ships vendored
 * payloads (the tesseract engine for `ocr-parser`) names the `dist/`-relative folder or file here,
 * and the build deletes it once that module is hidden. Leaving an id out means it owns no payload —
 * everything it needs is imported code, which the screen stub already covers.
 *
 * Keep paths inside `dist/` and free of globs: `scripts/vite-plugin-omit-hidden-payloads.ts`
 * resolves them literally, so a typo shows up as "declared but absent" in `verify:hidden-omission`
 * instead of silently pruning the wrong folder.
 */
export const MODULE_BUILD_PAYLOADS: Readonly<Partial<Record<AppModuleId, readonly string[]>>> =
  Object.freeze({
    'ocr-parser': ['ocr'],
  });

/** Shell screens that are not optional modules: home plus the settings and developer surfaces. */
export const SHELL_ROUTE_IDS: readonly string[] = Object.freeze(['home', 'settings', 'development']);

/**
 * Modules that follow another module's switch.
 *
 * The admin cluster is the owner's own toolkit — the Admin page, its Prompts Directory, its
 * Suggestion Backlog and its Module reference — and it leaves the app together. A child stays
 * reachable only while its owner is, whatever its own `status` says.
 */
export const MODULE_OWNERS: Readonly<Partial<Record<AppModuleId, AppModuleId>>> = Object.freeze({
  prompts: 'admin',
  suggestions: 'admin',
  modules: 'admin',
});

/** One `public/` payload the build must leave out, with the module that owns it. */
export interface HiddenBuildPayload {
  /** Module id whose switch removed the payload, e.g. `ocr-parser`. */
  readonly moduleId: AppModuleId;
  /** `dist/`-relative folder or file, e.g. `ocr`. */
  readonly path: string;
}

/**
 * Whether a screen is open, given the ids that are hidden.
 *
 * The one rule the runtime gate and the build plugin share: a route is open when it is a shell
 * screen, or when it is not hidden and no module that owns it is hidden.
 *
 * @param hiddenIds Module ids whose status word is `hidden`
 * @param routeId Workspace route id (`bench`, `settings`, ...)
 * @returns `true` when the screen may be opened
 */
export function isRouteVisibleWithHidden(
  hiddenIds: readonly string[],
  routeId: string
): boolean {
  const owner = MODULE_OWNERS[routeId as AppModuleId];
  if (owner !== undefined && hiddenIds.includes(owner)) return false;
  return SHELL_ROUTE_IDS.includes(routeId) || !hiddenIds.includes(routeId);
}

/**
 * The `public/` payloads a build must delete, given the ids that are hidden.
 *
 * Uses the same visibility rule as the runtime gate, so a payload follows its owner's switch too: an
 * id stays out whenever `isRouteVisibleWithHidden` says its screen is closed.
 *
 * @param hiddenIds Module ids whose status word is `hidden`
 * @returns Payloads to remove, in module-id order
 */
export function hiddenBuildPayloads(
  hiddenIds: readonly string[]
): readonly HiddenBuildPayload[] {
  return Object.freeze(
    (Object.keys(MODULE_BUILD_PAYLOADS) as AppModuleId[]).flatMap((moduleId) => {
      if (isRouteVisibleWithHidden(hiddenIds, moduleId)) return [];
      return (MODULE_BUILD_PAYLOADS[moduleId] ?? []).map((payloadPath) => ({
        moduleId,
        path: payloadPath,
      }));
    })
  );
}
