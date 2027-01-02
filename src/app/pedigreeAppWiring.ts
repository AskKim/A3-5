/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Connects the reusable parts together for this app - storage, the phone or desktop shell, and the feature modules.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Application Layer Wiring: Engine Storage + Platform Bridge + Decoupled Feature Modules
 * (`@app/pedigreeAppWiring.ts`).
 *
 * Wiring: docs/WIRING_GUIDE.md § 1 — boot and the composition root; § 2 and § 3 meet here too.
 */

import {
  createPlatformBridge,
  type PlatformBridgeOptions,
} from '@engine/bridge/platformBridge';
import type { IPlatformBridge } from '@engine/bridge/platformBridge.interface';
import { type Animal, type WeightUnit } from '../domain/models';
import { ENCRYPTED_ENVELOPE_FORMAT } from '../domain/encryptedExport';
import {
  tryExtractGenericEncryptedEnvelopeFromZip,
  wrapGenericEncryptedZip,
  type GenericEncryptedEnvelope,
} from '@engine/primitives/crypto';
import {
  getGenericHeavyZipExportGate,
  type BrowserCompatibilityAssessment,
  type DeviceCapabilityTierNumber,
  type HeavyZipExportGate,
} from '@engine/primitives/deviceCapabilityProfile';
import {
  decodeGenericP2pSignalToken,
  encodeGenericP2pSignalToken,
  type GenericP2pSignalEnvelope,
  type GenericP2pWireConfig,
} from '@engine/primitives/genericSync';
import {
  buildQueryDeepLink,
  renderQrSvg,
  type QrSvgOptions,
} from '@engine/primitives/qrCodec';
import {
  hasStorageOperation,
  type IStorageAdapter,
} from '@engine/storage/storageAdapter.interface';
import type { PortableStorageBundle } from '@engine/storage/resilientStorageAdapter';
import { NativeBridgeStorageAdapter } from '@engine/storage/nativeBridgeStorageAdapter';
import type { VaultExportResult } from '@features/backup-vault';
import type { CsvExportOutput } from '@features/csv-exporter';
import type { CsvImportOptions, CsvImportResult } from '@features/csv-importer';
import type { PrintableHtmlSpec } from '@features/document-export';
import type { AnimalCsvConfigOptions, AnimalCsvFieldKey } from './animalCsvConfig';

import {
  createPedigreeBridgePlatformAdapter,
  pedigreeBridge,
  type PedigreeBridge,
} from '../native/pedigreeBridge';
import { logDiagnosticEvent, markCleanSessionExit, recordReactCrash } from '../storage/crashLogger';
import {
  isOpfsSupported,
  markTempOpfsFileActive,
  readTempOpfsFileAsBlob,
  removeTempOpfsFile,
  unmarkTempOpfsFileActive,
  writeTempOpfsFile,
  writeTempOpfsFileStreamed,
} from '../storage/opfsTempStream';
import type { StorageAdapter } from '../storage/storageAdapter';
import { acquireForegroundTransferLease } from '../storage/storageProbes';
import {
  configureCapturedIdeasBackingStore,
  configureStorageProtectionBridge,
  getBrowserOnlineStatus,
  writeIosStorageBridgeMissingKnown,
  getEffectiveOnlineStatus,
  isIosBrowser,
  isStandalonePwa,
  recordServerDateHeaderSkew,
} from '../storage/storageProtection';
import { WebSqliteAdapter } from '../storage/webSqliteAdapter';
import { scopeStorageKey } from '../storage/storageNamespace';
import { isModulePanelOn } from './moduleHiderIds';
import { resolveOAuthRedirectUri } from '@engine/bridge/nativeOAuth';
import { configureLazyRouteDefaults } from '@utils/lazyRoute';
import { FRESH_RELOAD_STORAGE_KEY } from '../domain/freshShellReloadKeys';
import {
  applyPwaUpdateNow,
  checkForPwaUpdateNow,
  purgePrecacheCaches,
  refreshPrecacheThroughServiceWorker,
} from '../storage/pwaUpdateManager';
import {
  configureWebFileBridge,
  configureWebFileRuntime,
} from '@utils/webFileActionsConfig';

export async function shareTextFileOrDownload(
  params: Parameters<typeof import('@utils/webFileActions').shareTextFileOrDownload>[0]
): Promise<import('@utils/webFileActions').FileShareOutcome> {
  const { shareTextFileOrDownload: share } = await import('@utils/webFileActions');
  return share(params);
}

const ANIMAL_PROFILES_STORAGE_KEY = 'pedigree:animal-profiles:v1';
const PEDIGREE_VAULT_FORMAT_TAG = 'pedigree-vault-v1';

let cachedDefaultPedigreeBridge: IPlatformBridge | null = null;
let runtimeDefaultsInitialized = false;
let bridgeDiagnosticsUnsubscribe: (() => void) | null = null;
let iosStorageBridgeMissingDiagnosticRecorded = false;

/**
 * Records (once per boot) that an iOS shell has no usable native storage port: writes the
 * keeper-facing marker and emits the `IOS_STORAGE_BRIDGE_MISSING` diagnostic. The app keeps
 * running on the durable browser store; the warning is what tells the keeper the risk.
 */
function recordIosStorageBridgeMissing(bridge: IPlatformBridge): void {
  writeIosStorageBridgeMissingKnown();
  if (iosStorageBridgeMissingDiagnosticRecorded) return;
  iosStorageBridgeMissingDiagnosticRecorded = true;
  const message =
    'iOS WKWebView requires a working native SQLite storage bridge; the iPhone shell has no native storage port, iOS may erase the browser store, and the herd can vanish on the next reload (7-day WebKit eviction).';
  try {
    bridge.logDiagnostic('error', 'IOS_STORAGE_BRIDGE_MISSING', message);
  } catch {
    // A bridge without a diagnostic sink must not break boot.
  }
  logDiagnosticEvent({
    level: 'error',
    category: 'storage',
    message: `[IOS_STORAGE_BRIDGE_MISSING] ${message}`,
  });
}

/** Resets the once-per-boot diagnostic guard for tests. */
export function resetIosStorageBridgeMissingDiagnosticForTests(): void {
  iosStorageBridgeMissingDiagnosticRecorded = false;
}

export interface GoogleCalendarClientHooks {
  onDiagnosticEvent?: (entry: {
    level: 'info' | 'warn' | 'error';
    category: 'runtime' | 'storage' | 'memory';
    message: string;
    error?: unknown;
  }) => void;
  onServerDateHeader?: (dateHeader: string | null | undefined) => void;
  /** App wiring supplies the Android wrapper's custom-scheme redirect URI when hosted natively. */
  resolveOAuthRedirectUri?: (webRedirectUri: string) => string;
  /** App wiring supplies the existing Pause App Updates switch; absent means online. */
  isOnline?: () => boolean;
}

let googleCalendarClientHooksLoader: (() => GoogleCalendarClientHooks) | null = null;

/** The calendar binding calls this when a screen asks it to act; boot only registers the loader. */
export function loadGoogleCalendarClientHooks(): GoogleCalendarClientHooks {
  return googleCalendarClientHooksLoader ? googleCalendarClientHooksLoader() : {};
}

function setGoogleCalendarClientHooksLoader(loader: () => GoogleCalendarClientHooks): void {
  googleCalendarClientHooksLoader = loader;
}

export function createPedigreePlatformBridge(options: PlatformBridgeOptions = {}): IPlatformBridge {
  return createPlatformBridge({
    nativeBridgeKey: 'pedigreeNative',
    isOnline: getBrowserOnlineStatus,
    ...options,
  });
}

export function createPedigreeBridgeAdapter(options: {
  nativeBridge?: PedigreeBridge;
  bridge?: IPlatformBridge;
} = {}): IPlatformBridge {
  const baseBridge = options.bridge ?? createPedigreePlatformBridge();
  return createPedigreeBridgePlatformAdapter(
    options.nativeBridge ?? pedigreeBridge,
    baseBridge,
    getBrowserOnlineStatus
  );
}

export function initializePedigreeRuntimeDefaults(bridge?: IPlatformBridge): IPlatformBridge {
  const activeBridge = bridge ?? cachedDefaultPedigreeBridge ?? createPedigreeBridgeAdapter();
  cachedDefaultPedigreeBridge = activeBridge;

  configureLazyRouteDefaults({
    reloadSessionKey: scopeStorageKey('pedigree_chunk_reload_ts'),
    pendingBootSessionKey: scopeStorageKey('pedigree_pending_boot_ts'),
    freshReloadStorageKey: scopeStorageKey(FRESH_RELOAD_STORAGE_KEY),
    onDiagnosticEvent: (entry) => logDiagnosticEvent(entry),
    onCleanSessionExit: () => markCleanSessionExit(),
    onReactCrash: (error, stack) => recordReactCrash(error, stack),
    // A static import on purpose: lazy-loading the updater here closed a static cycle between the
    // boot wiring and the update manager, which the chunk gate refuses. The cost is four edges.
    onBeforeReload: async () => {
      await checkForPwaUpdateNow();
      // The update check alone cannot break a reload loop: if the replacement worker's own install
      // failed, the old precache still serves the old entry. Clearing the asset caches first means
      // the reload re-fetches the current index and chunks from the network instead.
      await purgePrecacheCaches();
    },
    // IMP-618: the one action a stale route chunk offers is the app's own update path — the same
    // function the "Update ready" card calls — so the fix is one behavior, not two.
    onApplyUpdate: async () => {
      await applyPwaUpdateNow();
    },
    // IMP-618 A: a failed route chunk asks the worker for a fresh precache before the one reload,
    // so the reload is answered from the build the origin serves, not the precache that names the
    // chunk the deploy removed.
    onRefreshPrecache: async () => {
      await refreshPrecacheThroughServiceWorker();
    },
    // OFFLINE-NET-2: Pause App Updates holds the route-open `/build.json` check.
    isOnline: getEffectiveOnlineStatus,
  });

  configureWebFileBridge({
    isNativeWrapper: () => activeBridge.getCapabilities().hasNativeBridge,
    exportOrShareBinary: (req) => activeBridge.exportBinary(req),
  });

  configureWebFileRuntime({
    onDiagnosticEvent: (entry) => logDiagnosticEvent(entry),
    acquireForegroundTransferLease: () => acquireForegroundTransferLease(),
    isIosBrowser: () => isIosBrowser(),
    isStandalonePwa: () => isStandalonePwa(),
    opfsTemp: {
      isSupported: () => isOpfsSupported(),
      markActive: (fileName) => markTempOpfsFileActive(fileName),
      unmarkActive: (fileName) => unmarkTempOpfsFileActive(fileName),
      readAsBlob: (fileName) => readTempOpfsFileAsBlob(fileName),
      remove: (fileName) => removeTempOpfsFile(fileName),
      write: (prefix, payload, ext, opts) => writeTempOpfsFile(prefix, payload, ext, opts),
      writeStreamed: (prefix, ext, writer, opts) =>
        writeTempOpfsFileStreamed(prefix, ext, writer, opts),
    },
  });

  // Keep the Google Calendar binding out of boot: register a loader the binding resolves when a
  // screen asks it to act, instead of importing `@app/pedigreeCalendarClient` here.
  setGoogleCalendarClientHooksLoader(() => ({
    onDiagnosticEvent: (entry) => logDiagnosticEvent(entry),
    onServerDateHeader: (dateHeader) => recordServerDateHeaderSkew(dateHeader),
    isOnline: getEffectiveOnlineStatus,
    resolveOAuthRedirectUri: (webRedirectUri) =>
      resolveOAuthRedirectUri(webRedirectUri, activeBridge.getCapabilities().shell === 'android-webview'),
  }));

  configureStorageProtectionBridge(activeBridge);
  // The captured-ideas store is NOT imported here. The Suggestions Backlog is an Admin-owned screen,
  // so boot was carrying the store and its parser for a screen a keeper may never open, and sharing
  // the store with that lazy screen split it into its own boot chunk (~9 KiB that `verify:chunks`
  // refused). Boot now fills the adapter SLOT in `storage/storageProtection` and the store reads it
  // when the screen opens; `app/ports/ideasBacklog.tsx` is the one place that imports the store.
  const caps = activeBridge.getCapabilities();
  if (caps.requiresIosStorageBridge && caps.hasNativeBridge && activeBridge.invokeStorageBridge) {
    configureCapturedIdeasBackingStore(
      new NativeBridgeStorageAdapter(activeBridge, scopeStorageKey('pedigree_ideas'))
    );
  } else {
    configureCapturedIdeasBackingStore(null);
    if (caps.requiresIosStorageBridge) {
      recordIosStorageBridgeMissing(activeBridge);
    }
  }
  // The engine bridge buffers its own diagnostics because `@engine` may not import the app's crash
  // logger. Forward them here so a failed OPFS, IndexedDB or share call reaches the diagnostics
  // panel and the support bundle instead of dying in a ring nothing reads.
  bridgeDiagnosticsUnsubscribe?.();
  bridgeDiagnosticsUnsubscribe =
    activeBridge.onDiagnostic?.((event) => {
      logDiagnosticEvent({
        level: event.level,
        category: 'runtime',
        message: `[${event.code}] ${event.message}`,
        ...(event.meta ? { details: event.meta } : {}),
      });
    }) ?? null;

  runtimeDefaultsInitialized = true;
  return activeBridge;
}

export function getDefaultPedigreeBridge(): IPlatformBridge {
  if (!cachedDefaultPedigreeBridge || !runtimeDefaultsInitialized) {
    return initializePedigreeRuntimeDefaults(cachedDefaultPedigreeBridge ?? undefined);
  }
  return cachedDefaultPedigreeBridge;
}

/**
 * Constructs the Layer 3 domain `StorageAdapter`.
 * When running in an Apple `WKWebView` (`requiresIosStorageBridge === true`), routes
 * SQLite binary persistence through `NativeBridgeStorageAdapter` (native iOS SQLite in
 * `Application Support/`) instead of evictable WebKit IndexedDB.
 */
export function createPedigreeDomainStorageAdapter(options: {
  bridge?: IPlatformBridge;
  backingStore?: IStorageAdapter;
  namespace?: string;
} = {}): StorageAdapter {
  let adapter: StorageAdapter;
  if (options.backingStore) {
    adapter = new WebSqliteAdapter(undefined, options.backingStore);
  } else {
    const activeBridge = options.bridge ?? getDefaultPedigreeBridge();
    const caps = activeBridge.getCapabilities();
    if (caps.requiresIosStorageBridge && caps.hasNativeBridge && activeBridge.invokeStorageBridge) {
      const nativeBacking = new NativeBridgeStorageAdapter(
        activeBridge,
        options.namespace || scopeStorageKey('pedigree_db')
      );
      adapter = new WebSqliteAdapter(undefined, nativeBacking);
    } else {
      if (caps.requiresIosStorageBridge) {
        recordIosStorageBridgeMissing(activeBridge);
      }
      adapter = new WebSqliteAdapter();
    }
  }
  return withReadOnlySafeModeGuard(adapter);
}

/**
 * Blocks every storage write while Read-Only Safe Mode is on (its hidden module is active).
 * The guard reads the browser-local module override, which `enableReadOnlySafeMode` and the
 * `?safe=1` startup sync turn on, so no extra state chunk joins the boot closure.
 */
export function withReadOnlySafeModeGuard(adapter: StorageAdapter): StorageAdapter {
  return new Proxy(adapter, {
    get(target, property) {
      const value = target[property as keyof StorageAdapter] as unknown;
      if (
        typeof value === 'function' &&
        typeof property === 'string' &&
        /^(save|delete|replace|importRaw|rebuild)/.test(property)
      ) {
        return (...args: unknown[]) =>
          isModulePanelOn('read-only-safe-mode')
            ? Promise.reject(
                Object.assign(
                  new Error(
                    'Read-Only Safe Mode is on — export your data first before making changes.'
                  ),
                  { keeperMessage: true }
                )
              )
            : (value as (...callArgs: unknown[]) => unknown).apply(target, args);
      }
      return value;
    },
  });
}

export async function createPedigreeStorageRuntime(options: {
  bridge?: IPlatformBridge;
  preferSqliteWasm?: boolean;
  namespace?: string;
} = {}): Promise<{ bridge: IPlatformBridge; storage: IStorageAdapter }> {
  const { createResilientStorageAdapter } = await import('@engine/storage/resilientStorageAdapter');
  const bridge = options.bridge ?? createPedigreePlatformBridge();
  const storage = await createResilientStorageAdapter({
    namespace: options.namespace || scopeStorageKey('pedigree_alpha3'),
    bridge,
    preferSqliteWasm: options.preferSqliteWasm ?? true,
    // A memory-only fallback looks like success and loses the herd on reload. Fail loudly instead:
    // the wiped-storage recovery dialog is the supported path back from a dead durable store.
    allowMemoryFallback: false,
  });
  return { bridge, storage };
}

interface AnimalProfileRepository {
  loadProfiles(): Promise<Animal[]>;
  saveProfiles(profiles: Animal[]): Promise<number>;
  upsertProfiles(incoming: Animal[]): Promise<{ total: number; added: number; updated: number }>;
  removeProfile(id: string): Promise<boolean>;
  exportBundle(): Promise<PortableStorageBundle>;
  restoreBundle(bundle: PortableStorageBundle | string): Promise<{ restoredCount: number }>;
}

export function createAnimalProfileRepository(storage: IStorageAdapter): AnimalProfileRepository {
  async function loadProfiles(): Promise<Animal[]> {
    const raw = await storage.getItem(ANIMAL_PROFILES_STORAGE_KEY);
    if (typeof raw !== 'string' || !raw.trim()) {
      return [];
    }
    const { deserializeAnimalProfiles } = await import('./animalProfileSchema');
    return deserializeAnimalProfiles(raw);
  }

  async function saveProfiles(profiles: Animal[]): Promise<number> {
    const { normalizeAnimalProfileRecord, serializeAnimalProfiles } = await import(
      './animalProfileSchema'
    );
    const normalized = profiles.map((p) => normalizeAnimalProfileRecord(p, p.species || 'Rabbit'));
    await storage.setItem(ANIMAL_PROFILES_STORAGE_KEY, serializeAnimalProfiles(normalized));
    if (hasStorageOperation(storage, 'flush')) {
      await storage.flush?.();
    }
    return normalized.length;
  }

  async function upsertProfiles(
    incoming: Animal[]
  ): Promise<{ total: number; added: number; updated: number }> {
    const [{ normalizeAnimalProfileRecord }, existing] = await Promise.all([
      import('./animalProfileSchema'),
      loadProfiles(),
    ]);
    const byId = new Map<string, Animal>();
    for (const item of existing) {
      byId.set(item.id, item);
    }
    let added = 0;
    let updated = 0;
    for (const item of incoming) {
      const clean = normalizeAnimalProfileRecord(item, item.species || 'Rabbit');
      if (byId.has(clean.id)) {
        updated += 1;
      } else {
        added += 1;
      }
      byId.set(clean.id, clean);
    }
    const merged = Array.from(byId.values());
    await saveProfiles(merged);
    return { total: merged.length, added, updated };
  }

  async function removeProfile(id: string): Promise<boolean> {
    const existing = await loadProfiles();
    const filtered = existing.filter((p) => p.id !== id);
    if (filtered.length === existing.length) {
      return false;
    }
    await saveProfiles(filtered);
    return true;
  }

  return {
    loadProfiles,
    saveProfiles,
    upsertProfiles,
    removeProfile,
    exportBundle: async () => {
      const { exportPortableStorageBundle } = await import('@engine/storage/resilientStorageAdapter');
      return exportPortableStorageBundle(storage, 'pedigree:');
    },
    restoreBundle: async (bundle) => {
      const { restorePortableStorageBundle } = await import(
        '@engine/storage/resilientStorageAdapter'
      );
      return restorePortableStorageBundle(storage, bundle);
    },
  };
}

interface AnimalCsvImportWorkflowOptions
  extends AnimalCsvConfigOptions,
    CsvImportOptions<AnimalCsvFieldKey> {}

export async function importAnimalCsvToStorage(
  input: string | Uint8Array,
  storage: IStorageAdapter,
  options: AnimalCsvImportWorkflowOptions = {}
): Promise<CsvImportResult<Animal, AnimalCsvFieldKey>> {
  const [{ createAnimalCsvSchemaConfig }, { runCsvImport }] = await Promise.all([
    import('./animalCsvConfig'),
    import('@features/csv-importer'),
  ]);
  const schema = createAnimalCsvSchemaConfig({
    fallbackSpecies: options.fallbackSpecies,
    defaultWeightUnit: options.defaultWeightUnit,
  });
  const repository = createAnimalProfileRepository(storage);

  // A Sire or Dam column may carry an id, a tag or "Name (Tag)" as the export writes it. Read it
  // back against the herd on hand so a round trip keeps the real link instead of the label.
  async function resolveParentRefs(records: Animal[]): Promise<Animal[]> {
    const existing = await repository.loadProfiles();
    const byKey = new Map<string, string>();
    for (const animal of existing) {
      byKey.set(animal.id.trim().toLowerCase(), animal.id);
      if (animal.tattoo.trim()) byKey.set(animal.tattoo.trim().toLowerCase(), animal.id);
      if (animal.name.trim()) byKey.set(animal.name.trim().toLowerCase(), animal.id);
    }
    const resolveOne = (raw: string): string => {
      const clean = (raw || '').trim();
      if (!clean) return '';
      const direct = byKey.get(clean.toLowerCase());
      if (direct) return direct;
      const labelled = /^(.*?)\s*\(([^)]+)\)$/.exec(clean);
      if (labelled) {
        const tag = byKey.get(labelled[2].trim().toLowerCase());
        if (tag) return tag;
        const name = byKey.get(labelled[1].trim().toLowerCase());
        if (name) return name;
      }
      return clean;
    };
    return records.map((record) => ({
      ...record,
      sireId: resolveOne(record.sireId),
      damId: resolveOne(record.damId),
    }));
  }

  return runCsvImport(
    input,
    schema,
    async (records) => {
      const resolved = await resolveParentRefs(records);
      await repository.upsertProfiles(resolved);
      return { savedCount: resolved.length };
    },
    {
      columnOverrides: options.columnOverrides,
      skipInvalidRows: options.skipInvalidRows,
      dryRun: options.dryRun,
    }
  );
}

export async function exportAnimalCsvFromStorage(
  storage: IStorageAdapter,
  options: {
    species?: string;
    weightUnit?: WeightUnit;
    dateSlug?: string;
  } = {}
): Promise<CsvExportOutput> {
  const repo = createAnimalProfileRepository(storage);
  const [{ createAnimalCsvExportSchema }, { exportRecordsToCsv }, all] = await Promise.all([
    import('./animalCsvConfig'),
    import('@features/csv-exporter'),
    repo.loadProfiles(),
  ]);
  const byId = new Map<string, Animal>(all.map((a) => [a.id, a]));
  const speciesFilter = options.species ? options.species.toLowerCase() : '';
  const filtered = speciesFilter
    ? all.filter((a) => a.species.toLowerCase() === speciesFilter)
    : all;
  const schema = createAnimalCsvExportSchema({
    animalById: byId,
    weightUnit: options.weightUnit,
  });
  return exportRecordsToCsv(filtered, schema, {
    filePrefix: 'pedigree',
    segment: options.species,
    dateSlug: options.dateSlug,
  });
}

export async function exportPedigreePortableVault(
  storage: IStorageAdapter,
  options: { compressZip?: boolean } = {}
): Promise<VaultExportResult> {
  const { exportPortableVault } = await import('@features/backup-vault');
  return exportPortableVault(storage, {
    appFormatTag: PEDIGREE_VAULT_FORMAT_TAG,
    keyPrefix: 'pedigree:',
    compressZip: options.compressZip,
  });
}

export async function restorePedigreePortableVault(
  storage: IStorageAdapter,
  input: string | Uint8Array,
  options: { clearExisting?: boolean } = {}
): Promise<{ restoredCount: number }> {
  const { restorePortableVault } = await import('@features/backup-vault');
  const res = await restorePortableVault(storage, input, {
    expectedAppFormatTag: PEDIGREE_VAULT_FORMAT_TAG,
    clearExisting: options.clearExisting,
    // Vaults written before the engine sealed the envelope labels keep restoring, as they did
    // before the engine bump; their bundle checksum is still verified.
    allowLegacyChecksum: true,
  });
  return { restoredCount: res.restoredCount };
}

export async function printPedigreeDocument(
  bridge: IPlatformBridge,
  spec: PrintableHtmlSpec
): Promise<boolean> {
  const { buildPrintableHtmlDocument, dispatchPrintPackage } = await import(
    '@features/document-export'
  );
  const pkg = buildPrintableHtmlDocument(spec);
  return dispatchPrintPackage(bridge, pkg);
}

export async function downloadPedigreeDocumentHtml(
  bridge: IPlatformBridge,
  spec: PrintableHtmlSpec,
  filename: string
) {
  const { buildPrintableHtmlDocument, dispatchHtmlDownloadPackage } = await import(
    '@features/document-export'
  );
  const pkg = buildPrintableHtmlDocument(spec);
  return dispatchHtmlDownloadPackage(bridge, pkg, filename, 'save');
}

// The task-to-feed adapter lives in `./pedigreeTasksIcsFeed.ts`: `ics-calendar` can be hidden, so a
// static import of it from this boot module sent a switched-off module's builder to the first paint
// (`npm run verify:hidden-boot`). Nothing on the boot path imports the feature now.

// The OCR summary reader lives in `./pedigreeOcrSummary.ts`: the OCR module is hidden, so a static
// import of it from this boot module sent a switched-off module's pipeline to the first paint
// (`npm run verify:hidden-boot`). Callers load that file at the click that runs a scan.

export function wrapPedigreeEncryptedZip(
  envelope: GenericEncryptedEnvelope,
  originalFileNameLabel?: string
): Uint8Array {
  return wrapGenericEncryptedZip({
    envelope,
    payloadEntryName: 'ENCRYPTED-PAYLOAD.json',
    readmeTitle: 'The Free Pedigree Project — Passphrase-Encrypted Backup',
    restoreHint:
      'Restore via The Free Pedigree Project -> Settings -> App Info -> Open Import/Export -> Restore / Replace (.JSON / .ZIP), then enter your passphrase.',
    originalFileNameLabel,
  });
}

export function extractPedigreeEncryptedEnvelopeFromZip(
  bytes: Uint8Array,
  fileName?: string
): GenericEncryptedEnvelope | null {
  return tryExtractGenericEncryptedEnvelopeFromZip(bytes, {
    fileName,
    expectedFormat: ENCRYPTED_ENVELOPE_FORMAT,
    payloadEntryName: 'ENCRYPTED-PAYLOAD.json',
  });
}

const PEDIGREE_P2P_WIRE_CONFIG: GenericP2pWireConfig<
  'pedigree-p2p-delta-v1',
  'pedigree-p2p-ack-v1'
> = {
  deltaKind: 'pedigree-p2p-delta-v1',
  ackKind: 'pedigree-p2p-ack-v1',
  signalPrefix: 'PEDIGREE-P2P-V1:',
  invalidPayloadMessage: 'Unrecognized P2P message format.',
};

export function encodePedigreeP2pSignal(envelope: GenericP2pSignalEnvelope): string {
  return encodeGenericP2pSignalToken(envelope, PEDIGREE_P2P_WIRE_CONFIG.signalPrefix);
}

export function decodePedigreeP2pSignal(raw: string): GenericP2pSignalEnvelope {
  return decodeGenericP2pSignalToken(raw, PEDIGREE_P2P_WIRE_CONFIG.signalPrefix);
}

export function buildPedigreeRecordDeepLink(params: {
  baseUrl?: string;
  animalId: string;
  species?: string;
  tab?: string;
}): string {
  return buildQueryDeepLink(params.baseUrl, [
    ['view', params.tab || 'pedigree'],
    ['species', params.species],
    ['animal', params.animalId],
  ]);
}

export function renderPedigreeQrSvg(text: string, options?: QrSvgOptions): string {
  return renderQrSvg(text, {
    ariaLabel: 'The Free Pedigree Project QR code',
    ...options,
  });
}

export function getPedigreeHeavyZipGate(
  assessment: { tier: DeviceCapabilityTierNumber },
  browserCompat: BrowserCompatibilityAssessment
): HeavyZipExportGate {
  return getGenericHeavyZipExportGate(assessment, browserCompat, {
    datasetLabel: 'herd records',
    jsonBackupLabel: 'Timestamped Backup (.JSON)',
  });
}

