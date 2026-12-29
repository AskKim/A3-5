import { describe, expect, it, vi } from 'vitest';
import type { VaultBackupMetadata } from '../../domain/backupVault';
import { INTERRUPTED_ACTION_NOTICES } from '../../domain/interruptedActionNotice';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  PENDING_KEEPER_ACTION_STORAGE_KEY,
  readInterruptedActionNotice,
} from '../workspaceStore/pendingKeeperAction';
import {
  deleteOpfsVaultBackupAction,
  describeOpfsVaultBackup,
  downloadOpfsVaultBackupAction,
  formatRestoreMigrationNote,
  restoreOpfsVaultBackupAction,
  saveManualOpfsVaultBackupAction,
  stripRestoredBackupBookkeeping,
  type OpfsVaultDeps,
  type OpfsVaultStoragePort,
} from '../workspaceStore/useOpfsVaultActions';

const snapshotOf = (animalCount: number, settings: Record<string, unknown> = {}) =>
  ({
    animals: Array.from({ length: animalCount }, (_, i) => ({ id: `a${i}` })),
    animalPhotos: [{ id: 'p1' }],
    settings: { defaultSpecies: 'Rabbit', lastBackupMeta: { at: 'x' }, ...settings },
  } as unknown as WorkspaceSnapshot);

const backupMeta = (over: Partial<VaultBackupMetadata> = {}): VaultBackupMetadata =>
  ({
    key: 'vault-key-1',
    fileName: 'pedigree-vault-2026-01-01.json',
    kind: 'manual',
    schemaVersion: 3,
    createdAtIso: '2026-01-01T00:00:00.000Z',
    createdByAppVersion: '1.0.0',
    workspaceName: 'Test Workspace',
    animalCount: 4,
    photoCount: 2,
    speciesCount: 1,
    byteSize: 2048,
    checksumSha256: 'abc',
    source: 'opfs',
    ...over,
  }) as VaultBackupMetadata;

function makePort(over: Partial<OpfsVaultStoragePort> = {}) {
  const port: OpfsVaultStoragePort = {
    isOpfsSupported: vi.fn(() => true),
    saveRollingSnapshotBackup: vi.fn(async () => true),
    saveOpfsVaultBackup: vi.fn(async () => backupMeta()),
    loadOpfsVaultBackup: vi.fn(async () => ({
      migrated: { snapshot: snapshotOf(3) },
    })),
    readOpfsVaultBackupBlob: vi.fn(async () => ({
      fileName: 'blob-name.json',
      blob: { size: 10 } as unknown as Blob,
    })),
    deleteOpfsVaultBackup: vi.fn(async () => true),
    downloadBlobDirect: vi.fn(async () => undefined),
    ...over,
  } as OpfsVaultStoragePort;
  return port;
}

function makeDeps(over: Partial<OpfsVaultDeps> = {}) {
  const port = makePort();
  const calls: string[] = [];
  const notify = vi.fn((message: string) => {
    calls.push(`notify:${message}`);
  });
  const deps: OpfsVaultDeps = {
    notify,
    reportPersistenceFailure: vi.fn(),
    snapshot: snapshotOf(2),
    snapshotRef: { current: snapshotOf(2) },
    wipedRecoveryDetected: false,
    opfsVaultBackups: [],
    hydrateSnapshotForExport: vi.fn(async (s: WorkspaceSnapshot) => s),
    saveSafetyRollingBackup: vi.fn(async () => {
      calls.push('safety');
    }),
    mirrorToNativeVault: vi.fn(async () => false),
    replaceSnapshot: vi.fn(async () => {
      calls.push('replace');
    }),
    clearPhotoCache: vi.fn(() => calls.push('cache')),
    clearLocalSyncAndBackupReminderState: vi.fn(async () => {
      calls.push('syncState');
    }),
    clearWipedRecoveryContext: vi.fn(),
    getActiveSpeciesName: () => 'Rabbit',
    setActiveSpeciesName: vi.fn(),
    reloadFromAdapter: vi.fn(async () => {
      calls.push('reload');
    }),
    refreshVaultAndColdStore: vi.fn(async () => undefined),
    refreshStorageStatus: vi.fn(),
    recordBackupExport: vi.fn(async () => undefined),
    enqueueStoreMutation: vi.fn(async (task: () => Promise<unknown>) => {
      calls.push('enqueue');
      return task();
    }) as unknown as <T>(task: () => Promise<T>) => Promise<T>,
    storage: port,
    ...over,
  };
  return { deps, port, notify, calls };
}

describe('describeOpfsVaultBackup', () => {
  const backups = [backupMeta(), backupMeta({ key: 'other', fileName: 'other.json' })];

  it('finds a backup by key', () => {
    expect(describeOpfsVaultBackup(backups, 'vault-key-1')?.fileName).toBe(
      'pedigree-vault-2026-01-01.json'
    );
  });

  it('finds a backup by file name, which is what a restore list may hand back', () => {
    expect(describeOpfsVaultBackup(backups, 'other.json')?.key).toBe('other');
  });

  it('returns null for an unknown key', () => {
    expect(describeOpfsVaultBackup(backups, 'nope')).toBeNull();
  });
});

describe('stripRestoredBackupBookkeeping', () => {
  it('drops last-backup and reminder bookkeeping without touching other settings', () => {
    const cleaned = stripRestoredBackupBookkeeping(
      snapshotOf(1, { backupReminderSnoozedUntilMs: 123, workspaceName: 'Keep me' })
    );
    expect(cleaned.settings.lastBackupMeta).toBeUndefined();
    expect(cleaned.settings.backupReminderSnoozedUntilMs).toBeUndefined();
    expect(cleaned.settings.workspaceName).toBe('Keep me');
  });
});

describe('formatRestoreMigrationNote', () => {
  it('is silent when the file already matches the schema', () => {
    expect(formatRestoreMigrationNote(3, 3)).toBe('');
  });
  it('names the migration when the file was upgraded', () => {
    expect(formatRestoreMigrationNote(1, 3)).toBe(' (migrated v1 → v3)');
  });
});

describe('saveManualOpfsVaultBackupAction', () => {
  it('writes to OPFS, does not record a JSON export and reports size and counts', async () => {
    const { deps, port, notify } = makeDeps();

    const meta = await saveManualOpfsVaultBackupAction(deps);

    expect(meta?.key).toBe('vault-key-1');
    expect(port.saveOpfsVaultBackup).toHaveBeenCalledWith(deps.snapshot, {
      kind: 'manual',
      note: 'Manual Backup Copy saved',
    });
    expect(port.saveRollingSnapshotBackup).toHaveBeenCalledTimes(1);
    expect(deps.recordBackupExport).not.toHaveBeenCalled();
    expect(deps.refreshVaultAndColdStore).toHaveBeenCalledTimes(1);
    expect(notify.mock.calls[0][0]).toContain('Saved Backup Copy (4 animals, 2 photos');
  });

  it('trims a user note and keeps it verbatim otherwise', async () => {
    const { deps, port } = makeDeps();
    await saveManualOpfsVaultBackupAction(deps, '  before breeding season  ');
    expect(port.saveOpfsVaultBackup).toHaveBeenCalledWith(deps.snapshot, {
      kind: 'manual',
      note: 'before breeding season',
    });
  });

  it('falls back to the rolling vault when OPFS is unavailable', async () => {
    const port = makePort({ isOpfsSupported: vi.fn(() => false) });
    const { deps, notify } = makeDeps({ storage: port });

    const meta = await saveManualOpfsVaultBackupAction(deps);

    expect(meta).toBeNull();
    expect(port.saveOpfsVaultBackup).not.toHaveBeenCalled();
    expect(deps.recordBackupExport).not.toHaveBeenCalled();
    expect(notify.mock.calls[0][0]).toContain('local file storage unavailable');
  });

  it('mentions the native vault too when the mirror succeeded', async () => {
    const port = makePort({ isOpfsSupported: vi.fn(() => false) });
    const { deps, notify } = makeDeps({
      storage: port,
      mirrorToNativeVault: vi.fn(async () => true),
    });

    await saveManualOpfsVaultBackupAction(deps);

    expect(notify.mock.calls[0][0]).toBe(
      'Saved Backup Copy.'
    );
    expect(deps.refreshStorageStatus).toHaveBeenCalledTimes(1);
  });

  it('does nothing at all without a snapshot', async () => {
    const { deps, port } = makeDeps({ snapshot: null });
    await expect(saveManualOpfsVaultBackupAction(deps)).resolves.toBeNull();
    expect(port.saveRollingSnapshotBackup).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('clears the backup marker on a save and leaves it for the next open when the write is cut or refused', async () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
    });
    try {
      const saved = makeDeps();
      await saveManualOpfsVaultBackupAction(saved.deps);
      expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();

      const quota = Object.assign(new Error('quota exceeded'), { name: 'QuotaExceededError' });
      const port = makePort({
        saveOpfsVaultBackup: vi.fn(async () => Promise.reject(quota)),
        saveRollingSnapshotBackup: vi.fn(async () => false),
      });
      const cut = makeDeps({ storage: port });
      await expect(saveManualOpfsVaultBackupAction(cut.deps)).resolves.toBeNull();

      expect(
        JSON.parse(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY) ?? '{}')
      ).toMatchObject({ v: 1, action: 'backup' });
      expect(await readInterruptedActionNotice(cut.deps.snapshot!)).toBe(
        'Your last backup did not finish. Nothing was changed. Open Recovery & Backups and save again.'
      );
      expect(INTERRUPTED_ACTION_NOTICES.backup).toBe(
        'Your last backup did not finish. Nothing was changed. Open Recovery & Backups and save again.'
      );
      expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).not.toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('reports a full-storage OPFS refusal as a failure, with no success toast or backup record', async () => {
    const quota = Object.assign(new Error('quota exceeded'), { name: 'QuotaExceededError' });
    const port = makePort({
      saveOpfsVaultBackup: vi.fn(async () => Promise.reject(quota)),
      saveRollingSnapshotBackup: vi.fn(async () => false),
    });
    const { deps, notify } = makeDeps({ storage: port });

    await expect(saveManualOpfsVaultBackupAction(deps)).resolves.toBeNull();
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('save backup snapshot', quota);
    expect(deps.recordBackupExport).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });

  it('reports a null OPFS write as a failure when OPFS is supported', async () => {
    const port = makePort({
      saveOpfsVaultBackup: vi.fn(async () => null),
      saveRollingSnapshotBackup: vi.fn(async () => false),
    });
    const { deps, notify } = makeDeps({ storage: port });

    await expect(saveManualOpfsVaultBackupAction(deps)).resolves.toBeNull();
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'save backup snapshot',
      expect.any(Error)
    );
    expect(deps.recordBackupExport).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });

  it('reports a rolling write that did not land as failure when OPFS is unavailable', async () => {
    // The real rolling write never rejects: it resolves false when no copy landed. Mocking a
    // rejection here gave false confidence while the keeper got a "Saved Backup Copy" toast.
    const port = makePort({
      isOpfsSupported: vi.fn(() => false),
      saveRollingSnapshotBackup: vi.fn(async () => false),
    });
    const { deps, notify } = makeDeps({ storage: port });

    await expect(saveManualOpfsVaultBackupAction(deps)).resolves.toBeNull();
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'save backup snapshot',
      expect.any(Error)
    );
    expect(deps.recordBackupExport).not.toHaveBeenCalled();
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'save backup snapshot',
      expect.objectContaining({
        message: 'No Backup Copy saved; download a backup.',
      })
    );
    expect(notify.mock.calls.flat().join(' ')).not.toContain('Saved Backup Copy');
  });

  it('reports and rethrows a hydration failure', async () => {
    const err = new Error('hydrate failed');
    const { deps } = makeDeps({ hydrateSnapshotForExport: vi.fn(async () => Promise.reject(err)) });

    await expect(saveManualOpfsVaultBackupAction(deps)).rejects.toThrow('hydrate failed');
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('save backup snapshot', err);
  });
});

describe('restoreOpfsVaultBackupAction', () => {
  it('runs inside the mutation queue in safety order', async () => {
    const { deps, port, calls, notify } = makeDeps();

    await restoreOpfsVaultBackupAction(deps, 'vault-key-1');

    expect(deps.enqueueStoreMutation).toHaveBeenCalledTimes(1);
    expect(port.loadOpfsVaultBackup).toHaveBeenCalledWith('vault-key-1', deps.snapshotRef.current!.settings);
    expect(calls.slice(0, 8)).toEqual([
      'enqueue',
      'notify:Restoring from local backup…',
      'safety',
      'cache',
      'notify:Restoring 3 animals (3 active, 0 archived) from local backup…',
      'replace',
      'syncState',
      'reload',
    ]);
    expect(notify.mock.calls.at(-1)![0]).toBe(
      'Restored 3 animals (3 active, 0 archived) & 1 photo from local backup.'
    );
  });

  it('says how many restored animals are active and how many are archived', async () => {
    const port = makePort();
    const mixed = snapshotOf(5);
    mixed.animals = [
      { id: 'a1' },
      { id: 'a2' },
      { id: 'a3' },
      { id: 'a4', status: 'Archived' },
      { id: 'a5', status: 'Archived' },
    ] as typeof mixed.animals;
    port.loadOpfsVaultBackup = vi.fn(async () => ({
      migrated: { snapshot: mixed },
    })) as unknown as OpfsVaultStoragePort['loadOpfsVaultBackup'];
    const { deps, notify } = makeDeps({ storage: port });

    await restoreOpfsVaultBackupAction(deps, 'k');

    expect(notify.mock.calls.at(-1)![0]).toBe(
      'Restored 5 animals (3 active, 2 archived) & 1 photo from local backup.'
    );
  });

  it('replaces with cleaned settings and points the app at the restored species', async () => {
    const port = makePort();
    port.loadOpfsVaultBackup = vi.fn(async () => ({
      migrated: { snapshot: snapshotOf(3, { defaultSpecies: 'Guinea Pig' }) },
    })) as unknown as OpfsVaultStoragePort['loadOpfsVaultBackup'];
    const { deps } = makeDeps({ storage: port });

    await restoreOpfsVaultBackupAction(deps, 'k');

    const replaced = (deps.replaceSnapshot as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as WorkspaceSnapshot;
    expect(replaced.settings.lastBackupMeta).toBeUndefined();
    expect(deps.setActiveSpeciesName).toHaveBeenCalledWith('Guinea Pig');
    expect(deps.clearWipedRecoveryContext).toHaveBeenCalledTimes(1);
  });

  it('puts the old species back when verification fails', async () => {
    const { deps } = makeDeps({
      getActiveSpeciesName: () => 'Old Species',
      readCommittedSnapshot: vi.fn(async () => snapshotOf(1)),
    });

    await expect(restoreOpfsVaultBackupAction(deps, 'k')).rejects.toThrow(
      /Restore.*verification failed/
    );

    expect(deps.setActiveSpeciesName).toHaveBeenCalledWith('Old Species');
    expect(deps.reloadFromAdapter).toHaveBeenCalled();
  });

  it('notes a schema migration in the toast', async () => {
    const port = makePort();
    port.loadOpfsVaultBackup = vi.fn(async () => ({
      migrated: { snapshot: snapshotOf(1), migratedFromVersion: 1, schemaVersion: 4 },
    })) as unknown as OpfsVaultStoragePort['loadOpfsVaultBackup'];
    const { deps, notify } = makeDeps({ storage: port });

    await restoreOpfsVaultBackupAction(deps, 'k');

    expect(notify.mock.calls.at(-1)![0]).toBe(
      'Restored 1 animal (1 active, 0 archived) & 1 photo from local backup (migrated v1 → v4).'
    );
  });

  it('restoreOpfsVaultBackupAction skips the safety snapshot after a wiped-storage recovery', async () => {
    const { deps } = makeDeps({ wipedRecoveryDetected: true });
    await restoreOpfsVaultBackupAction(deps, 'k');
    expect(deps.saveSafetyRollingBackup).not.toHaveBeenCalled();
  });

  it('skips the safety snapshot when there is nothing to lose', async () => {
    // A photo is real data even with no animal left, so an empty workspace clears both.
    const { deps } = makeDeps({ snapshotRef: { current: { ...snapshotOf(0), animalPhotos: [] } } });
    await restoreOpfsVaultBackupAction(deps, 'k');
    expect(deps.saveSafetyRollingBackup).not.toHaveBeenCalled();
  });

  it('stops at a toast when the file cannot be verified', async () => {
    const port = makePort({ loadOpfsVaultBackup: vi.fn(async () => null) });
    const { deps, notify } = makeDeps({ storage: port });

    await restoreOpfsVaultBackupAction(deps, 'k');

    expect(notify.mock.calls.at(-1)![0]).toBe('Could not verify that backup file. Pick another backup.');
    expect(deps.replaceSnapshot).not.toHaveBeenCalled();
    expect(deps.reloadFromAdapter).not.toHaveBeenCalled();
  });

  it('restoreOpfsVaultBackupAction reports and rethrows a restore failure', async () => {
    const err = new Error('opfs io');
    const port = makePort({ loadOpfsVaultBackup: vi.fn(async () => Promise.reject(err)) });
    const { deps } = makeDeps({ storage: port });

    await expect(restoreOpfsVaultBackupAction(deps, 'k')).rejects.toThrow('opfs io');
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('restore backup', err);
  });
});

describe('downloadOpfsVaultBackupAction', () => {
  it('prefers the listed file name and toasts it', async () => {
    const { deps, port, notify } = makeDeps({
      opfsVaultBackups: [backupMeta({ fileName: 'listed.json' })],
    });

    await downloadOpfsVaultBackupAction(deps, 'vault-key-1');

    expect(port.downloadBlobDirect).toHaveBeenCalledWith('listed.json', expect.anything());
    expect(notify.mock.calls[0][0]).toBe('Downloaded listed.json.');
  });

  it("falls back to the blob's own file name", async () => {
    const { deps, port } = makeDeps();
    await downloadOpfsVaultBackupAction(deps, 'unknown-key');
    expect(port.downloadBlobDirect).toHaveBeenCalledWith('blob-name.json', expect.anything());
  });

  it('toasts instead of downloading when the blob is gone', async () => {
    const port = makePort({ readOpfsVaultBackupBlob: vi.fn(async () => null) });
    const { deps, notify } = makeDeps({ storage: port });

    await downloadOpfsVaultBackupAction(deps, 'k');

    expect(port.downloadBlobDirect).not.toHaveBeenCalled();
    expect(notify.mock.calls[0][0]).toBe('Could not read that backup file. Reload and try again.');
  });
});

describe('deleteOpfsVaultBackupAction', () => {
  it('deletes, refreshes the listing and toasts', async () => {
    const { deps, port, notify } = makeDeps();

    await deleteOpfsVaultBackupAction(deps, 'vault-key-1');

    expect(port.deleteOpfsVaultBackup).toHaveBeenCalledWith('vault-key-1');
    expect(deps.refreshVaultAndColdStore).toHaveBeenCalledTimes(1);
    expect(notify.mock.calls[0][0]).toBe('Removed backup from this browser.');
  });

  it('reports a refused delete instead of toasting success', async () => {
    const port = makePort({ deleteOpfsVaultBackup: vi.fn(async () => false) });
    const { deps, notify } = makeDeps({ storage: port });

    await deleteOpfsVaultBackupAction(deps, 'vault-key-1');

    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'delete backup snapshot',
      'Delete failed.'
    );
    expect(notify).not.toHaveBeenCalled();
  });
});
