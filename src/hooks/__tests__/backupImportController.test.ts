import { describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  installImportedSnapshot,
  type BackupImportPorts,
} from '../workspaceStore/backupImportController';

const snapshotWith = (animals = makeEmptySnapshot().animals): WorkspaceSnapshot => ({
  ...makeEmptySnapshot(),
  animals,
});

function makePorts(
  over: Partial<BackupImportPorts> = {},
  current: WorkspaceSnapshot | null = snapshotWith([makeAnimal('a1')])
) {
  const calls: string[] = [];
  const replaced: WorkspaceSnapshot[] = [];
  const ports: BackupImportPorts = {
    snapshotRef: { current },
    saveSafetyRollingBackup: async (_snapshot, note) => {
      calls.push(`safety:${note ?? ''}`);
    },
    clearPhotoCache: () => calls.push('cache'),
    replaceSnapshot: async (snapshot) => {
      replaced.push(snapshot);
      calls.push(`replace:${snapshot.animals.length}`);
    },
    clearLocalSyncAndBackupReminderState: async () => {
      calls.push('syncState');
    },
    clearWipedRecoveryContext: () => calls.push('clearWiped'),
    reloadFromAdapter: async () => {
      calls.push('reload');
    },
    setImportConflictAlert: (alert) =>
      calls.push(alert ? `alert:${alert.conflictedCount}` : 'alert:clear'),
    logDiagnosticEvent: () => calls.push('diagnostic'),
    ...over,
  };
  return { ports, calls, replaced };
}

describe('installImportedSnapshot', () => {
  it('takes the safety snapshot before replacing and resets sync state', async () => {
    const { ports, calls } = makePorts();

    const result = await installImportedSnapshot(ports, {
      mode: 'replace',
      incoming: snapshotWith([makeAnimal('b1'), makeAnimal('b2')]),
      safetyNote: 'Pre-test safety snapshot',
    });

    expect(calls).toEqual([
      'alert:clear',
      'safety:Pre-test safety snapshot',
      'cache',
      'replace:2',
      'reload',
      'syncState',
      'clearWiped',
    ]);
    expect(result?.snapshot.animals).toHaveLength(2);
    expect(result?.alertMessage).toBeNull();
  });

  it('takes a safety snapshot for real records even when no animal exists yet', async () => {
    const current = makeEmptySnapshot({
      speciesProfiles: [
        { ...makeEmptySnapshot().speciesProfiles[0], memoText: 'Spring weigh-in notes' },
      ],
    });
    const { ports, calls } = makePorts({}, current);

    await installImportedSnapshot(ports, {
      mode: 'replace',
      incoming: snapshotWith([makeAnimal('b1')]),
      safetyNote: 'Pre-test safety snapshot',
    });

    expect(calls[1]).toBe('safety:Pre-test safety snapshot');
  });

  it('strips backup bookkeeping from the installed settings and records the restore', async () => {
    const incoming = snapshotWith([makeAnimal('b1')]);
    incoming.settings.lastBackupMeta = { exportedAt: 'x' } as never;
    incoming.settings.lastRestoreMeta = {
      restoredAtIso: '2020-01-01T00:00:00.000Z',
      format: 'zip',
    };
    incoming.settings.backupReminderSnoozedUntilMs = 123;
    const { ports, replaced } = makePorts();

    await installImportedSnapshot(ports, {
      mode: 'replace',
      incoming,
      safetyNote: 'note',
      restore: { fileName: 'herd.zip', format: 'zip' },
    });

    expect(replaced[0].settings.lastBackupMeta).toBeUndefined();
    expect(replaced[0].settings.backupReminderSnoozedUntilMs).toBeUndefined();
    expect(replaced[0].settings.lastRestoreMeta).toMatchObject({
      fileName: 'herd.zip',
      format: 'zip',
    });
    expect(replaced[0].settings.lastRestoreMeta?.restoredAtIso).not.toBe(
      '2020-01-01T00:00:00.000Z'
    );
    expect(replaced[0].settings.workspaceName).toBe(incoming.settings.workspaceName);
  });

  it('keeps a cold-store animal offloaded fields and its ARBA number on restore', async () => {
    const coldAnimal = makeAnimal('flint-id', {
      name: 'Flint',
      tattoo: 'NZR-501',
      status: 'Sold',
      registrationNumber: 'ARBA-501',
      offloadedColdKey: 'cold-key-1',
      offloadedAtIso: '2026-12-15T02:18:45.000Z',
    });
    const incoming = snapshotWith([coldAnimal]);
    const { ports, replaced } = makePorts({}, snapshotWith([]));

    const result = await installImportedSnapshot(ports, {
      mode: 'replace',
      incoming,
      safetyNote: 'note',
    });

    const restored = result?.snapshot.animals.find((a) => a.id === 'flint-id');
    expect(restored).toBeTruthy();
    expect(restored!.registrationNumber).toBe('ARBA-501');
    expect(restored!.offloadedColdKey).toBe('cold-key-1');
    expect(restored!.offloadedAtIso).toBe('2026-12-15T02:18:45.000Z');
    expect(replaced[0].animals.find((a) => a.id === 'flint-id')!.offloadedColdKey).toBe('cold-key-1');
  });

  it('does not record a restore when it merges into the workspace', async () => {
    const { ports, replaced } = makePorts();
    await installImportedSnapshot(ports, {
      mode: 'merge',
      incoming: snapshotWith([makeAnimal('a2')]),
      safetyNote: 'note',
    });
    expect(replaced[0].settings.lastRestoreMeta).toBeUndefined();
  });

  it('skips the safety snapshot when the live workspace is empty', async () => {
    const { ports, calls } = makePorts({}, snapshotWith([]));

    await installImportedSnapshot(ports, {
      mode: 'replace',
      incoming: snapshotWith([makeAnimal('b1')]),
      safetyNote: 'note',
    });

    expect(calls.some((call) => call.startsWith('safety'))).toBe(false);
    expect(calls).toContain('replace:1');
  });

  it('merges into the live workspace after a safety snapshot, without resetting sync state', async () => {
    const { ports, calls } = makePorts();

    const result = await installImportedSnapshot(ports, {
      mode: 'merge',
      incoming: snapshotWith([makeAnimal('a1'), makeAnimal('a2')]),
      safetyNote: 'note',
    });

    expect(calls).toEqual(['alert:clear', 'safety:note', 'replace:2', 'reload']);
    // `a1` arrived with the same stamp the barn holds, so the merge kept the local copy and said so.
    expect(result?.merged).toEqual({
      animalsAdded: 1,
      animalsUpdated: 0,
      animalsKeptNewer: 1,
      breedsFolded: 0,
      photosMerged: 0,
    });
  });

  it('does not merge when the safety snapshot fails', async () => {
    const { ports, calls } = makePorts({
      saveSafetyRollingBackup: async () => { throw new Error('no space for safety copy'); },
    });
    await expect(installImportedSnapshot(ports, {
      mode: 'merge', incoming: snapshotWith([makeAnimal('a2')]), safetyNote: 'note',
    })).rejects.toThrow(/no space/);
    expect(calls.some((c) => c.startsWith('replace'))).toBe(false);
  });

  it('clears the previous file\'s alert before it installs the next one', async () => {
    const { ports, calls } = makePorts();

    await installImportedSnapshot(ports, {
      mode: 'merge',
      incoming: snapshotWith([makeAnimal('a1')]),
      safetyNote: 'note',
    });

    expect(calls[0]).toBe('alert:clear');
  });

  it('surfaces duplicate-tattoo conflicts for the imported rows', async () => {
    const { ports, calls } = makePorts();
    const duplicates = [
      makeAnimal('c1', { tattoo: 'DUP-1', sex: 'Male' }),
      makeAnimal('c2', { tattoo: 'DUP-1', sex: 'Male' }),
    ];

    const result = await installImportedSnapshot(ports, {
      mode: 'replace',
      incoming: snapshotWith(duplicates),
      safetyNote: 'note',
    });

    expect(calls).toContain('alert:2');
    expect(calls).toContain('diagnostic');
    expect(result?.alertMessage).toContain('needing review');
    expect(result?.snapshot.animals.every((animal) => animal.needsAttention)).toBe(true);
  });

  it('rolls back the previous workspace when clearing sync state throws after a replace import', async () => {
    const current = snapshotWith([makeAnimal('a1')]);
    const { ports, replaced } = makePorts(
      {
        clearLocalSyncAndBackupReminderState: async () => {
          throw new Error('sync reset failed');
        },
      },
      current
    );

    await expect(
      installImportedSnapshot(ports, {
        mode: 'replace',
        incoming: snapshotWith([makeAnimal('b1'), makeAnimal('b2')]),
        safetyNote: 'note',
      })
    ).rejects.toThrow(/sync reset failed;put back/);

    expect(replaced.map((snapshot) => snapshot.animals.length)).toEqual([2, 1]);
    expect(replaced[1]).toBe(current);
  });

  it('rolls back when reload throws after a replace import', async () => {
    const current = snapshotWith([makeAnimal('a1')]);
    const reload = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error('reload failed'))
      .mockResolvedValueOnce(undefined);
    const { ports, replaced } = makePorts({ reloadFromAdapter: reload }, current);

    await expect(
      installImportedSnapshot(ports, {
        mode: 'replace',
        incoming: snapshotWith([makeAnimal('b1'), makeAnimal('b2')]),
        safetyNote: 'note',
      })
    ).rejects.toThrow(/reload failed;put back/);

    expect(replaced.map((snapshot) => snapshot.animals.length)).toEqual([2, 1]);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('returns null and touches nothing when the store has no snapshot loaded', async () => {
    const { ports, calls } = makePorts({}, null);

    const result = await installImportedSnapshot(ports, {
      mode: 'replace',
      incoming: snapshotWith([makeAnimal('b1')]),
      safetyNote: 'note',
    });

    expect(result).toBeNull();
    expect(calls).toEqual([]);
  });
});
