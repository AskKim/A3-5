import { describe, expect, it, vi } from 'vitest';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import {
  resetSpeciesSelectorCache,
  selectSpeciesAnimals,
} from '../workspaceStore/speciesSelectors';
import {
  runDestructiveRestore,
  type DestructiveRestoreDeps,
} from '../workspaceStore/restoreOrchestrator';

const snapshotOf = (animalCount: number, photoCount = 1, settings: Record<string, unknown> = {}) =>
  ({
    animals: Array.from({ length: animalCount }, (_, i) => ({ id: `a${i}` })),
    animalPhotos: Array.from({ length: photoCount }, (_, i) => ({ id: `p${i}` })),
    settings: { defaultSpecies: 'Rabbit', lastBackupMeta: { at: 'x' }, ...settings },
  } as unknown as WorkspaceSnapshot);

function makeDeps(over: Partial<DestructiveRestoreDeps> = {}) {
  const calls: string[] = [];
  let committed: WorkspaceSnapshot | null = snapshotOf(3);
  const deps: DestructiveRestoreDeps = {
    snapshotRef: { current: snapshotOf(2) },
    wipedRecoveryDetected: false,
    saveSafetyRollingBackup: vi.fn(async () => {
      calls.push('safety');
    }),
    clearPhotoCache: vi.fn(() => calls.push('cache')),
    replaceSnapshot: vi.fn(async (snap: WorkspaceSnapshot) => {
      calls.push(`replace:${snap.animals.length}`);
      committed = snap;
    }),
    clearLocalSyncAndBackupReminderState: vi.fn(async () => {
      calls.push('syncState');
    }),
    clearWipedRecoveryContext: vi.fn(() => calls.push('clearWiped')),
    getActiveSpeciesName: () => 'Rabbit',
    setActiveSpeciesName: vi.fn(),
    reloadFromAdapter: vi.fn(async () => {
      calls.push('reload');
    }),
    readCommittedSnapshot: vi.fn(async () => committed),
    notify: vi.fn((m: string) => calls.push(`notify:${m}`)),
    reportPersistenceFailure: vi.fn((a: string) => calls.push(`fail:${a}`)),
    ...over,
  };
  return { deps, calls };
}

const plan = {
  action: 'restore test backup',
  missingMessage: 'nothing to restore',
  safetyNote: 'Pre-test safety snapshot',
  successMessage: (p: { snapshot: WorkspaceSnapshot }) =>
    `Restored ${p.snapshot.animals.length} animals.`,
};

describe('runDestructiveRestore', () => {
  it('runs the whole safety order and toasts the source message', async () => {
    const { deps, calls } = makeDeps();

    const result = await runDestructiveRestore(deps, plan, async () => ({
      snapshot: snapshotOf(3),
    }));

    expect(result?.snapshot.animals).toHaveLength(3);
    expect(calls).toEqual([
      'safety',
      'cache',
      'replace:3',
      'syncState',
      'clearWiped',
      'reload',
      'notify:Restored 3 animals.',
    ]);
    expect(deps.saveSafetyRollingBackup).toHaveBeenCalledWith(
      expect.anything(),
      'Pre-test safety snapshot'
    );
  });

  it('strips backup bookkeeping from the restored settings and records the restore', async () => {
    const { deps } = makeDeps();

    await runDestructiveRestore(deps, plan, async () => ({ snapshot: snapshotOf(3) }));

    const replaced = (deps.replaceSnapshot as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as WorkspaceSnapshot;
    expect(replaced.settings.lastBackupMeta).toBeUndefined();
    expect(replaced.settings.lastRestoreMeta?.restoredAtIso).toEqual(expect.any(String));
    expect(replaced.settings.lastRestoreMeta?.format).toBeUndefined();
    expect(replaced.settings.defaultSpecies).toBe('Rabbit');
  });

  it('records the file name and format of a restored backup file', async () => {
    const { deps } = makeDeps();

    await runDestructiveRestore(
      deps,
      { ...plan, restore: { fileName: 'pedigree-archive.zip', format: 'zip' } },
      async () => ({ snapshot: snapshotOf(3) })
    );

    const replaced = (deps.replaceSnapshot as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as WorkspaceSnapshot;
    expect(replaced.settings.lastRestoreMeta).toMatchObject({
      fileName: 'pedigree-archive.zip',
      format: 'zip',
    });
  });

  it('returns null and touches nothing when the source has no snapshot', async () => {
    const { deps, calls } = makeDeps();

    const result = await runDestructiveRestore(deps, plan, async () => null);

    expect(result).toBeNull();
    expect(calls).toEqual(['notify:nothing to restore']);
  });

  it('runDestructiveRestore skips the safety snapshot after a wiped-storage recovery', async () => {
    const { deps } = makeDeps({ wipedRecoveryDetected: true });
    await runDestructiveRestore(deps, plan, async () => ({ snapshot: snapshotOf(3) }));
    expect(deps.saveSafetyRollingBackup).not.toHaveBeenCalled();
  });

  it('skips the safety snapshot when the current workspace is empty', async () => {
    // No animals and no photos: a photo is real data even with no animal left.
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf(0, 0) } });
    await runDestructiveRestore(deps, plan, async () => ({ snapshot: snapshotOf(3) }));
    expect(deps.saveSafetyRollingBackup).not.toHaveBeenCalled();
  });

  it('does not verify when the plan does not ask for it', async () => {
    const { deps } = makeDeps();
    await runDestructiveRestore(deps, { ...plan, verifyRowCounts: false }, async () => ({
      snapshot: snapshotOf(3),
    }));
    expect(deps.readCommittedSnapshot).not.toHaveBeenCalled();
  });

  it('says when the restored data cleared the previous selection', async () => {
    const fresh = {
      ...snapshotOf(3),
      tasks: [],
      speciesProfiles: [{ name: 'Rabbit' }],
    } as unknown as WorkspaceSnapshot;
    const { deps } = makeDeps({
      getSelection: () => ({
        selectedAnimalId: 'gone-animal',
        pedigreeAnimalId: null,
        highlightedTaskId: null,
        activeSpeciesName: 'Rabbit',
      }),
    });

    await runDestructiveRestore(deps, plan, async () => ({ snapshot: fresh }));

    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('the selection was cleared.')
    );
  });

  it('records a match and continues when the committed rows equal the file', async () => {
    const { deps } = makeDeps();
    await runDestructiveRestore(deps, { ...plan, verifyRowCounts: true }, async () => ({
      snapshot: snapshotOf(3),
    }));
    expect(deps.readCommittedSnapshot).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith('Restored 3 animals.');
  });

  it('rolls the previous workspace back and fails loudly on a count mismatch', async () => {
    const previous = snapshotOf(2);
    const { deps, calls } = makeDeps({
      snapshotRef: { current: previous },
      readCommittedSnapshot: vi.fn(async () => snapshotOf(1)),
    });

    await expect(
      runDestructiveRestore(deps, { ...plan, verifyRowCounts: true }, async () => ({
        snapshot: snapshotOf(3),
      }))
      // The banner quotes the thrown message, so it must say the keeper's data is still here.
    ).rejects.toThrow(/Restore verification failed.*your previous workspace was put back/);

    const replacedValues = (deps.replaceSnapshot as unknown as ReturnType<typeof vi.fn>).mock.calls.map(
      (c) => (c[0] as WorkspaceSnapshot).animals.length
    );
    expect(replacedValues).toEqual([3, 2]);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('Your previous workspace was put back.'));
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('restore test backup', expect.any(Error));
    expect(calls).toContain('reload');
  });

  it('flushes the species selector cache so a restore cannot serve the replaced rows', async () => {
    resetSpeciesSelectorCache();
    const row = (name: string) => ({ id: 'a1', name, species: 'Rabbit', _rev: 1 }) as Animal;

    const before = selectSpeciesAnimals([row('Ada')], 'Rabbit');
    expect(before[0].name).toBe('Ada');

    const { deps } = makeDeps();
    await runDestructiveRestore(deps, plan, async () => ({ snapshot: snapshotOf(3) }));

    // Same id and revision as the dataset the restore replaced: only the flush can tell them apart.
    const after = selectSpeciesAnimals([row('Zed')], 'Rabbit');
    expect(after[0].name).toBe('Zed');
    expect(after).not.toBe(before);
  });

  it('passes when the committed records match the file checksum', async () => {
    const { deps } = makeDeps();
    await runDestructiveRestore(
      deps,
      { ...plan, verifyRowCounts: true, verifyChecksum: true },
      async () => ({ snapshot: snapshotOf(3) })
    );
    expect(deps.readCommittedSnapshot).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith('Restored 3 animals.');
  });

  it('paints the busy note before the synchronous replace', async () => {
    const order: string[] = [];
    const { deps } = makeDeps({
      notify: vi.fn((m: string) => order.push(`notify:${m}`)),
      replaceSnapshot: vi.fn(async () => {
        order.push('replace');
      }),
    });

    await runDestructiveRestore(
      deps,
      {
        ...plan,
        busyMessage: (p: { snapshot: WorkspaceSnapshot }) =>
          `Restoring ${p.snapshot.animals.length} animals…`,
      },
      async () => ({ snapshot: snapshotOf(3) })
    );

    expect(order).toEqual(['notify:Restoring 3 animals…', 'replace', 'notify:Restored 3 animals.']);
  });

  it('rolls back when the row counts match but the records do not', async () => {
    const previous = snapshotOf(2);
    const tampered = {
      ...snapshotOf(3),
      animals: Array.from({ length: 3 }, (_, i) => ({ id: `a${i}`, name: 'tampered' })),
    } as unknown as WorkspaceSnapshot;
    const { deps } = makeDeps({
      snapshotRef: { current: previous },
      readCommittedSnapshot: vi.fn(async () => tampered),
    });

    await expect(
      runDestructiveRestore(
        deps,
        { ...plan, verifyRowCounts: true, verifyChecksum: true },
        async () => ({ snapshot: snapshotOf(3) })
      )
    ).rejects.toThrow(
      /Restore checksum verification failed.*your previous workspace was put back/
    );

    const replacedValues = (deps.replaceSnapshot as unknown as ReturnType<typeof vi.fn>).mock.calls.map(
      (c) => (c[0] as WorkspaceSnapshot).animals.length
    );
    expect(replacedValues).toEqual([3, 2]);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('Your previous workspace was put back.'));
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('checksum'));
  });

  it('skips the checksum read when the plan does not ask for it', async () => {
    const { deps } = makeDeps();
    await runDestructiveRestore(deps, plan, async () => ({ snapshot: snapshotOf(3) }));
    expect(deps.readCommittedSnapshot).not.toHaveBeenCalled();
  });

  it('rolls back to an empty previous workspace when verification fails and no safety snapshot was taken', async () => {
    const previous = snapshotOf(0, 0);
    const { deps } = makeDeps({
      snapshotRef: { current: previous },
      readCommittedSnapshot: vi.fn(async () => snapshotOf(1)),
    });

    await expect(
      runDestructiveRestore(deps, { ...plan, verifyRowCounts: true }, async () => ({
        snapshot: snapshotOf(3),
      }))
    ).rejects.toThrow(/Restore verification failed.*your previous workspace was put back/);

    const replacedValues = (deps.replaceSnapshot as unknown as ReturnType<typeof vi.fn>).mock.calls.map(
      (c) => (c[0] as WorkspaceSnapshot).animals.length
    );
    expect(replacedValues).toEqual([3, 0]);
    expect(deps.saveSafetyRollingBackup).not.toHaveBeenCalled();
  });

  it('rolls back the previous workspace when a step after the replace throws', async () => {
    const previous = snapshotOf(2);
    const { deps } = makeDeps({
      snapshotRef: { current: previous },
      clearLocalSyncAndBackupReminderState: vi.fn(async () => {
        throw new Error('sync reset failed');
      }),
    });

    await expect(
      runDestructiveRestore(deps, plan, async () => ({ snapshot: snapshotOf(3) }))
    ).rejects.toThrow(/sync reset failed;put back/);

    const replacedValues = (deps.replaceSnapshot as unknown as ReturnType<typeof vi.fn>).mock.calls.map(
      (c) => (c[0] as WorkspaceSnapshot).animals.length
    );
    expect(replacedValues).toEqual([3, 2]);
    expect(deps.reloadFromAdapter).toHaveBeenCalled();
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('restore test backup', expect.any(Error));
  });

  it('reports a thrown write and rethrows it', async () => {
    const err = new Error('quota exceeded');
    const { deps } = makeDeps({
      replaceSnapshot: vi.fn(async () => Promise.reject(err)),
    });

    await expect(runDestructiveRestore(deps, plan, async () => ({ snapshot: snapshotOf(3) }))).rejects.toThrow(
      'quota exceeded'
    );
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('restore test backup', err);
    expect(deps.notify).not.toHaveBeenCalled();
  });
});
