// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { assertForegroundOrPause, BackgroundPausedError } from '../../storage/backgroundFreezeCoordinator';
import {
  isOpfsSupported,
  runOpfsExportCanary,
  saveOpfsVaultBackup,
  shouldCreateMonthlyOpfsBackup,
  shouldRunExportCanary,
} from '../../storage/opfsStorage';
import { reportStorageWriteFailure } from '../../storage/storageProtection';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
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
  return {
    ...actual,
    reportStorageWriteFailure: vi.fn(),
  };
});

const opfsSupportedMock = vi.mocked(isOpfsSupported);
const monthlyBackupMock = vi.mocked(shouldCreateMonthlyOpfsBackup);
const canaryDueMock = vi.mocked(shouldRunExportCanary);
const saveBackupMock = vi.mocked(saveOpfsVaultBackup);
const runCanaryMock = vi.mocked(runOpfsExportCanary);
const assertForegroundMock = vi.mocked(assertForegroundOrPause);
const reportWriteFailureMock = vi.mocked(reportStorageWriteFailure);

type IdleWindow = {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

function makeSnapshot() {
  const base = makeCompactSampleSnapshot();
  return {
    ...base,
    animals: [{ ...base.animals[0], id: 'idle-animal', name: 'Idle Ewe' }],
  };
}

function makeDeps(over: Partial<IdleMaintenanceDeps> = {}): IdleMaintenanceDeps {
  const snapshot = makeSnapshot();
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
    ...over,
  };
}

function mountIdle(over: Partial<IdleMaintenanceDeps> = {}) {
  const callbacks = { run: async (): Promise<void> => undefined };
  const idleWindow = window as unknown as IdleWindow;
  idleWindow.requestIdleCallback = (cb: () => void) => {
    callbacks.run = async () => cb();
    return 7;
  };
  idleWindow.cancelIdleCallback = () => {};
  const view = renderHook(() => useIdleMaintenance(makeDeps(over)));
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
});

describe('idle maintenance failure branches', () => {
  it('reports a quota failure from the monthly backup as a storage write failure', async () => {
    const quota = new Error('storage full');
    quota.name = 'QuotaExceededError';
    saveBackupMock.mockRejectedValueOnce(quota);
    const overrides = makeDeps();
    const { callbacks } = mountIdle(overrides);

    await act(async () => {
      await callbacks.run();
    });

    expect(reportWriteFailureMock).toHaveBeenCalledWith('save monthly backup', quota);
    expect(overrides.setExportCanaryWarning).toHaveBeenCalled();
    expect(runCanaryMock).toHaveBeenCalled();
  });

  it('returns quietly when the export canary is paused by a hidden tab', async () => {
    assertForegroundMock
      .mockImplementationOnce(() => undefined)
      .mockImplementationOnce(() => undefined)
      .mockImplementationOnce(() => {
        throw new BackgroundPausedError('Export Canary');
      });
    const overrides = makeDeps();
    const { callbacks } = mountIdle(overrides);

    await act(async () => {
      await callbacks.run();
    });

    expect(saveBackupMock).toHaveBeenCalled();
    expect(runCanaryMock).not.toHaveBeenCalled();
    expect(overrides.setExportCanaryWarning).not.toHaveBeenCalled();
  });
});
