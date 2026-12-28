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
  const alerts: Array<unknown> = [];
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
    setImportConflictAlert: (alert) => {
      alerts.push(alert);
      calls.push(alert ? `alert:${alert.conflictedCount}` : 'alert:clear');
    },
    logDiagnosticEvent: () => calls.push('diagnostic'),
    ...over,
  };
  return { ports, calls, replaced, alerts };
}

describe('installImportedSnapshot extra paths', () => {
  it('adds a species hub for an imported animal whose species is not listed yet', async () => {
    const incoming = snapshotWith([makeAnimal('g1', { species: 'Goat' })]);
    const { ports, replaced } = makePorts({}, snapshotWith([]));

    const result = await installImportedSnapshot(ports, {
      mode: 'replace',
      incoming,
      safetyNote: 'note',
    });

    expect(result?.snapshot.speciesProfiles.some((sp) => sp.name === 'Goat')).toBe(true);
    expect(replaced[0].speciesProfiles.some((sp) => sp.name === 'Goat')).toBe(true);
    // The existing profiles stay in their order before the new hub.
    expect(replaced[0].speciesProfiles.map((sp) => sp.name)).toContain('Rabbit');
  });

  it('reports skipped unidentifiable records and file warnings in the replace notes and alert', async () => {
    const skipped = makeAnimal('s1', { name: '   ', tattoo: '' });
    const incoming = snapshotWith([makeAnimal('b1'), skipped]);
    const { ports, alerts } = makePorts({}, snapshotWith([]));

    const result = await installImportedSnapshot(ports, {
      mode: 'replace',
      incoming,
      safetyNote: 'note',
      warnings: ['Two rows had odd dates.'],
    });

    expect(result?.snapshot.animals.map((a) => a.id)).toEqual(['b1']);
    expect(result?.alertMessage).toContain('1 imported record skipped');
    expect(result?.alertMessage).toContain('Two rows had odd dates.');
    expect(alerts.some((alert) => alert !== null)).toBe(true);
  });

  it('keeps the replace alert card only when there is something to report', async () => {
    const { ports, calls } = makePorts({}, snapshotWith([]));
    await installImportedSnapshot(ports, {
      mode: 'replace',
      incoming: snapshotWith([makeAnimal('b1')]),
      safetyNote: 'note',
    });
    expect(calls).toContain('alert:clear');
    expect(calls.filter((call) => call.startsWith('alert:'))).toEqual(['alert:clear']);
  });

  it('skips unidentifiable animals on merge and mentions them in the merge result', async () => {
    const skipped = makeAnimal('s1', { name: '', tattoo: '' });
    const incoming = snapshotWith([makeAnimal('a2'), skipped]);
    const { ports } = makePorts();

    const result = await installImportedSnapshot(ports, {
      mode: 'merge',
      incoming,
      safetyNote: 'note',
      warnings: ['One row lost its tattoo digit.'],
    });

    expect(result?.snapshot.animals.map((a) => a.id)).toEqual(['a1', 'a2']);
    expect(result?.alertMessage).toContain('1 imported record skipped');
    expect(result?.alertMessage).toContain('One row lost its tattoo digit.');
    expect(result?.summaryLines?.length).toBeGreaterThan(0);
  });

  it('rolls back a merge when reload throws and reports the put-back sentence', async () => {
    const current = snapshotWith([makeAnimal('a1')]);
    const reload = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error('reload failed'))
      .mockResolvedValueOnce(undefined);
    const { ports, replaced } = makePorts({ reloadFromAdapter: reload }, current);

    await expect(
      installImportedSnapshot(ports, {
        mode: 'merge',
        incoming: snapshotWith([makeAnimal('a1'), makeAnimal('a2')]),
        safetyNote: 'note',
      })
    ).rejects.toThrow(/reload failed;put back/);

    expect(replaced.map((snapshot) => snapshot.animals.length)).toEqual([2, 1]);
    expect(replaced[1]).toBe(current);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('throws the original reload error when the rollback reload also fails', async () => {
    const current = snapshotWith([makeAnimal('a1')]);
    const reload = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error('reload failed'))
      .mockRejectedValueOnce(new Error('rollback reload failed'));
    const { ports, replaced } = makePorts({ reloadFromAdapter: reload }, current);

    await expect(
      installImportedSnapshot(ports, {
        mode: 'merge',
        incoming: snapshotWith([makeAnimal('a1'), makeAnimal('a2')]),
        safetyNote: 'note',
      })
    ).rejects.toThrow(/reload failed/);

    expect(replaced[1]).toBe(current);
    expect(reload).toHaveBeenCalledTimes(2);
  });
});
