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
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import { logDiagnosticEvent } from '../../storage/crashLogger';
import { capturedIdeasBackingStore } from '../../storage/storageProtection';
import { resetWebFileConfiguration, downloadBlobDirect } from '../../utils/webFileActions';
import {
  createAnimalProfileRepository,
  createPedigreeDomainStorageAdapter,
  exportAnimalCsvFromStorage,
  getPedigreeHeavyZipGate,
  importAnimalCsvToStorage,
  initializePedigreeRuntimeDefaults,
} from '../pedigreeAppWiring';

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn(actual.logDiagnosticEvent) };
});

const logDiagnosticEventSpy = vi.mocked(logDiagnosticEvent);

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
    expect(fromBacking).toBeDefined();

    const iosBridge = makeBridge({
      getCapabilities: vi.fn(() =>
        capabilities({ shell: 'ios-wkwebview', hasNativeBridge: true, requiresIosStorageBridge: true })
      ),
      invokeStorageBridge: vi.fn(async () => ({ ok: true })),
    });
    expect(createPedigreeDomainStorageAdapter({ bridge: iosBridge, namespace: 'pedigree:test' })).toBeDefined();

    const webBridge = makeBridge();
    expect(createPedigreeDomainStorageAdapter({ bridge: webBridge })).toBeDefined();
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
      storage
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
});
