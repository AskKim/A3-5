// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What happens to a backup when the photos are still in the database, when the
 * phone bridge is missing or half-wired, and when the snapshot is too heavy to mirror.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual coverage for `src/hooks/workspaceStore/useBackupExports.ts`: the arms `backupExports.test.ts`
 * leaves dark — the three photo batch readers, the pending-write queue fallback, each native-bridge
 * refusal, the >10 MB dehydrate-and-retry path, the engine error, the default OPFS note, and the
 * returned hook surface.
 */

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge } from '@engine/bridge/index';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { AnimalPhoto, FeedBatch, LedgerEntry } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import { saveRollingSnapshotBackup } from '../../storage/storageProtection';
import { saveOpfsVaultBackup } from '../../storage/opfsStorage';
import {
  hydrateSnapshotForExportAction,
  mirrorSnapshotToNativeVaultIfWrappedAction,
  saveSafetyRollingBackupAction,
  useBackupExports,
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

const PHOTO_TS = '2026-01-15T12:00:00.000Z';

function makePhoto(id: string, overrides: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId: 'a1',
    isPrimary: false,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 100,
    height: 100,
    originalBytes: 10,
    storedBytes: 10,
    thumbnailDataUrl: 'data:image/jpeg;base64,THUMB',
    dataUrl: '',
    createdAt: PHOTO_TS,
    updatedAt: PHOTO_TS,
    ...overrides,
  };
}

function makeFeedBatch(id: string): FeedBatch {
  return {
    id,
    species: 'Rabbit',
    brand: 'Brand',
    productName: 'Pellets',
    lotNumber: 'L-1',
    millCode: 'M-1',
    manufactureDateIso: '',
    purchaseDateIso: '2026-01-01',
    bagCount: 1,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 50,
    remainingQuantity: 50,
    lowStockThreshold: 5,
    supplierName: 'Supplier',
    notes: '',
    tagPhotoThumbnailDataUrl: 'data:image/jpeg;base64,TAGTHUMB',
    createdAt: PHOTO_TS,
    updatedAt: PHOTO_TS,
  };
}

function makeLedgerEntry(id: string): LedgerEntry {
  return {
    id,
    species: 'Rabbit',
    dateIso: '2026-01-10',
    entryType: 'expense',
    category: 'feed',
    amountCents: 2000,
    title: 'Pellets',
    vendorOrParty: 'Supplier',
    receiptPhotoThumbnailDataUrl: 'data:image/jpeg;base64,RECEIPTTHUMB',
    notes: '',
    createdAt: PHOTO_TS,
    updatedAt: PHOTO_TS,
  };
}

function makeBridge(overrides: {
  hasNativeBridge?: boolean;
  invokeStorageBridge?: ((payload: unknown) => Promise<{ ok: boolean }>) | undefined;
}): IPlatformBridge {
  return {
    getCapabilities: () => ({ hasNativeBridge: overrides.hasNativeBridge ?? true }),
    invokeStorageBridge:
      'invokeStorageBridge' in overrides
        ? overrides.invokeStorageBridge
        : async () => ({ ok: true }),
  } as unknown as IPlatformBridge;
}

function createDeps(
  snapshot: WorkspaceSnapshot | null,
  overrides: Partial<BackupExportsDeps> = {}
) {
  const refreshVaultAndColdStore = vi.fn();
  const loadAnimalPhotoDataUrlsBatch = vi.fn(async () => ({ 'photo-1': 'data:image/jpeg;base64,FULL' }));
  const loadFeedBatchTagPhotoDataUrlsBatch = vi.fn(async () => ({
    'feed-1': 'data:image/jpeg;base64,TAGFULL',
  }));
  const loadLedgerEntryReceiptPhotoDataUrlsBatch = vi.fn(async () => ({
    'ledger-1': 'data:image/jpeg;base64,RECEIPTFULL',
  }));
  const deps: BackupExportsDeps = {
    snapshot,
    localLastBackupMeta: null,
    localSnoozedUntilMs: 0,
    clockSkewMs: 0,
    writeQueueRef: { current: Promise.resolve() },
    snapshotRef: { current: snapshot },
    adapterRef: {
      current: {
        loadAnimalPhotoDataUrlsBatch,
        loadFeedBatchTagPhotoDataUrlsBatch,
        loadLedgerEntryReceiptPhotoDataUrlsBatch,
      },
    },
    photoCacheRef: { current: new BoundedPhotoDataCache(4, 1024 * 1024) },
    refreshVaultAndColdStore,
    ...overrides,
  };
  return {
    deps,
    refreshVaultAndColdStore,
    loadAnimalPhotoDataUrlsBatch,
    loadFeedBatchTagPhotoDataUrlsBatch,
    loadLedgerEntryReceiptPhotoDataUrlsBatch,
  };
}

beforeEach(() => {
  rollingMock.mockClear();
  opfsMock.mockClear();
});

describe('hydrateSnapshotForExportAction — photo batch readers', () => {
  it('pulls animal, feed tag and receipt photos through the adapter in one export', async () => {
    const snapshot = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a1')],
      animalPhotos: [makePhoto('photo-1')],
      feedBatches: [makeFeedBatch('feed-1')],
      ledgerEntries: [makeLedgerEntry('ledger-1')],
    };
    const { deps, loadAnimalPhotoDataUrlsBatch, loadFeedBatchTagPhotoDataUrlsBatch, loadLedgerEntryReceiptPhotoDataUrlsBatch } =
      createDeps(snapshot);

    const hydrated = await hydrateSnapshotForExportAction(deps);

    expect(loadAnimalPhotoDataUrlsBatch).toHaveBeenCalledWith(['photo-1']);
    expect(loadFeedBatchTagPhotoDataUrlsBatch).toHaveBeenCalledWith(['feed-1']);
    expect(loadLedgerEntryReceiptPhotoDataUrlsBatch).toHaveBeenCalledWith(['ledger-1']);
    expect(hydrated.animalPhotos?.[0].dataUrl).toBe('data:image/jpeg;base64,FULL');
    expect(hydrated.feedBatches?.[0].tagPhotoDataUrl).toBe('data:image/jpeg;base64,TAGFULL');
    expect(hydrated.ledgerEntries?.[0].receiptPhotoDataUrl).toBe('data:image/jpeg;base64,RECEIPTFULL');
  });

  it('still exports when the adapter cannot serve photos at all', async () => {
    const snapshot = { ...makeEmptySnapshot(), animals: [makeAnimal('a1')], animalPhotos: [makePhoto('photo-1')] };
    const { deps } = createDeps(snapshot, { adapterRef: { current: null } });

    const hydrated = await hydrateSnapshotForExportAction(deps);

    expect(hydrated.animals.map((a) => a.id)).toEqual(['a1']);
    expect(hydrated.animalPhotos?.[0].dataUrl).toBe('');
  });

  it('swallows a rejected pending write before reading the live snapshot', async () => {
    const snapshot = { ...makeEmptySnapshot(), animals: [makeAnimal('a1')] };
    const { deps } = createDeps(snapshot, { writeQueueRef: { current: Promise.reject(new Error('stuck')) } });

    const hydrated = await hydrateSnapshotForExportAction(deps);

    expect(hydrated.animals.map((a) => a.id)).toEqual(['a1']);
  });
});

describe('mirrorSnapshotToNativeVaultIfWrappedAction — bridge refusals', () => {
  it('returns false when the bridge has no native side', async () => {
    const { deps } = createDeps(makeEmptySnapshot(), {
      activeBridge: makeBridge({ hasNativeBridge: false }),
    });

    await expect(
      mirrorSnapshotToNativeVaultIfWrappedAction(deps, makeEmptySnapshot(), 'manual')
    ).resolves.toBe(false);
  });

  it('returns false when the bridge exposes no storage call', async () => {
    const { deps } = createDeps(makeEmptySnapshot(), {
      activeBridge: makeBridge({ invokeStorageBridge: undefined }),
    });

    await expect(
      mirrorSnapshotToNativeVaultIfWrappedAction(deps, makeEmptySnapshot(), 'monthly')
    ).resolves.toBe(false);
  });

  it('returns false instead of throwing when the engine rejects the write', async () => {
    const { deps } = createDeps(makeEmptySnapshot(), {
      activeBridge: makeBridge({
        invokeStorageBridge: async () => {
          throw new Error('engine offline');
        },
      }),
    });

    await expect(
      mirrorSnapshotToNativeVaultIfWrappedAction(deps, makeEmptySnapshot(), 'pre_upgrade')
    ).resolves.toBe(false);
  });

  it('reports the engine refusal as not mirrored', async () => {
    const { deps } = createDeps(makeEmptySnapshot(), {
      activeBridge: makeBridge({ invokeStorageBridge: async () => ({ ok: false }) }),
    });

    await expect(
      mirrorSnapshotToNativeVaultIfWrappedAction(deps, makeEmptySnapshot(), 'manual')
    ).resolves.toBe(false);
  });
});

describe('mirrorSnapshotToNativeVaultIfWrappedAction — payload size', () => {
  it('dehydrates photos above 10 MB and still mirrors the light snapshot', async () => {
    const heavyPhoto = makePhoto('photo-1', { dataUrl: 'x'.repeat(10 * 1024 * 1024 + 8) });
    const snapshot = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a1')],
      animalPhotos: [heavyPhoto],
    };
    const invokeStorageBridge = vi.fn(async (_payload: unknown) => ({ ok: true }));
    const { deps } = createDeps(snapshot, {
      activeBridge: makeBridge({ invokeStorageBridge }),
    });

    await expect(
      mirrorSnapshotToNativeVaultIfWrappedAction(deps, snapshot, 'manual')
    ).resolves.toBe(true);

    expect(invokeStorageBridge).toHaveBeenCalledTimes(1);
    const payload = invokeStorageBridge.mock.calls[0][0] as {
      options: { metadata: { photosDehydrated: boolean; animalCount: number } };
    };
    expect(payload.options.metadata.photosDehydrated).toBe(true);
    expect(payload.options.metadata.animalCount).toBe(1);
  });
});

describe('saveSafetyRollingBackupAction — copy notes', () => {
  it('uses the default note when the caller gives none', async () => {
    const snapshot = { ...makeEmptySnapshot(), animals: [makeAnimal('a1')] };
    const { deps, refreshVaultAndColdStore } = createDeps(snapshot);

    await saveSafetyRollingBackupAction(deps, snapshot);

    expect(opfsMock).toHaveBeenCalledTimes(1);
    expect(opfsMock.mock.calls[0][1]).toMatchObject({
      kind: 'pre_reset',
      note: 'Automatic Backup Copy before delete',
    });
    expect(refreshVaultAndColdStore).toHaveBeenCalledTimes(1);
  });
});

describe('useBackupExports — the returned hook surface', () => {
  it('exposes no backup status before a snapshot exists', () => {
    const { deps } = createDeps(null);
    const { result } = renderHook(() => useBackupExports(deps));

    expect(result.current.backupStatus).toBeNull();
    expect(result.current.effectiveLastBackupMeta).toBeNull();
    expect(result.current.effectiveBackupSnoozedUntilMs).toBe(0);
    expect(Object.keys(result.current).sort()).toEqual([
      'backupStatus',
      'effectiveBackupSnoozedUntilMs',
      'effectiveLastBackupMeta',
      'hydrateSnapshotForExport',
      'mirrorSnapshotToNativeVaultIfWrapped',
      'saveSafetyRollingBackup',
    ]);
  });

  it('mirrors through the hook callback', async () => {
    const snapshot = makeEmptySnapshot();
    const invokeStorageBridge = vi.fn(async () => ({ ok: true }));
    const { deps } = createDeps(snapshot, {
      activeBridge: makeBridge({ invokeStorageBridge }),
    });
    const { result } = renderHook(() => useBackupExports(deps));

    let mirrored = false;
    mirrored = await result.current.mirrorSnapshotToNativeVaultIfWrapped(snapshot, 'manual');

    expect(mirrored).toBe(true);
    expect(invokeStorageBridge).toHaveBeenCalledTimes(1);
  });

  it('moves the backup reminder from the shell banner to the compact Home row on Home', () => {
    const snapshot = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('real-1')],
    };
    const { deps } = createDeps(snapshot);
    const { result, rerender } = renderHook(
      ({ home }) =>
        useBackupExports({
          ...deps,
          localSnoozedUntilMs: home ? Number.POSITIVE_INFINITY : 0,
        }),
      { initialProps: { home: true } },
    );

    expect(result.current.backupStatus?.showDismissibleBanner).toBe(false);
    expect(result.current.backupStatus?.needsReminder).toBe(true);

    rerender({ home: false });
    expect(result.current.backupStatus?.showDismissibleBanner).toBe(true);
    expect(result.current.backupStatus?.needsReminder).toBe(true);
  });

  it('prefers the persisted backup meta over the local value', () => {
    const persisted = { exportedAtIso: '2026-01-02T00:00:00.000Z', format: 'json' as const };
    const snapshot = {
      ...makeEmptySnapshot(),
      settings: {
        ...makeEmptySnapshot().settings,
        lastBackupMeta: persisted,
        backupReminderSnoozedUntilMs: 5_000,
      },
    };
    const { deps } = createDeps(snapshot, {
      localLastBackupMeta: { exportedAtIso: '2025-12-01T00:00:00.000Z', format: 'zip' },
      localSnoozedUntilMs: 1_000,
    });

    const { result } = renderHook(() => useBackupExports(deps));

    expect(result.current.effectiveLastBackupMeta).toBe(persisted);
    expect(result.current.effectiveBackupSnoozedUntilMs).toBe(5_000);
    expect(result.current.backupStatus).not.toBeNull();
  });
});
