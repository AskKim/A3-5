// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour of the composition root's real edges: which storage backing the runtime picks, how a
 * bridge diagnostic reaches the crash log, that the animal profile repository keeps added and
 * updated rows straight, and that the CSV import/export workflows save and filter through storage.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPlatformBridge } from '@engine/bridge/platformBridge';
import type {
  IPlatformBridge,
  PlatformCapabilities,
  PlatformDiagnosticEvent,
} from '@engine/bridge/platformBridge.interface';
import type { IStorageAdapter } from '@engine/storage/storageAdapter.interface';
import {
  assessGenericBrowserCompatibility,
  type BrowserFeatureSignals,
} from '@engine/primitives/deviceCapabilityProfile';
import { ENCRYPTED_ENVELOPE_FORMAT } from '../../domain/encryptedExport';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import { pedigreeBridge } from '../../native/pedigreeBridge';
import {
  logDiagnosticEvent,
  markCleanSessionExit,
  recordReactCrash,
} from '../../storage/crashLogger';
import {
  capturedIdeasBackingStore,
  readIosStorageBridgeMissingKnown,
  resetIosStorageBridgeMissingForTests,
} from '../../storage/storageProtection';
import { resetWebFileConfiguration, downloadBlobDirect } from '@utils/webFileActions';
import {
  buildPedigreeRecordDeepLink,
  createAnimalProfileRepository,
  createPedigreeBridgeAdapter,
  createPedigreeDomainStorageAdapter,
  createPedigreeStorageRuntime,
  decodePedigreeP2pSignal,
  downloadPedigreeDocumentHtml,
  encodePedigreeP2pSignal,
  exportAnimalCsvFromStorage,
  exportPedigreePortableVault,
  extractPedigreeEncryptedEnvelopeFromZip,
  getPedigreeHeavyZipGate,
  loadGoogleCalendarClientHooks,
  importAnimalCsvToStorage,
  resetIosStorageBridgeMissingDiagnosticForTests,
  initializePedigreeRuntimeDefaults,
  printPedigreeDocument,
  renderPedigreeQrSvg,
  restorePedigreePortableVault,
  wrapPedigreeEncryptedZip,
} from '../pedigreeAppWiring';

const wiringMocks = vi.hoisted(() => ({
  lazy: null as unknown,
  webFileBridge: null as unknown,
  webFileRuntime: null as unknown,
  pwa: {
    check: vi.fn(async (): Promise<'unavailable'> => 'unavailable'),
    purge: vi.fn(async () => 0),
    apply: vi.fn(async () => false),
    refresh: vi.fn(async () => 0),
  },
}));

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return {
    ...actual,
    logDiagnosticEvent: vi.fn(actual.logDiagnosticEvent),
    markCleanSessionExit: vi.fn(),
    recordReactCrash: vi.fn(),
  };
});

vi.mock('../../storage/pwaUpdateManager', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/pwaUpdateManager')>();
  return {
    ...actual,
    applyPwaUpdateNow: wiringMocks.pwa.apply,
    checkForPwaUpdateNow: wiringMocks.pwa.check,
    purgePrecacheCaches: wiringMocks.pwa.purge,
    refreshPrecacheThroughServiceWorker: wiringMocks.pwa.refresh,
  };
});

vi.mock('@utils/lazyRoute', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/lazyRoute')>();
  return {
    ...actual,
    configureLazyRouteDefaults: (
      options: Parameters<typeof actual.configureLazyRouteDefaults>[0]
    ) => {
      wiringMocks.lazy = options;
      actual.configureLazyRouteDefaults(options);
    },
  };
});

vi.mock('@utils/webFileActionsConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActionsConfig')>();
  return {
    ...actual,
    configureWebFileBridge: (options: Parameters<typeof actual.configureWebFileBridge>[0]) => {
      wiringMocks.webFileBridge = options;
      actual.configureWebFileBridge(options);
    },
    configureWebFileRuntime: (options: Parameters<typeof actual.configureWebFileRuntime>[0]) => {
      wiringMocks.webFileRuntime = options;
      actual.configureWebFileRuntime(options);
    },
  };
});

const logDiagnosticEventSpy = vi.mocked(logDiagnosticEvent);
const markCleanSessionExitSpy = vi.mocked(markCleanSessionExit);
const recordReactCrashSpy = vi.mocked(recordReactCrash);

function hook(record: unknown, name: string): (...args: unknown[]) => unknown {
  const value =
    record && typeof record === 'object' ? (record as Record<string, unknown>)[name] : undefined;
  if (typeof value !== 'function') throw new Error(`expected ${name} to be a function`);
  return value as (...args: unknown[]) => unknown;
}

function capabilities(overrides: Partial<PlatformCapabilities> = {}): PlatformCapabilities {
  return {
    shell: 'web-browser',
    hasNativeBridge: false,
    hasPersistentStorage: false,
    requiresIosStorageBridge: false,
    supportsOpfs: false,
    supportsIndexedDb: true,
    supportsWebSqlite: true,
    supportsWebWorkers: true,
    canPrintDirect: false,
    canShareBinary: false,
    canAccessFileSystem: false,
    hasHardwareBackNavigation: false,
    hasNfc: false,
    ...overrides,
  };
}

function makeBridge(overrides: Partial<IPlatformBridge> = {}): IPlatformBridge {
  const caps = overrides.getCapabilities?.() ?? capabilities();
  return {
    shellType: 'web-browser',
    detectCapabilities: vi.fn(async () => caps),
    getCapabilities: vi.fn(() => caps),
    exportBinary: vi.fn(async () => ({ ok: true, handledBy: 'web-download' as const })),
    printDocument: vi.fn(async () => true),
    registerBackHandler: vi.fn(() => () => {}),
    logDiagnostic: vi.fn(),
    ...overrides,
  };
}

function makeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const flush = vi.fn(async () => undefined);
  const storage: IStorageAdapter = {
    name: 'fake-storage',
    capabilities: {
      driver: 'memory',
      isPersistent: true,
      supportsBinary: true,
      supportsTransactions: false,
      supportsFlush: true,
      supportsClose: false,
      supportsQuerying: false,
      supportsStreaming: false,
    },
    isSupported: async () => true,
    initialize: async () => undefined,
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, value) => {
      data.set(key, typeof value === 'string' ? value : new TextDecoder().decode(value));
    },
    removeItem: async (key) => {
      data.delete(key);
    },
    clear: async () => {
      data.clear();
    },
    keys: async (filter) =>
      [...data.keys()].filter((key) => !filter?.prefix || key.startsWith(filter.prefix)),
    hasItem: async (key) => data.has(key),
    getQuotaInfo: async () => ({ bytesUsed: 0 }),
    flush,
  };
  return { storage, data, flush };
}

afterEach(() => {
  resetWebFileConfiguration();
  resetIosStorageBridgeMissingForTests();
  resetIosStorageBridgeMissingDiagnosticForTests();
  vi.clearAllMocks();
});

describe('pedigree app runtime wiring', () => {
  it('installs the native ideas backing store on an iOS bridge and forwards bridge diagnostics once', async () => {
    const captured: { listener: ((event: PlatformDiagnosticEvent) => void) | null } = {
      listener: null,
    };
    const exportBinary = vi.fn(async () => ({ ok: true, handledBy: 'native-ios' as const }));
    const bridge = makeBridge({
      shellType: 'ios-wkwebview',
      getCapabilities: vi.fn(() =>
        capabilities({
          shell: 'ios-wkwebview',
          hasNativeBridge: true,
          requiresIosStorageBridge: true,
        })
      ),
      invokeStorageBridge: vi.fn(async () => ({ ok: true })),
      exportBinary,
      onDiagnostic: vi.fn((next) => {
        captured.listener = next;
        return () => {
          captured.listener = null;
        };
      }),
    });

    initializePedigreeRuntimeDefaults(bridge);

    expect(capturedIdeasBackingStore()).not.toBeNull();
    logDiagnosticEventSpy.mockClear();
    captured.listener?.({
      timestamp: '2026-12-17T00:00:00.000Z',
      level: 'warn',
      code: 'OPFS_WRITE_FAILED',
      message: 'scratch write refused',
      meta: { key: 'tmp-1' },
    });
    expect(logDiagnosticEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        category: 'runtime',
        message: '[OPFS_WRITE_FAILED] scratch write refused',
        details: { key: 'tmp-1' },
      })
    );
    captured.listener?.({
      timestamp: '2026-12-17T00:00:01.000Z',
      level: 'info',
      code: 'SAVE_OK',
      message: 'saved',
    });
    const bare = logDiagnosticEventSpy.mock.calls.at(-1)?.[0];
    expect(bare?.message).toBe('[SAVE_OK] saved');
    expect(bare).not.toHaveProperty('details');

    await downloadBlobDirect('herd.json', new Blob(['{}'], { type: 'application/json' }));
    expect(exportBinary).toHaveBeenCalledWith(
      expect.objectContaining({
        filename: 'herd.json',
        mimeType: 'application/json',
        mode: 'save',
      })
    );
  });

  it('leaves the ideas backing store empty on a browser bridge without a diagnostics channel', () => {
    const bridge = makeBridge();

    initializePedigreeRuntimeDefaults(bridge);

    expect(capturedIdeasBackingStore()).toBeNull();
  });

  it('builds the domain storage adapter from an injected backing store or the active bridge', () => {
    const injected = makeStorage().storage;
    const fromBacking = createPedigreeDomainStorageAdapter({ backingStore: injected });
    expect(fromBacking.engineName).toBe('Local Store (fake-storage)');
    expect(typeof fromBacking.loadSnapshot).toBe('function');

    const iosBridge = makeBridge({
      getCapabilities: vi.fn(() =>
        capabilities({ shell: 'ios-wkwebview', hasNativeBridge: true, requiresIosStorageBridge: true })
      ),
      invokeStorageBridge: vi.fn(async () => ({ ok: true })),
    });
    expect(
      createPedigreeDomainStorageAdapter({ bridge: iosBridge, namespace: 'pedigree:test' }).engineName
    ).toBe('Local Store (native-bridge(web-browser))');

    const webBridge = makeBridge();
    expect(createPedigreeDomainStorageAdapter({ bridge: webBridge }).engineName).toBe(
      'Local IndexedDB Store'
    );
  });

  it('maps the heavy ZIP gate to the herd records copy and only asks on a tired device or browser', () => {
    const modernSignals: BrowserFeatureSignals = {
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
      promiseSupported: true,
      indexedDbSupported: true,
      wasmSupported: true,
      moduleWorkerSupported: true,
      opfsSupported: true,
      directoryPickerSupported: true,
      persistStorageSupported: true,
      clipboardWriteSupported: true,
      webShareFilesSupported: true,
      webpEncodeSupported: true,
      createImageBitmapSupported: true,
    };
    const modern = assessGenericBrowserCompatibility(modernSignals, 3);
    expect(getPedigreeHeavyZipGate({ tier: 3 }, modern)).toEqual({
      requiresConfirmation: false,
      title: '',
      body: '',
      advice: '',
    });

    const tired = getPedigreeHeavyZipGate({ tier: 1 }, modern);
    expect(tired.requiresConfirmation).toBe(true);
    expect(tired.title).toBe('Memory Caution for Older or Lower-Memory Device');
    expect(tired.advice).toContain('Timestamped Backup (.JSON)');
    expect(tired.advice).toContain('herd records');
  });
});

describe('animal profile repository edges', () => {
  it('loads nothing for a blank profile key and reports a missing removal as false', async () => {
    const { storage, flush } = makeStorage({ 'pedigree:animal-profiles:v1': '   ' });
    const repo = createAnimalProfileRepository(storage);

    expect(await repo.loadProfiles()).toEqual([]);
    expect(await repo.removeProfile('not-there')).toBe(false);
    expect(flush).not.toHaveBeenCalled();
  });

  it('saves normalised profiles, flushes, counts added versus updated rows and removes a real id', async () => {
    const { storage, flush } = makeStorage();
    const repo = createAnimalProfileRepository(storage);

    expect(await repo.saveProfiles([makeAnimal('a-1', { name: 'Clover' })])).toBe(1);
    expect(flush).toHaveBeenCalledTimes(1);

    const upserted = await repo.upsertProfiles([
      makeAnimal('a-1', { name: 'Clover Belle' }),
      makeAnimal('a-2', { name: 'Hazel' }),
    ]);
    expect(upserted).toEqual({ total: 2, added: 1, updated: 1 });

    expect(await repo.removeProfile('a-2')).toBe(true);
    const loaded = await repo.loadProfiles();
    expect(loaded.map((animal) => animal.name)).toEqual(['Clover Belle']);
  });

  it('skips flush when the backing adapter does not support one', async () => {
    const { storage } = makeStorage();
    const noFlush: IStorageAdapter = {
      ...storage,
      capabilities: { ...storage.capabilities, supportsFlush: false },
      flush: undefined,
    };
    const repo = createAnimalProfileRepository(noFlush);

    expect(await repo.saveProfiles([makeAnimal('a-3', { name: 'Willow' })])).toBe(1);
    expect((await repo.loadProfiles()).map((animal) => animal.name)).toEqual(['Willow']);
  });

  it('exports and restores the portable profile bundle', async () => {
    const first = makeStorage();
    const repo = createAnimalProfileRepository(first.storage);
    await repo.saveProfiles([makeAnimal('a-1', { name: 'Clover' })]);

    const bundle = await repo.exportBundle();
    expect(bundle.entryCount).toBe(1);

    const second = makeStorage();
    const restored = await createAnimalProfileRepository(second.storage).restoreBundle(bundle);
    expect(restored.restoredCount).toBe(1);
    expect((await createAnimalProfileRepository(second.storage).loadProfiles()).map((a) => a.name)).toEqual([
      'Clover',
    ]);
  });
});

describe('animal CSV storage workflows', () => {
  it('imports CSV rows into the profile key and exports them filtered by species and unit', async () => {
    const { storage, data } = makeStorage();
    const imported = await importAnimalCsvToStorage(
      'Animal Name,Breed,Weight\nBramble,New Zealand Red,4 lb\nClover,Rex,\n',
      storage,
      { fallbackSpecies: 'Rabbit' }
    );

    expect(imported.savedCount).toBe(2);
    expect(data.get('pedigree:animal-profiles:v1')).toContain('Bramble');

    const all = await exportAnimalCsvFromStorage(storage, { weightUnit: 'kg' });
    expect(all.rowCount).toBe(2);
    expect(all.csvText).toContain('Bramble');

    const rabbits = await exportAnimalCsvFromStorage(storage, { species: 'rabbit' });
    expect(rabbits.rowCount).toBe(2);

    const goats = await exportAnimalCsvFromStorage(storage, { species: 'Goat' });
    expect(goats.rowCount).toBe(0);
  });

  it('links a Sire or Dam column back to the animal it names', async () => {
    const { storage } = makeStorage();
    const repo = createAnimalProfileRepository(storage);
    await repo.saveProfiles([
      makeAnimal('a-1', { name: 'Clover', tattoo: 'C7' }),
      makeAnimal('a-2', { name: 'Bramble', tattoo: 'B4' }),
    ]);

    await importAnimalCsvToStorage(
      'Animal Name,ID,Sire,Dam\nHazel,H1,Clover (C7),a-2\n',
      storage,
      { fallbackSpecies: 'Rabbit' }
    );

    const hazel = (await repo.loadProfiles()).find((animal) => animal.name === 'Hazel');
    expect(hazel?.sireId).toBe('a-1');
    expect(hazel?.damId).toBe('a-2');
  });
});

describe('pedigree wiring refusals', () => {
  it('refuses to start storage and leaves the ideas store empty when the iOS bridge has no storage port', async () => {
    const bridge = makeBridge({
      shellType: 'ios-wkwebview',
      getCapabilities: vi.fn(() =>
        capabilities({
          shell: 'ios-wkwebview',
          hasNativeBridge: true,
          requiresIosStorageBridge: true,
        })
      ),
      logDiagnostic: vi.fn(),
    });

    initializePedigreeRuntimeDefaults(bridge);

    expect(capturedIdeasBackingStore()).toBeNull();
    expect(createPedigreeDomainStorageAdapter({ bridge }).engineName).toBe(
      'Local IndexedDB Store'
    );
    await expect(
      createPedigreeStorageRuntime({
        bridge,
        namespace: 'pedigree:no-port',
        preferSqliteWasm: false,
      })
    ).rejects.toThrow(/requires a working native SQLite storage bridge/);
    expect(bridge.logDiagnostic).toHaveBeenCalledWith(
      'error',
      'IOS_STORAGE_BRIDGE_MISSING',
      expect.stringContaining('7-day WebKit eviction')
    );
  });

  it('raises the keeper-facing iOS storage warning when the native port is missing', () => {
    resetIosStorageBridgeMissingForTests();
    resetIosStorageBridgeMissingDiagnosticForTests();
    const bridge = makeBridge({
      shellType: 'ios-wkwebview',
      getCapabilities: vi.fn(() =>
        capabilities({
          shell: 'ios-wkwebview',
          hasNativeBridge: true,
          requiresIosStorageBridge: true,
        })
      ),
      logDiagnostic: vi.fn(),
    });

    initializePedigreeRuntimeDefaults(bridge);

    expect(readIosStorageBridgeMissingKnown()).toBe(true);
    expect(bridge.logDiagnostic).toHaveBeenCalledWith(
      'error',
      'IOS_STORAGE_BRIDGE_MISSING',
      expect.stringContaining('herd can vanish')
    );
  });

  it('does not raise the keeper-facing warning for a healthy native bridge', () => {
    resetIosStorageBridgeMissingForTests();
    resetIosStorageBridgeMissingDiagnosticForTests();
    const bridge = makeBridge({
      shellType: 'ios-wkwebview',
      getCapabilities: vi.fn(() =>
        capabilities({
          shell: 'ios-wkwebview',
          hasNativeBridge: true,
          requiresIosStorageBridge: true,
        })
      ),
      invokeStorageBridge: vi.fn(async () => ({ ok: true })),
      logDiagnostic: vi.fn(),
    });

    initializePedigreeRuntimeDefaults(bridge);

    expect(readIosStorageBridgeMissingKnown()).toBe(false);
  });

  it('does not raise the keeper-facing warning for plain Safari', () => {
    resetIosStorageBridgeMissingForTests();
    resetIosStorageBridgeMissingDiagnosticForTests();
    const bridge = makeBridge();

    initializePedigreeRuntimeDefaults(bridge);

    expect(readIosStorageBridgeMissingKnown()).toBe(false);
  });

  it('creates the default platform adapter when no bridge is supplied and caches it', async () => {
    vi.resetModules();
    const fresh = await import('../pedigreeAppWiring');

    const first = fresh.getDefaultPedigreeBridge();
    expect(first.getCapabilities().shell).toBe('web-browser');
    expect(fresh.getDefaultPedigreeBridge()).toBe(first);
    expect(fresh.initializePedigreeRuntimeDefaults()).toBe(first);

    expect(fresh.createPedigreePlatformBridge().getCapabilities().shell).toBe('web-browser');
    expect(fresh.createPedigreeBridgeAdapter().getCapabilities().hasNativeBridge).toBe(false);
    expect(fresh.createPedigreeDomainStorageAdapter()).toBeDefined();
  });

  it('wraps an injected bridge and native bridge into a pedigree adapter', () => {
    const injected = makeBridge({
      getCapabilities: vi.fn(() =>
        capabilities({ hasNativeBridge: true, canPrintDirect: true })
      ),
    });
    const adapter = createPedigreeBridgeAdapter({ bridge: injected, nativeBridge: pedigreeBridge });

    expect(adapter.getCapabilities().hasNativeBridge).toBe(true);
    expect(adapter.getCapabilities().canPrintDirect).toBe(true);
    expect(adapter.shellType).toBe('web-browser');
  });

  it('refuses to start a storage runtime with no bridge when no persistent adapter is available', async () => {
    await expect(createPedigreeStorageRuntime()).rejects.toThrow(
      /No persistent storage adapter is available/
    );
  });

  it('returns the bridge and native storage adapter when the bridge has a working storage port', async () => {
    const invokeStorageBridge = vi.fn(async () => ({ ok: true }));
    const bridge = makeBridge({
      getCapabilities: vi.fn(() => capabilities({ hasNativeBridge: true })),
      invokeStorageBridge,
    });

    const runtime = await createPedigreeStorageRuntime({ bridge });

    expect(runtime.bridge).toBe(bridge);
    expect(runtime.storage.name).toBe('native-bridge(web-browser)');
    expect(runtime.storage.capabilities.driver).toBe('native-bridge');
  });

  it('routes the domain storage adapter through native backing on an iOS bridge with a storage port', () => {
    const bridge = makeBridge({
      getCapabilities: vi.fn(() =>
        capabilities({
          shell: 'ios-wkwebview',
          hasNativeBridge: true,
          requiresIosStorageBridge: true,
        })
      ),
      invokeStorageBridge: vi.fn(async () => ({ ok: true })),
    });

    expect(createPedigreeDomainStorageAdapter({ bridge }).engineName).toBe(
      'Local Store (native-bridge(web-browser))'
    );
  });

  it('finishes the reload and update callbacks when the update port answers nothing', async () => {
    initializePedigreeRuntimeDefaults(makeBridge());

    await expect(hook(wiringMocks.lazy, 'onBeforeReload')()).resolves.toBeUndefined();
    await expect(hook(wiringMocks.lazy, 'onApplyUpdate')()).resolves.toBeUndefined();
    await expect(hook(wiringMocks.lazy, 'onRefreshPrecache')()).resolves.toBeUndefined();
    expect(wiringMocks.pwa.check).toHaveBeenCalledTimes(1);
    expect(wiringMocks.pwa.purge).toHaveBeenCalledTimes(1);
    expect(wiringMocks.pwa.apply).toHaveBeenCalledTimes(1);
    expect(wiringMocks.pwa.refresh).toHaveBeenCalledTimes(1);
  });

  it('forwards the lazy-route, browser-file, OPFS scratchpad and calendar callbacks', async () => {
    const exportBinary = vi.fn(async () => ({ ok: true, handledBy: 'web-download' as const }));
    const bridge = makeBridge({ exportBinary });
    initializePedigreeRuntimeDefaults(bridge);

    const entry = { level: 'warn', category: 'runtime', message: 'chunk failed' };
    hook(wiringMocks.lazy, 'onDiagnosticEvent')(entry);
    expect(logDiagnosticEventSpy).toHaveBeenCalledWith(entry);
    hook(wiringMocks.lazy, 'onCleanSessionExit')();
    expect(markCleanSessionExitSpy).toHaveBeenCalledTimes(1);
    const error = new Error('render failed');
    hook(wiringMocks.lazy, 'onReactCrash')(error, 'stack line');
    expect(recordReactCrashSpy).toHaveBeenCalledWith(error, 'stack line');
    expect(hook(wiringMocks.lazy, 'isOnline')()).toBe(true);

    expect(hook(wiringMocks.webFileBridge, 'isNativeWrapper')()).toBe(false);
    await hook(wiringMocks.webFileBridge, 'exportOrShareBinary')({ filename: 'herd.json' });
    expect(exportBinary).toHaveBeenCalledWith({ filename: 'herd.json' });

    expect(hook(wiringMocks.webFileRuntime, 'isIosBrowser')()).toBe(false);
    expect(hook(wiringMocks.webFileRuntime, 'isStandalonePwa')()).toBe(false);
    hook(wiringMocks.webFileRuntime, 'onDiagnosticEvent')(entry);
    await hook(wiringMocks.webFileRuntime, 'acquireForegroundTransferLease')();

    const opfsTemp = (wiringMocks.webFileRuntime as Record<string, unknown>).opfsTemp;
    expect(hook(opfsTemp, 'isSupported')()).toBe(false);
    hook(opfsTemp, 'markActive')('scratch.tmp');
    hook(opfsTemp, 'unmarkActive')('scratch.tmp');
    await expect(hook(opfsTemp, 'readAsBlob')('scratch.tmp')).resolves.toBeNull();
    await hook(opfsTemp, 'remove')('scratch.tmp');
    await expect(hook(opfsTemp, 'write')('stress', new Blob(['x']), 'bin', {})).resolves.toBeNull();
    await expect(
      hook(opfsTemp, 'writeStreamed')('stress', 'bin', () => undefined, {})
    ).resolves.toBeNull();

    const calendarHooks = loadGoogleCalendarClientHooks();
    hook(calendarHooks, 'onDiagnosticEvent')(entry);
    hook(calendarHooks, 'onServerDateHeader')('Thu, 01 Jan 2026 00:00:00 GMT');
    expect(
      typeof hook(calendarHooks, 'resolveOAuthRedirectUri')('https://app.test/callback')
    ).toBe('string');
  });

  it('exports and restores a pedigree portable vault, compressed and plain', async () => {
    const source = makeStorage();
    await createAnimalProfileRepository(source.storage).saveProfiles([
      makeAnimal('a-1', { name: 'Clover' }),
    ]);

    const plain = await exportPedigreePortableVault(source.storage);
    expect(plain.compressed).toBe(false);
    expect(plain.jsonText).toContain('pedigree-vault-v1');

    const target = makeStorage();
    const restored = await restorePedigreePortableVault(target.storage, plain.jsonText);
    expect(restored.restoredCount).toBe(1);
    expect(
      (await createAnimalProfileRepository(target.storage).loadProfiles()).map((a) => a.name)
    ).toEqual(['Clover']);

    const zipped = await exportPedigreePortableVault(source.storage, { compressZip: true });
    expect(zipped.compressed).toBe(true);
    const cleared = makeStorage({ 'pedigree:animal-profiles:v1': '[]' });
    const restoredZip = await restorePedigreePortableVault(cleared.storage, zipped.bytes, {
      clearExisting: true,
    });
    expect(restoredZip.restoredCount).toBe(1);
  });

  it('prints and downloads a pedigree document through the real document-export module', async () => {
    const printCalls: unknown[] = [];
    const downloadCalls: unknown[] = [];
    const bridge = createPlatformBridge({
      printHandler: async (options) => {
        printCalls.push(options);
        return true;
      },
      binaryExportHandler: async (options) => {
        downloadCalls.push(options);
        return { ok: true, handledBy: 'native-desktop' };
      },
    });

    expect(
      await printPedigreeDocument(bridge, {
        title: 'Maple <Pedigree>',
        orientation: 'landscape',
        bodyHtml: '<section>Generations</section>',
      })
    ).toBe(true);
    expect(printCalls).toHaveLength(1);

    const download = await downloadPedigreeDocumentHtml(
      bridge,
      { title: 'Maple Certificate', bodyHtml: '<p>Certified</p>' },
      'maple.html'
    );
    expect(download.ok).toBe(true);
    expect(downloadCalls).toHaveLength(1);
  });

  it('wraps and extracts a pedigree encrypted envelope and refuses a foreign zip', () => {
    const envelope = {
      format: ENCRYPTED_ENVELOPE_FORMAT,
      cipher: 'AES-256-GCM' as const,
      kdf: 'PBKDF2-SHA256' as const,
      iterations: 100_000,
      saltBase64: 'c2FsdA==',
      ivBase64: 'aXY=',
      payloadKind: 'backup-json',
      originalFileName: 'backup.json',
      createdAtIso: '2026-11-24T00:00:00Z',
      ciphertextBase64: 'Y2lwaGVy',
    };
    const zip = wrapPedigreeEncryptedZip(envelope, 'herd-backup.zip');

    const extracted = extractPedigreeEncryptedEnvelopeFromZip(zip, 'herd-backup.zip');
    expect(extracted?.format).toBe(ENCRYPTED_ENVELOPE_FORMAT);
    expect(extracted?.ciphertextBase64).toBe('Y2lwaGVy');
    expect(extractPedigreeEncryptedEnvelopeFromZip(new Uint8Array([1, 2, 3]))).toBeNull();
  });

  it('round-trips a P2P signal, builds record deep links and renders the QR SVG', () => {
    const envelope = {
      v: 1 as const,
      type: 'offer' as const,
      deviceId: 'phone-a',
      sdp: 'v=0\r\no=- 1 1 IN IP4 127.0.0.1\r\n',
      createdAtIso: '2026-12-10T00:00:00.000Z',
    };
    const token = encodePedigreeP2pSignal(envelope);

    expect(token.startsWith('PEDIGREE-P2P-V1:')).toBe(true);
    expect(decodePedigreeP2pSignal(token)).toEqual(envelope);
    expect(() => decodePedigreeP2pSignal('PEDIGREE-P2P-V1:not-a-payload')).toThrow(
      /Invalid LAN P2P pairing code/
    );

    expect(buildPedigreeRecordDeepLink({ animalId: 'ani-9' })).toBe('');
    expect(
      buildPedigreeRecordDeepLink({
        animalId: 'ani-9',
        species: 'Rabbit',
        baseUrl: 'https://example.test/app',
      })
    ).toBe('https://example.test/app?view=pedigree&species=Rabbit&animal=ani-9');
    expect(
      buildPedigreeRecordDeepLink({
        animalId: 'ani-9',
        tab: 'breeding',
        baseUrl: 'https://example.test/app',
      })
    ).toBe('https://example.test/app?view=breeding&animal=ani-9');

    const svg = renderPedigreeQrSvg('https://example.test/app?animal=ani-9');
    expect(svg).toContain('<svg');
    expect(svg).toContain('The Free Pedigree Project QR code');
  });

  it('falls back to Rabbit when a saved or upserted profile has no species', async () => {
    const { storage } = makeStorage();
    const repo = createAnimalProfileRepository(storage);

    expect(
      await repo.saveProfiles([makeAnimal('a-4', { name: 'No Species', species: '' })])
    ).toBe(1);
    const upserted = await repo.upsertProfiles([
      makeAnimal('a-5', { name: 'Also No Species', species: '' }),
    ]);
    expect(upserted.added).toBe(1);
    expect((await repo.loadProfiles()).map((a) => a.species)).toEqual(['Rabbit', 'Rabbit']);
  });
});
