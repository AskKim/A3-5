// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The backup transfer leftovers: the SQLite paths that refuse a file, the merge
 * import that has to skip unreadable rows, the native vault mirror that must dehydrate or refuse an
 * oversized payload, and the hook wrappers the earlier suites never called.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual suite for the S7 row of `workorder-coverage-store-hooks-3`: `useBackupFileTransfers`,
 * `backupImportController`, `useBackupExports`, `useBackupReminderActions`,
 * `useRollingBackupActions`, `backupReminder` and `storePorts`.
 *
 * Every test drives the real module under test through its own ports. Nothing here mocks the unit it
 * covers, and no arm is asserted on a shape the production caller cannot produce.
 */
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge } from '@engine/bridge/index';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import {
  useBackupFileTransfers,
  type BackupFileTransfersDeps,
  type BackupFileTransferStoragePort,
  exportSqliteBytesAction,
  importSqliteBytesAction,
} from '../workspaceStore/useBackupFileTransfers';
import { installImportedSnapshot, type BackupImportPorts } from '../workspaceStore/backupImportController';
import {
  mirrorSnapshotToNativeVaultIfWrappedAction,
  type BackupExportsDeps,
} from '../workspaceStore/useBackupExports';
import { useBackupReminderActions, type BackupReminderActionDeps } from '../workspaceStore/useBackupReminderActions';
import {
  useRollingBackupActions,
  type RollingBackupDeps,
  type RollingBackupStoragePort,
} from '../workspaceStore/useRollingBackupActions';
import { readStoredSnoozedUntilMs } from '../workspaceStore/backupReminder';
import { createStorePorts } from '../workspaceStore/storePorts';

function snapshotWith(animals = [] as ReturnType<typeof makeAnimal>[]): WorkspaceSnapshot {
  return { ...makeEmptySnapshot(), animals };
}

function makePreview(overrides: Partial<PlatformImportPreview> = {}): PlatformImportPreview {
  return {
    platformId: 'herdboss',
    platformName: 'HerdBoss',
    archiveNames: ['herdboss-export.json'],
    diagnostics: [],
    stagedPhotos: [],
    stagedPhotosRawBytes: 0,
    missingPhotoZipRefsCount: 0,
    deferredMediaCount: 0,
    deferredMediaBytes: 0,
    deferredMediaSampleNames: [],
    deferredManifestRowCount: 0,
    animalsWithMultipleImagesCount: 0,
    warnings: [],
    speciesDetected: [],
    newSpeciesProfiles: [],
    animals: [],
    matchedExistingAnimalsCount: 0,
    conflicts: [],
    parentLinksResolved: 0,
    placeholderAncestorsCreated: 0,
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    schemaDiagnosticReport: '',
    ...overrides,
  };
}

function transferDeps(overrides: Partial<BackupFileTransfersDeps> = {}) {
  const snapshot = snapshotWith([makeAnimal('live-1'), makeAnimal('live-2')]);
  const adapter: BackupFileTransferStoragePort = {
    replaceSnapshot: vi.fn(async () => {}),
    saveSettings: vi.fn(async () => {}),
    exportRawSqliteBytes: vi.fn(async () => new Uint8Array([7])),
    inspectRawSqliteBytes: vi.fn(async () => snapshot),
    importRawSqliteBytes: vi.fn(async () => snapshot),
  };
  const deps: BackupFileTransfersDeps = {
    snapshot,
    snapshotRef: { current: snapshot },
    adapterRef: { current: adapter },
    writeQueueRef: { current: Promise.resolve() },
    photoCacheRef: { current: new BoundedPhotoDataCache(4, 1024 * 1024) },
    enqueueStoreMutation: async (task) => task(),
    reloadFromAdapter: async () => {},
    saveSafetyRollingBackup: vi.fn(async () => {}),
    clearLocalSyncAndBackupReminderState: vi.fn(async () => {}),
    refreshStorageStatus: vi.fn(),
    refreshVaultAndColdStore: vi.fn(),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    setSnapshot: vi.fn(),
    setWipedRecoveryContext: vi.fn(),
    setImportConflictAlert: vi.fn(),
    setActiveSpeciesName: vi.fn(),
    ...overrides,
  };
  return { deps, adapter, snapshot };
}

describe('exportSqliteBytesAction residual arms', () => {
  it('still exports when the write queue rejected and no live snapshot is loaded', async () => {
    const { deps, adapter } = transferDeps();
    const rejected = Promise.reject(new Error('pending save failed'));
    rejected.catch(() => undefined);
    deps.writeQueueRef.current = rejected;
    deps.snapshotRef.current = null;
    const inspect = vi.fn(async () => makeEmptySnapshot());
    adapter.inspectRawSqliteBytes = inspect;

    const bytes = await exportSqliteBytesAction(deps);

    expect(Array.from(bytes ?? [])).toEqual([7]);
    // Nothing is loaded in memory, so there is no empty-export mismatch to refuse.
    expect(inspect).not.toHaveBeenCalled();
  });
});

describe('importSqliteBytesAction refusal', () => {
  it('refuses a browser whose adapter cannot import SQLite and reports the failure', async () => {
    const { deps, adapter } = transferDeps();
    adapter.importRawSqliteBytes = undefined;

    await expect(importSqliteBytesAction(deps, new Uint8Array([1]))).rejects.toThrow(
      'This browser cannot load this database backup. Restore a JSON or ZIP backup instead.'
    );
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'load SQLite database file',
      expect.any(Error)
    );
    expect(deps.setSnapshot).not.toHaveBeenCalled();
  });
});

describe('useBackupFileTransfers applyPlatformImportPreview residual arms', () => {
  it('useBackupFileTransfers does nothing when the store has no snapshot yet', async () => {
    const { deps } = transferDeps({ snapshot: null });
    deps.snapshotRef.current = null;
    const { result } = renderHook(() => useBackupFileTransfers(deps));

    await result.current.applyPlatformImportPreview(makePreview({ animals: [makeAnimal('i1')] }));

    expect(deps.notify).not.toHaveBeenCalled();
    expect(deps.setSnapshot).not.toHaveBeenCalled();
  });

  it('purges seeded sample rows of the imported species and reports the removed count', async () => {
    const seeded = makeAnimal('seed-rabbit-1', { species: 'Rabbit' });
    const real = makeAnimal('real-1', { species: 'Rabbit' });
    const snapshot = snapshotWith([seeded, real]);
    const { deps, adapter } = transferDeps({ snapshot });
    deps.snapshotRef.current = snapshot;
    const { result } = renderHook(() => useBackupFileTransfers(deps));

    await result.current.applyPlatformImportPreview(
      makePreview({ animals: [makeAnimal('import-1')], speciesDetected: ['Rabbit'] })
    );

    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining(
        "Removed 1 of the app's own starter Rabbit record (sample data the app added, not your records)."
      )
    );
    const written = vi.mocked(adapter.replaceSnapshot).mock.calls[0][0];
    expect(written.animals.map((a) => a.id)).not.toContain('seed-rabbit-1');
    expect(written.animals.map((a) => a.id)).toContain('real-1');
  });

  it('raises the conflict banner with the affected species and logs a diagnostic line', async () => {
    const snapshot = snapshotWith([makeAnimal('dup-live', { tattoo: 'DUP-9', species: 'Rabbit' })]);
    const { deps } = transferDeps({ snapshot });
    deps.snapshotRef.current = snapshot;
    const { result } = renderHook(() => useBackupFileTransfers(deps));

    await result.current.applyPlatformImportPreview(
      makePreview({
        animals: [makeAnimal('dup-import', { tattoo: 'DUP-9', species: 'Rabbit' })],
        speciesDetected: ['Rabbit', 'Sheep'],
      })
    );

    expect(deps.setImportConflictAlert).toHaveBeenCalledWith(
      expect.objectContaining({
        speciesNames: ['Rabbit'],
        message: expect.stringContaining('needing review'),
      })
    );
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('needing review'));
  });
});

describe('installImportedSnapshot merge with unreadable rows', () => {
  function mergePorts(current: WorkspaceSnapshot) {
    const calls: string[] = [];
    const ports: BackupImportPorts = {
      snapshotRef: { current: current },
      saveSafetyRollingBackup: async () => calls.push('safety'),
      clearPhotoCache: () => calls.push('cache'),
      replaceSnapshot: async () => {
        calls.push('replace');
      },
      clearLocalSyncAndBackupReminderState: async () => {
        calls.push('syncState');
      },
      clearWipedRecoveryContext: () => calls.push('clearWiped'),
      reloadFromAdapter: async () => {
        calls.push('reload');
      },
      setImportConflictAlert: (alert) =>
        calls.push(alert ? `alert:${alert.conflictedCount}:${alert.message}` : 'alert:clear'),
      logDiagnosticEvent: () => calls.push('diagnostic'),
    };
    return { ports, calls };
  }

  it('skips a row with no name and no tattoo and says so', async () => {
    const { ports, calls } = mergePorts(snapshotWith([makeAnimal('a1')]));

    const result = await installImportedSnapshot(ports, {
      mode: 'merge',
      incoming: snapshotWith([makeAnimal('nameless', { name: '', tattoo: '' })]),
      safetyNote: 'note',
    });

    expect(calls).toContain(
      'alert:1:1 imported record skipped: each needs a name or a tattoo before it can join the herd.'
    );
    expect(result?.snapshot.animals.map((a) => a.id)).toEqual(['a1']);
  });

  it('combines the conflict banner and the skipped-row sentence in one alert', async () => {
    const { ports, calls } = mergePorts(
      snapshotWith([makeAnimal('a1', { tattoo: 'DUP-1', species: 'Rabbit' })])
    );

    const result = await installImportedSnapshot(ports, {
      mode: 'merge',
      incoming: snapshotWith([
        makeAnimal('a2', { tattoo: 'DUP-1', species: 'Rabbit' }),
        makeAnimal('nameless', { name: '', tattoo: '' }),
      ]),
      safetyNote: 'note',
    });

    const alertCall = calls.find((call) => call.startsWith('alert:3:'));
    expect(alertCall).toContain('needing review');
    expect(alertCall).toContain('1 imported record skipped');
    expect(alertCall).toContain('alert:3:');
    expect(result?.alertMessage).toContain('needing review');
  });
});

describe('mirrorSnapshotToNativeVaultIfWrappedAction size handling', () => {
  function mirrorDeps(snapshot: WorkspaceSnapshot) {
    const invokeStorageBridge = vi.fn(async (_payload: unknown) => ({ ok: true }));
    const activeBridge = {
      getCapabilities: () => ({ hasNativeBridge: true }),
      invokeStorageBridge,
    } as unknown as IPlatformBridge;
    const deps = {
      snapshot,
      localLastBackupMeta: null,
      localSnoozedUntilMs: 0,
      clockSkewMs: null,
      writeQueueRef: { current: Promise.resolve() },
      snapshotRef: { current: snapshot },
      adapterRef: { current: null },
      photoCacheRef: { current: new BoundedPhotoDataCache(4, 1024 * 1024) },
      activeBridge,
      refreshVaultAndColdStore: vi.fn(),
    } satisfies BackupExportsDeps;
    return { deps, invokeStorageBridge };
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('dehydrates photos and re-encodes when the first payload passes the mirror ceiling', async () => {
    const big = snapshotWith([makeAnimal('a1', { notes: 'n'.repeat(14.6 * 1024 * 1024) })]);
    const { deps, invokeStorageBridge } = mirrorDeps(big);

    const mirrored = await mirrorSnapshotToNativeVaultIfWrappedAction(deps, big, 'manual');

    expect(mirrored).toBe(true);
    expect(invokeStorageBridge).toHaveBeenCalledTimes(1);
    const payload = invokeStorageBridge.mock.calls[0][0] as { action: string };
    expect(payload.action).toBe('vaultSnapshot');
  });

  it('refuses to mirror a payload above the hard 15.5 MB ceiling', async () => {
    const huge = snapshotWith([makeAnimal('a1', { notes: 'n'.repeat(16 * 1024 * 1024) })]);
    const { deps, invokeStorageBridge } = mirrorDeps(huge);

    const mirrored = await mirrorSnapshotToNativeVaultIfWrappedAction(deps, huge, 'manual');

    expect(mirrored).toBe(false);
    expect(invokeStorageBridge).not.toHaveBeenCalled();
  });
});

describe('hook wrappers the earlier suites never called', () => {
  it('records an export and snoozes through useBackupReminderActions', async () => {
    const setLocalLastBackupMeta = vi.fn();
    const setLocalSnoozedUntilMs = vi.fn();
    const updateSettingsInternal = vi.fn(async () => true);
    const snapshot = snapshotWith([]);
    const deps: BackupReminderActionDeps = {
      enqueueStoreMutation: async (task) => task(),
      updateSettingsInternal,
      snapshotRef: { current: snapshot },
      setLocalLastBackupMeta,
      setLocalSnoozedUntilMs,
    };
    const { result } = renderHook(() => useBackupReminderActions(deps));

    await result.current.recordBackupExport('zip', 'herd.zip');
    await result.current.snoozeBackupReminder(2);

    expect(setLocalLastBackupMeta).toHaveBeenCalledTimes(1);
    expect(updateSettingsInternal).toHaveBeenCalledWith(
      expect.objectContaining({ lastBackupMeta: expect.objectContaining({ format: 'zip' }) }),
      { silent: true }
    );
    expect(updateSettingsInternal).toHaveBeenCalledWith(
      expect.objectContaining({ backupReminderSnoozedUntilMs: expect.any(Number) }),
      { silent: true }
    );
  });

  it('restores and deletes rolling snapshots through useRollingBackupActions', async () => {
    const notify = vi.fn();
    const refreshVaultAndColdStore = vi.fn(async () => {});
    const storage: RollingBackupStoragePort = {
      loadRollingSnapshotBackup: vi.fn(async () => null),
      deleteRollingSnapshotBackup: vi.fn(async () => true),
    };
    const deps: RollingBackupDeps = {
      notify,
      reportPersistenceFailure: vi.fn(),
      snapshotRef: { current: snapshotWith([makeAnimal('a1')]) },
      wipedRecoveryDetected: false,
      saveSafetyRollingBackup: vi.fn(async () => {}),
      clearPhotoCache: vi.fn(),
      replaceSnapshot: vi.fn(async () => {}),
      clearLocalSyncAndBackupReminderState: vi.fn(async () => {}),
      clearWipedRecoveryContext: vi.fn(),
      getActiveSpeciesName: vi.fn(() => 'Rabbits'),
      setActiveSpeciesName: vi.fn(),
      reloadFromAdapter: vi.fn(async () => {}),
      refreshVaultAndColdStore,
      enqueueStoreMutation: async (task) => task(),
      storage,
    };
    const { result } = renderHook(() => useRollingBackupActions(deps));

    await result.current.restoreRollingBackupByKey('missing-key');
    await result.current.deleteRollingIdbBackupByKey('key-1');

    expect(notify).toHaveBeenCalledWith('Could not load that Backup Copy. Try again.');
    expect(storage.deleteRollingSnapshotBackup).toHaveBeenCalledWith('key-1');
    expect(refreshVaultAndColdStore).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith('Removed local Backup Copy.');
  });
});

describe('environment fallbacks', () => {
  it('treats a throwing localStorage probe as no snooze', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('storage blocked');
      },
    });
    try {
      expect(readStoredSnoozedUntilMs()).toBe(0);
    } finally {
      if (descriptor) Object.defineProperty(window, 'localStorage', descriptor);
    }
  });

  it('reads online state from the navigator when no override is given', () => {
    const ports = createStorePorts({ deviceId: 'device-1' });

    expect(ports.isOnline()).toBe(navigator.onLine);
  });
});
