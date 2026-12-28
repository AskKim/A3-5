// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The returned callbacks from the workspace-store slices, driven through renderHook so their
 * wrapper functions and early exits are exercised alongside the action bodies tested elsewhere.
 */
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import type { SyncOperation } from '../../domain/syncOutbox';
import { listOpfsColdBundles, listOpfsVaultBackups, readOpfsPruneSyncWarning } from '../../storage/opfsStorage';
import { getPersistedBackupSyncStatus } from '../../storage/localSyncChannels';
import { purgeOpfsTmp } from '../../storage/opfsTempStream';
import { checkStorageStatus, requestPersistentStorage } from '../../storage/storageProtection';
import { useTaskCalendarActions, type TaskCalendarActionsDeps } from '../workspaceStore/useTaskCalendarActions';
import {
  deleteSpeciesProfileAction,
  saveSpeciesMemoAction,
  updateSpeciesTargetWeightCurveAction,
  useSpeciesProfileWrites,
  type SpeciesProfileWriteDeps,
} from '../workspaceStore/useSpeciesProfileWrites';
import {
  completeReservationSaleAction,
  useReservationSale,
  type ReservationSaleDeps,
} from '../workspaceStore/useReservationSale';
import { useBackupReminderActions, type BackupReminderActionDeps } from '../workspaceStore/useBackupReminderActions';
import { useAlertDismissals, type AlertDismissalDeps } from '../workspaceStore/useAlertDismissals';
import { useStorageStatus } from '../workspaceStore/useStorageStatus';

vi.mock('../../storage/opfsTempStream', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsTempStream')>();
  return { ...actual, purgeOpfsTmp: vi.fn(async () => ({ filesRemoved: 1, bytesFreed: 8 })) };
});

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    checkStorageStatus: vi.fn(async () => ({
      supported: true,
      persisted: false,
      usageBytes: 0,
      quotaBytes: 100,
      percentUsed: 0,
      checkedAtIso: '2026-02-01T00:00:00.000Z',
      isNativeWrapper: false,
      nativeContainerInfo: null,
    })),
    requestPersistentStorage: vi.fn(async () => ({
      supported: true,
      persisted: true,
      usageBytes: 0,
      quotaBytes: 100,
      percentUsed: 0,
      checkedAtIso: '2026-02-01T00:00:00.000Z',
      isNativeWrapper: false,
      nativeContainerInfo: null,
    })),
  };
});

vi.mock('../../storage/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsStorage')>();
  return {
    ...actual,
    listOpfsVaultBackups: vi.fn(async () => []),
    listOpfsColdBundles: vi.fn(async () => []),
    readOpfsPruneSyncWarning: vi.fn(() => null),
  };
});

vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return { ...actual, getPersistedBackupSyncStatus: vi.fn(async () => null) };
});

function makeSliceCore() {
  return {
    enqueueStoreMutation: async <T,>(task: () => Promise<T>): Promise<T> => task(),
    snapshotRef: { current: null },
    deviceId: 'device-test',
    nextEntityRev: (_id: string, rev?: number) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => '2026-02-01T00:00:00.000Z',
    recordOutboxOps: vi.fn(async (_ops: SyncOperation[]) => {}),
    reloadFromAdapter: vi.fn(async () => {}),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
  };
}

function makeCrudPorts() {
  const core = makeSliceCore();
  return {
    snapshotRef: { current: null },
    fallbackSnapshot: () => null,
    enqueueStoreMutation: core.enqueueStoreMutation,
    nextEntityRev: core.nextEntityRev,
    recordOutboxOps: core.recordOutboxOps,
    reloadFromAdapter: core.reloadFromAdapter,
    notify: core.notify,
    reportPersistenceFailure: core.reportPersistenceFailure,
    deviceId: core.deviceId,
    allocateNextLogicalCounter: core.allocateNextLogicalCounter,
    nowIsoUtc: core.nowIsoUtc,
    generateId: () => 'generated',
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('workspace slice hook callbacks', () => {
  it('uses the task-calendar wrappers for download, copy and delete', async () => {
    const deps = {
      ...makeSliceCore(),
      entityCrudPorts: makeCrudPorts(),
      adapterRef: { current: null },
      snapshot: null,
      pendingCalendarSync: null,
      setPendingCalendarSync: vi.fn(),
      setGoogleSyncBusy: vi.fn(),
      setGoogleAuthConnected: vi.fn(),
      setGoogleUserEmail: vi.fn(),
      setGoogleCalendars: vi.fn(),
      setErrorMessage: vi.fn(),
    } as unknown as TaskCalendarActionsDeps;
    const { result } = renderHook(() => useTaskCalendarActions(deps));

    await expect(result.current.downloadOfflineIcsForTasks([], 'chores.ics')).resolves.toBe(0);
    await result.current.copyTaskAppLink({
      id: 'task-1',
      species: 'Rabbit',
      title: 'Feed',
      dueDateIso: '2026-03-01',
    } as WorkspaceTask);
    await expect(result.current.deleteTasks([])).resolves.toBe(true);
    expect(deps.notify).toHaveBeenCalled();
  });

  it('uses the species-profile wrappers for each write action', async () => {
    const core = makeSliceCore();
    const deps: SpeciesProfileWriteDeps = {
      ...core,
      adapterRef: { current: null },
      saveSafetyRollingBackup: vi.fn(async () => undefined),
      updateSettingsInternal: vi.fn(async () => true),
      activeSpeciesName: 'Rabbit',
      setActiveSpeciesName: vi.fn(),
      goHome: vi.fn(),
    };
    const { result } = renderHook(() => useSpeciesProfileWrites(deps));

    await expect(result.current.updateSpeciesTargetWeightCurve('missing', [])).resolves.toBe(false);
    await result.current.saveSpeciesMemo('missing', 'memo');
    await result.current.deleteSpeciesProfile({
      id: 'missing',
      name: 'Missing',
      _rev: 1,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    } as never);
  });

  it('reports species-profile writes when no adapter is attached and ignores an unknown memo species', async () => {
    const core = makeSliceCore();
    const snapshot = makeEmptySnapshot();
    const props: SpeciesProfileWriteDeps = {
      ...core,
      snapshotRef: { current: snapshot },
      adapterRef: { current: null },
      saveSafetyRollingBackup: vi.fn(async () => undefined),
      updateSettingsInternal: vi.fn(async () => true),
      activeSpeciesName: 'Rabbit',
      setActiveSpeciesName: vi.fn(),
      goHome: vi.fn(),
    };
    const rabbit = snapshot.speciesProfiles[0];

    await expect(updateSpeciesTargetWeightCurveAction(props, rabbit.id, [])).resolves.toBe(false);
    expect(core.reportPersistenceFailure).toHaveBeenCalledWith(
      'update Rabbit target weight curve',
      expect.any(Error)
    );
    await saveSpeciesMemoAction(props, 'missing-species', 'memo');
    await saveSpeciesMemoAction(props, rabbit.id, 'memo');
    expect(core.reportPersistenceFailure).toHaveBeenCalledWith(
      'save Rabbit memo pad',
      expect.any(Error)
    );
  });

  it('words a singular target-weight goal and plural removed-species records', async () => {
    const core = makeSliceCore();
    const snapshot = makeEmptySnapshot();
    const adapter = {
      saveSpeciesProfile: vi.fn(async () => {}),
      deleteSpeciesProfile: vi.fn(async () => {}),
    };
    const props: SpeciesProfileWriteDeps = {
      ...core,
      snapshotRef: { current: snapshot },
      adapterRef: { current: adapter },
      saveSafetyRollingBackup: vi.fn(async () => undefined),
      updateSettingsInternal: vi.fn(async () => true),
      activeSpeciesName: 'Rabbit',
      setActiveSpeciesName: vi.fn(),
      goHome: vi.fn(),
    };
    const rabbit = snapshot.speciesProfiles[0];
    await expect(
      updateSpeciesTargetWeightCurveAction(props, rabbit.id, [{ ageDays: 30, weightGrams: 800 }])
    ).resolves.toBe(true);
    expect(core.notify).toHaveBeenCalledWith('Saved 1 target weight goal point for Rabbit.');

    const withTwoRecords: WorkspaceSnapshot = {
      ...makeEmptySnapshot(),
      animals: [
        { id: 'a1', species: 'Rabbit' } as WorkspaceSnapshot['animals'][number],
        { id: 'a2', species: 'Rabbit' } as WorkspaceSnapshot['animals'][number],
      ],
    };
    props.snapshotRef.current = withTwoRecords;
    await deleteSpeciesProfileAction(props, rabbit);
    expect(core.notify).toHaveBeenCalledWith(
      'Only empty species can be fully removed (Rabbit still has 2 records).'
    );
  });

  it('falls back to Rabbit when the deleted species was active without a loaded snapshot', async () => {
    const core = makeSliceCore();
    const active: string[] = [];
    const props: SpeciesProfileWriteDeps = {
      ...core,
      snapshotRef: { current: null },
      adapterRef: {
        current: {
          saveSpeciesProfile: vi.fn(async () => {}),
          deleteSpeciesProfile: vi.fn(async () => {}),
        },
      },
      saveSafetyRollingBackup: vi.fn(async () => undefined),
      updateSettingsInternal: vi.fn(async () => true),
      activeSpeciesName: 'Rabbit',
      setActiveSpeciesName: (name) => active.push(name),
      goHome: vi.fn(),
    };

    await deleteSpeciesProfileAction(props, {
      id: 'sp-rabbit',
      name: 'Rabbit',
      _rev: 1,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    } as never);

    expect(active).toEqual(['Rabbit']);
    expect(props.goHome).toHaveBeenCalled();
  });

  it('reports a reservation sale that failed before writing any row', async () => {
    const core = makeSliceCore();
    const reservation = {
      id: 'res-1',
      _rev: 1,
      species: 'Rabbit',
      status: 'Deposit Paid',
      totalPriceCents: 0,
      depositPaidCents: 0,
      agreementNumber: 'AGR-9',
      itemLabel: 'Doe',
      clientName: 'Sam',
      animalId: '',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const snapshot = {
      animalReservations: [reservation],
      animals: [],
      ledgerEntries: [],
      settings: {},
    } as unknown as WorkspaceSnapshot;
    const adapter = {
      saveLedgerEntry: vi.fn(async () => {}),
      saveAnimal: vi.fn(async () => {}),
      saveWaitlistEntry: vi.fn(async () => {}),
      saveAnimalReservation: vi.fn(async () => {
        throw new Error('adapter offline');
      }),
    };
    const deps = {
      ...core,
      snapshotRef: { current: snapshot },
      fallbackSnapshot: null,
      getAdapter: () => adapter,
    } as unknown as ReservationSaleDeps;

    await expect(
      completeReservationSaleAction(deps, {
        reservationId: 'res-1',
        recordLedgerIncome: false,
        markAnimalSold: false,
      })
    ).resolves.toBe(false);

    expect(core.reportPersistenceFailure).toHaveBeenCalledWith(
      'complete sale AGR-9',
      expect.any(Error)
    );
  });

  it('uses the reservation-sale wrapper for a missing reservation', async () => {
    const deps = {
      ...makeSliceCore(),
      fallbackSnapshot: null,
      getAdapter: () => ({
        saveLedgerEntry: vi.fn(async () => {}),
        saveAnimal: vi.fn(async () => {}),
        saveWaitlistEntry: vi.fn(async () => {}),
        saveAnimalReservation: vi.fn(async () => {}),
      }),
    } as unknown as ReservationSaleDeps;
    const { result } = renderHook(() => useReservationSale(deps));

    await expect(
      result.current.completeReservationSale({ reservationId: 'missing' })
    ).resolves.toBe(false);
  });

  it('uses the backup-reminder wrappers without a loaded snapshot', async () => {
    const deps: BackupReminderActionDeps = {
      enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
      updateSettingsInternal: vi.fn(async () => true),
      snapshotRef: { current: null },
      setLocalLastBackupMeta: vi.fn(),
      setLocalSnoozedUntilMs: vi.fn(),
    };
    const { result } = renderHook(() => useBackupReminderActions(deps));

    await result.current.recordBackupExport('json');
    await result.current.snoozeBackupReminder(2);
    expect(deps.setLocalSnoozedUntilMs).toHaveBeenCalled();
  });

  it('uses the alert-dismissal wrappers before a snapshot is loaded', async () => {
    const deps: AlertDismissalDeps = {
      enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
      updateSettingsInternal: vi.fn(async () => true),
      snapshotRef: { current: null },
      notify: vi.fn(),
    };
    const { result } = renderHook(() => useAlertDismissals(deps));

    await result.current.ignoreTaskAlertsPermanently(['t1']);
    await result.current.clearTaskAlertGroup('Rabbit', 'sig');
    await result.current.dismissSpeciesMemoAlert('Rabbit', 'memo');
    expect(deps.updateSettingsInternal).not.toHaveBeenCalled();
  });

  it('uses the storage-status wrappers for purge and persistent-storage request', async () => {
    const deps = {
      setStorageStatus: vi.fn(),
      setOpfsVaultBackups: vi.fn(),
      setRollingBackups: vi.fn(),
      setColdStoreBundles: vi.fn(),
      setBackupSyncStatus: vi.fn(),
      setPruneSyncWarning: vi.fn(),
      notify: vi.fn(),
    };
    const { result } = renderHook(() => useStorageStatus(deps));

    await expect(result.current.purgeOpfsTempWorkspace()).resolves.toEqual({
      filesRemoved: 1,
      bytesFreed: 8,
    });
    await result.current.refreshStorageStatus();
    await result.current.refreshVaultAndColdStore();
    const status = await result.current.triggerPersistentStorageRequest();

    expect(purgeOpfsTmp).toHaveBeenCalled();
    expect(checkStorageStatus).toHaveBeenCalled();
    expect(listOpfsVaultBackups).toHaveBeenCalled();
    expect(listOpfsColdBundles).toHaveBeenCalled();
    expect(getPersistedBackupSyncStatus).toHaveBeenCalled();
    expect(readOpfsPruneSyncWarning).toHaveBeenCalled();
    expect(requestPersistentStorage).toHaveBeenCalled();
    expect(deps.setStorageStatus).toHaveBeenCalledWith(status);
    expect(deps.notify).toHaveBeenCalledWith('Persistent local storage lock granted by browser.');
  });
});

describe('workspace slice hook callbacks after unmount', () => {
  it('drops a late storage-status result once the hook is gone', async () => {
    const deps = {
      setStorageStatus: vi.fn(),
      setOpfsVaultBackups: vi.fn(),
      setRollingBackups: vi.fn(),
      setColdStoreBundles: vi.fn(),
      setBackupSyncStatus: vi.fn(),
      setPruneSyncWarning: vi.fn(),
      notify: vi.fn(),
    };
    type Status = Awaited<ReturnType<typeof checkStorageStatus>>;
    let finish: (value: Status) => void = () => undefined;
    vi.mocked(checkStorageStatus).mockImplementationOnce(
      () =>
        new Promise<Status>((resolve) => {
          finish = resolve;
        })
    );
    const { result, unmount } = renderHook(() => useStorageStatus(deps));
    const pending = result.current.refreshStorageStatus();
    unmount();
    finish({
      supported: true,
      persisted: false,
      usageBytes: 0,
      quotaBytes: 100,
      percentUsed: 0,
      checkedAtIso: '2026-02-01T00:00:00.000Z',
      isNativeWrapper: false,
      nativeContainerInfo: null,
    });
    await pending;
    expect(deps.setStorageStatus).not.toHaveBeenCalled();
  });
});

describe('empty schema sanity', () => {
  it('uses the fixture snapshot only as a shape guard', () => {
    expect(makeEmptySnapshot().speciesProfiles.length).toBeGreaterThan(0);
  });
});
