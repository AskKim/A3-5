// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Backup import ports and helpers shared by the JSON and archive import doors: restoring offloaded
 * cold bundles before install, the toast wording for replace/merge, diagnostics categories and the
 * live ports object the hooks hand to `installImportedSnapshot`.
 */
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { CollectionActionsDeps } from '../workspaceStore/collectionActionDeps';

vi.mock('../../storage/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsStorage')>();
  return {
    ...actual,
    isOpfsSupported: vi.fn(() => true),
    saveOpfsColdBundle: vi.fn(async () => true),
  };
});

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return {
    ...actual,
    isMemoryLikeError: vi.fn(() => false),
    logDiagnosticEvent: vi.fn(),
  };
});

vi.mock('../workspaceStore/slicePorts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../workspaceStore/slicePorts')>();
  return {
    ...actual,
    loadBackupVault: vi.fn(),
  };
});

import { isMemoryLikeError, logDiagnosticEvent } from '../../storage/crashLogger';
import { isOpfsSupported, saveOpfsColdBundle } from '../../storage/opfsStorage';
import { loadBackupVault } from '../workspaceStore/slicePorts';
import {
  logImport,
  notifyImportInstalled,
  restoreOffloadedColdBundlesAction,
  useCollectionBackupImportPorts,
} from '../workspaceStore/collectionBackupImportPorts';

const opfsSupported = vi.mocked(isOpfsSupported);
const saveCold = vi.mocked(saveOpfsColdBundle);
const memoryError = vi.mocked(isMemoryLikeError);
const logEvent = vi.mocked(logDiagnosticEvent);
const loadVault = vi.mocked(loadBackupVault);

function snapshotWithOffloaded(): WorkspaceSnapshot {
  return makeEmptySnapshot({
    animals: [makeAnimal('a1', { offloadedColdKey: 'cold-1' })],
  });
}

beforeEach(() => {
  opfsSupported.mockReturnValue(true);
  saveCold.mockResolvedValue({} as never);
  memoryError.mockReturnValue(false);
  loadVault.mockReset();
  logEvent.mockClear();
});

describe('restoreOffloadedColdBundlesAction', () => {
  it('returns the snapshot untouched when no animal is offloaded', async () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    const refresh = vi.fn();
    expect(await restoreOffloadedColdBundlesAction(snapshot, refresh)).toBe(snapshot);
    expect(loadVault).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('returns the snapshot untouched when OPFS is not supported', async () => {
    opfsSupported.mockReturnValue(false);
    const snapshot = snapshotWithOffloaded();
    expect(await restoreOffloadedColdBundlesAction(snapshot)).toBe(snapshot);
    expect(loadVault).not.toHaveBeenCalled();
  });

  it('rebuilds each cold bundle, saves it, refreshes and returns the restored snapshot', async () => {
    const snapshot = snapshotWithOffloaded();
    const restored = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    loadVault.mockResolvedValue({
      rebuildColdStoreBundlesFromRestoredSnapshot: () => ({
        bundles: [
          { indexEntry: { key: 'cold-1' }, zipBytes: new Uint8Array([1]) },
          { indexEntry: { key: 'cold-2' }, zipBytes: new Uint8Array([2]) },
        ],
        snapshot: restored,
      }),
    } as never);
    const refresh = vi.fn();

    const result = await restoreOffloadedColdBundlesAction(snapshot, refresh);

    expect(result).toBe(restored);
    expect(saveCold).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('does not refresh when there were no rebuilt bundles', async () => {
    const snapshot = snapshotWithOffloaded();
    const restored = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    loadVault.mockResolvedValue({
      rebuildColdStoreBundlesFromRestoredSnapshot: () => ({ bundles: [], snapshot: restored }),
    } as never);
    const refresh = vi.fn();

    expect(await restoreOffloadedColdBundlesAction(snapshot, refresh)).toBe(restored);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('stops the import when a cold bundle cannot be saved', async () => {
    const snapshot = snapshotWithOffloaded();
    loadVault.mockResolvedValue({
      rebuildColdStoreBundlesFromRestoredSnapshot: () => ({
        bundles: [{ indexEntry: { key: 'cold-1' }, zipBytes: new Uint8Array([1]) }],
        snapshot: makeEmptySnapshot(),
      }),
    } as never);
    saveCold.mockResolvedValueOnce(null as never);
    const refresh = vi.fn();

    await expect(restoreOffloadedColdBundlesAction(snapshot, refresh)).rejects.toThrow(
      /offloaded-animals archive from this backup could not be saved/
    );
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe('notifyImportInstalled', () => {
  const animals = [makeAnimal('a1'), makeAnimal('a2')];

  it('words a replace toast with singular photos and the alert suffix', () => {
    const notify = vi.fn();
    notifyImportInstalled(
      notify,
      { snapshot: makeEmptySnapshot(), merged: undefined, alertMessage: 'Check two rows.' },
      'replace',
      animals,
      1,
      'ZIP',
      'Merged'
    );
    expect(notify).toHaveBeenCalledTimes(1);
    const message = notify.mock.calls[0][0] as string;
    expect(message).toContain('from ZIP backup.');
    expect(message).toContain('1 photo');
    expect(message).not.toContain('1 photos');
    expect(message).toContain('Check two rows.');
  });

  it('words a merge toast with merged counts, suffix and alert', () => {
    const notify = vi.fn();
    notifyImportInstalled(
      notify,
      {
        snapshot: makeEmptySnapshot(),
        alertMessage: null,
        mergeSuffix: ', 2 kept the copy already here',
        merged: {
          animalsAdded: 3,
          animalsUpdated: 1,
          animalsKeptNewer: 2,
          breedsFolded: 0,
          photosMerged: 4,
        },
      },
      'merge',
      animals,
      2,
      'JSON',
      'Imported backup'
    );
    expect(notify).toHaveBeenCalledWith(
      'Imported backup: +3 added, 1 updated, 2 kept the copy already here, 4 photos merged.'
    );
  });

  it('falls back to zero counts and no suffix or alert when the install has none', () => {
    const notify = vi.fn();
    notifyImportInstalled(
      notify,
      { snapshot: makeEmptySnapshot() },
      'merge',
      animals,
      0,
      'JSON',
      'Merged'
    );
    expect(notify).toHaveBeenCalledWith('Merged: +0 added, 0 updated, 0 photos merged.');
  });
});

describe('logImport', () => {
  it('labels a memory-like error as memory and anything else as storage', () => {
    memoryError.mockReturnValueOnce(true);
    logImport('error', 'import failed', new Error('out of memory'));
    expect(logEvent).toHaveBeenLastCalledWith({
      level: 'error',
      category: 'memory',
      message: 'import failed',
      error: expect.any(Error),
    });

    logImport('info', 'import started');
    expect(logEvent).toHaveBeenLastCalledWith({
      level: 'info',
      category: 'storage',
      message: 'import started',
      error: undefined,
    });
  });
});

describe('useCollectionBackupImportPorts', () => {
  it('builds working ports over the store deps', async () => {
    const replaceSnapshot = vi.fn(async () => undefined);
    const photoCache = new Map<string, string>();
    const setWipedRecoveryContext = vi.fn();
    const setImportConflictAlert = vi.fn();
    const clearLocalSync = vi.fn(async () => undefined);
    const reloadFromAdapter = vi.fn(async () => undefined);
    const deps = {
      adapterRef: { current: { replaceSnapshot } },
      snapshotRef: { current: null },
      saveSafetyRollingBackup: vi.fn(async () => undefined),
      clearLocalSyncAndBackupReminderState: clearLocalSync,
      reloadFromAdapter,
      setWipedRecoveryContext,
      setImportConflictAlert,
      photoCacheRef: { current: photoCache },
    } as unknown as CollectionActionsDeps;

    const { result } = renderHook(() => useCollectionBackupImportPorts(deps));
    const ports = result.current;

    photoCache.set('p1', 'data');
    ports.clearPhotoCache();
    expect(photoCache.size).toBe(0);

    await ports.replaceSnapshot(makeEmptySnapshot());
    expect(replaceSnapshot).toHaveBeenCalledTimes(1);

    ports.clearWipedRecoveryContext();
    expect(setWipedRecoveryContext).toHaveBeenCalledWith(null);

    expect(ports.snapshotRef).toBe(deps.snapshotRef);
    expect(ports.setImportConflictAlert).toBe(setImportConflictAlert);
    expect(ports.logDiagnosticEvent).toBe(logEvent);
  });
});
