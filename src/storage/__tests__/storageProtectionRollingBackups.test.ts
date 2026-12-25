/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The local rolling snapshots that protect a workspace when the main save goes
 * wrong, exercised against a real IndexedDB database instead of a stub.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioural suite for the rolling-backup store in `src/storage/storageProtection.ts`
 * (`saveRollingSnapshotBackup`, `listRollingSnapshotBackups`, `loadRollingSnapshotBackup`,
 * `deleteRollingSnapshotBackup`). `fake-indexeddb` supplies a real transaction implementation, so
 * every assertion reads back through the public API — nothing here asserts on module internals.
 *
 * What a breeder would notice, and what each block proves:
 * - a backup exists, carries its counts and size, and restores the same workspace;
 * - only the newest few are kept, so the oldest is pruned rather than the device filling up;
 * - the photo-dehydrated tier stores the picture slots without the megabytes, keeping a thumbnail;
 * - an empty workspace is not worth a backup unless explicitly allowed;
 * - a corrupt or foreign record is refused instead of restored as a broken workspace;
 * - deleting one backup leaves the others, and deleting an absent one is harmless;
 * - with no IndexedDB at all (private modes, exotic WebViews) nothing throws: the four calls degrade
 *   to "no backup" so the primary save path is never taken down by the backup path.
 */

import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import {
  deleteRollingSnapshotBackup,
  listRollingSnapshotBackups,
  loadRollingSnapshotBackup,
  saveRollingSnapshotBackup,
} from '../storageProtection';

const ROLLING_DB = 'pedigree_rolling_backups';
const ROLLING_STORE = 'snapshots';

/** A full-size photo payload, sized like the ones a phone camera produces. */
const FULL_PHOTO_DATA_URL = `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=${'A'.repeat(
  20_000
)}`;
/** The downscaled copy a real photo carries beside its full payload. */
const THUMB_DATA_URL = `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=${'B'.repeat(
  600
)}`;

function baseSnapshot(): WorkspaceSnapshot {
  const sample = makeCompactSampleSnapshot();
  const animal = sample.animals[0];
  return {
    ...sample,
    animals: animal ? [animal] : [],
    animalPhotos: [
      {
        id: 'photo-rolling-1',
        species: animal?.species ?? 'Rabbit',
        animalId: animal?.id ?? 'animal-rolling-1',
        isPrimary: true,
        sortOrder: 0,
        caption: 'Rolling backup pose',
        originalFileName: 'roller.png',
        mimeType: 'image/png',
        width: 1,
        height: 1,
        originalBytes: 900,
        storedBytes: 68,
        thumbnailDataUrl: THUMB_DATA_URL,
        dataUrl: FULL_PHOTO_DATA_URL,
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
      },
    ],
  };
}

/** A controlled clock that moves only when the test advances it. */
function fixedClock(startMs: number): { spy: ReturnType<typeof vi.spyOn>; advance: (ms?: number) => void } {
  let current = startMs;
  const spy = vi.spyOn(Date, 'now').mockImplementation(() => current);
  return {
    spy,
    advance: (ms = 1_000) => {
      current += ms;
    },
  };
}

function deleteRollingDatabase(): Promise<void> {
  return new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(ROLLING_DB);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

/** Seeds a record straight into the store to model a legacy or damaged entry. */
function seedRawRecord(record: Record<string, unknown>): Promise<void> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(ROLLING_DB, 1);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains(ROLLING_STORE)) {
        db.createObjectStore(ROLLING_STORE, { keyPath: 'key' });
      }
    };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(ROLLING_STORE, 'readwrite');
      tx.objectStore(ROLLING_STORE).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}

describe('rolling snapshot backups', () => {
    beforeEach(async () => {
      await deleteRollingDatabase();
    });

    afterEach(async () => {
      await deleteRollingDatabase();
    });

    it('writes a backup with real counts and restores the same workspace', async () => {
      const snapshot = baseSnapshot();
      await saveRollingSnapshotBackup(snapshot, { dehydratePhotos: false });

      const metas = await listRollingSnapshotBackups();
      expect(metas).toHaveLength(1);
      const meta = metas[0];
      expect(meta.key).toMatch(/^rolling-\d+$/);
      expect(meta.animalCount).toBe(snapshot.animals.length);
      expect(meta.speciesCount).toBe(snapshot.speciesProfiles.length);
      expect(meta.photoCount).toBe(1);
      expect(meta.byteSize).toBeGreaterThan(snapshot.animals.length * 650);
      expect(meta.savedAtIso).toMatch(/^\d{4}-\d{2}-\d{2}T/);

      const restored = await loadRollingSnapshotBackup(meta.key);
      expect(restored).not.toBeNull();
      expect(restored?.animals.map((a) => a.id)).toEqual(snapshot.animals.map((a) => a.id));
      expect(restored?.settings.workspaceName).toBe(snapshot.settings.workspaceName);
      expect(restored?.animalPhotos[0].dataUrl).toBe(FULL_PHOTO_DATA_URL);
    });

    it('keeps only the newest backups and prunes the oldest by saved time', async () => {
      const clock = fixedClock(Date.UTC(2026, 11, 18, 12, 0, 0));
      try {
        const snapshot = baseSnapshot();
        const keys: string[] = [];
        for (let i = 0; i < 3; i++) {
          await saveRollingSnapshotBackup(snapshot, { dehydratePhotos: false, maxRollingBackups: 2 });
          const [newest] = await listRollingSnapshotBackups();
          keys.push(newest.key);
          clock.advance();
        }

        const kept = await listRollingSnapshotBackups();
        expect(kept).toHaveLength(2);
        expect(kept.map((m) => m.key)).toEqual([keys[2], keys[1]]);
        expect(kept[0].savedAtIso.localeCompare(kept[1].savedAtIso)).toBeGreaterThan(0);
        expect(await loadRollingSnapshotBackup(keys[0])).toBeNull();
        expect(await loadRollingSnapshotBackup(keys[1])).not.toBeNull();
        expect(await loadRollingSnapshotBackup(keys[2])).not.toBeNull();
      } finally {
        clock.spy.mockRestore();
      }
    });

    it('keeps the just-written backup and lists it newest when the clock moves backward (NETWORK-GAIN-LOSS-1-Y)', async () => {
      const nowSpy = vi.spyOn(Date, 'now');
      try {
        const base = baseSnapshot();
        const times = [
          Date.UTC(2026, 11, 18, 12, 0, 0),
          Date.UTC(2026, 11, 18, 12, 0, 1),
          Date.UTC(2026, 11, 18, 11, 59, 59),
        ];
        for (let i = 0; i < 3; i++) {
          nowSpy.mockReturnValue(times[i]);
          const animals = Array.from({ length: i + 1 }, (_, idx) => ({
            ...base.animals[0],
            id: `animal-backward-${i + 1}-${idx}`,
            name: `Backward ${i + 1}-${idx}`,
          }));
          await saveRollingSnapshotBackup(
            { ...base, animals },
            { dehydratePhotos: false, maxRollingBackups: 2 }
          );
        }

        const kept = await listRollingSnapshotBackups();
        expect(kept).toHaveLength(2);
        expect(kept[0].animalCount).toBe(3);
        expect(kept[1].animalCount).toBe(2);
        const restored = await loadRollingSnapshotBackup(kept[0].key);
        expect(restored?.animals).toHaveLength(3);
      } finally {
        nowSpy.mockRestore();
      }
    });

    it('dehydrates photo payloads for the mirror tier but keeps a thumbnail to show', async () => {
      const clock = fixedClock(Date.UTC(2026, 11, 18, 12, 0, 0));
      try {
        const snapshot = baseSnapshot();
        await saveRollingSnapshotBackup(snapshot, { dehydratePhotos: false, maxRollingBackups: 2 });
        const [withPayload] = await listRollingSnapshotBackups();
        clock.advance();

        await saveRollingSnapshotBackup(snapshot, { dehydratePhotos: true, maxRollingBackups: 2 });
        const [dehydrated] = await listRollingSnapshotBackups();
        expect(dehydrated.key).not.toBe(withPayload.key);

        const restored = await loadRollingSnapshotBackup(dehydrated.key);
        expect(restored?.animalPhotos).toHaveLength(1);
        expect(restored?.animalPhotos[0].dataUrl).toBe('');
        expect(restored?.animalPhotos[0].thumbnailDataUrl).toBe(THUMB_DATA_URL);
        // The estimate follows the dehydrated payload, so the quota UI does not over-report megabytes.
        expect(dehydrated.byteSize).toBeLessThan(withPayload.byteSize - FULL_PHOTO_DATA_URL.length / 2);
        expect(withPayload.byteSize - dehydrated.byteSize).toBeGreaterThan(THUMB_DATA_URL.length * 4);
      } finally {
        clock.spy.mockRestore();
      }
    });

    it('skips an empty workspace unless a caller explicitly allows one', async () => {
      // A photo is real data even with no animal left, so an empty workspace clears both.
      const empty: WorkspaceSnapshot = { ...baseSnapshot(), animals: [], animalPhotos: [] };

      await saveRollingSnapshotBackup(empty, { dehydratePhotos: false });
      expect(await listRollingSnapshotBackups()).toHaveLength(0);

      await saveRollingSnapshotBackup(empty, { dehydratePhotos: false, allowEmpty: true });
      const metas = await listRollingSnapshotBackups();
      expect(metas).toHaveLength(1);
      expect(metas[0].animalCount).toBe(0);
    });

    it('sizes a larger herd bigger than a smaller one', async () => {
      const clock = fixedClock(Date.UTC(2026, 11, 18, 12, 0, 0));
      try {
        const one = baseSnapshot();
        await saveRollingSnapshotBackup(one, { dehydratePhotos: false });
        const [small] = await listRollingSnapshotBackups();
        clock.advance();

        const many: WorkspaceSnapshot = {
          ...one,
          animals: Array.from({ length: 40 }, (_, idx) => ({
            ...one.animals[0],
            id: `animal-bulk-${idx}`,
            name: `Bulk ${idx}`,
          })),
        };
        await saveRollingSnapshotBackup(many, { dehydratePhotos: false, maxRollingBackups: 1 });
        const [large] = await listRollingSnapshotBackups();
        expect(large.animalCount).toBe(40);
        expect(large.byteSize).toBeGreaterThan(small.byteSize + 30 * 650);
      } finally {
        clock.spy.mockRestore();
      }
    });

    it('reports fallbacks for a legacy record that predates the stored metadata', async () => {
      const snapshot = baseSnapshot();
      await seedRawRecord({
        key: 'rolling-legacy',
        snapshot,
      });

      const metas = await listRollingSnapshotBackups();
      expect(metas).toHaveLength(1);
      expect(metas[0]).toMatchObject({
        key: 'rolling-legacy',
        savedAtIso: '',
        animalCount: 0,
        speciesCount: 0,
        byteSize: 0,
        photoCount: snapshot.animalPhotos.length,
      });
      // A legacy record still restores: the snapshot is the part that matters.
      expect((await loadRollingSnapshotBackup('rolling-legacy'))?.animals).toHaveLength(1);
    });

    it('refuses a damaged record instead of restoring a broken workspace', async () => {
      await seedRawRecord({ key: 'rolling-broken', savedAtIso: '2025-01-01T00:00:00.000Z', snapshot: {} });
      await seedRawRecord({ key: 'rolling-no-settings', savedAtIso: '2025-01-01T00:00:01.000Z' });

      expect(await loadRollingSnapshotBackup('rolling-broken')).toBeNull();
      expect(await loadRollingSnapshotBackup('rolling-no-settings')).toBeNull();

      // Corrupt rows are still listed (they exist) and can be deleted, so the retention pass cleans up.
      expect((await listRollingSnapshotBackups()).map((m) => m.key).sort()).toEqual([
        'rolling-broken',
        'rolling-no-settings',
      ]);
    });

    it('deletes one backup without touching the others, and tolerates an absent key', async () => {
      const clock = fixedClock(Date.UTC(2026, 11, 18, 12, 0, 0));
      try {
        const snapshot = baseSnapshot();
        await saveRollingSnapshotBackup(snapshot, { dehydratePhotos: false });
        const [first] = await listRollingSnapshotBackups();
        clock.advance();
        await saveRollingSnapshotBackup(snapshot, { dehydratePhotos: false });
        const [second] = await listRollingSnapshotBackups();

        expect(await deleteRollingSnapshotBackup(first.key)).toBe(true);
        expect(await loadRollingSnapshotBackup(first.key)).toBeNull();
        expect(await loadRollingSnapshotBackup(second.key)).not.toBeNull();
        expect((await listRollingSnapshotBackups()).map((m) => m.key)).toEqual([second.key]);

        expect(await deleteRollingSnapshotBackup('rolling-never-existed')).toBe(true);
        expect((await listRollingSnapshotBackups()).map((m) => m.key)).toEqual([second.key]);
      } finally {
        clock.spy.mockRestore();
      }
    });

    it('degrades to no backup when the browser exposes no IndexedDB', async () => {
      const realIndexedDb = globalThis.indexedDB;
      // Model a private-mode / locked-down WebView: the probe in `getSafeIndexedDb` finds nothing.
      Object.defineProperty(globalThis, 'indexedDB', { value: undefined, configurable: true });
      try {
        const snapshot = baseSnapshot();
        await expect(saveRollingSnapshotBackup(snapshot, { dehydratePhotos: false })).resolves.toBe(false);
        await expect(listRollingSnapshotBackups()).resolves.toEqual([]);
        await expect(loadRollingSnapshotBackup('rolling-anything')).resolves.toBeNull();
        await expect(deleteRollingSnapshotBackup('rolling-anything')).resolves.toBe(false);
      } finally {
        Object.defineProperty(globalThis, 'indexedDB', { value: realIndexedDb, configurable: true });
      }

      // The real store still works once the capability returns.
      await saveRollingSnapshotBackup(baseSnapshot(), { dehydratePhotos: false });
      expect(await listRollingSnapshotBackups()).toHaveLength(1);
    });

    it('reports a failed backup write as not landed instead of throwing', async () => {
      // A full disk rejects the write itself; the primary save must survive the backup attempt.
      const putSpy = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
        throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      });
      try {
        await expect(
          saveRollingSnapshotBackup(baseSnapshot(), { dehydratePhotos: false })
        ).resolves.toBe(false);
      } finally {
        putSpy.mockRestore();
      }

      await expect(listRollingSnapshotBackups()).resolves.toEqual([]);
      // Once the disk frees up, the next save is stored normally.
      await saveRollingSnapshotBackup(baseSnapshot(), { dehydratePhotos: false });
      expect(await listRollingSnapshotBackups()).toHaveLength(1);
    });
});
