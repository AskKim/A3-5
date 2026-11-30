/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Module Hider — the one list that takes a whole module off the screens without touching its code.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Module Hider (`@app/ModuleHider.ts`), formerly `appConfig.ts`.
 *
 * Hiding is a **surface** switch, not a build switch, and that distinction is the whole point of
 * this file's name. Flipping a module to `status: 'hidden'` removes the things that lead to it —
 * the route (so its lazy chunk is never requested), the navigation entry, the keyboard shortcut,
 * the dashboard cards, the launcher buttons, and any reminder whose only job is to open it. It does
 * **not** remove the module's code from the bundle, stop its chunk from being precached, disable its
 * engines, or delete any record. `MODULE_HIDER_BEHAVIOUR` in `@app/adminModuleReference` is the
 * canonical two-sided statement, and the Admin chart renders it so the page cannot drift from the
 * README. It lives there, not here, because it is prose: keeping it out of this file keeps it out of
 * the boot chunk (IMP-295).
 *
 * Registers every framework module (shipped plumbing) and content module (screen or feature pack)
 * against the sterilized contract in `@engine/primitives/appConfig`, then assembles the concrete
 * `IPedigreeAppConfiguration` consumed by the composition root. All modules ship `status: 'active'`;
 * hiding one is a one-word change here with no import churn, and nothing in this file pulls storage,
 * ZIP or SQLite engines into the boot chunk.
 *
 * `isAppRouteEnabled` is the single visibility check every consumer reads: the shell's route
 * mounting, navigation, keyboard shortcuts and `?route=` deep links. `MODULE_OWNERS` lets one
 * module take a cluster with it: the Prompts Directory and Suggestion Backlog follow `admin`, so
 * hiding the owner's toolkit is one word and leaves no orphan screens or dead launchers behind.
 */

import type { AppModuleRegistration, ModuleCategory } from '@engine/primitives/appConfig';
import { isModuleEnabled } from '@engine/primitives/appConfig';
import { createDefaultAppMetadata } from './appConfig.interface';
import type {
  AppFeatureRegistration,
  DomainTerminology,
  IPedigreeAppConfiguration,
} from './appConfig.interface';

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
  'document-export',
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

/** Module ids the pre-registry feature switches exposed; kept for backward compatibility. */
const LEGACY_FEATURE_MODULE_IDS = [
  'csv-importer',
  'csv-exporter',
  'backup-vault',
  'document-export',
  'ics-calendar',
  'ocr-parser',
] as const;

function registerActiveModules(
  ids: readonly string[],
  category: ModuleCategory
): AppModuleRegistration[] {
  return ids.map((id) => Object.freeze({ id, category, status: 'active' as const }));
}

/**
 * Every module this app ships, framework first, all active by default.
 */
export const APP_MODULES: readonly AppModuleRegistration[] = Object.freeze([
  ...registerActiveModules(FRAMEWORK_MODULE_IDS, 'framework'),
  ...registerActiveModules(CONTENT_MODULE_IDS, 'content'),
]);

const APP_TERMINOLOGY: Readonly<Record<string, DomainTerminology>> = {
  rabbit: {
    singularAnimal: 'Rabbit',
    pluralAnimal: 'Rabbits',
    sireLabel: 'Buck',
    damLabel: 'Doe',
    offspringGroupLabel: 'Litter',
    birthEventLabel: 'Kindling',
    identificationLabel: 'Tattoo',
  },
  goat: {
    singularAnimal: 'Goat',
    pluralAnimal: 'Goats',
    sireLabel: 'Buck',
    damLabel: 'Doe',
    offspringGroupLabel: 'Kids',
    birthEventLabel: 'Kidding',
    identificationLabel: 'Tag / Tattoo',
  },
};

const SUPPORTED_SPECIES: readonly string[] = Object.freeze([
  'rabbit',
  'goat',
  'sheep',
  'cavy',
  'poultry',
  'cattle',
  'horse',
  'swine',
  'dog',
  'cat',
]);

// The pre-registry feature switches are a view of the module registry, not a second switch: hiding
// `csv-importer` here hides it there too, so no caller can see a module as both off and on.
const DEFAULT_FEATURES: readonly AppFeatureRegistration[] = Object.freeze(
  LEGACY_FEATURE_MODULE_IDS.map((featureId) =>
    Object.freeze({
      featureId,
      enabled: APP_MODULES.some(
        (module) => module.id === featureId && module.status === 'active'
      ),
    })
  )
);

/**
 * This app's concrete configuration: module registrations plus its domain settings.
 */
export const PEDIGREE_APP_CONFIG: IPedigreeAppConfiguration = Object.freeze({
  metadata: createDefaultAppMetadata(),
  modules: APP_MODULES,
  activeSpeciesId: 'rabbit',
  supportedSpecies: SUPPORTED_SPECIES,
  terminology: APP_TERMINOLOGY,
  features: DEFAULT_FEATURES,
});

/** Shell screens that are not optional modules: home plus the settings and developer surfaces. */
const SHELL_ROUTE_IDS: readonly string[] = Object.freeze(['home', 'settings', 'development']);

/**
 * Modules that follow another module's switch.
 *
 * The admin cluster is the owner's own toolkit — the Admin page, its Prompts Directory, its
 * Suggestion Backlog and its Module reference — and it leaves the app together. A child stays visible only while its owner
 * is, whatever its own `status` says, so one word in `FRAMEWORK_MODULE_IDS` removes all three
 * screens, their launchers and their shortcuts at once instead of leaving reachable orphans.
 */
export const MODULE_OWNERS: Readonly<Partial<Record<AppModuleId, AppModuleId>>> = Object.freeze({
  prompts: 'admin',
  suggestions: 'admin',
  modules: 'admin',
});


/**
 * Whether a screen is open in one particular configuration.
 *
 * Pure so the ownership rule can be tested against a configuration with a hidden owner: a route is
 * open when it is a shell screen, or when its module is `active` and every module that owns it is
 * `active` too.
 *
 * @param config App configuration to read
 * @param routeId Workspace route id (`bench`, `settings`, ...)
 * @returns `true` when the screen may be opened
 */
export function isRouteVisibleIn(config: IPedigreeAppConfiguration, routeId: string): boolean {
  const owner = MODULE_OWNERS[routeId as AppModuleId];
  if (owner !== undefined && !isModuleEnabled(config, owner)) return false;
  return SHELL_ROUTE_IDS.includes(routeId) || isModuleEnabled(config, routeId);
}

/**
 * Whether a workspace screen may be opened.
 *
 * The one visibility check for routes: a screen backed by a module is available only while that
 * module is `active`, an owned module (the admin cluster) only while its owner is too, and the
 * shell screens above always are. Navigation, keyboard shortcuts, shortcut help, `?route=` deep
 * links and route mounting all read this, so hiding a module removes its screen everywhere at
 * once — its lazy route chunk is never rendered.
 *
 * @param routeId Workspace route id (`bench`, `settings`, ...)
 * @returns `true` when the screen may be opened
 */
export function isAppRouteEnabled(routeId: string): boolean {
  return isRouteVisibleIn(PEDIGREE_APP_CONFIG, routeId);
}
