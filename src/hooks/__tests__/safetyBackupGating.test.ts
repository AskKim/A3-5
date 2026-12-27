/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Before a restore replaces everything, the app promises a safety Backup
 * Copy of what is here now. This suite breaks the browser storage that copy is written to and
 * proves the restore stops instead of carrying on without one.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Real-function regression for Audit #1 finding #1: `saveSafetyRollingBackupAction` over the
 * real `saveRollingSnapshotBackup` (fake-indexeddb, then a throwing IndexedDB factory), no OPFS
 * and no native bridge, wired into the real `runDestructiveRestore`. No rejection is mocked:
 * the failure comes from the storage layer the keeper's browser would actually fail in.
 */
import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import { SafetyBackupFailedError } from '../../storage/storageProtection';
import {
  saveSafetyRollingBackupAction,
  type BackupExportsDeps,
} from '../workspaceStore/useBackupExports';
import { runDestructiveRestore } from '../workspaceStore/restoreOrchestrator';

function createDeps(snapshot: WorkspaceSnapshot): BackupExportsDeps {
  return {
    snapshot,
    localLastBackupMeta: null,
    localSnoozedUntilMs: 0,
    clockSkewMs: 0,
    writeQueueRef: { current: Promise.resolve() },
    snapshotRef: { current: snapshot },
    adapterRef: { current: null },
    photoCacheRef: { current: new BoundedPhotoDataCache(4, 1024 * 1024) },
    refreshVaultAndColdStore: vi.fn(),
  };
}

const realSnapshot = (): WorkspaceSnapshot => ({
  ...makeEmptySnapshot(),
  animals: [makeAnimal('a1')],
});

/** Model a full/broken browser store: every IndexedDB open throws, as quota/private mode can. */
function breakIndexedDb(): () => void {
  const original = globalThis.indexedDB;
  Object.defineProperty(globalThis, 'indexedDB', {
    configurable: true,
    value: {
      open: () => {
        throw new Error('storage is full');
      },
    },
  });
  return () =>
    Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: original });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('safety Backup Copy gating (Audit #1 finding #1)', () => {
  it('counts the copies that actually landed when storage works', async () => {
    const snapshot = realSnapshot();
    const landed = await saveSafetyRollingBackupAction(createDeps(snapshot), snapshot);
    expect(landed).toBeGreaterThanOrEqual(1);
  });

  it('throws a typed failure when zero safety copies land', async () => {
    const restore = breakIndexedDb();
    try {
      const snapshot = realSnapshot();
      await expect(
        saveSafetyRollingBackupAction(createDeps(snapshot), snapshot)
      ).rejects.toBeInstanceOf(SafetyBackupFailedError);
    } finally {
      restore();
    }
  });

  it('does not block when there is nothing worth protecting', async () => {
    const restore = breakIndexedDb();
    try {
      const empty = makeEmptySnapshot();
      await expect(saveSafetyRollingBackupAction(createDeps(empty), empty)).resolves.toBe(0);
    } finally {
      restore();
    }
  });

  it('blocks a destructive restore when no safety copy could be saved', async () => {
    const restore = breakIndexedDb();
    try {
      const current = realSnapshot();
      const incoming = { ...makeEmptySnapshot(), animals: [makeAnimal('b1')] };
      const replaceSnapshot = vi.fn(async () => undefined);
      const reportPersistenceFailure = vi.fn();
      await expect(
        runDestructiveRestore(
          {
            snapshotRef: { current },
            wipedRecoveryDetected: false,
            saveSafetyRollingBackup: (snapshot, note) =>
              saveSafetyRollingBackupAction(createDeps(current), snapshot, note),
            clearPhotoCache: vi.fn(),
            replaceSnapshot,
            clearLocalSyncAndBackupReminderState: vi.fn(async () => undefined),
            clearWipedRecoveryContext: vi.fn(),
            getActiveSpeciesName: () => 'Rabbit',
            setActiveSpeciesName: vi.fn(),
            reloadFromAdapter: vi.fn(async () => undefined),
            notify: vi.fn(),
            reportPersistenceFailure,
          },
          {
            action: 'restore backup',
            missingMessage: 'Could not verify that backup file. Pick another backup.',
            safetyNote: 'Backup Copy before restore',
            successMessage: () => 'Restored.',
          },
          async () => ({ snapshot: incoming })
        )
      ).rejects.toBeInstanceOf(SafetyBackupFailedError);
      expect(replaceSnapshot).not.toHaveBeenCalled();
      expect(reportPersistenceFailure).toHaveBeenCalledWith(
        'restore backup',
        expect.any(SafetyBackupFailedError)
      );
    } finally {
      restore();
    }
  });
});
