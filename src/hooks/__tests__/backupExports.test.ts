import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import { saveRollingSnapshotBackup } from '../../storage/storageProtection';
import { saveOpfsVaultBackup } from '../../storage/opfsStorage';
import {
  hydrateSnapshotForExportAction,
  mirrorSnapshotToNativeVaultIfWrappedAction,
  saveSafetyRollingBackupAction,
  type BackupExportsDeps,
} from '../workspaceStore/useBackupExports';

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    saveRollingSnapshotBackup: vi.fn(async () => true),
    getAdjustedNowMs: () => 1_000,
    getAdjustedNowIsoUtc: () => '2026-02-01T00:00:00.000Z',
  };
});

vi.mock('../../storage/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsStorage')>();
  return { ...actual, isOpfsSupported: () => true, saveOpfsVaultBackup: vi.fn(async () => null) };
});

const rollingMock = vi.mocked(saveRollingSnapshotBackup);
const opfsMock = vi.mocked(saveOpfsVaultBackup);

function createDeps(snapshot: ReturnType<typeof makeEmptySnapshot> | null) {
  const refreshVaultAndColdStore = vi.fn();
  const deps: BackupExportsDeps = {
    snapshot,
    localLastBackupMeta: null,
    localSnoozedUntilMs: 0,
    clockSkewMs: 0,
    writeQueueRef: { current: Promise.resolve() },
    snapshotRef: { current: snapshot },
    adapterRef: {
      current: {
        loadAnimalPhotoDataUrlsBatch: async () => ({}),
        loadFeedBatchTagPhotoDataUrlsBatch: async () => ({}),
        loadLedgerEntryReceiptPhotoDataUrlsBatch: async () => ({}),
      },
    },
    photoCacheRef: { current: new BoundedPhotoDataCache(4, 1024 * 1024) },
    refreshVaultAndColdStore,
  };
  return { deps, refreshVaultAndColdStore };
}

describe('hydrateSnapshotForExportAction', () => {
  it('refuses to export before a snapshot is loaded', async () => {
    const { deps } = createDeps(null);
    await expect(hydrateSnapshotForExportAction(deps)).rejects.toThrow(
      'Local database is not loaded yet.'
    );
  });

  it('falls back to the live snapshot when no target is given', async () => {
    const snapshot = { ...makeEmptySnapshot(), animals: [makeAnimal('a1')] };
    const { deps } = createDeps(snapshot);

    const hydrated = await hydrateSnapshotForExportAction(deps);

    expect(hydrated.animals.map((a) => a.id)).toEqual(['a1']);
  });

  it('treats a blank target as the live snapshot rather than exporting an empty barn', async () => {
    const snapshot = { ...makeEmptySnapshot(), animals: [makeAnimal('a1')] };
    const { deps } = createDeps(snapshot);

    const hydrated = await hydrateSnapshotForExportAction(deps, makeEmptySnapshot());

    expect(hydrated.animals.map((a) => a.id)).toEqual(['a1']);
  });
});

describe('mirrorSnapshotToNativeVaultIfWrappedAction', () => {
  it('returns false when no native bridge is attached', async () => {
    const { deps } = createDeps(makeEmptySnapshot());
    await expect(
      mirrorSnapshotToNativeVaultIfWrappedAction(deps, makeEmptySnapshot(), 'pre_reset')
    ).resolves.toBe(false);
  });
});

describe('saveSafetyRollingBackupAction', () => {
  beforeEach(() => {
    rollingMock.mockClear();
    opfsMock.mockClear();
  });

  it('writes both the rolling and OPFS copies, then refreshes the vault listing', async () => {
    const snapshot = { ...makeEmptySnapshot(), animals: [makeAnimal('a1')] };
    const { deps, refreshVaultAndColdStore } = createDeps(snapshot);

    await saveSafetyRollingBackupAction(deps, snapshot, 'Before test');

    expect(rollingMock).toHaveBeenCalledTimes(1);
    expect(opfsMock).toHaveBeenCalledTimes(1);
    expect(refreshVaultAndColdStore).toHaveBeenCalledTimes(1);
  });
});
