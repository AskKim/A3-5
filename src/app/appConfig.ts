/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one place that lists every optional piece of the app and says whether it is switched on.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Application Module Registry (`@app/appConfig.ts`).
 *
 * Registers every framework module (shipped plumbing) and content module (screen or feature
 * pack) against the sterilized contract in `@engine/primitives/appConfig`, then assembles
 * the concrete `IPedigreeAppConfiguration` consumed by the composition root. All modules
 * ship `status: 'active'`; hiding one is a one-word change here with no import churn, and
 * no registration is exempt — framework and content modules, route-backed or not, all
 * answer to the same `status`. Nothing in this file pulls storage, ZIP or SQLite engines
 * into the boot chunk.
 *
 * `isAppRouteEnabled` is the single visibility check every consumer reads: the shell's route
 * mounting, navigation, keyboard shortcuts and `?route=` deep links.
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
const FRAMEWORK_MODULE_IDS = [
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
] as const;

/** Screens and feature packs the owner can switch off; each screen id matches its route id. */
const CONTENT_MODULE_IDS = [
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
const SHELL_ROUTE_IDS: readonly string[] = Object.freeze([
  'home',
  'settings',
  'development',
  'prompts',
  'suggestions',
]);

/**
 * Whether a workspace screen may be opened.
 *
 * The one visibility check for routes: a screen backed by a module is available only while that
 * module is `active`, and the shell screens above always are. Navigation, keyboard shortcuts,
 * shortcut help, `?route=` deep links and route mounting all read this, so hiding a module
 * removes its screen everywhere at once — its lazy route chunk is never rendered.
 *
 * @param routeId Workspace route id (`bench`, `settings`, ...)
 * @returns `true` when the screen may be opened
 */
export function isAppRouteEnabled(routeId: string): boolean {
  return SHELL_ROUTE_IDS.includes(routeId) || isModuleEnabled(PEDIGREE_APP_CONFIG, routeId);
}
