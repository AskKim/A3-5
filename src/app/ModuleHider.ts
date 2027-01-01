/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Module Hider — the one list that takes a whole module off the screens without touching its code.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Module Hider (`@app/ModuleHider.ts`), formerly `appConfig.ts`.
 *
 * Hiding is a **surface** switch, and — for a route-backed screen — a build switch too. Flipping a
 * module to `status: 'hidden'` removes the things that lead to it — the route (so its lazy chunk is
 * never requested), the navigation entry, the keyboard shortcut, the dashboard cards, the launcher
 * buttons, and any reminder whose only job is to open it — and the next production build replaces
 * that screen's module with a stub, so its chunk is neither emitted nor precached
 * (`scripts/vite-plugin-omit-hidden-screens.ts`, checked by `verify:hidden-omission`). It does
 * **not** remove code another screen or the boot path imports, strip a screenless module's shared
 * code, disable an engine, or delete any record; `npm run dev` still serves the screen, because the
 * plugin is build-only. `MODULE_HIDER_BEHAVIOUR` in `@app/adminModuleReference` is the canonical
 * two-sided statement, and the Admin chart renders it so the page cannot drift from the README. It
 * lives there, not here, because it is prose: keeping it out of this file keeps it out of the boot
 * chunk (IMP-295).
 *
 * Registers every framework module (shipped plumbing) and content module (screen or feature pack)
 * against the sterilized contract in `@engine/primitives/appConfig`, then assembles the concrete
 * `IPedigreeAppConfiguration` consumed by the composition root. The status word comes from
 * `MODULE_STATUS`, which already carries the word each build compiles — a keeper build ships
 * `admin: 'hidden'`, the owner's dev preview build ships `admin: 'active'` (see the `admin` row in
 * `./moduleHiderIds`) — so this registry, the build plugin and the leaf's `getEffectiveModuleStatus`
 * all answer the same for the same build. Hiding one is a one-word change in `./moduleHiderIds` with
 * no import churn, and nothing in this file pulls storage, ZIP or SQLite engines into the boot chunk.
 *
 * `isAppRouteEnabled` is the single visibility check every consumer reads: the shell's route
 * mounting, navigation, keyboard shortcuts and `?route=` deep links. `MODULE_OWNERS` lets one
 * module take a cluster with it: the Prompts Directory and Suggestion Backlog follow `admin`, so
 * hiding the owner's toolkit is one word and leaves no orphan screens or dead launchers behind.
 */

import type { AppModuleRegistration, ModuleCategory } from '@engine/primitives/appConfig';
import { isModuleEnabled } from '@engine/primitives/appConfig';
import {
  CONTENT_MODULE_IDS,
  FRAMEWORK_MODULE_IDS,
  getEffectiveModuleStatus,
  getSandboxModuleOverrides,
  isHiddenInSimpleMode,
  isSimpleModeEnabled,
  MODULE_STATUS,
  ownerChainOf,
  SHELL_ROUTE_IDS,
} from './moduleHiderIds';
import { createDefaultAppMetadata } from './appConfig.interface';
import type {
  AppFeatureRegistration,
  DomainTerminology,
  IPedigreeAppConfiguration,
} from './appConfig.interface';

// The ids, their status word and the ownership map live in `./moduleHiderIds`, a leaf with no
// imports: the build plugin reads the hide decision from a plain Node import, which cannot resolve
// `@engine/*`. Re-exported here so every existing `@app/ModuleHider` consumer is unchanged.
export {
  CONTENT_MODULE_IDS,
  FRAMEWORK_MODULE_IDS,
  HIDDEN_MODULE_IDS,
  isHiddenInSimpleMode,
  isModulePanelOn,
  isSimpleModeEnabled,
  MODULE_MOUNTED_PANELS,
  MODULE_OWNERS,
  MODULE_STATUS,
  ownerChainOf,
  moduleStatusForBuild,
  setSimpleModeEnabled,
  SIMPLE_MODE_HIDDEN_MODULE_IDS,
  SIMPLE_MODE_KEPT_CONTENT_MODULE_IDS,
  SIMPLE_MODE_STORAGE_KEY,
  subscribeSimpleMode,
} from './moduleHiderIds';
export type { AppModuleId, AppModuleStatus } from './moduleHiderIds';
import type { AppModuleId } from './moduleHiderIds';

/** Module ids the pre-registry feature switches exposed; kept for backward compatibility. */
const LEGACY_FEATURE_MODULE_IDS = [
  'csv-importer',
  'csv-exporter',
  'backup-vault',
  'ics-calendar',
  'ocr-parser',
] as const;

function registerModules(ids: readonly string[], category: ModuleCategory): AppModuleRegistration[] {
  return ids.map((id) =>
    Object.freeze({ id, category, status: MODULE_STATUS[id as keyof typeof MODULE_STATUS] })
  );
}

/**
 * Every module this app ships, framework first, each with its status word from `MODULE_STATUS`.
 */
export const APP_MODULES: readonly AppModuleRegistration[] = Object.freeze([
  ...registerModules(FRAMEWORK_MODULE_IDS, 'framework'),
  ...registerModules(CONTENT_MODULE_IDS, 'content'),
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
  if (ownerChainOf(routeId).some((owner) => !isModuleEnabled(config, owner))) return false;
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
  if (SHELL_ROUTE_IDS.includes(routeId)) return true;
  if (isSimpleModeEnabled() && isHiddenInSimpleMode(routeId)) return false;
  if (Object.prototype.hasOwnProperty.call(MODULE_STATUS, routeId)) {
    const overrides = getSandboxModuleOverrides();
    const id = routeId as AppModuleId;
    const owners = ownerChainOf(id);
    const effective = overrides[id];
    if (effective !== undefined || owners.some((owner) => overrides[owner] !== undefined)) {
      if (owners.some((owner) => getEffectiveModuleStatus(owner) !== 'active')) {
        return false;
      }
      return (effective ?? getEffectiveModuleStatus(id)) === 'active';
    }
  }
  return isRouteVisibleIn(PEDIGREE_APP_CONFIG, routeId);
}
