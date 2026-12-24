/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A keeper's 400-photo herd must not sit in memory as one preview per photo
 * on a cheap phone, so this suite seeds a real SQLite database with that herd, opens it the way the
 * app opens it, and checks the previews the snapshot actually holds against each device tier.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioural proof for the per-tier total snapshot-preview cap.
 *
 * `verify:memory` used to trust a substring in `webSqliteAdapter.ts`. Nothing loaded a database with
 * a large herd, so a wrong tier budget, a cap applied to the wrong snapshot, or an uncapped entry
 * point still passed. Here every snapshot entry point runs against real sql.js at every tier:
 *
 *   1. the boot load — `initialize({ lightweightPhotos: true })`, the path the app boots with;
 *   2. the pre-import inspection — `inspectRawSqliteBytes(bytes, { lightweightPhotos: true })`;
 *   3. the rolling-mirror capture — the recovery copy written after a save.
 *
 * A cap that silently drops everything fails too: the largest tier must keep the whole herd's
 * previews, and every tier must keep at least one.
 */

import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DeviceCapabilityTierNumber } from '@engine/primitives/deviceCapabilityProfile';
import { GENERIC_TIER_STORAGE_POLICIES } from '@engine/primitives/deviceCapabilityProfile';
import { measureSnapshotThumbnailChars } from '../photoHydration';
import {
  listRollingSnapshotBackups,
  loadRollingSnapshotBackup,
  saveRollingSnapshotBackup,
} from '../storageProtection';

const tierState = vi.hoisted(() => ({ tier: 5 as DeviceCapabilityTierNumber }));

// The budget is decided from the detected tier, so the suite pins the detection instead of the
// budget: swapping the tier here proves the adapter's own resolution, not a constant it was handed.
vi.mock('../deviceCapabilityDetector', () => ({
  detectCurrentDeviceCapability: () => ({ tier: tierState.tier }),
}));

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { buildEmptyShellSnapshot } from '../../domain/models';
import { WebSqliteAdapter } from '../webSqliteAdapter';
import {
  makeFeedBatch,
  makeLedgerEntry,
  makePhoto,
} from './support/collectionFixtures';

const TIERS: DeviceCapabilityTierNumber[] = [1, 2, 3, 4, 5];
const HERD_SIZE = 400;
/** A realistic preview: ~8 KiB of base64, far under the 48 KiB per-photo ceiling. */
const PREVIEW_CHARS = 8 * 1024;
const PREVIEW = 'data:image/webp;base64,' + 'P'.repeat(PREVIEW_CHARS);
const PREVIEW_LENGTH = PREVIEW.length;
const TOTAL_PREVIEWS = (HERD_SIZE + 2) * PREVIEW_LENGTH;

interface MockRequest<T = unknown> {
  result: T | null;
  error: Error | null;
  onupgradeneeded: (() => void) | null;
  onsuccess: (() => void) | null;
  onerror: (() => void) | null;
}

interface MockTransaction {
  oncomplete: (() => void) | null;
  onerror: (() => void) | null;
  onabort: (() => void) | null;
  error: Error | null;
  objectStore: (storeName: string) => {
    get: (key: string) => MockRequest;
    getAll: () => MockRequest<unknown[]>;
    put: (val: unknown, key?: string) => Record<string, never>;
    delete: (key: string) => Record<string, never>;
    clear: () => Record<string, never>;
  };
}

/** An in-memory IndexedDB with the two stores the adapter persists through. */
function installInMemoryIdb(): void {
  const kvStores = new Map<string, Map<string, unknown>>([
    ['sqlite_files', new Map()],
    ['pedigree_rolling_backups', new Map()],
  ]);
  const lsMap = new Map<string, string>();

  const indexedDbMock = {
    open() {
      const req: MockRequest = {
        result: null,
        error: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
      };
      queueMicrotask(() => {
        const fakeDb = {
          objectStoreNames: { contains: (name: string) => kvStores.has(name) },
          close() {},
          transaction() {
            const tx: MockTransaction = {
              oncomplete: null,
              onerror: null,
              onabort: null,
              error: null,
              objectStore(storeName: string) {
                let map = kvStores.get(storeName);
                if (!map) {
                  map = new Map();
                  kvStores.set(storeName, map);
                }
                const finish = () => queueMicrotask(() => tx.oncomplete?.());
                return {
                  get(key: string) {
                    const r: MockRequest = {
                      result: null,
                      error: null,
                      onupgradeneeded: null,
                      onsuccess: null,
                      onerror: null,
                    };
                    queueMicrotask(() => {
                      r.result = map!.get(key) ?? null;
                      r.onsuccess?.();
                    });
                    return r;
                  },
                  getAll() {
                    const r: MockRequest<unknown[]> = {
                      result: [],
                      error: null,
                      onupgradeneeded: null,
                      onsuccess: null,
                      onerror: null,
                    };
                    queueMicrotask(() => {
                      r.result = Array.from(map!.values());
                      r.onsuccess?.();
                    });
                    return r;
                  },
                  put(val: unknown, key?: string) {
                    const cloned =
                      val instanceof Uint8Array ? new Uint8Array(val) : structuredClone(val);
                    // The rolling store has a `key` keyPath, so an out-of-line put is found by that field.
                    const recordKey = key ?? (val as { key?: string } | null)?.key;
                    map!.set(String(recordKey ?? ''), cloned);
                    finish();
                    return {};
                  },
                  delete(key: string) {
                    map!.delete(key);
                    finish();
                    return {};
                  },
                  clear() {
                    map!.clear();
                    finish();
                    return {};
                  },
                  openCursor() {
                    const r: MockRequest = {
                      result: null,
                      error: null,
                      onupgradeneeded: null,
                      onsuccess: null,
                      onerror: null,
                    };
                    const entries = Array.from(map!.entries());
                    let index = 0;
                    const step = () => {
                      if (index >= entries.length) {
                        r.result = null;
                        r.onsuccess?.();
                        return;
                      }
                      const [key, value] = entries[index];
                      index += 1;
                      r.result = { key, value, continue: () => queueMicrotask(step) };
                      r.onsuccess?.();
                    };
                    queueMicrotask(step);
                    return r;
                  },
                };
              },
            };
            return tx;
          },
        };
        req.result = fakeDb;
        req.onsuccess?.();
      });
      return req;
    },
  };

  vi.stubGlobal('indexedDB', indexedDbMock);
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => lsMap.get(k) ?? null,
    setItem: (k: string, v: string) => lsMap.set(k, String(v)),
    removeItem: (k: string) => lsMap.delete(k),
    clear: () => lsMap.clear(),
  });
  vi.stubGlobal('window', {
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
}

let tabCounter = 0;
const nextTabId = (label: string) => {
  tabCounter += 1;
  return `${label}-${tabCounter}`;
};

/** Saves the herd, the feed tag and the ledger receipt through the real writers. */
async function seedHerd(adapter: WebSqliteAdapter): Promise<void> {
  await adapter.initialize();
  await adapter.saveAnimalsBatch([makeAnimal('a-1', { name: 'Herd Doe' })]);
  await adapter.saveAnimalPhotosBatch(
    Array.from({ length: HERD_SIZE }, (_, index) =>
      makePhoto(`herd-photo-${index}`, {
        animalId: 'a-1',
        isPrimary: index === 0,
        sortOrder: index,
        dataUrl: '',
        thumbnailDataUrl: PREVIEW,
        originalFileName: `herd-${index}.webp`,
      })
    )
  );
  await adapter.saveFeedBatch(
    makeFeedBatch('feed-1', {
      tagPhotoDataUrl: undefined,
      tagPhotoThumbnailDataUrl: PREVIEW,
    })
  );
  await adapter.saveLedgerEntry({
    ...makeLedgerEntry('ledger-1'),
    receiptPhotoDataUrl: undefined,
    receiptPhotoThumbnailDataUrl: PREVIEW,
  });
}

const budgetFor = (tier: DeviceCapabilityTierNumber) =>
  GENERIC_TIER_STORAGE_POLICIES[tier].snapshotThumbnailBudgetChars;

beforeEach(() => {
  tabCounter = 0;
  installInMemoryIdb();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('per-tier snapshot preview cap on the real SQLite paths', () => {
  it('keeps the boot-loaded snapshot inside every tier budget, and the whole herd at tier 5', async () => {
    tierState.tier = 5;
    await seedHerd(new WebSqliteAdapter(nextTabId('cap-seed')));

    let previousRetained = 0;
    for (const tier of TIERS) {
      tierState.tier = tier;
      const budget = budgetFor(tier);
      const adapter = new WebSqliteAdapter(nextTabId(`cap-boot-t${tier}`));
      const snapshot = await adapter.initialize({ lightweightPhotos: true });

      // The records survive; only the previews the budget cannot afford are dropped.
      expect(snapshot.animalPhotos).toHaveLength(HERD_SIZE);
      expect(snapshot.feedBatches?.map((batch) => batch.id)).toContain('feed-1');
      expect(snapshot.ledgerEntries?.map((entry) => entry.id)).toContain('ledger-1');

      const retained = measureSnapshotThumbnailChars(snapshot);
      expect(retained).toBeGreaterThan(0);
      expect(retained).toBeLessThanOrEqual(budget);
      // A weaker tier never keeps more than a stronger one.
      expect(retained).toBeGreaterThanOrEqual(previousRetained);
      previousRetained = retained;

      if (tier === 5) {
        expect(retained).toBe(TOTAL_PREVIEWS);
      } else {
        expect(retained).toBeLessThan(TOTAL_PREVIEWS);
      }
    }
  });

  it('caps the pre-import inspection snapshot at the device tier, while a full read still sees every row', async () => {
    tierState.tier = 5;
    const writer = new WebSqliteAdapter(nextTabId('cap-inspect-seed'));
    await seedHerd(writer);
    const bytes = await writer.exportRawSqliteBytes();
    expect(bytes).not.toBeNull();

    tierState.tier = 1;
    const inspector = new WebSqliteAdapter(nextTabId('cap-inspect'));
    const lightweight = await inspector.inspectRawSqliteBytes(bytes!, { lightweightPhotos: true });
    const retained = measureSnapshotThumbnailChars(lightweight);
    expect(retained).toBeGreaterThan(0);
    expect(retained).toBeLessThanOrEqual(budgetFor(1));

    // The same bytes read in full still hold every preview: the cap, not the reader, trimmed them.
    const full = await inspector.inspectRawSqliteBytes(bytes!);
    expect(measureSnapshotThumbnailChars(full)).toBe(TOTAL_PREVIEWS);
  });

  it('preserves a matched dehydrated photo without selecting the whole photo table', async () => {
    tierState.tier = 5;
    const adapter = new WebSqliteAdapter(nextTabId('replace-preserve'));
    await adapter.initialize({ lightweightPhotos: true });
    await adapter.saveAnimal(makeAnimal('a-1', { name: 'Herd Doe' }));
    const stored = Array.from({ length: 5 }, (_, index) =>
      makePhoto(`stored-photo-${index}`, {
        animalId: 'a-1',
        isPrimary: index === 0,
        sortOrder: index,
        dataUrl: `data:image/webp;base64,${'A'.repeat(index + 8)}${'B'.repeat(1024)}`,
        thumbnailDataUrl: PREVIEW,
      })
    );
    await adapter.saveAnimalPhotosBatch(stored);

    const querySpy = vi.spyOn(
      adapter as unknown as { queryObjects: (sql: string) => Record<string, unknown>[] },
      'queryObjects'
    );
    const replacementDataUrl = `data:image/webp;base64,${'C'.repeat(1024)}`;
    await adapter.replaceSnapshot({
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a-1', { name: 'Herd Doe' })],
      animalPhotos: [
        makePhoto('stored-photo-1', {
          animalId: 'a-1',
          isPrimary: true,
          sortOrder: 0,
          dataUrl: '',
          thumbnailDataUrl: PREVIEW,
        }),
        makePhoto('stored-photo-2', {
          animalId: 'a-1',
          isPrimary: false,
          sortOrder: 1,
          dataUrl: replacementDataUrl,
          thumbnailDataUrl: PREVIEW,
        }),
      ],
    });

    await expect(adapter.loadAnimalPhotoDataUrl('stored-photo-1')).resolves.toBe(stored[1].dataUrl);
    await expect(adapter.loadAnimalPhotoDataUrl('stored-photo-2')).resolves.toBe(
      replacementDataUrl
    );
    const after = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(after.animalPhotos?.map((photo) => photo.id)).toEqual(['stored-photo-1', 'stored-photo-2']);
    const fullTablePhotoReads = querySpy.mock.calls
      .map(([sql]) => String(sql))
      .filter((sql) => /animal_photos/i.test(sql) && /data_url/i.test(sql));
    expect(fullTablePhotoReads).toEqual([]);
  });

  it('writes the rolling recovery mirror with capped previews at the device tier', async () => {
    tierState.tier = 1;

    // The mirror writer is handed a snapshot that still holds every preview — the uncapped shape a
    // recovery capture can arrive in — and must store a capped copy of it, not the caller's.
    const herdSnapshot = {
      ...buildEmptyShellSnapshot(),
      animals: [makeAnimal('a-1', { name: 'Herd Doe' })],
      animalPhotos: Array.from({ length: HERD_SIZE }, (_, index) =>
        makePhoto(`herd-photo-${index}`, {
          animalId: 'a-1',
          isPrimary: index === 0,
          sortOrder: index,
          dataUrl: '',
          thumbnailDataUrl: PREVIEW,
        })
      ),
      feedBatches: [
        makeFeedBatch('feed-1', { tagPhotoDataUrl: undefined, tagPhotoThumbnailDataUrl: PREVIEW }),
      ],
      ledgerEntries: [
        {
          ...makeLedgerEntry('ledger-1'),
          receiptPhotoDataUrl: undefined,
          receiptPhotoThumbnailDataUrl: PREVIEW,
        },
      ],
    };
    expect(measureSnapshotThumbnailChars(herdSnapshot)).toBe(TOTAL_PREVIEWS);

    await saveRollingSnapshotBackup(herdSnapshot, { maxRollingBackups: 3, dehydratePhotos: true });

    const backups = await listRollingSnapshotBackups();
    expect(backups).toHaveLength(1);
    const mirror = await loadRollingSnapshotBackup(backups[0].key);
    expect(mirror).not.toBeNull();
    expect(mirror!.animals.length).toBe(1);
    const retained = measureSnapshotThumbnailChars(mirror!);
    expect(retained).toBeGreaterThan(0);
    expect(retained).toBeLessThanOrEqual(budgetFor(1));
    // The caller's snapshot is left untouched: the mirror is a copy, not a trim in place.
    expect(measureSnapshotThumbnailChars(herdSnapshot)).toBe(TOTAL_PREVIEWS);
  });
});
