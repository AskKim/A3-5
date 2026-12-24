import { describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import {
  exportSqliteBytesAction,
  importSqliteBytesAction,
  inspectSqliteRestoreBytesAction,
  type BackupFileTransfersDeps,
  type BackupFileTransferStoragePort,
} from '../workspaceStore/useBackupFileTransfers';

function createDeps(overrides: Partial<BackupFileTransfersDeps> = {}) {
  const snapshot = makeEmptySnapshot();
  snapshot.animals = [makeAnimal('a1'), makeAnimal('a2')];
  const adapter: BackupFileTransferStoragePort = {
    replaceSnapshot: vi.fn(async () => {}),
    saveSettings: vi.fn(async () => {}),
    exportRawSqliteBytes: vi.fn(async () => new Uint8Array([1, 2, 3])),
    inspectRawSqliteBytes: vi.fn(async () => snapshot),
    importRawSqliteBytes: vi.fn(async () => snapshot),
  };
  const saveSafetyRollingBackup = vi.fn(async () => {});
  const deps: BackupFileTransfersDeps = {
    snapshot,
    snapshotRef: { current: snapshot },
    adapterRef: { current: adapter },
    writeQueueRef: { current: Promise.resolve() },
    photoCacheRef: { current: new BoundedPhotoDataCache(4, 1024 * 1024) },
    enqueueStoreMutation: async (task) => task(),
    reloadFromAdapter: async () => {},
    saveSafetyRollingBackup,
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
  return { deps, adapter, saveSafetyRollingBackup, snapshot };
}

describe('exportSqliteBytesAction', () => {
  it('refuses a serialized database that lost its animals while the workspace still has them', async () => {
    const { deps, adapter } = createDeps();
    adapter.exportRawSqliteBytes = async () => new Uint8Array([0]);
    adapter.inspectRawSqliteBytes = async () => makeEmptySnapshot();

    await expect(exportSqliteBytesAction(deps)).rejects.toThrow(
      'Blocked empty SQLite export: serialized database has 0 animals while 2 animal(s) are loaded in memory.'
    );
  });

  it('waits for the write queue before reading the bytes', async () => {
    const { deps, adapter } = createDeps();
    let queueSettled = false;
    let readAfterSettle = false;
    deps.writeQueueRef.current = Promise.resolve().then(() => {
      queueSettled = true;
    });
    adapter.exportRawSqliteBytes = async () => {
      readAfterSettle = queueSettled;
      return new Uint8Array([9]);
    };

    const bytes = await exportSqliteBytesAction(deps);
    expect(readAfterSettle).toBe(true);
    expect(Array.from(bytes ?? [])).toEqual([9]);
  });
});

describe('importSqliteBytesAction', () => {
  it('writes a safety rolling backup before replacing a populated workspace', async () => {
    const { deps, adapter, saveSafetyRollingBackup, snapshot } = createDeps();
    const incoming = makeEmptySnapshot();
    const importMock = vi.fn(async () => incoming);
    adapter.importRawSqliteBytes = importMock;

    await importSqliteBytesAction(deps, new Uint8Array([1]));

    expect(saveSafetyRollingBackup).toHaveBeenCalledWith(
      snapshot,
      'Backup Copy before SQLite import'
    );
    expect(saveSafetyRollingBackup.mock.invocationCallOrder[0]).toBeLessThan(
      importMock.mock.invocationCallOrder[0]
    );
    expect(deps.setSnapshot).toHaveBeenCalledWith(incoming);
  });

  it('strips the old reminder state and reports the loaded database', async () => {
    const { deps, adapter } = createDeps();
    const incoming = makeEmptySnapshot();
    incoming.animals = [makeAnimal('restored')];
    incoming.settings = {
      ...incoming.settings,
      backupReminderSnoozedUntilMs: 42,
    };
    adapter.importRawSqliteBytes = async () => incoming;

    await importSqliteBytesAction(deps, new Uint8Array([1]));

    expect(adapter.saveSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        lastBackupMeta: undefined,
        lastRestoreMeta: expect.objectContaining({ format: 'sqlite' }),
        backupReminderSnoozedUntilMs: undefined,
      })
    );
    expect(deps.notify).toHaveBeenCalledWith('Loaded SQLite database (1 animal, 0 photos).');
  });

  it('records the restore even when the loaded database carried no reminder state', async () => {
    const { deps, adapter } = createDeps();
    const incoming = makeEmptySnapshot();
    incoming.settings = { ...incoming.settings, lastRestoreMeta: undefined };
    adapter.importRawSqliteBytes = async () => incoming;

    await importSqliteBytesAction(deps, new Uint8Array([1]));

    expect(adapter.saveSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        lastBackupMeta: undefined,
        lastRestoreMeta: expect.objectContaining({ format: 'sqlite' }),
      })
    );
  });

  it('rolls back the imported database when saving its settings fails', async () => {
    const { deps, adapter, snapshot } = createDeps();
    const incoming = makeEmptySnapshot();
    adapter.importRawSqliteBytes = vi.fn(async () => incoming);
    adapter.saveSettings = vi.fn(async () => {
      throw new Error('settings write failed');
    });
    const reload = vi.fn(async () => {});
    deps.reloadFromAdapter = reload;

    await expect(importSqliteBytesAction(deps, new Uint8Array([1]))).rejects.toThrow(
      /settings write failed;put back/
    );

    expect(adapter.replaceSnapshot).toHaveBeenCalledWith(snapshot);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(deps.setSnapshot).not.toHaveBeenCalled();
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'load SQLite database file',
      expect.any(Error)
    );
  });

  it('reports the failure and keeps it visible to the caller', async () => {
    const { deps, adapter } = createDeps();
    adapter.importRawSqliteBytes = async () => {
      throw new Error('corrupt file');
    };

    await expect(importSqliteBytesAction(deps, new Uint8Array([1]))).rejects.toThrow('corrupt file');
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'load SQLite database file',
      expect.any(Error)
    );
    expect(deps.setSnapshot).not.toHaveBeenCalled();
  });
});

describe('inspectSqliteRestoreBytesAction', () => {
  it('fails loudly when this browser cannot inspect a database file', async () => {
    const { deps, adapter } = createDeps();
    adapter.inspectRawSqliteBytes = undefined;

    await expect(inspectSqliteRestoreBytesAction(deps, new Uint8Array([1]))).rejects.toThrow(
      'This browser cannot check this database backup before restore. Restore a JSON or ZIP backup instead.'
    );
  });
});
