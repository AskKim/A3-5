/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Export hydration and native-vault mirror paths: a rejected write queue, a missing adapter,
 * a native bridge that accepts, refuses or throws, and oversized payload dehydration.
 */
import { describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge } from '@engine/bridge/index';
import type { AnimalPhoto, FeedBatch, LedgerEntry, WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import {
  hydrateSnapshotForExportAction,
  mirrorSnapshotToNativeVaultIfWrappedAction,
} from '../workspaceStore/backupExportUnits';

type BackupExportsDeps = Parameters<typeof hydrateSnapshotForExportAction>[0];

const TS = '2026-02-01T00:00:00.000Z';

function makePhoto(id: string, animalId: string, dataUrl = ''): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: false,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 100,
    height: 100,
    originalBytes: 1000,
    storedBytes: 400,
    thumbnailDataUrl: 'data:image/jpeg;base64,thumb',
    dataUrl,
    createdAt: TS,
    updatedAt: TS,
  };
}

function makeFeed(id: string): FeedBatch {
  return {
    id,
    species: 'Rabbit',
    brand: 'Purina',
    productName: 'Complete',
    lotNumber: '',
    millCode: '',
    manufactureDateIso: '',
    purchaseDateIso: '2026-02-01',
    bagCount: 1,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 50,
    remainingQuantity: 50,
    lowStockThreshold: 5,
    supplierName: '',
    notes: '',
    tagPhotoThumbnailDataUrl: 'data:image/jpeg;base64,tag-thumb',
    createdAt: TS,
    updatedAt: TS,
  };
}

function makeLedger(id: string): LedgerEntry {
  return {
    id,
    species: 'Rabbit',
    dateIso: '2026-02-01',
    entryType: 'expense',
    category: 'feed',
    amountCents: 1000,
    title: 'Feed',
    vendorOrParty: 'Store',
    notes: '',
    receiptPhotoThumbnailDataUrl: 'data:image/jpeg;base64,receipt-thumb',
    createdAt: TS,
    updatedAt: TS,
  };
}

function createDeps(snapshot: WorkspaceSnapshot | null): BackupExportsDeps {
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

function makeBridge(invoke: (operation: unknown) => Promise<{ ok: boolean }>): IPlatformBridge {
  return {
    getCapabilities: () => ({ hasNativeBridge: true }),
    invokeStorageBridge: invoke,
  } as unknown as IPlatformBridge;
}

describe('hydrateSnapshotForExportAction fallback paths', () => {
  it('absorbs a rejected write queue and asks the empty adapter for nothing', async () => {
    const snapshot: WorkspaceSnapshot = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a1')],
      animalPhotos: [makePhoto('p1', 'a1')],
      feedBatches: [makeFeed('f1')],
      ledgerEntries: [makeLedger('l1')],
    };
    const deps = createDeps(snapshot);
    deps.writeQueueRef.current = Promise.reject(new Error('queue failed'));

    const hydrated = await hydrateSnapshotForExportAction(deps);

    expect(hydrated.animals.map((a) => a.id)).toEqual(['a1']);
    expect(hydrated.animalPhotos?.[0]?.dataUrl).toBe('');
    expect(hydrated.feedBatches?.[0]?.tagPhotoDataUrl).toBeUndefined();
    expect(hydrated.ledgerEntries?.[0]?.receiptPhotoDataUrl).toBeUndefined();
  });
});

describe('mirrorSnapshotToNativeVaultIfWrappedAction paths', () => {
  it('writes a small hydrated snapshot through the native bridge', async () => {
    const snapshot: WorkspaceSnapshot = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a1')],
      animalPhotos: [makePhoto('p1', 'a1', 'data:image/jpeg;base64,full')],
    };
    const invoke = vi.fn(async (_operation: unknown) => ({ ok: true }));
    const deps = { activeBridge: makeBridge(invoke) };

    await expect(
      mirrorSnapshotToNativeVaultIfWrappedAction(deps, snapshot, 'manual')
    ).resolves.toBe(true);

    expect(invoke).toHaveBeenCalledTimes(1);
    const operation = invoke.mock.calls[0]?.[0] as {
      action: string;
      key: string;
      options: { metadata: { kind: string; animalCount: number; photosDehydrated: boolean } };
    };
    expect(operation.action).toBe('vaultSnapshot');
    expect(operation.key.startsWith('manual_')).toBe(true);
    expect(operation.options.metadata).toMatchObject({
      kind: 'manual',
      animalCount: 1,
      photosDehydrated: false,
    });
  });

  it('returns false when the bridge refuses the snapshot', async () => {
    const invoke = vi.fn(async () => ({ ok: false }));
    const deps = { activeBridge: makeBridge(invoke) };

    await expect(
      mirrorSnapshotToNativeVaultIfWrappedAction(deps, makeEmptySnapshot(), 'pre_upgrade')
    ).resolves.toBe(false);
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it('returns false when the bridge throws', async () => {
    const invoke = vi.fn(async () => {
      throw new Error('native failure');
    });
    const deps = { activeBridge: makeBridge(invoke) };

    await expect(
      mirrorSnapshotToNativeVaultIfWrappedAction(deps, makeEmptySnapshot(), 'monthly')
    ).resolves.toBe(false);
  });

  it('dehydrates photos above the mirror ceiling and refuses payloads above the hard cap', async () => {
    const huge = makeAnimal('a1', { notes: 'x'.repeat(16 * 1024 * 1024) });
    const snapshot: WorkspaceSnapshot = {
      ...makeEmptySnapshot(),
      animals: [huge],
      animalPhotos: [makePhoto('p1', 'a1', 'data:image/jpeg;base64,full')],
    };
    const invoke = vi.fn(async () => ({ ok: true }));
    const deps = { activeBridge: makeBridge(invoke) };

    await expect(
      mirrorSnapshotToNativeVaultIfWrappedAction(deps, snapshot, 'pre_reset')
    ).resolves.toBe(false);
    expect(invoke).not.toHaveBeenCalled();
  });
});
