/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Module ids and build-hiding tables for the Module Hider.
 * Framework ids are listed here; content ids come from `./contentPluginManifest`.
 * Keep this leaf dependency-free for `vite.config.ts` and the Node gates.
 *
 * PART 1 — FOR HUMANS: Module ids and build-hiding tables for the Module Hider: framework ids, content plugin route ids, default statuses and the hidden module list.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */

import {
  CONTENT_PLUGIN_DEFAULT_STATUS,
  ROUTE_CONTENT_PLUGIN_IDS,
  ROUTELESS_CONTENT_PLUGIN_IDS,
} from './contentPluginManifest';

/** Plumbing the shell ships: importers, exporters, sync transports and the export hub. */
export const FRAMEWORK_MODULE_IDS = [
  'herdboss',
  'evans',
  'csv-importer',
  'csv-exporter',
  'pedigree-print',
  'pedigree-cards',
  'cage-cards',
  'linebreeding-map',
  'descendants',
  'ownership',
  'vet-visit-packet',
  'backup-vault',
  'ics-calendar',
  'ocr-parser',
  'p2p-sync',
  'cloud-sync',
  'importExport',
  'admin',
  'prompts',
  'suggestions',
  'hider-helper',
  'hide-module',
  'workflows',
  'development',
  'read-only-safe-mode',
  'documentation',
] as const;

/** Screens and feature packs the owner can switch off; each screen id matches its route id. */
export const CONTENT_MODULE_IDS = [
  ...ROUTE_CONTENT_PLUGIN_IDS,
  ...ROUTELESS_CONTENT_PLUGIN_IDS,
] as const;

/** Every id the registry can hold: framework first, then content. */
export type AppModuleId =
  | (typeof FRAMEWORK_MODULE_IDS)[number]
  | (typeof CONTENT_MODULE_IDS)[number];

/** The switch word: `active` ships the module, `hidden` takes it off the app and out of the build. */
export type AppModuleStatus = 'active' | 'hidden';

/** Keeper status word for every module; the one-word switch per module. */
const HIDDEN: AppModuleStatus = 'hidden';
const ACTIVE: AppModuleStatus = 'active';

export const MODULE_STATUS: Readonly<Record<AppModuleId, AppModuleStatus>> = Object.freeze({
  ...CONTENT_PLUGIN_DEFAULT_STATUS,
  herdboss: HIDDEN,
  // Evans XML stays hidden until a real export proves the reader (EVANS-READER-1).
  evans: HIDDEN,
  'csv-importer': ACTIVE,
  'csv-exporter': ACTIVE,
  'pedigree-print': ACTIVE,
  'pedigree-cards': HIDDEN,
  'cage-cards': HIDDEN,
  // WO-67: hidden by default.
  'linebreeding-map': HIDDEN,
  // WO-68: hidden by default.
  'descendants': HIDDEN,
  // WO-69: hidden by default.
  'ownership': HIDDEN,
  // WO-66: hidden by default.
  'vet-visit-packet': HIDDEN,
  'backup-vault': ACTIVE,
  'ics-calendar': ACTIVE,
  'ocr-parser': HIDDEN,
  'p2p-sync': HIDDEN,
  'cloud-sync': HIDDEN,
  importExport: ACTIVE,
  // Compiled per build: dev preview makes admin active, all other builds keep it hidden.
  'admin': typeof __PEDIGREE_ADMIN_STATUS__ === 'string' ? __PEDIGREE_ADMIN_STATUS__ : HIDDEN,
  prompts: ACTIVE,
  suggestions: ACTIVE,
  'hider-helper': ACTIVE,
  'hide-module': ACTIVE,
  workflows: ACTIVE,
  development: ACTIVE,
  // WO-58: hidden by default; runtime override can enable it.
  'read-only-safe-mode': HIDDEN,
  documentation: HIDDEN,
  // Explicit active content modules; hidden ones inherit CONTENT_PLUGIN_DEFAULT_STATUS.
  dashboard: ACTIVE,
  herd: ACTIVE,
  bench: ACTIVE,
  breeding: ACTIVE,
  pedigree: ACTIVE,
  memo: ACTIVE,
  tasks: ACTIVE,
});

/** Every module the keeper build hides; what the build plugin reads to drop a screen. */
export const HIDDEN_MODULE_IDS: readonly AppModuleId[] = Object.freeze(
  (Object.keys(MODULE_STATUS) as AppModuleId[]).filter((id) => MODULE_STATUS[id] === 'hidden')
);

/** Status map for a build; devPreview turns admin on. */
declare const __PEDIGREE_ADMIN_STATUS__: AppModuleStatus;

/** Hidden ids for a build; an audit build returns none. */
export function moduleStatusForBuild(
  devPreview: boolean
): Readonly<Record<AppModuleId, AppModuleStatus>> {
  if (!devPreview) return MODULE_STATUS;
  return Object.freeze({ ...MODULE_STATUS, admin: ACTIVE });
}

/** `public/` files owned by one module; the build deletes them when it is hidden. */
export function hiddenModuleIdsForBuild(
  auditBuild: boolean,
  devPreview = false
): readonly AppModuleId[] {
  if (auditBuild) return Object.freeze([] as AppModuleId[]);
  const statuses = moduleStatusForBuild(devPreview);
  return Object.freeze(
    (Object.keys(statuses) as AppModuleId[]).filter((id) => statuses[id] === 'hidden')
  );
}

/** Modules and panels stubbed when hidden; `whenAllHidden` waits for a format family. */
export const MODULE_BUILD_PAYLOADS: Readonly<Partial<Record<AppModuleId, readonly string[]>>> =
  Object.freeze({
    'ocr-parser': ['ocr'],
  });

/** Panels inside staying screens; hidden owners stub them and turn `isModulePanelOn` false. */
export const MODULE_BUILD_STUBS: Readonly<
  Partial<Record<AppModuleId, readonly HiddenBuildStubSpec[]>>
> = Object.freeze({
  'ocr-parser': [
    {
      modulePath: 'src/components/PedigreeOcrScannerPanel',
      exportName: 'PedigreeOcrScannerPanel',
    },
  ],
  // HerdBoss reader only: stub it out while the shared panel stays for active importers.
  herdboss: [
    {
      modulePath: 'src/domain/importers/herdBossImporter',
      exportName: 'HerdBossImporter',
    },
  ],
  // Evans importer and writer stub out together until a real XML export is proven.
  evans: [
    {
      modulePath: 'src/domain/importers/evans/evansImporter',
      exportName: 'EvansXmlImporter',
    },
    {
      modulePath: 'src/domain/importers/evans/evansWriter',
      exportName: 'buildEvansXml',
    },
  ],
  // Shared importer panel leaves only when no importer format is left.
  'csv-importer': [
    {
      modulePath: 'src/components/ExternalImporterPanel',
      exportName: 'ExternalImporterPanel',
      whenAllHidden: ['herdboss', 'evans'],
    },
    {
      modulePath: 'src/domain/importers/csvPedigreeImporter',
      exportName: 'UniversalPedigreeImporter',
    },
  ],
  // Likewise the exporters section renders every format from one shared registry.
  'csv-exporter': [
    {
      modulePath: 'src/components/importExport/ExportersSection',
      exportName: 'ExportersSection',
      whenAllHidden: ['pedigree-print', 'pedigree-cards', 'binder', 'reports', 'evans'],
    },
  ],
  // Lazy panels of route-less modules still leave through the same resolveId stub.
  healthReference: [
    {
      modulePath: 'src/components/HealthReferencePanel',
      exportName: 'HealthReferenceModal',
    },
  ],
  'ics-calendar': [
    {
      modulePath: 'src/components/CalendarIntegrationModals',
      exportName: 'CalendarSyncConfirmModal',
    },
  ],
  // Binder option bar only; the binder HTML generator stays.
  binder: [
    {
      modulePath: 'src/components/print-preview/BinderOptionsPanel',
      exportName: 'BinderOptionsPanel',
      extraExports: ['Tabs', 'Ink', 'ink'],
    },
  ],
  // Documentation modal is stubbed; the shortcuts dialog stays separate.
  documentation: [
    {
      modulePath: 'src/components/HelpDocumentationModal',
      exportName: 'HelpDocumentationModal',
    },
  ],
  // Sync panel leaves only when both peer delta and cloud sync are hidden.
  'p2p-sync': [
    {
      modulePath: 'src/components/hub/HubSyncPanel',
      exportName: 'HubSyncPanel',
      whenAllHidden: ['cloud-sync'],
    },
  ],
});

  /** Panels inside staying screens that another module owns. */
export const MODULE_MOUNTED_PANELS: Readonly<
  Partial<Record<AppModuleId, readonly HiddenBuildStubSpec[]>>
> = Object.freeze({
  // The lazy Admin screen is omitted separately; only its mounted panels are listed here.
  admin: [
    // Admin Quick Add host is stubbed while admin is hidden.
    {
      modulePath: 'src/components/AdminQuickAddPanelHost',
      exportName: 'AdminQuickAddPanelHost',
    },
  ],
  genetics: [
    {
      modulePath: 'src/components/CoatExplorerSandbox',
      exportName: 'CoatExplorerSandbox',
    },
    {
      modulePath: 'src/components/PairingComparisonMatrix',
      exportName: 'PairingComparisonMatrix',
    },
    {
      modulePath: 'src/components/breeding/GeneticsBreakdownSection',
      exportName: 'GeneticsBreakdownSection',
    },
    {
      modulePath: 'src/components/FounderAndHeritabilityPanel',
      exportName: 'FounderAndHeritabilityPanel',
    },
    {
      modulePath: 'src/components/animalEditor/AnimalEditorGeneticsSection',
      exportName: 'AnimalEditorGeneticsSection',
    },
    {
      modulePath: 'src/components/ColorGeneticsNotice',
      exportName: 'ColorGeneticsNotice',
    },
    {
      modulePath: 'src/components/herd/HerdCarrierFilter',
      exportName: 'HerdCarrierFilter',
    },
    {
      modulePath: 'src/components/ColoredGenotypeDisplay',
      exportName: 'ColoredGenotypeDisplay',
      extraExports: ['AlleleProvenanceLegend'],
    },
  ],
  // E-Legs button lives inside the staying herd screen.
  'e-legs': [
    {
      modulePath: 'src/components/herd/LegEntryButton',
      exportName: 'LegEntryButton',
    },
  ],
  // Printable Reports button belongs to reports.
  reports: [
    {
      modulePath: 'src/components/hub/PrintableReportsButton',
      exportName: 'PrintableReportsButton',
    },
  ],
  // Wool harvest panel lives inside the staying animal profile.
  wool: [
    {
      modulePath: 'src/components/WoolHarvestPanel',
      exportName: 'WoolHarvestPanel',
    },
  ],
  // Cages panels live inside staying screens.
  'storage-forecast': [
    {
      modulePath: 'src/components/settings-sync/StorageForecastCard',
      exportName: 'StorageForecastCard',
    },
  ],
  // Rescue Bundle panel and link are stubbed when hidden.
  'rescue-bundle': [
    {
      modulePath: 'src/components/development/RescueBundlePanel',
      exportName: 'RescueBundlePanel',
      extraExports: ['RescueBundleLink'],
    },
  ],
  // Withdrawal Hold poster is stubbed when hidden.
  'withdrawal-poster': [
    {
      modulePath: 'src/components/WithdrawalPoster',
      exportName: 'WithdrawalPoster',
    },
  ],
  // Barn-Sitter sheet panel is docked in Reports and stubbed when hidden (T4-01 slice b).
  'barn-sitter': [
    {
      modulePath: 'src/components/barn-sitter/BarnSitterSheetPanel',
      exportName: 'BarnSitterSheetPanel',
    },
  ],
  cages: [
    {
      modulePath: 'src/components/speciesDashboard/SpeciesCagesHeader',
      exportName: 'SpeciesCagesHeader',
    },
    {
      modulePath: 'src/components/speciesDashboard/SpeciesCagesList',
      exportName: 'SpeciesCagesList',
    },
    {
      modulePath: 'src/components/speciesDashboard/CageOccupantChips',
      exportName: 'CageOccupantChips',
    },
    {
      modulePath: 'src/components/speciesDashboard/CagesNewCageForm',
      exportName: 'CagesNewCageForm',
    },
    {
      modulePath: 'src/components/FacilityPenBoard',
      exportName: 'FacilityPenBoard',
    },
    {
      modulePath: 'src/components/animalEditor/AnimalEditorCageField',
      exportName: 'AnimalEditorCageField',
    },
  ],
  // Scoped Cache Reset panel is stubbed when hidden.
  'scoped-cache-reset': [
    {
      modulePath: 'src/components/diagnostics/ScopedCacheResetPanel',
      exportName: 'ScopedCacheResetPanel',
    },
  ],
  // WO-66: Vet Visit Packet button and builder stub with the module.
  'vet-visit-packet': [
    {
      modulePath: 'src/components/VetPacketButton',
      exportName: 'VetPacketButton',
    },
  ],
  // WO-67: Linebreeding Map controls stub with the module.
  'linebreeding-map': [
    {
      modulePath: 'src/components/LinebreedingMap',
      exportName: 'LinebreedingMap',
    },
  ],
  // WO-68: Descendant Poster stubs with the module.
  'descendants': [
    {
      modulePath: 'src/components/Descendants',
      exportName: 'Descendants',
    },
  ],
  // WO-69: Ownership fields stub with the module.
  'ownership': [
    {
      modulePath: 'src/components/animalEditor/Ownership',
      exportName: 'Ownership',
      extraExports: ['save'],
    },
    {
      modulePath: 'src/domain/ownershipAttribution',
      exportName: 'ownershipLine',
    },
  ],
  // WO-64: Watermark stubs with `pedigree-cards`.
  'pedigree-cards': [
    {
      modulePath: 'src/components/Watermark',
      exportName: 'Watermark',
    },
  ],
});

// `MODULE_SHARED_CODE` lives in `./moduleSharedCode.ts` so its prose stays out of the boot graph.

/** Shell screens that are not optional modules: home plus the settings and developer surfaces. */
export const SHELL_ROUTE_IDS: readonly string[] = Object.freeze(['home', 'settings']);

/** Fixed shell screens that are not optional modules. */
export const MODULE_OWNERS: Readonly<Partial<Record<AppModuleId, AppModuleId>>> = Object.freeze({
  prompts: 'admin',
  suggestions: 'admin',
  'hider-helper': 'admin',
  workflows: 'admin',
  growth: 'breeding',
});

/** Every owner above `id`, nearest first, cycle-safe: a grandchild follows its grandparent too. */
export function ownerChainOf(id: string): readonly AppModuleId[] {
  const chain: AppModuleId[] = [];
  const seen = new Set<string>([id]);
  let current = MODULE_OWNERS[id as AppModuleId];
  while (current !== undefined && !seen.has(current)) {
    chain.push(current);
    seen.add(current);
    current = MODULE_OWNERS[current];
  }
  return Object.freeze(chain);
}

/** Hidden ids plus every module that follows a hidden owner, in `MODULE_STATUS` order. */
export function hiddenModuleIdsWithOwners(hiddenIds: readonly string[]): readonly AppModuleId[] {
  const hidden = new Set<string>(hiddenIds);
  let grew = true;
  while (grew) {
    grew = false;
    for (const [child, owner] of Object.entries(MODULE_OWNERS) as [AppModuleId, AppModuleId][]) {
      if (!hidden.has(child) && hidden.has(owner)) {
        hidden.add(child);
        grew = true;
      }
    }
  }
  return Object.freeze((Object.keys(MODULE_STATUS) as AppModuleId[]).filter((id) => hidden.has(id)));
}

/** True for Admin and every screen owned by it. */
export function isAdminOwnedRoute(routeId: string): boolean {
  if (routeId === 'admin') return true;
  return ownerChainOf(routeId).includes('admin');
}

/** One panel a hidden module owns alone: the module and the named export its importer uses. */
interface HiddenBuildStubSpec {
  /** Path from the project root, e.g. `src/components/PedigreeOcrScannerPanel.tsx`; extension optional. */
  readonly modulePath: string;
  /** Named export the importing screen uses, e.g. `PedigreeOcrScannerPanel`. */
  readonly exportName: string;
  /** Additional named component exports from the same file to stub as `() => null`. */
  readonly extraExports?: readonly string[];
  /** Other ids that must all be hidden before this stub applies. */
  readonly whenAllHidden?: readonly AppModuleId[];
}

/** A `MODULE_BUILD_STUBS` row together with the module that owns it. */
interface HiddenBuildStub extends HiddenBuildStubSpec {
  /** Module id whose switch removed the panel, e.g. `ocr-parser`. */
  readonly moduleId: AppModuleId;
}

/** One `public/` payload the build must leave out, with the module that owns it. */
interface HiddenBuildPayload {
  /** Module id whose switch removed the payload, e.g. `ocr-parser`. */
  readonly moduleId: AppModuleId;
  /** `dist/`-relative folder or file, e.g. `ocr`. */
  readonly path: string;
}

/** Whether a route is open given hidden ids and optional active overrides. */
export function isRouteVisibleWithHidden(
  hiddenIds: readonly string[],
  routeIdOrActiveIds: string | readonly string[],
  maybeRouteId?: string
): boolean {
  const activeIds = maybeRouteId === undefined ? [] : (routeIdOrActiveIds as readonly string[]);
  const routeId = maybeRouteId === undefined ? (routeIdOrActiveIds as string) : maybeRouteId;
  const isHidden = (id: string) => hiddenIds.includes(id) && !activeIds.includes(id);
  if (ownerChainOf(routeId).some((owner) => isHidden(owner))) return false;
  return SHELL_ROUTE_IDS.includes(routeId) || !isHidden(routeId);
}

export const SANDBOX_MODULE_OVERRIDES_STORAGE_KEY = 'pedigree.dev.moduleStatusOverrides.v1';

/**
 * Keeper-side Simple 3-Screen Mode lives in its own browser-local key. It layers a preset over
 * visibility checks without touching the sandbox override key or any workspace record.
 */
export const SIMPLE_MODE_STORAGE_KEY = 'pedigree.simpleMode.v1';

/** The one content screen Simple 3-Screen Mode keeps; Home and Settings are shell screens. */
export const SIMPLE_MODE_KEPT_CONTENT_MODULE_IDS = ['herd'] as const;

/** Every other content screen or feature pack is hidden while Simple 3-Screen Mode is on. */
export const SIMPLE_MODE_HIDDEN_MODULE_IDS: readonly AppModuleId[] = Object.freeze(
  CONTENT_MODULE_IDS.filter(
    (id) => !(SIMPLE_MODE_KEPT_CONTENT_MODULE_IDS as readonly string[]).includes(id)
  )
);

const SIMPLE_MODE_HIDDEN_MODULE_SET: ReadonlySet<string> = new Set(SIMPLE_MODE_HIDDEN_MODULE_IDS);

/** Whether Simple 3-Screen Mode hides this module id. */
export function isHiddenInSimpleMode(moduleId: string): boolean {
  return SIMPLE_MODE_HIDDEN_MODULE_SET.has(moduleId);
}

type SandboxOverrideListener = () => void;
const sandboxOverrideListeners = new Set<SandboxOverrideListener>();
let cachedSandboxOverrides: Partial<Record<AppModuleId, AppModuleStatus>> | null = null;
let cachedSimpleModeEnabled: boolean | null = null;
let sandboxStorageListenerInstalled = false;

/** Another tab changed the overrides or Simple Mode: drop caches and tell subscribers. */
function ensureSandboxStorageListener(): void {
  if (sandboxStorageListenerInstalled || typeof window === 'undefined') return;
  if (typeof window.addEventListener !== 'function') return;
  sandboxStorageListenerInstalled = true;
  window.addEventListener('storage', (event: StorageEvent) => {
    if (
      event.key !== null &&
      event.key !== SANDBOX_MODULE_OVERRIDES_STORAGE_KEY &&
      event.key !== SIMPLE_MODE_STORAGE_KEY
    ) {
      return;
    }
    cachedSandboxOverrides = null;
    cachedSimpleModeEnabled = null;
    for (const listener of sandboxOverrideListeners) listener();
  });
}
const EMPTY_SANDBOX_OVERRIDES: Readonly<Partial<Record<AppModuleId, AppModuleStatus>>> = Object.freeze({});

function isValidAppModuleId(id: string): id is AppModuleId {
  return Object.prototype.hasOwnProperty.call(MODULE_STATUS, id);
}

function readSandboxOverridesFromStorage(): Partial<Record<AppModuleId, AppModuleStatus>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SANDBOX_MODULE_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const next: Partial<Record<AppModuleId, AppModuleStatus>> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (key !== 'hide-module' && isValidAppModuleId(key) && (value === 'active' || value === 'hidden')) {
        next[key] = value;
      }
    }
    return next;
  } catch {
    // Ignore malformed or unavailable localStorage in sandbox preview.
    return {};
  }
}

/** Current browser-local module status overrides (empty in Node/SSR or when unset). */
export function getSandboxModuleOverrides(): Readonly<Partial<Record<AppModuleId, AppModuleStatus>>> {
  if (typeof window === 'undefined') return EMPTY_SANDBOX_OVERRIDES;
  ensureSandboxStorageListener();
  if (cachedSandboxOverrides === null) {
    cachedSandboxOverrides = Object.freeze(readSandboxOverridesFromStorage());
  }
  return cachedSandboxOverrides;
}

/** Resets the in-memory override and Simple Mode caches (used by tests). */
export function resetSandboxModuleOverridesCache(): void {
  cachedSandboxOverrides = null;
  cachedSimpleModeEnabled = null;
}

/** Subscribes to live module visibility changes in the current browser. */
export function subscribeSandboxModuleOverrides(listener: SandboxOverrideListener): () => void {
  sandboxOverrideListeners.add(listener);
  return () => {
    sandboxOverrideListeners.delete(listener);
  };
}

/** Whether Simple 3-Screen Mode is on in this browser. */
export function isSimpleModeEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  ensureSandboxStorageListener();
  if (cachedSimpleModeEnabled === null) {
    cachedSimpleModeEnabled = readSimpleModeFromStorage();
  }
  return cachedSimpleModeEnabled;
}

function readSimpleModeFromStorage(): boolean {
  try {
    const raw = window.localStorage.getItem(SIMPLE_MODE_STORAGE_KEY);
    if (!raw) return false;
    const parsed: unknown = JSON.parse(raw);
    return Boolean(
      parsed && typeof parsed === 'object' && (parsed as { enabled?: unknown }).enabled === true
    );
  } catch {
    // Malformed or unavailable storage means Simple Mode is off.
    return false;
  }
}

/** Turns Simple 3-Screen Mode on or off. Only the preset key changes; no record is touched. */
export function setSimpleModeEnabled(enabled: boolean): void {
  ensureSandboxStorageListener();
  cachedSimpleModeEnabled = enabled;
  if (typeof window !== 'undefined') {
    try {
      if (enabled) {
        window.localStorage.setItem(SIMPLE_MODE_STORAGE_KEY, JSON.stringify({ enabled: true }));
      } else {
        window.localStorage.removeItem(SIMPLE_MODE_STORAGE_KEY);
      }
    } catch {
      // Private browsing or quota: keep the in-memory preset for this tab.
    }
  }
  for (const listener of sandboxOverrideListeners) {
    listener();
  }
}

/** Subscribes to Simple 3-Screen Mode changes (shares the visibility listener set). */
export function subscribeSimpleMode(listener: SandboxOverrideListener): () => void {
  return subscribeSandboxModuleOverrides(listener);
}

function writeSandboxOverrides(next: Partial<Record<AppModuleId, AppModuleStatus>>): void {
  const frozen = Object.freeze({ ...next });
  cachedSandboxOverrides = frozen;
  if (typeof window !== 'undefined') {
    try {
      if (Object.keys(frozen).length === 0) {
        window.localStorage.removeItem(SANDBOX_MODULE_OVERRIDES_STORAGE_KEY);
      } else {
        window.localStorage.setItem(SANDBOX_MODULE_OVERRIDES_STORAGE_KEY, JSON.stringify(frozen));
      }
    } catch {
      // Ignore storage write failures (private browsing / quota).
    }
  }
  for (const listener of sandboxOverrideListeners) {
    listener();
  }
}

/** Sets or clears a browser-local sandbox status override for one module. */
export function setSandboxModuleOverride(
  moduleId: AppModuleId,
  status: AppModuleStatus | null
): void {
  if (moduleId === 'hide-module') return;
  const current = { ...getSandboxModuleOverrides() };
  if (status === null || status === MODULE_STATUS[moduleId]) {
    delete current[moduleId];
  } else {
    current[moduleId] = status;
  }
  writeSandboxOverrides(current);
}

/** Clears all browser-local sandbox module status overrides. */
export function clearSandboxModuleOverrides(): void {
  writeSandboxOverrides({});
}

/** Effective status in this browser: Simple 3-Screen preset, else sandbox override, else build word. */
export function getEffectiveModuleStatus(moduleId: AppModuleId): AppModuleStatus {
  if (isSimpleModeEnabled() && isHiddenInSimpleMode(moduleId)) return 'hidden';
  const overrides = getSandboxModuleOverrides();
  return overrides[moduleId] ?? MODULE_STATUS[moduleId];
}

/** Whether a mounted panel owner and its parent owners are active. */
export function isModulePanelOn(moduleId: AppModuleId): boolean {
  if (ownerChainOf(moduleId).some((owner) => getEffectiveModuleStatus(owner) !== 'active')) {
    return false;
  }
  return getEffectiveModuleStatus(moduleId) === 'active';
}

/** `public/` payloads to delete for hidden ids. */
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

/** Stubs to apply for hidden ids, in module id order. */
export function hiddenBuildStubs(hiddenIds: readonly string[]): readonly HiddenBuildStub[] {
  const collectFrom = (
    table: Readonly<Partial<Record<AppModuleId, readonly HiddenBuildStubSpec[]>>>
  ): HiddenBuildStub[] =>
    (Object.keys(table) as AppModuleId[]).flatMap((moduleId) => {
      if (isRouteVisibleWithHidden(hiddenIds, moduleId)) return [];
      return (table[moduleId] ?? [])
        .filter((stub) =>
          (stub.whenAllHidden ?? []).every((id) => !isRouteVisibleWithHidden(hiddenIds, id))
        )
        .map((stub) => ({ moduleId, ...stub }));
    });

  return Object.freeze([
    ...collectFrom(MODULE_BUILD_STUBS),
    ...collectFrom(MODULE_MOUNTED_PANELS),
  ]);
}
