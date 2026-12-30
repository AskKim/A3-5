/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The entity writes every screen shares — one method per record type — with their SQLite and in-memory fallback branches in one place.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The entity-write half of `src/storage/webSqliteAdapter.ts`, moved verbatim (IMP-555): the shared
 * write helpers (`upsertFallbackList`, `saveEntity`, `saveEntityBatch`, `deleteEntity`), the
 * `mergeFallback*` photo/feed/receipt mergers and every `save*`/`delete*` `StorageAdapter` method.
 * `WebSqliteAdapter` extends this class, so the instance, the locking and the persistence path are
 * unchanged: the base declares `db`, `fallbackSnapshot` and `withLockedWrite` abstract and the
 * adapter keeps their implementations.
 */

import type { Database } from 'sql.js';
import {
  Animal,
  AnimalPhoto,
  AnimalReservation,
  WorkspaceSnapshot,
  JournalEntry,
  WorkspaceSettings,
  WorkspaceTask,
  BreedingRecord,
  CageLocation,
  CareLog,
  ClientContact,
  FeedAllocation,
  FeedBatch,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  LedgerEntry,
  MileageLog,
  ProcessingLog,
  ShowEvent,
  SpeciesProfile,
  WaitlistEntry,
  WoolHarvest,
  YouthProjectBook,
} from '../domain/models';
import { normalizeShowResults } from '@askkim/pedigree-shows/showResults';
import {
  upsertAnimalPhotoRow,
  upsertAnimalReservationRow,
  upsertAnimalRow,
  upsertBreedingRow,
  upsertCageRow,
  upsertCareLogRow,
  upsertClientContactRow,
  upsertFeedAllocationRow,
  upsertFeedBatchRow,
  upsertJournalEntryRow,
  upsertJudgeAssignmentRow,
  upsertJudgeClubRow,
  upsertJudgeExpenseRow,
  upsertLedgerEntryRow,
  upsertMileageLogRow,
  upsertProcessingLogRow,
  upsertSettingsRow,
  upsertShowRow,
  upsertSpeciesRow,
  upsertTaskRow,
  upsertWaitlistEntryRow,
  upsertWoolHarvestRow,
  upsertYouthProjectBookRow,
} from './sqliteRowWriters';
import {
  deleteRowsForIds,
  runSqliteTransaction,
  writeRowsInTransaction,
} from './sqliteMutationHelpers';

/** Older browsers the boot guard still accepts have no structuredClone; JSON is enough for the fallback. */
function cloneFallbackSnapshot(snapshot: WorkspaceSnapshot): WorkspaceSnapshot {
  if (typeof structuredClone === 'function') return structuredClone(snapshot);
  return JSON.parse(JSON.stringify(snapshot)) as WorkspaceSnapshot;
}


export abstract class WebSqliteEntityWrites {
  protected abstract db: Database | null;
  protected abstract fallbackSnapshot: WorkspaceSnapshot | null;

  protected abstract withLockedWrite(
    reason: string,
    mutate: () => void,
    mirrorSnapshot?: WorkspaceSnapshot,
    mirrorPatch?: (snapshot: WorkspaceSnapshot) => void
  ): Promise<void>;

  /**
   * Puts the in-memory database back to what is on disk after a refused save.
   * The disk image is the pre-save herd (a failed write is put back before it
   * reports), so reloading it is the rollback — no whole-image export before
   * every edit (batch 11: that export plus the persist export doubled the
   * image work of every save, and sql.js refuses to export inside the
   * transaction that would have made a savepoint span the persist).
   */
  protected abstract restoreDbFromDisk(): Promise<void>;

  /**
   * Runs one entity write and puts the in-memory copy back when the disk write is refused. A row
   * left in memory after a refused save would otherwise ride along with the next successful save.
   *
   * The mutation itself runs in one transaction envelope, so a mutate that
   * throws halfway leaves no partial rows; a persist that throws reloads the
   * disk image. Either way memory matches disk before the error surfaces.
   */
  private async withLockedWriteAndRollback(
    reason: string,
    mutate: () => void,
    mirrorSnapshot?: WorkspaceSnapshot,
    mirrorPatch?: (snapshot: WorkspaceSnapshot) => void
  ): Promise<void> {
    let beforeFallback: WorkspaceSnapshot | null = null;
    let mutated = false;
    try {
      await this.withLockedWrite(
        reason,
        () => {
          beforeFallback =
            !this.db && this.fallbackSnapshot ? cloneFallbackSnapshot(this.fallbackSnapshot) : null;
          if (this.db) {
            const db = this.db;
            runSqliteTransaction(db, () => mutate());
          } else {
            mutate();
          }
          mutated = true;
        },
        mirrorSnapshot,
        mirrorPatch
      );
    } catch (err) {
      if ((err as { primaryCommitted?: unknown } | null)?.primaryCommitted === true) {
        // The modified rows are on disk; keep memory matching them so a retry cannot revert them.
        throw err;
      }
      if (beforeFallback) {
        this.fallbackSnapshot = beforeFallback;
      } else if (mutated && this.db) {
        // The mutation committed in memory but the disk write refused it:
        // reload the disk image so the refused rows cannot ride along with
        // the next successful save.
        await this.restoreDbFromDisk();
      }
      throw err;
    }
  }

  private upsertFallbackList<T extends { id: string }>(
    list: T[] | undefined,
    items: readonly T[],
    mergeItem?: (incoming: T, existing?: T) => T,
    afterSort?: (next: T[]) => void
  ): T[] {
    const next = list ? [...list] : [];
    for (const item of items) {
      const idx = next.findIndex((x) => x.id === item.id);
      const resolved = mergeItem ? mergeItem(item, idx >= 0 ? next[idx] : undefined) : item;
      if (idx >= 0) next[idx] = resolved;
      else next.push(resolved);
    }
    if (afterSort) afterSort(next);
    return next;
  }


  private async saveEntity<T extends { id: string }>(
    reason: string,
    item: T,
    sqliteWrite: (db: Database, value: T) => void,
    fallbackWrite: (snap: WorkspaceSnapshot, value: T) => void
  ): Promise<void> {
    await this.withLockedWriteAndRollback(
      reason,
      () => {
        if (this.db) {
          sqliteWrite(this.db, item);
        } else if (this.fallbackSnapshot) {
          fallbackWrite(this.fallbackSnapshot, item);
        }
      },
      undefined,
      // The same write, applied to the cached mirror snapshot instead of
      // re-reading every table after the save (batch 11).
      (snap) => fallbackWrite(snap, item)
    );
  }

  private async saveEntityBatch<T extends { id: string }>(
    reason: string,
    items: T[],
    sqliteWrite: (db: Database, value: T) => void,
    fallbackWrite: (snap: WorkspaceSnapshot, values: T[]) => void
  ): Promise<void> {
    if (items.length === 0) return;
    await this.withLockedWriteAndRollback(
      reason,
      () => {
        if (this.db) {
          writeRowsInTransaction(this.db, items, sqliteWrite);
        } else if (this.fallbackSnapshot) {
          fallbackWrite(this.fallbackSnapshot, items);
        }
      },
      undefined,
      (snap) => fallbackWrite(snap, items)
    );
  }

  private async deleteEntity(
    reason: string,
    sqliteDelete: (db: Database) => void,
    fallbackDelete: (snap: WorkspaceSnapshot) => void
  ): Promise<void> {
    await this.withLockedWriteAndRollback(
      reason,
      () => {
        if (this.db) {
          sqliteDelete(this.db);
        } else if (this.fallbackSnapshot) {
          fallbackDelete(this.fallbackSnapshot);
        }
      },
      undefined,
      (snap) => fallbackDelete(snap)
    );
  }

  async saveSettings(settings: WorkspaceSettings): Promise<void> {
    await this.withLockedWriteAndRollback(
      'saveSettings',
      () => {
        if (this.db) {
          upsertSettingsRow(this.db, settings);
        } else if (this.fallbackSnapshot) {
          this.fallbackSnapshot.settings = settings;
        }
      },
      undefined,
      (snap) => {
        snap.settings = settings;
      }
    );
  }

  async saveSpeciesProfile(profile: SpeciesProfile): Promise<void> {
    await this.saveEntity(
      'saveSpeciesProfile',
      profile,
      upsertSpeciesRow,
      (snap, sp) => {
        snap.speciesProfiles = this.upsertFallbackList(
          snap.speciesProfiles,
          [sp],
          undefined,
          (list) =>
            list.sort(
              (a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999) || a.name.localeCompare(b.name)
            )
        );
      }
    );
  }

  async saveSpeciesProfilesBatch(profiles: SpeciesProfile[]): Promise<void> {
    await this.saveEntityBatch(
      'saveSpeciesProfilesBatch',
      profiles,
      upsertSpeciesRow,
      (snap, items) => {
        snap.speciesProfiles = this.upsertFallbackList(
          snap.speciesProfiles,
          items,
          undefined,
          (list) =>
            list.sort(
              (a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999) || a.name.localeCompare(b.name)
            )
        );
      }
    );
  }

  async deleteSpeciesProfile(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteSpeciesProfile',
      (db) => db.run('DELETE FROM species_profiles WHERE id = ?', [id]),
      (snap) => {
        snap.speciesProfiles = snap.speciesProfiles.filter((p) => p.id !== id);
      }
    );
  }

  async saveAnimal(animal: Animal): Promise<void> {
    await this.saveEntity('saveAnimal', animal, upsertAnimalRow, (snap, a) => {
      snap.animals = this.upsertFallbackList(snap.animals, [a]);
    });
  }

  async saveAnimalsBatch(animals: Animal[]): Promise<void> {
    await this.saveEntityBatch('saveAnimalsBatch', animals, upsertAnimalRow, (snap, items) => {
      snap.animals = this.upsertFallbackList(snap.animals, items);
    });
  }

  async deleteAnimal(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteAnimal',
      (db) => {
        db.run('DELETE FROM animals WHERE id = ?', [id]);
        db.run('DELETE FROM animal_photos WHERE animal_id = ?', [id]);
        db.run('DELETE FROM care_logs WHERE animal_id = ?', [id]);
        db.run('DELETE FROM wool_harvests WHERE animal_id = ?', [id]);
        db.run('DELETE FROM animal_reservations WHERE animal_id = ?', [id]);
      },
      (snap) => {
        snap.animals = snap.animals.filter((a) => a.id !== id);
        snap.animalPhotos = (snap.animalPhotos || []).filter((p) => p.animalId !== id);
        snap.careLogs = snap.careLogs.filter((l) => l.animalId !== id);
        snap.woolHarvests = (snap.woolHarvests || []).filter((w) => w.animalId !== id);
        snap.animalReservations = (snap.animalReservations || []).filter((r) => r.animalId !== id);
      }
    );
  }

  async deleteAnimalsBatch(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    await this.withLockedWriteAndRollback('deleteAnimalsBatch', () => {
      if (this.db) {
        deleteRowsForIds(this.db, ids, () => [
          'DELETE FROM animals WHERE id = ?',
          'DELETE FROM animal_photos WHERE animal_id = ?',
          'DELETE FROM care_logs WHERE animal_id = ?',
          'DELETE FROM wool_harvests WHERE animal_id = ?',
          'DELETE FROM animal_reservations WHERE animal_id = ?',
        ]);
      } else if (this.fallbackSnapshot) {
        this.fallbackSnapshot.animals = this.fallbackSnapshot.animals.filter((a) => !idSet.has(a.id));
        this.fallbackSnapshot.animalPhotos = (this.fallbackSnapshot.animalPhotos || []).filter(
          (p) => !idSet.has(p.animalId)
        );
        this.fallbackSnapshot.careLogs = this.fallbackSnapshot.careLogs.filter(
          (l) => !idSet.has(l.animalId)
        );
        this.fallbackSnapshot.woolHarvests = (this.fallbackSnapshot.woolHarvests || []).filter(
          (w) => !idSet.has(w.animalId)
        );
        this.fallbackSnapshot.animalReservations = (
          this.fallbackSnapshot.animalReservations || []
        ).filter((r) => !r.animalId || !idSet.has(r.animalId));
      }
    });
  }

  async replaceAnimalsWithStubsBatch(stubs: Animal[]): Promise<void> {
    if (stubs.length === 0) return;
    const ids = stubs.map((a) => a.id);
    const idSet = new Set(ids);
    await this.withLockedWriteAndRollback('replaceAnimalsWithStubsBatch', () => {
      if (this.db) {
        // One locked write persists both halves together; no delete-then-stub gap reaches disk.
        writeRowsInTransaction(this.db, stubs, upsertAnimalRow);
        deleteRowsForIds(this.db, ids, () => [
          'DELETE FROM animal_photos WHERE animal_id = ?',
          'DELETE FROM care_logs WHERE animal_id = ?',
          'DELETE FROM wool_harvests WHERE animal_id = ?',
          'DELETE FROM animal_reservations WHERE animal_id = ?',
        ]);
      } else if (this.fallbackSnapshot) {
        const snap = this.fallbackSnapshot;
        const drop = <T extends { animalId?: string }>(list: T[] | undefined) =>
          (list || []).filter((x) => !x.animalId || !idSet.has(x.animalId));
        snap.animals = this.upsertFallbackList(snap.animals, stubs);
        snap.animalPhotos = drop(snap.animalPhotos);
        snap.careLogs = drop(snap.careLogs);
        snap.woolHarvests = drop(snap.woolHarvests);
        snap.animalReservations = drop(snap.animalReservations);
      }
    });
  }

  private mergeFallbackPhoto(photo: AnimalPhoto, existing?: AnimalPhoto): AnimalPhoto {
    if (!existing) return photo;
    const dataUrl = photo.dataUrl || existing.dataUrl;
    const thumbnailDataUrl = photo.thumbnailDataUrl || existing.thumbnailDataUrl;
    return dataUrl === photo.dataUrl && thumbnailDataUrl === photo.thumbnailDataUrl
      ? photo
      : { ...photo, dataUrl, thumbnailDataUrl };
  }

  async saveAnimalPhoto(photo: AnimalPhoto): Promise<void> {
    await this.saveEntity('saveAnimalPhoto', photo, upsertAnimalPhotoRow, (snap, p) => {
      snap.animalPhotos = this.upsertFallbackList(snap.animalPhotos, [p], (inc, prev) =>
        this.mergeFallbackPhoto(inc, prev)
      );
    });
  }

  async saveAnimalPhotosBatch(photos: AnimalPhoto[]): Promise<void> {
    await this.saveEntityBatch('saveAnimalPhotosBatch', photos, upsertAnimalPhotoRow, (snap, items) => {
      snap.animalPhotos = this.upsertFallbackList(snap.animalPhotos, items, (inc, prev) =>
        this.mergeFallbackPhoto(inc, prev)
      );
    });
  }

  async deleteAnimalPhoto(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteAnimalPhoto',
      (db) => db.run('DELETE FROM animal_photos WHERE id = ?', [id]),
      (snap) => {
        snap.animalPhotos = (snap.animalPhotos || []).filter((p) => p.id !== id);
      }
    );
  }

  /** One write for a list of photo ids, so clearing a photo-heavy set is one image, not N. */
  async deleteAnimalPhotosBatch(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    await this.withLockedWriteAndRollback('deleteAnimalPhotosBatch', () => {
      if (this.db) {
        deleteRowsForIds(this.db, ids, () => ['DELETE FROM animal_photos WHERE id = ?']);
      } else if (this.fallbackSnapshot) {
        this.fallbackSnapshot.animalPhotos = (this.fallbackSnapshot.animalPhotos || []).filter(
          (p) => !idSet.has(p.id)
        );
      }
    });
  }

  async saveCage(cage: CageLocation): Promise<void> {
    // The pen label is a sign in the barn: a trailing space is invisible on screen and shows up
    // when the label is read back or printed, so it is trimmed on the one path every save takes.
    const trimmed: CageLocation = { ...cage, label: (cage.label ?? '').trim() };
    await this.saveEntity('saveCage', trimmed, upsertCageRow, (snap, c) => {
      snap.cages = this.upsertFallbackList(snap.cages, [c]);
    });
  }

  async deleteCage(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteCage',
      (db) => db.run('DELETE FROM cages WHERE id = ?', [id]),
      (snap) => {
        snap.cages = snap.cages.filter((c) => c.id !== id);
      }
    );
  }

  async saveBreeding(breeding: BreedingRecord): Promise<void> {
    await this.saveEntity('saveBreeding', breeding, upsertBreedingRow, (snap, b) => {
      snap.breedings = this.upsertFallbackList(snap.breedings, [b]);
    });
  }

  /**
   * One verified write for a pairing with its new quick parents and cascaded chores. The same
   * rows are written in one transaction, so a paired save exports and writes the database image
   * once instead of once per table.
   */
  async saveBreedingWithTasks(
    breeding: BreedingRecord,
    animals: Animal[],
    tasks: WorkspaceTask[],
    mirrorSnapshot?: WorkspaceSnapshot
  ): Promise<void> {
    await this.withLockedWriteAndRollback(
      'saveBreedingWithTasks',
      () => {
        if (this.db) {
          runSqliteTransaction(this.db, (txDb) => {
            for (const animal of animals) upsertAnimalRow(txDb, animal);
            upsertBreedingRow(txDb, breeding);
            for (const task of tasks) upsertTaskRow(txDb, task);
          });
        } else if (this.fallbackSnapshot) {
          const snap = this.fallbackSnapshot;
          if (animals.length > 0) snap.animals = this.upsertFallbackList(snap.animals, animals);
          snap.breedings = this.upsertFallbackList(snap.breedings, [breeding]);
          if (tasks.length > 0) snap.tasks = this.upsertFallbackList(snap.tasks, tasks);
        }
      },
      mirrorSnapshot
    );
  }

  /**
   * One write for a list of litters. The stress page needs it: a per-row loop exported and wrote the
   * whole database once per row, which is the square of the row count on disk.
   */
  async saveBreedingsBatch(breedings: BreedingRecord[]): Promise<void> {
    await this.saveEntityBatch('saveBreedingsBatch', breedings, upsertBreedingRow, (snap, items) => {
      snap.breedings = this.upsertFallbackList(snap.breedings, items);
    });
  }

  async deleteBreeding(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteBreeding',
      (db) => {
        db.run('DELETE FROM breedings WHERE id = ?', [id]);
        db.run('DELETE FROM workspace_tasks WHERE linked_breeding_id = ?', [id]);
        db.run('DELETE FROM animal_reservations WHERE breeding_id = ?', [id]);
      },
      (snap) => {
        snap.breedings = snap.breedings.filter((b) => b.id !== id);
        snap.tasks = snap.tasks.filter((t) => t.linkedBreedingId !== id);
        snap.animalReservations = (snap.animalReservations || []).filter(
          (r) => r.breedingId !== id
        );
      }
    );
  }

  /** One write for a list of litter ids, with the same task cascade as the single delete. */
  async deleteBreedingsBatch(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    await this.withLockedWriteAndRollback('deleteBreedingsBatch', () => {
      if (this.db) {
        deleteRowsForIds(this.db, ids, () => [
          'DELETE FROM breedings WHERE id = ?',
          'DELETE FROM workspace_tasks WHERE linked_breeding_id = ?',
          'DELETE FROM animal_reservations WHERE breeding_id = ?',
        ]);
      } else if (this.fallbackSnapshot) {
        this.fallbackSnapshot.breedings = this.fallbackSnapshot.breedings.filter(
          (b) => !idSet.has(b.id)
        );
        this.fallbackSnapshot.tasks = this.fallbackSnapshot.tasks.filter(
          (t) => !t.linkedBreedingId || !idSet.has(t.linkedBreedingId)
        );
        this.fallbackSnapshot.animalReservations = (
          this.fallbackSnapshot.animalReservations || []
        ).filter((r) => !r.breedingId || !idSet.has(r.breedingId));
      }
    });
  }

  async saveTask(task: WorkspaceTask): Promise<void> {
    await this.saveEntity('saveTask', task, upsertTaskRow, (snap, t) => {
      snap.tasks = this.upsertFallbackList(snap.tasks, [t]);
    });
  }

  async saveTasksBatch(tasks: WorkspaceTask[]): Promise<void> {
    await this.saveEntityBatch('saveTasksBatch', tasks, upsertTaskRow, (snap, items) => {
      snap.tasks = this.upsertFallbackList(snap.tasks, items);
    });
  }

  async deleteTask(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteTask',
      (db) => db.run('DELETE FROM workspace_tasks WHERE id = ?', [id]),
      (snap) => {
        snap.tasks = snap.tasks.filter((t) => t.id !== id);
      }
    );
  }

  async deleteTasksBatch(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    await this.withLockedWriteAndRollback('deleteTasksBatch', () => {
      if (this.db) {
        deleteRowsForIds(this.db, ids, () => ['DELETE FROM workspace_tasks WHERE id = ?']);
      } else if (this.fallbackSnapshot) {
        this.fallbackSnapshot.tasks = this.fallbackSnapshot.tasks.filter((t) => !idSet.has(t.id));
      }
    });
  }

  async saveCareLog(log: CareLog): Promise<void> {
    await this.saveEntity('saveCareLog', log, upsertCareLogRow, (snap, l) => {
      snap.careLogs = this.upsertFallbackList(snap.careLogs, [l]);
    });
  }

  /**
   * One verified write for a care log and the animal weight it changes. The same two rows are
   * written in one transaction, so the save exports and writes the database image once.
   */
  async saveCareLogWithAnimal(
    log: CareLog,
    animal?: Animal,
    mirrorSnapshot?: WorkspaceSnapshot
  ): Promise<void> {
    await this.withLockedWriteAndRollback(
      'saveCareLogWithAnimal',
      () => {
        if (this.db) {
          runSqliteTransaction(this.db, (txDb) => {
            upsertCareLogRow(txDb, log);
            if (animal) upsertAnimalRow(txDb, animal);
          });
        } else if (this.fallbackSnapshot) {
          const snap = this.fallbackSnapshot;
          snap.careLogs = this.upsertFallbackList(snap.careLogs, [log]);
          if (animal) snap.animals = this.upsertFallbackList(snap.animals, [animal]);
        }
      },
      mirrorSnapshot
    );
  }

  async saveCareLogsBatch(logs: CareLog[]): Promise<void> {
    await this.saveEntityBatch('saveCareLogsBatch', logs, upsertCareLogRow, (snap, items) => {
      snap.careLogs = this.upsertFallbackList(snap.careLogs, items);
    });
  }

  async deleteCareLog(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteCareLog',
      (db) => db.run('DELETE FROM care_logs WHERE id = ?', [id]),
      (snap) => {
        snap.careLogs = snap.careLogs.filter((l) => l.id !== id);
      }
    );
  }

  async saveShow(show: ShowEvent): Promise<void> {
    const cleanResults = normalizeShowResults(show.results ?? [], { dropEmpty: false });
    const normalizedShow: ShowEvent = {
      ...show,
      results: cleanResults.length > 0 ? cleanResults : undefined,
    };
    await this.saveEntity('saveShow', normalizedShow, upsertShowRow, (snap, s) => {
      snap.shows = this.upsertFallbackList(snap.shows, [s]);
    });
  }

  async deleteShow(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteShow',
      (db) => db.run('DELETE FROM shows WHERE id = ?', [id]),
      (snap) => {
        snap.shows = snap.shows.filter((s) => s.id !== id);
      }
    );
  }

  private mergeFallbackFeedBatch(batch: FeedBatch, existing?: FeedBatch): FeedBatch {
    return !batch.tagPhotoDataUrl &&
      batch.tagPhotoThumbnailDataUrl &&
      !batch.tagPhotoPurgedAtIso &&
      existing?.tagPhotoDataUrl
      ? { ...batch, tagPhotoDataUrl: existing.tagPhotoDataUrl }
      : batch;
  }

  async saveFeedBatch(batch: FeedBatch): Promise<void> {
    await this.saveEntity('saveFeedBatch', batch, upsertFeedBatchRow, (snap, fb) => {
      snap.feedBatches = this.upsertFallbackList(snap.feedBatches, [fb], (inc, prev) =>
        this.mergeFallbackFeedBatch(inc, prev)
      );
    });
  }

  async saveFeedBatchesBatch(batches: FeedBatch[]): Promise<void> {
    await this.saveEntityBatch('saveFeedBatchesBatch', batches, upsertFeedBatchRow, (snap, items) => {
      snap.feedBatches = this.upsertFallbackList(snap.feedBatches, items, (inc, prev) =>
        this.mergeFallbackFeedBatch(inc, prev)
      );
    });
  }

  async deleteFeedBatch(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteFeedBatch',
      (db) => {
        db.run('DELETE FROM feed_batches WHERE id = ?', [id]);
        db.run('DELETE FROM feed_allocations WHERE feed_batch_id = ?', [id]);
      },
      (snap) => {
        snap.feedBatches = (snap.feedBatches ?? []).filter((f) => f.id !== id);
        snap.feedAllocations = (snap.feedAllocations ?? []).filter((fa) => fa.feedBatchId !== id);
      }
    );
  }

  async saveFeedAllocation(allocation: FeedAllocation): Promise<void> {
    await this.saveEntity('saveFeedAllocation', allocation, upsertFeedAllocationRow, (snap, fa) => {
      snap.feedAllocations = this.upsertFallbackList(snap.feedAllocations, [fa]);
    });
  }

  async deleteFeedAllocation(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteFeedAllocation',
      (db) => db.run('DELETE FROM feed_allocations WHERE id = ?', [id]),
      (snap) => {
        snap.feedAllocations = (snap.feedAllocations ?? []).filter((fa) => fa.id !== id);
      }
    );
  }

  private mergeFallbackLedgerEntry(entry: LedgerEntry, existing?: LedgerEntry): LedgerEntry {
    return !entry.receiptPhotoDataUrl &&
      entry.receiptPhotoThumbnailDataUrl &&
      existing?.receiptPhotoDataUrl
      ? { ...entry, receiptPhotoDataUrl: existing.receiptPhotoDataUrl }
      : entry;
  }

  async saveLedgerEntry(entry: LedgerEntry): Promise<void> {
    await this.saveEntity('saveLedgerEntry', entry, upsertLedgerEntryRow, (snap, le) => {
      snap.ledgerEntries = this.upsertFallbackList(snap.ledgerEntries, [le], (inc, prev) =>
        this.mergeFallbackLedgerEntry(inc, prev)
      );
    });
  }

  async saveLedgerEntriesBatch(entries: LedgerEntry[]): Promise<void> {
    await this.saveEntityBatch(
      'saveLedgerEntriesBatch',
      entries,
      upsertLedgerEntryRow,
      (snap, items) => {
        snap.ledgerEntries = this.upsertFallbackList(snap.ledgerEntries, items, (inc, prev) =>
          this.mergeFallbackLedgerEntry(inc, prev)
        );
      }
    );
  }

  async deleteLedgerEntry(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteLedgerEntry',
      (db) => db.run('DELETE FROM ledger_entries WHERE id = ?', [id]),
      (snap) => {
        snap.ledgerEntries = (snap.ledgerEntries ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveProcessingLog(log: ProcessingLog): Promise<void> {
    await this.saveEntity('saveProcessingLog', log, upsertProcessingLogRow, (snap, pl) => {
      snap.processingLogs = this.upsertFallbackList(snap.processingLogs, [pl]);
    });
  }

  async saveProcessingLogsBatch(logs: ProcessingLog[]): Promise<void> {
    await this.saveEntityBatch(
      'saveProcessingLogsBatch',
      logs,
      upsertProcessingLogRow,
      (snap, items) => {
        snap.processingLogs = this.upsertFallbackList(snap.processingLogs, items);
      }
    );
  }

  async deleteProcessingLog(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteProcessingLog',
      (db) => db.run('DELETE FROM processing_logs WHERE id = ?', [id]),
      (snap) => {
        snap.processingLogs = (snap.processingLogs ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveYouthProjectBook(project: YouthProjectBook): Promise<void> {
    await this.saveEntity(
      'saveYouthProjectBook',
      project,
      upsertYouthProjectBookRow,
      (snap, yp) => {
        snap.youthProjectBooks = this.upsertFallbackList(snap.youthProjectBooks, [yp]);
      }
    );
  }

  async saveYouthProjectBooksBatch(projects: YouthProjectBook[]): Promise<void> {
    await this.saveEntityBatch(
      'saveYouthProjectBooksBatch',
      projects,
      upsertYouthProjectBookRow,
      (snap, items) => {
        snap.youthProjectBooks = this.upsertFallbackList(snap.youthProjectBooks, items);
      }
    );
  }

  async deleteYouthProjectBook(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteYouthProjectBook',
      (db) => db.run('DELETE FROM youth_project_books WHERE id = ?', [id]),
      (snap) => {
        snap.youthProjectBooks = (snap.youthProjectBooks ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveClientContact(client: ClientContact): Promise<void> {
    await this.saveEntity('saveClientContact', client, upsertClientContactRow, (snap, cc) => {
      snap.clientContacts = this.upsertFallbackList(snap.clientContacts, [cc]);
    });
  }

  async saveClientContactsBatch(clients: ClientContact[]): Promise<void> {
    await this.saveEntityBatch(
      'saveClientContactsBatch',
      clients,
      upsertClientContactRow,
      (snap, items) => {
        snap.clientContacts = this.upsertFallbackList(snap.clientContacts, items);
      }
    );
  }

  async deleteClientContact(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteClientContact',
      (db) => db.run('DELETE FROM client_contacts WHERE id = ?', [id]),
      (snap) => {
        snap.clientContacts = (snap.clientContacts ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveWaitlistEntry(entry: WaitlistEntry): Promise<void> {
    await this.saveEntity('saveWaitlistEntry', entry, upsertWaitlistEntryRow, (snap, wl) => {
      snap.waitlistEntries = this.upsertFallbackList(snap.waitlistEntries, [wl]);
    });
  }

  async saveWaitlistEntriesBatch(entries: WaitlistEntry[]): Promise<void> {
    await this.saveEntityBatch(
      'saveWaitlistEntriesBatch',
      entries,
      upsertWaitlistEntryRow,
      (snap, items) => {
        snap.waitlistEntries = this.upsertFallbackList(snap.waitlistEntries, items);
      }
    );
  }

  async deleteWaitlistEntry(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteWaitlistEntry',
      (db) => db.run('DELETE FROM waitlist_entries WHERE id = ?', [id]),
      (snap) => {
        snap.waitlistEntries = (snap.waitlistEntries ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveAnimalReservation(reservation: AnimalReservation): Promise<void> {
    await this.saveEntity(
      'saveAnimalReservation',
      reservation,
      upsertAnimalReservationRow,
      (snap, ar) => {
        snap.animalReservations = this.upsertFallbackList(snap.animalReservations, [ar]);
      }
    );
  }

  async saveAnimalReservationsBatch(reservations: AnimalReservation[]): Promise<void> {
    await this.saveEntityBatch(
      'saveAnimalReservationsBatch',
      reservations,
      upsertAnimalReservationRow,
      (snap, items) => {
        snap.animalReservations = this.upsertFallbackList(snap.animalReservations, items);
      }
    );
  }

  async deleteAnimalReservation(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteAnimalReservation',
      (db) => db.run('DELETE FROM animal_reservations WHERE id = ?', [id]),
      (snap) => {
        snap.animalReservations = (snap.animalReservations ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveWoolHarvest(harvest: WoolHarvest): Promise<void> {
    await this.saveEntity('saveWoolHarvest', harvest, upsertWoolHarvestRow, (snap, wh) => {
      snap.woolHarvests = this.upsertFallbackList(snap.woolHarvests, [wh]);
    });
  }

  async saveWoolHarvestsBatch(harvests: WoolHarvest[]): Promise<void> {
    await this.saveEntityBatch(
      'saveWoolHarvestsBatch',
      harvests,
      upsertWoolHarvestRow,
      (snap, items) => {
        snap.woolHarvests = this.upsertFallbackList(snap.woolHarvests, items);
      }
    );
  }

  async deleteWoolHarvest(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteWoolHarvest',
      (db) => db.run('DELETE FROM wool_harvests WHERE id = ?', [id]),
      (snap) => {
        snap.woolHarvests = (snap.woolHarvests ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveMileageLog(log: MileageLog): Promise<void> {
    await this.saveEntity('saveMileageLog', log, upsertMileageLogRow, (snap, ml) => {
      snap.mileageLogs = this.upsertFallbackList(snap.mileageLogs, [ml]);
    });
  }

  async saveMileageLogsBatch(logs: MileageLog[]): Promise<void> {
    await this.saveEntityBatch('saveMileageLogsBatch', logs, upsertMileageLogRow, (snap, items) => {
      snap.mileageLogs = this.upsertFallbackList(snap.mileageLogs, items);
    });
  }

  async deleteMileageLog(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteMileageLog',
      (db) => db.run('DELETE FROM mileage_logs WHERE id = ?', [id]),
      (snap) => {
        snap.mileageLogs = (snap.mileageLogs ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveJournalEntry(entry: JournalEntry): Promise<void> {
    await this.saveEntity('saveJournalEntry', entry, upsertJournalEntryRow, (snap, je) => {
      snap.journalEntries = this.upsertFallbackList(snap.journalEntries, [je]);
    });
  }

  async saveJournalEntriesBatch(entries: JournalEntry[]): Promise<void> {
    await this.saveEntityBatch(
      'saveJournalEntriesBatch',
      entries,
      upsertJournalEntryRow,
      (snap, items) => {
        snap.journalEntries = this.upsertFallbackList(snap.journalEntries, items);
      }
    );
  }

  async deleteJournalEntry(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteJournalEntry',
      (db) => db.run('DELETE FROM journal_entries WHERE id = ?', [id]),
      (snap) => {
        snap.journalEntries = (snap.journalEntries ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveJudgeClub(club: JudgeClubContact): Promise<void> {
    await this.saveEntity('saveJudgeClub', club, upsertJudgeClubRow, (snap, jc) => {
      snap.judgeClubs = this.upsertFallbackList(snap.judgeClubs, [jc]);
    });
  }

  async saveJudgeClubsBatch(clubs: JudgeClubContact[]): Promise<void> {
    await this.saveEntityBatch('saveJudgeClubsBatch', clubs, upsertJudgeClubRow, (snap, items) => {
      snap.judgeClubs = this.upsertFallbackList(snap.judgeClubs, items);
    });
  }

  async deleteJudgeClub(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteJudgeClub',
      (db) => db.run('DELETE FROM judge_clubs WHERE id = ?', [id]),
      (snap) => {
        snap.judgeClubs = (snap.judgeClubs ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveJudgeAssignment(assignment: JudgeAssignment): Promise<void> {
    await this.saveEntity(
      'saveJudgeAssignment',
      assignment,
      upsertJudgeAssignmentRow,
      (snap, ja) => {
        snap.judgeAssignments = this.upsertFallbackList(snap.judgeAssignments, [ja]);
      }
    );
  }

  async saveJudgeAssignmentsBatch(assignments: JudgeAssignment[]): Promise<void> {
    await this.saveEntityBatch(
      'saveJudgeAssignmentsBatch',
      assignments,
      upsertJudgeAssignmentRow,
      (snap, items) => {
        snap.judgeAssignments = this.upsertFallbackList(snap.judgeAssignments, items);
      }
    );
  }

  async deleteJudgeAssignment(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteJudgeAssignment',
      (db) => db.run('DELETE FROM judge_assignments WHERE id = ?', [id]),
      (snap) => {
        snap.judgeAssignments = (snap.judgeAssignments ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveJudgeExpense(expense: JudgeExpense): Promise<void> {
    await this.saveEntity('saveJudgeExpense', expense, upsertJudgeExpenseRow, (snap, jx) => {
      snap.judgeExpenses = this.upsertFallbackList(snap.judgeExpenses, [jx]);
    });
  }

  async saveJudgeExpensesBatch(expenses: JudgeExpense[]): Promise<void> {
    await this.saveEntityBatch(
      'saveJudgeExpensesBatch',
      expenses,
      upsertJudgeExpenseRow,
      (snap, items) => {
        snap.judgeExpenses = this.upsertFallbackList(snap.judgeExpenses, items);
      }
    );
  }

  async deleteJudgeExpense(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteJudgeExpense',
      (db) => db.run('DELETE FROM judge_expenses WHERE id = ?', [id]),
      (snap) => {
        snap.judgeExpenses = (snap.judgeExpenses ?? []).filter((x) => x.id !== id);
      }
    );
  }
}
