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

function makePorts(over: Partial<BackupImportPorts> = {}) {
  const replaced: WorkspaceSnapshot[] = [];
  let reloadCalls = 0;
  const ports: BackupImportPorts = {
    snapshotRef: { current: snapshotWith([makeAnimal('a1')]) },
    saveSafetyRollingBackup: async () => {},
    clearPhotoCache: () => {},
    replaceSnapshot: async (snapshot) => {
      replaced.push(snapshot);
    },
    clearLocalSyncAndBackupReminderState: async () => {},
    clearWipedRecoveryContext: () => {},
    reloadFromAdapter: async () => {
      reloadCalls++;
    },
    setImportConflictAlert: () => {},
    logDiagnosticEvent: () => {},
    ...over,
  };
  return { ports, replaced, get reloadCalls() { return reloadCalls; } };
}

describe('backup import rollback failure paths', () => {
  it('rethrows the original error when a replace import rollback also fails', async () => {
    const current = snapshotWith([makeAnimal('a1')]);
    let replaceCalls = 0;
    const { ports } = makePorts({
      snapshotRef: { current },
      replaceSnapshot: async () => {
        replaceCalls++;
        if (replaceCalls === 2) throw new Error('rollback write failed');
      },
      reloadFromAdapter: vi.fn(async () => {
        throw new Error('reload failed');
      }),
    });

    await expect(
      installImportedSnapshot(ports, {
        mode: 'replace',
        incoming: snapshotWith([makeAnimal('b1')]),
        safetyNote: 'note',
      })
    ).rejects.toThrow(/reload failed|put back/);
    expect(replaceCalls).toBe(2);
  });

  it('wraps the original error when the replace rollback reload fails', async () => {
    const current = snapshotWith([makeAnimal('a1')]);
    const reload = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error('first reload failed'))
      .mockRejectedValueOnce(new Error('second reload failed'));
    const { ports } = makePorts({
      snapshotRef: { current },
      reloadFromAdapter: reload,
    });

    await expect(
      installImportedSnapshot(ports, {
        mode: 'replace',
        incoming: snapshotWith([makeAnimal('b1')]),
        safetyNote: 'note',
      })
    ).rejects.toThrow(/first reload failed/);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('rethrows when a merge rollback write fails', async () => {
    const current = snapshotWith([makeAnimal('a1')]);
    let replaceCalls = 0;
    const { ports } = makePorts({
      snapshotRef: { current },
      replaceSnapshot: async () => {
        replaceCalls++;
        if (replaceCalls === 2) throw new Error('rollback failed');
      },
      reloadFromAdapter: async () => {
        throw new Error('reload failed');
      },
    });

    await expect(
      installImportedSnapshot(ports, {
        mode: 'merge',
        incoming: snapshotWith([makeAnimal('a2')]),
        safetyNote: 'note',
      })
    ).rejects.toThrow(/rollback failed|reload failed/);
    expect(replaceCalls).toBe(2);
  });

  it('throws a put-back error when a merge rollback succeeds', async () => {
    const current = snapshotWith([makeAnimal('a1')]);
    const reload = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error('merge reload failed'))
      .mockResolvedValueOnce(undefined);
    const { ports } = makePorts({
      snapshotRef: { current },
      reloadFromAdapter: reload,
    });

    await expect(
      installImportedSnapshot(ports, {
        mode: 'merge',
        incoming: snapshotWith([makeAnimal('a2')]),
        safetyNote: 'note',
      })
    ).rejects.toThrow(/merge reload failed;put back/);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('throws a put-back error when a merge rollback reload fails', async () => {
    const current = snapshotWith([makeAnimal('a1')]);
    const reload = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error('merge reload failed'))
      .mockRejectedValueOnce(new Error('rollback reload failed'));
    const { ports } = makePorts({
      snapshotRef: { current },
      reloadFromAdapter: reload,
    });

    await expect(
      installImportedSnapshot(ports, {
        mode: 'merge',
        incoming: snapshotWith([makeAnimal('a2')]),
        safetyNote: 'note',
      })
    ).rejects.toThrow(/merge reload failed/);
    expect(reload).toHaveBeenCalledTimes(2);
  });
});
