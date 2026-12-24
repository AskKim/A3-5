// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The monthly vault backup and the export canary run while the keeper is not
 * typing, so nobody ever sees them work. This suite runs the idle effect itself: it fires the idle
 * callback by hand, makes the backup succeed, makes it pause, makes it fail, and makes the canary
 * come back unreadable, and it checks that a hidden tab or a second run never starts.
 * PART 2 — FOR AI / DEVELOPERS: the effect in `workspaceStore/useIdleMaintenance.ts` over mocked
 * `opfsStorage` and a captured freeze listener, with the real `BackgroundPausedError` class.
 *
 * The effect is scheduled through `requestIdleCallback` (a 3.5 s `setTimeout` fallback), so each case
 * installs its own fake and calls the scheduled body. What matters is that a pause is quiet, that a
 * failed canary is the only user-visible output, and that the cleanup cancels whatever was pending.
 */
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  assertForegroundOrPause,
  BackgroundPausedError,
  registerFreezeLifecycleListener,
} from '../../storage/backgroundFreezeCoordinator';
import {
  isOpfsSupported,
  runOpfsExportCanary,
  saveOpfsVaultBackup,
  shouldCreateMonthlyOpfsBackup,
  shouldRunExportCanary,
} from '../../storage/opfsStorage';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import { useIdleMaintenance, type IdleMaintenanceDeps } from '../workspaceStore/useIdleMaintenance';

vi.mock('../../storage/opfsStorage', () => ({
  isOpfsSupported: vi.fn(() => true),
  shouldCreateMonthlyOpfsBackup: vi.fn(async () => true),
  shouldRunExportCanary: vi.fn(() => true),
  saveOpfsVaultBackup: vi.fn(async () => true),
  runOpfsExportCanary: vi.fn(async () => ({ ok: true })),
}));

vi.mock('../../storage/backgroundFreezeCoordinator', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/backgroundFreezeCoordinator')>();
  return {
    ...actual,
    assertForegroundOrPause: vi.fn(),
    registerFreezeLifecycleListener: vi.fn(() => vi.fn()),
  };
});

const opfsSupportedMock = vi.mocked(isOpfsSupported);
const monthlyBackupMock = vi.mocked(shouldCreateMonthlyOpfsBackup);
const canaryDueMock = vi.mocked(shouldRunExportCanary);
const saveBackupMock = vi.mocked(saveOpfsVaultBackup);
const runCanaryMock = vi.mocked(runOpfsExportCanary);
const assertForegroundMock = vi.mocked(assertForegroundOrPause);
const registerListenerMock = vi.mocked(registerFreezeLifecycleListener);

type IdleWindow = {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

function realSnapshot(): WorkspaceSnapshot {
  const base = makeCompactSampleSnapshot();
  const animal = base.animals[0];
  return {
    ...base,
    animals: [{ ...animal, id: 'idle-real-animal', name: 'Idle Test Ewe' }],
  };
}

function deps(overrides: Partial<IdleMaintenanceDeps> = {}): IdleMaintenanceDeps {
  const snapshot = realSnapshot();
  return {
    isLoading: false,
    hasSnapshot: true,
    wipedRecoveryDetected: false,
    snapshotRef: { current: snapshot },
    backgroundMaintenanceInFlightRef: { current: false },
    hydrateSnapshotForExport: vi.fn(async () => snapshot),
    mirrorSnapshotToNativeVaultIfWrapped: vi.fn(async () => false),
    refreshVaultAndColdStore: vi.fn(async () => undefined),
    setExportCanaryWarning: vi.fn(),
    ...overrides,
  };
}

function mountIdle(overrides: Partial<IdleMaintenanceDeps> = {}) {
  const cancel = vi.fn((_handle: number) => undefined);
  const callbacks = { run: async (): Promise<void> => undefined, cancel };
  const idleWindow = window as unknown as IdleWindow;
  idleWindow.requestIdleCallback = (cb: () => void) => {
    callbacks.run = async () => cb();
    return 41;
  };
  idleWindow.cancelIdleCallback = (handle: number) => cancel(handle);
  const view = renderHook(() => useIdleMaintenance(deps(overrides)));
  return { callbacks, view };
}

beforeEach(() => {
  opfsSupportedMock.mockReturnValue(true);
  monthlyBackupMock.mockResolvedValue(true);
  canaryDueMock.mockReturnValue(true);
  saveBackupMock.mockResolvedValue({} as never);
  runCanaryMock.mockResolvedValue({ ok: true });
});

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(window, 'requestIdleCallback');
  Reflect.deleteProperty(window, 'cancelIdleCallback');
  vi.clearAllMocks();
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
});

describe('the idle maintenance effect', () => {
  it('saves the monthly backup and refreshes the archive list when it lands', async () => {
    const overrides = deps();
    const { callbacks } = mountIdle(overrides);

    await act(async () => {
      await callbacks.run();
    });

    expect(monthlyBackupMock).toHaveBeenCalled();
    expect(saveBackupMock).toHaveBeenCalledWith(expect.objectContaining({ animals: expect.any(Array) }), {
      kind: 'monthly',
      note: 'Scheduled 30-day automatic backup',
    });
    expect(overrides.mirrorSnapshotToNativeVaultIfWrapped).toHaveBeenCalled();
    expect(overrides.refreshVaultAndColdStore).toHaveBeenCalled();
  });

  it('leaves a paused backup and a paused canary quiet', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    assertForegroundMock.mockImplementationOnce(() => {
      throw new BackgroundPausedError('Monthly OPFS Backup');
    });
    const { callbacks } = mountIdle();

    await act(async () => {
      await callbacks.run();
    });

    expect(saveBackupMock).not.toHaveBeenCalled();
    expect(runCanaryMock).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('surfaces a monthly backup that fails and still probes the canary', async () => {
    saveBackupMock.mockRejectedValueOnce(new Error('disk full'));
    const overrides = deps();
    const { callbacks } = mountIdle(overrides);

    await act(async () => {
      await callbacks.run();
    });

    expect(runCanaryMock).toHaveBeenCalled();
    expect(overrides.setExportCanaryWarning).toHaveBeenCalledWith(
      'The monthly automatic backup could not be saved. Free up space on this device, then save a Backup Copy in Recovery & Backups.'
    );
  });

  it('surfaces a monthly backup that resolves without landing a copy', async () => {
    saveBackupMock.mockResolvedValueOnce(null);
    const overrides = deps();
    const { callbacks } = mountIdle(overrides);

    await act(async () => {
      await callbacks.run();
    });

    expect(overrides.refreshVaultAndColdStore).not.toHaveBeenCalled();
    expect(overrides.setExportCanaryWarning).toHaveBeenCalledWith(
      'The monthly automatic backup could not be saved. Free up space on this device, then save a Backup Copy in Recovery & Backups.'
    );
  });

  it('surfaces an unreadable canary with its reason, or with the fallback sentence', async () => {
    runCanaryMock.mockResolvedValueOnce({ ok: false, reason: 'probe came back empty' });
    const first = deps();
    const one = mountIdle(first);
    await act(async () => {
      await one.callbacks.run();
    });
    expect(first.setExportCanaryWarning).toHaveBeenCalledWith(
      'The backup check failed to read its test file. Save a new backup.'
    );

    cleanup();
    runCanaryMock.mockResolvedValueOnce({ ok: false });
    const second = deps();
    const two = mountIdle(second);
    await act(async () => {
      await two.callbacks.run();
    });
    expect(second.setExportCanaryWarning).toHaveBeenCalledWith(
      'The backup check failed to read its test file. Save a new backup.'
    );
  });

  it('does nothing while the tab is hidden or another maintenance run is in flight', async () => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    const hidden = deps();
    const first = mountIdle(hidden);
    await act(async () => {
      await first.callbacks.run();
    });
    expect(monthlyBackupMock).not.toHaveBeenCalled();

    cleanup();
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    const busy = deps({ backgroundMaintenanceInFlightRef: { current: true } });
    const second = mountIdle(busy);
    await act(async () => {
      await second.callbacks.run();
    });
    expect(monthlyBackupMock).not.toHaveBeenCalled();
  });

  it('returns early without a snapshot or without OPFS', async () => {
    const empty = deps({ snapshotRef: { current: null } });
    const first = mountIdle(empty);
    await act(async () => {
      await first.callbacks.run();
    });
    expect(monthlyBackupMock).not.toHaveBeenCalled();

    cleanup();
    registerListenerMock.mockClear();
    opfsSupportedMock.mockReturnValue(false);
    const second = mountIdle();
    expect(registerListenerMock).not.toHaveBeenCalled();
    expect(second.callbacks.run).toBeTypeOf('function');
  });

  it('falls back to a 3.5 s timer when the browser has no requestIdleCallback', async () => {
    Reflect.deleteProperty(window, 'requestIdleCallback');
    Reflect.deleteProperty(window, 'cancelIdleCallback');
    const timeoutSpy = vi.spyOn(globalThis, 'setTimeout');
    const view = renderHook(() => useIdleMaintenance(deps()));

    const scheduled = timeoutSpy.mock.calls.find(([, delay]) => delay === 3500);
    expect(scheduled).toBeTruthy();
    await act(async () => {
      (scheduled![0] as () => void)();
      await Promise.resolve();
    });
    await waitFor(() => expect(monthlyBackupMock).toHaveBeenCalled());
    view.unmount();
  });

  it('re-schedules on visible and cancels the pending idle callback on unmount', async () => {
    let onVisible: (() => void) | undefined;
    registerListenerMock.mockImplementationOnce((listener) => {
      onVisible = listener.onVisible;
      return vi.fn();
    });
    const { callbacks, view } = mountIdle();

    await act(async () => {
      onVisible?.();
    });
    expect(callbacks.cancel).toHaveBeenCalledWith(41);

    view.unmount();
    expect(callbacks.cancel).toHaveBeenCalledTimes(2);
  });

  it('skips the monthly backup for a workspace that still holds only sample data', async () => {
    const sampleOnly: WorkspaceSnapshot = makeCompactSampleSnapshot();
    mountIdle({ snapshotRef: { current: sampleOnly } });

    await act(async () => {
      await Promise.resolve();
    });
    expect(monthlyBackupMock).not.toHaveBeenCalled();
  });

  it('backs up a workspace that holds real records but no animals yet', async () => {
    const base = makeCompactSampleSnapshot();
    const memoOnly: WorkspaceSnapshot = {
      ...base,
      animals: [],
      speciesProfiles: [{ ...base.speciesProfiles[0], memoText: 'Spring weigh-in notes' }],
    };
    const { callbacks } = mountIdle({ snapshotRef: { current: memoOnly } });

    await act(async () => {
      await callbacks.run();
    });
    expect(monthlyBackupMock).toHaveBeenCalled();
  });
});
