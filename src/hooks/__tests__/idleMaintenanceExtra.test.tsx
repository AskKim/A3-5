// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Idle maintenance edge paths: a quota-exceeded monthly backup reports the storage write failure,
 * a paused or throwing canary stays quiet, a hidden tab skips the canary after the backup, and an
 * unmount before the idle callback cancels the work.
 */
import { act, cleanup, renderHook } from '@testing-library/react';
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
import { reportStorageWriteFailure } from '../../storage/storageProtection';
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

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return { ...actual, reportStorageWriteFailure: vi.fn() };
});

const opfsSupportedMock = vi.mocked(isOpfsSupported);
const monthlyBackupMock = vi.mocked(shouldCreateMonthlyOpfsBackup);
const canaryDueMock = vi.mocked(shouldRunExportCanary);
const saveBackupMock = vi.mocked(saveOpfsVaultBackup);
const runCanaryMock = vi.mocked(runOpfsExportCanary);
const assertForegroundMock = vi.mocked(assertForegroundOrPause);
const registerListenerMock = vi.mocked(registerFreezeLifecycleListener);
const reportWriteFailureMock = vi.mocked(reportStorageWriteFailure);

type IdleWindow = {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

function realSnapshot(): WorkspaceSnapshot {
  const base = makeCompactSampleSnapshot();
  const animal = base.animals[0];
  return { ...base, animals: [{ ...animal, id: 'idle-extra-animal', name: 'Idle Extra Ewe' }] };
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
  const callbacks = { run: async (): Promise<void> => undefined };
  const idleWindow = window as unknown as IdleWindow;
  idleWindow.requestIdleCallback = (cb: () => void) => {
    callbacks.run = async () => cb();
    return 77;
  };
  idleWindow.cancelIdleCallback = () => undefined;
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

describe('idle maintenance extra paths', () => {
  it('reports a quota-exceeded monthly backup as a storage write failure', async () => {
    const quota = new Error('quota');
    quota.name = 'QuotaExceededError';
    saveBackupMock.mockRejectedValueOnce(quota);
    const overrides = deps();
    const { callbacks } = mountIdle(overrides);

    await act(async () => {
      await callbacks.run();
    });

    expect(reportWriteFailureMock).toHaveBeenCalledWith('save monthly backup', quota);
    expect(overrides.setExportCanaryWarning).toHaveBeenCalled();
  });

  it('leaves a canary paused by a background freeze quiet', async () => {
    assertForegroundMock.mockImplementationOnce(() => undefined);
    assertForegroundMock.mockImplementationOnce(() => {
      throw new BackgroundPausedError('Export Canary');
    });
    const overrides = deps();
    const { callbacks } = mountIdle(overrides);

    await act(async () => {
      await callbacks.run();
    });

    expect(runCanaryMock).not.toHaveBeenCalled();
    expect(overrides.setExportCanaryWarning).not.toHaveBeenCalled();
  });

  it('swallows a canary that throws and still releases the in-flight flag', async () => {
    runCanaryMock.mockRejectedValueOnce(new Error('probe crashed'));
    const inFlight = { current: false };
    const overrides = deps({ backgroundMaintenanceInFlightRef: inFlight });
    const { callbacks } = mountIdle(overrides);

    await act(async () => {
      await callbacks.run();
    });

    expect(inFlight.current).toBe(false);
    expect(overrides.setExportCanaryWarning).not.toHaveBeenCalled();
  });

  it('skips the canary when the tab turns hidden during the backup', async () => {
    saveBackupMock.mockImplementationOnce(async () => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      return {} as never;
    });
    const { callbacks } = mountIdle();

    await act(async () => {
      await callbacks.run();
    });

    expect(runCanaryMock).not.toHaveBeenCalled();
  });

  it('does nothing after unmount before the idle callback fires', async () => {
    const overrides = deps();
    const { callbacks, view } = mountIdle(overrides);
    view.unmount();

    await act(async () => {
      await callbacks.run();
    });

    expect(monthlyBackupMock).not.toHaveBeenCalled();
    expect(registerListenerMock).toHaveBeenCalled();
  });
});
