/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads the saved records back from the local database, including animals, photos, receipts and pedigree branches, and uses a fallback copy when the database is not open.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Load seam for `WebSqliteAdapter`: `loadSnapshot` with write-epoch staleness sync and tier photo budget, batched photo and receipt reads, and bounded pedigree neighbourhood and ancestor-existence queries.
 */

import {
  Animal,
  WorkspaceSnapshot,
  buildEmptyShellSnapshot,
} from '../../domain/models';
import { SnapshotLoadOptions } from '../storageAdapter';
import { capSnapshotThumbnails, stripPhotoDataUrlsFromSnapshot } from '../photoHydration';
import { mapAnimalRow, readSnapshotFromDatabase, type SnapshotReadContext } from '../sqliteSnapshotReaders';
import {
  loadAnimalPhotoDataUrlFromDb,
  loadAnimalPhotoDataUrlsBatchFromDb,
  loadFeedBatchTagPhotoDataUrlFromDb,
  loadFeedBatchTagPhotoDataUrlsBatchFromDb,
  loadLedgerEntryReceiptPhotoDataUrlFromDb,
  loadLedgerEntryReceiptPhotoDataUrlsBatchFromDb,
} from '../webSqlitePhotoReads';
import { WebSqliteAdapterDiskPersistence } from './diskPersistence';

export abstract class WebSqliteAdapterLoads extends WebSqliteAdapterDiskPersistence {
  protected loadSnapshotUnlocked(
    options?: SnapshotLoadOptions,
    context: SnapshotReadContext = 'live'
  ): WorkspaceSnapshot {
    if (!this.db) {
      const base = this.fallbackSnapshot ?? buildEmptyShellSnapshot();
      return options?.lightweightPhotos
        ? stripPhotoDataUrlsFromSnapshot(base, this.getSnapshotThumbnailBudgetChars())
        : base;
    }
    const snap = readSnapshotFromDatabase(this.db, options, this.snapshotReaderDeps(), context);
    // The reader returns one preview per photo; the snapshot may only keep what this tier's total
    // preview budget affords, or a 400-head herd still holds every thumbnail for the whole session.
    return options?.lightweightPhotos
      ? capSnapshotThumbnails(snap, this.getSnapshotThumbnailBudgetChars())
      : snap;
  }

  async loadSnapshot(options?: SnapshotLoadOptions): Promise<WorkspaceSnapshot> {
    if (!this.db && !this.fallbackSnapshot) {
      this.fallbackSnapshot = buildEmptyShellSnapshot();
    }
    const persisted = await this.readPersistedWriteEpoch();
    if (persisted.epoch > this.loadedEpoch) {
      return this.withDbWriteLock(async () => {
        await this.syncFromPersistedStorageIfStaleLocked();
        return this.loadSnapshotUnlocked(options);
      });
    }
    return this.loadSnapshotUnlocked(options);
  }

  async loadAnimalPhotoDataUrl(photoId: string): Promise<string | null> {
    if (!photoId) return null;
    await this.syncFromPersistedStorageIfStale();
    return loadAnimalPhotoDataUrlFromDb(this.db, this.fallbackSnapshot, photoId);
  }

  async loadAnimalPhotoDataUrlsBatch(photoIds?: string[]): Promise<Record<string, string>> {
    await this.syncFromPersistedStorageIfStale();
    return loadAnimalPhotoDataUrlsBatchFromDb(this.db, this.fallbackSnapshot, photoIds);
  }

  async loadFeedBatchTagPhotoDataUrl(batchId: string): Promise<string | null> {
    await this.syncFromPersistedStorageIfStale();
    return loadFeedBatchTagPhotoDataUrlFromDb(this.db, this.fallbackSnapshot, batchId);
  }

  async loadFeedBatchTagPhotoDataUrlsBatch(batchIds?: string[]): Promise<Record<string, string>> {
    await this.syncFromPersistedStorageIfStale();
    return loadFeedBatchTagPhotoDataUrlsBatchFromDb(this.db, this.fallbackSnapshot, batchIds);
  }

  async loadLedgerEntryReceiptPhotoDataUrl(entryId: string): Promise<string | null> {
    await this.syncFromPersistedStorageIfStale();
    return loadLedgerEntryReceiptPhotoDataUrlFromDb(this.db, this.fallbackSnapshot, entryId);
  }

  async loadLedgerEntryReceiptPhotoDataUrlsBatch(
    entryIds?: string[]
  ): Promise<Record<string, string>> {
    await this.syncFromPersistedStorageIfStale();
    return loadLedgerEntryReceiptPhotoDataUrlsBatchFromDb(this.db, this.fallbackSnapshot, entryIds);
  }

  async queryPedigreeNeighborhood(rootIds: string[], maxDepth: number): Promise<Animal[]> {
    const cleanRoots = Array.from(new Set(rootIds.filter((id) => typeof id === 'string' && id.trim().length > 0)));
    if (cleanRoots.length === 0) return [];
    const boundedDepth = Math.min(8, Math.max(0, Math.floor(maxDepth)));
    await this.syncFromPersistedStorageIfStale();

    const MAX_RECORDS = 512;
    const collected: Animal[] = [];
    const visited = new Set<string>();
    let frontier = cleanRoots;

    if (!this.db) {
      const byId = new Map<string, Animal>();
      for (const a of this.fallbackSnapshot?.animals ?? []) {
        byId.set(a.id, a);
      }
      for (let depth = 0; depth <= boundedDepth && frontier.length > 0 && collected.length < MAX_RECORDS; depth++) {
        const nextFrontier: string[] = [];
        for (const id of frontier) {
          if (visited.has(id) || collected.length >= MAX_RECORDS) continue;
          visited.add(id);
          const found = byId.get(id);
          if (!found) continue;
          collected.push(found);
          if (depth < boundedDepth) {
            if (found.sireId && !visited.has(found.sireId)) nextFrontier.push(found.sireId);
            if (found.damId && !visited.has(found.damId)) nextFrontier.push(found.damId);
          }
        }
        frontier = nextFrontier;
      }
      return collected;
    }

    for (let depth = 0; depth <= boundedDepth && frontier.length > 0 && collected.length < MAX_RECORDS; depth++) {
      const batchToFetch: string[] = [];
      for (const id of frontier) {
        if (!visited.has(id)) {
          visited.add(id);
          batchToFetch.push(id);
        }
      }
      if (batchToFetch.length === 0) break;

      const nextFrontier: string[] = [];
      for (let i = 0; i < batchToFetch.length; i += 64) {
        if (collected.length >= MAX_RECORDS) break;
        const chunk = batchToFetch.slice(i, i + 64);
        const placeholders = chunk.map(() => '?').join(', ');
        const stmt = this.db.prepare(
          `SELECT * FROM animals WHERE id IN (${placeholders})`
        );
        try {
          stmt.bind(chunk);
          while (stmt.step()) {
            if (collected.length >= MAX_RECORDS) break;
            const animal = mapAnimalRow(stmt.getAsObject(), (raw, fallback, label) =>
              this.safeParseJson(raw, fallback, label)
            );
            collected.push(animal);
            if (depth < boundedDepth) {
              if (animal.sireId && !visited.has(animal.sireId)) nextFrontier.push(animal.sireId);
              if (animal.damId && !visited.has(animal.damId)) nextFrontier.push(animal.damId);
            }
          }
        } finally {
          stmt.free();
        }
      }
      frontier = nextFrontier;
    }

    return collected;
  }

  async queryPedigreeBranchAncestorsExist(
    animalIds: string[]
  ): Promise<Record<string, boolean>> {
    const out: Record<string, boolean> = {};
    const cleanIds = Array.from(new Set(animalIds.filter((id) => typeof id === 'string' && id.trim().length > 0)));
    if (cleanIds.length === 0) return out;
    await this.syncFromPersistedStorageIfStale();

    if (!this.db) {
      const byId = new Map<string, Animal>();
      for (const a of this.fallbackSnapshot?.animals ?? []) {
        byId.set(a.id, a);
      }
      for (const id of cleanIds) {
        const a = byId.get(id);
        if (!a) {
          out[id] = false;
          continue;
        }
        out[id] = Boolean(
          (a.sireId && byId.has(a.sireId)) ||
            (a.damId && byId.has(a.damId)) ||
            a.offloadedColdKey
        );
      }
      return out;
    }

    const parentRefs: Array<{ id: string; sireId: string; damId: string; archivedKey: string }> = [];
    const candidateParentIds = new Set<string>();

    for (let i = 0; i < cleanIds.length; i += 64) {
      const chunk = cleanIds.slice(i, i + 64);
      const placeholders = chunk.map(() => '?').join(', ');
      const stmt = this.db.prepare(
        `SELECT id, sire_id, dam_id, offloaded_cold_key FROM animals WHERE id IN (${placeholders})`
      );
      try {
        stmt.bind(chunk);
        while (stmt.step()) {
          const r = stmt.getAsObject() as {
            id?: unknown;
            sire_id?: unknown;
            dam_id?: unknown;
            offloaded_cold_key?: unknown;
          };
          const id = String(r.id || '');
          const sireId = String(r.sire_id || '');
          const damId = String(r.dam_id || '');
          const archivedKey = String(r.offloaded_cold_key || '');
          if (id) {
            parentRefs.push({ id, sireId, damId, archivedKey });
            if (sireId) candidateParentIds.add(sireId);
            if (damId) candidateParentIds.add(damId);
          }
        }
      } finally {
        stmt.free();
      }
    }

    const existingParents = new Set<string>();
    const parentIdArr = Array.from(candidateParentIds);
    for (let i = 0; i < parentIdArr.length; i += 64) {
      const chunk = parentIdArr.slice(i, i + 64);
      const placeholders = chunk.map(() => '?').join(', ');
      const stmt = this.db.prepare(
        `SELECT id FROM animals WHERE id IN (${placeholders})`
      );
      try {
        stmt.bind(chunk);
        while (stmt.step()) {
          const r = stmt.getAsObject() as { id?: unknown };
          const pid = String(r.id || '');
          if (pid) existingParents.add(pid);
        }
      } finally {
        stmt.free();
      }
    }

    for (const ref of parentRefs) {
      out[ref.id] = Boolean(
        (ref.sireId && existingParents.has(ref.sireId)) ||
          (ref.damId && existingParents.has(ref.damId)) ||
          ref.archivedKey
      );
    }
    return out;
  }
}
