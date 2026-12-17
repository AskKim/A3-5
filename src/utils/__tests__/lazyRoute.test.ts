import { describe, expect, it, vi } from 'vitest';
import {
  attemptOneTimeChunkReload,
  configureLazyRouteDefaults,
  isRecoverableChunkError,
  loadWithSingleRetry,
  resetFailedRouteChunksForTests,
  resetLazyRouteDefaults,
} from '../lazyRoute';
import { resetStaleShellForTests } from '../staleShell';

describe('lazyRoute chunk loader', () => {
  it('resolves named screen exports into default component wrappers', async () => {
    const DummyScreen = () => null;
    const result = await loadWithSingleRetry(
      async () => ({ DummyScreen }),
      'DummyScreen',
      'Dummy Screen',
      0
    );
    expect(result.default).toBe(DummyScreen);
  });

  it('automatically retries once if an initial chunk load fails transiently', async () => {
    const RecoveredScreen = () => null;
    const loader = vi
      .fn<() => Promise<Record<string, unknown>>>()
      .mockRejectedValueOnce(new Error('Failed to fetch dynamically imported module'))
      .mockResolvedValueOnce({ RecoveredScreen });

    const result = await loadWithSingleRetry(loader, 'RecoveredScreen', 'Recovered Screen', 0);
    expect(loader).toHaveBeenCalledTimes(2);
    expect(result.default).toBe(RecoveredScreen);
  });

  it('throws a clear error if the retry also fails or export is missing', async () => {
    const failingLoader = vi
      .fn<() => Promise<Record<string, unknown>>>()
      .mockRejectedValue(new Error('ChunkLoadError: Loading chunk reports-42 failed'));

    // IMP-618: a chunk that is gone after the retry leaves the loader as a typed error that names
    // the file, never as the browser's raw `ChunkLoadError` feeding the React crash boundary.
    await expect(
      loadWithSingleRetry(failingLoader, 'Missing', 'Reports', 0)
    ).rejects.toMatchObject({ name: 'RouteChunkError', fileName: 'reports-42' });
    expect(failingLoader).toHaveBeenCalledTimes(2);

    await expect(
      loadWithSingleRetry(async () => ({}), 'ReportsScreen', 'Reports', 0)
    ).rejects.toThrow(/did not export "ReportsScreen"/);
  });

  it('classifies 504 Outdated Optimize Dep and dynamic import failures cleanly and enforces one-shot reload cooldown', () => {
    expect(isRecoverableChunkError(new Error('504 (Outdated Optimize Dep)'))).toBe(true);
    expect(isRecoverableChunkError(new Error('Failed to fetch dynamically imported module'))).toBe(true);
    expect(isRecoverableChunkError(new Error('TypeError: Cannot read properties of null'))).toBe(false);

    const store = new Map<string, string>([['app_pending_boot_ts', '12345']]);
    const reloadSpy = vi.fn();
    vi.stubGlobal('window', {
      location: { reload: reloadSpy },
      sessionStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    });
    vi.stubGlobal('navigator', { onLine: true });

    try {
      expect(attemptOneTimeChunkReload('Dashboard')).toBe(true);
      expect(reloadSpy).toHaveBeenCalledTimes(1);
      expect(store.has('app_pending_boot_ts')).toBe(false);

      // Immediate second failure inside cooldown must NOT loop reloads
      expect(attemptOneTimeChunkReload('Dashboard')).toBe(false);
      expect(reloadSpy).toHaveBeenCalledTimes(1);
    } finally {
      resetLazyRouteDefaults();
      vi.unstubAllGlobals();
    }
  });

  it('asks the host for a fresh worker before the one-time reload', async () => {
    const store = new Map<string, string>();
    const order: string[] = [];
    vi.stubGlobal('window', {
      location: {
        reload: () => {
          order.push('reload');
        },
      },
      sessionStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    });
    vi.stubGlobal('navigator', { onLine: true });

    try {
      expect(
        attemptOneTimeChunkReload('Settings', {
          onBeforeReload: async () => {
            order.push('update-check');
          },
        })
      ).toBe(true);
      // A missing chunk after a deploy means the page runs an older build than the origin, so the
      // reload has to follow the update check — reloading first only re-reads the same stale index.
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(order).toEqual(['update-check', 'reload']);
    } finally {
      resetLazyRouteDefaults();
      vi.unstubAllGlobals();
    }
  });

  it('restores default diagnostic hooks cleanly when resetLazyRouteDefaults is called', async () => {
    const diag = vi.fn();
    configureLazyRouteDefaults({
      reloadSessionKey: 'custom_reload_ts',
      onDiagnosticEvent: diag,
    });

    await expect(loadWithSingleRetry(async () => ({}), 'Missing', 'Test', 0)).rejects.toThrow();
    expect(diag).toHaveBeenCalled();

    diag.mockClear();
    resetLazyRouteDefaults();
    await expect(loadWithSingleRetry(async () => ({}), 'Missing', 'Test', 0)).rejects.toThrow();
    expect(diag).not.toHaveBeenCalled();
  });

  it('waits the retry delay before the single retry', async () => {
    resetStaleShellForTests();
    resetFailedRouteChunksForTests();
    const RecoveredScreen = () => null;
    const loader = vi
      .fn<() => Promise<Record<string, unknown>>>()
      .mockRejectedValueOnce(new Error('Failed to fetch dynamically imported module'))
      .mockResolvedValueOnce({ RecoveredScreen });

    try {
      const result = await loadWithSingleRetry(loader, 'RecoveredScreen', 'Recovered Screen', 1);

      expect(result.default).toBe(RecoveredScreen);
      expect(loader).toHaveBeenCalledTimes(2);
    } finally {
      resetStaleShellForTests();
      resetFailedRouteChunksForTests();
    }
  });

  it('refuses a reload without a window and still reloads when the update check rejects', async () => {
    expect(attemptOneTimeChunkReload('Dashboard')).toBe(false);

    const store = new Map<string, string>();
    const reload = vi.fn();
    vi.stubGlobal('window', {
      location: { reload },
      sessionStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
        removeItem: (key: string) => {
          store.delete(key);
        },
      },
    });
    vi.stubGlobal('navigator', { onLine: true });

    try {
      expect(
        attemptOneTimeChunkReload('Settings', {
          onBeforeReload: async () => {
            throw new Error('update check failed');
          },
        })
      ).toBe(true);
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(reload).toHaveBeenCalledTimes(1);
    } finally {
      resetLazyRouteDefaults();
      vi.unstubAllGlobals();
    }
  });
});
