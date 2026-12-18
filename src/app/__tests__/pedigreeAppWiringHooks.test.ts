// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The composition root hands each reusable module its app callbacks — update
 * checks, reload and crash diagnostics, the browser file bridge, the OPFS scratchpad and the Google
 * Calendar hooks — and these tests invoke every forwarded callback to prove it reaches the real door.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The sibling suite `pedigreeAppWiringRefusals.test.ts` drives the default wiring against real
 * modules. Here each configured module keeps its real exports and records the callback object it
 * receives, so calling the stored callbacks is the only way to observe that
 * `initializePedigreeRuntimeDefaults` wired the right functions.
 */

import { describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge, PlatformCapabilities } from '@engine/bridge/platformBridge.interface';
import type { DiagnosticLogEntry } from '../../storage/crashLogger';

const mocks = vi.hoisted(() => ({
  lazy: null as null | Record<string, unknown>,
  webFileBridge: null as null | Record<string, unknown>,
  webFileRuntime: null as null | Record<string, unknown>,
  calendar: null as null | Record<string, unknown>,
  crash: { log: vi.fn(), markClean: vi.fn(), recordCrash: vi.fn() },
  pwa: {
    check: vi.fn(async () => undefined),
    purge: vi.fn(async () => undefined),
    apply: vi.fn(async () => undefined),
    refresh: vi.fn(async () => undefined),
  },
  opfs: {
    supported: vi.fn(() => true),
    mark: vi.fn(),
    unmark: vi.fn(),
    read: vi.fn(async () => new Blob(['scratch'])),
    remove: vi.fn(async () => undefined),
    write: vi.fn(async () => 'scratch-1.bin'),
    writeStreamed: vi.fn(async () => 'scratch-2.bin'),
  },
  protection: {
    configureCapturedIdeasBackingStore: vi.fn(),
    configureStorageProtectionBridge: vi.fn(),
    isIosBrowser: vi.fn(() => true),
    isStandalonePwa: vi.fn(() => false),
    recordServerDateHeaderSkew: vi.fn(),
  },
}));

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return {
    ...actual,
    logDiagnosticEvent: mocks.crash.log,
    markCleanSessionExit: mocks.crash.markClean,
    recordReactCrash: mocks.crash.recordCrash,
  };
});

vi.mock('../../storage/pwaUpdateManager', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/pwaUpdateManager')>();
  return {
    ...actual,
    applyPwaUpdateNow: mocks.pwa.apply,
    checkForPwaUpdateNow: mocks.pwa.check,
    purgePrecacheCaches: mocks.pwa.purge,
    refreshPrecacheThroughServiceWorker: mocks.pwa.refresh,
  };
});

vi.mock('../../storage/opfsTempStream', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsTempStream')>();
  return {
    ...actual,
    isOpfsSupported: mocks.opfs.supported,
    markTempOpfsFileActive: mocks.opfs.mark,
    readTempOpfsFileAsBlob: mocks.opfs.read,
    removeTempOpfsFile: mocks.opfs.remove,
    unmarkTempOpfsFileActive: mocks.opfs.unmark,
    writeTempOpfsFile: mocks.opfs.write,
    writeTempOpfsFileStreamed: mocks.opfs.writeStreamed,
  };
});

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    configureCapturedIdeasBackingStore: mocks.protection.configureCapturedIdeasBackingStore,
    configureStorageProtectionBridge: mocks.protection.configureStorageProtectionBridge,
    isIosBrowser: mocks.protection.isIosBrowser,
    isStandalonePwa: mocks.protection.isStandalonePwa,
    recordServerDateHeaderSkew: mocks.protection.recordServerDateHeaderSkew,
  };
});

vi.mock('../../utils/lazyRoute', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/lazyRoute')>();
  return {
    ...actual,
    configureLazyRouteDefaults: (options: Record<string, unknown>) => {
      mocks.lazy = options;
    },
  };
});

vi.mock('../../utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/webFileActions')>();
  return {
    ...actual,
    configureWebFileBridge: (options: Record<string, unknown>) => {
      mocks.webFileBridge = options;
    },
    configureWebFileRuntime: (options: Record<string, unknown>) => {
      mocks.webFileRuntime = options;
    },
    shareTextFileOrDownload: vi.fn(),
  };
});

vi.mock('../../utils/googleCalendarClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/googleCalendarClient')>();
  return {
    ...actual,
    configureGoogleCalendarClient: (options: Record<string, unknown>) => {
      mocks.calendar = options;
    },
  };
});

import { initializePedigreeRuntimeDefaults } from '../pedigreeAppWiring';

type Hook = (...args: unknown[]) => unknown;

function hook(record: Record<string, unknown> | null, name: string): Hook {
  const value = record?.[name];
  if (typeof value !== 'function') throw new Error(`expected ${name} to be a function`);
  return value as Hook;
}

function capabilities(overrides: Partial<PlatformCapabilities> = {}): PlatformCapabilities {
  return {
    shell: 'web-browser',
    hasNativeBridge: false,
    hasPersistentStorage: false,
    requiresIosStorageBridge: false,
    supportsOpfs: true,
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
    registerBackHandler: vi.fn(() => () => undefined),
    logDiagnostic: vi.fn(),
    ...overrides,
  };
}

describe('pedigree runtime defaults wiring', () => {
  it('forwards the update, reload, crash and diagnostic callbacks to the real doors', async () => {
    const bridge = makeBridge();
    initializePedigreeRuntimeDefaults(bridge);

    const entry = { level: 'warn', message: 'chunk failed' } as DiagnosticLogEntry;
    expect(hook(mocks.lazy, 'onDiagnosticEvent')(entry)).toBeUndefined();
    expect(mocks.crash.log).toHaveBeenCalledWith(entry);

    expect(hook(mocks.lazy, 'onCleanSessionExit')()).toBeUndefined();
    expect(mocks.crash.markClean).toHaveBeenCalledTimes(1);

    const error = new Error('render failed');
    expect(hook(mocks.lazy, 'onReactCrash')(error, 'stack line')).toBeUndefined();
    expect(mocks.crash.recordCrash).toHaveBeenCalledWith(error, 'stack line');

    await hook(mocks.lazy, 'onBeforeReload')();
    expect(mocks.pwa.check).toHaveBeenCalledTimes(1);
    expect(mocks.pwa.purge).toHaveBeenCalledTimes(1);

    await hook(mocks.lazy, 'onApplyUpdate')();
    expect(mocks.pwa.apply).toHaveBeenCalledTimes(1);

    await hook(mocks.lazy, 'onRefreshPrecache')();
    expect(mocks.pwa.refresh).toHaveBeenCalledTimes(1);

    expect(hook(mocks.lazy, 'isOnline')()).toBe(true);
  });

  it('forwards the browser file bridge and runtime callbacks', async () => {
    const exportBinary = vi.fn(async () => ({ ok: true, handledBy: 'web-download' as const }));
    const bridge = makeBridge({ exportBinary });
    initializePedigreeRuntimeDefaults(bridge);

    expect(hook(mocks.webFileBridge, 'isNativeWrapper')()).toBe(false);
    await hook(mocks.webFileBridge, 'exportOrShareBinary')({ filename: 'herd.json' });
    expect(exportBinary).toHaveBeenCalledWith({ filename: 'herd.json' });

    expect(hook(mocks.webFileRuntime, 'isIosBrowser')()).toBe(true);
    expect(hook(mocks.webFileRuntime, 'isStandalonePwa')()).toBe(false);
    hook(mocks.webFileRuntime, 'onDiagnosticEvent')({ level: 'info', message: 'shared' });
    expect(mocks.crash.log).toHaveBeenCalledWith({ level: 'info', message: 'shared' });

    const opfs = mocks.webFileRuntime?.opfsTemp as Record<string, unknown>;
    expect(hook(opfs, 'isSupported')()).toBe(true);
    hook(opfs, 'markActive')('a.tmp');
    hook(opfs, 'unmarkActive')('a.tmp');
    await hook(opfs, 'readAsBlob')('a.tmp');
    await hook(opfs, 'remove')('a.tmp');
    await hook(opfs, 'write')('stress', new Blob(['x']), 'bin', { activeMarker: true });
    await hook(opfs, 'writeStreamed')('stress', 'bin', () => undefined, { activeMarker: true });
    expect(mocks.opfs.mark).toHaveBeenCalledWith('a.tmp');
    expect(mocks.opfs.unmark).toHaveBeenCalledWith('a.tmp');
    expect(mocks.opfs.read).toHaveBeenCalledWith('a.tmp');
    expect(mocks.opfs.remove).toHaveBeenCalledWith('a.tmp');
    expect(mocks.opfs.write).toHaveBeenCalledWith('stress', expect.any(Blob), 'bin', {
      activeMarker: true,
    });
    expect(mocks.opfs.writeStreamed).toHaveBeenCalledWith('stress', 'bin', expect.any(Function), {
      activeMarker: true,
    });
  });

  it('forwards the Google Calendar hooks and installs the protection bridge', () => {
    const bridge = makeBridge();
    initializePedigreeRuntimeDefaults(bridge);

    hook(mocks.calendar, 'onDiagnosticEvent')({ level: 'info', message: 'calendar' });
    expect(mocks.crash.log).toHaveBeenCalledWith({ level: 'info', message: 'calendar' });

    hook(mocks.calendar, 'onServerDateHeader')('Thu, 01 Jan 2026');
    expect(mocks.protection.recordServerDateHeaderSkew).toHaveBeenCalledWith('Thu, 01 Jan 2026');

    expect(typeof hook(mocks.calendar, 'resolveOAuthRedirectUri')('https://app.test/callback')).toBe(
      'string'
    );
    expect(mocks.protection.configureStorageProtectionBridge).toHaveBeenCalledWith(bridge);
  });
});
