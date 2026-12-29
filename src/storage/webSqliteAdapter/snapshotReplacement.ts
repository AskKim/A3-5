/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Replaces all saved records with one whole snapshot, and keeps the old database in memory if the save is refused.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Snapshot replacement seam for `WebSqliteAdapter`: `replaceSnapshot` and `replaceSnapshotLocked` rebuild rows in one transaction on a copy of the database, persist under the write lock, and refuse writes from an older build via `assertDatabaseNotNewerForWrite`.
 */

import type { Database } from 'sql.js';
import type { WorkspaceSnapshot } from '../../domain/models';
import { NEWER_DATABASE_RELOAD_SENTENCE, reportNewerDatabaseInOpenTab } from '../databaseChange';
import { runSqliteTransaction } from '../sqliteMutationHelpers';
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
} from '../sqliteRowWriters';
import type { SnapshotReaderDeps } from '../sqliteSnapshotReaders';
import { SQLITE_SCHEMA_VERSION, readSqliteUserVersion } from '../webSqliteSchema';
import { WebSqliteAdapterLoads } from './loads';

export abstract class WebSqliteAdapterSnapshotReplacement extends WebSqliteAdapterLoads {
  async replaceSnapshot(snapshot: WorkspaceSnapshot): Promise<void> {
    return this.withDbWriteLock(async () => {
      this.assertDatabaseNotNewerForWrite();
      await this.replaceSnapshotLocked(snapshot, 'replaceSnapshot');
    });
  }

  protected async replaceSnapshotLocked(
    snapshot: WorkspaceSnapshot,
    reason = 'replaceSnapshot'
  ): Promise<void> {
    if (!this.db) {
      const previousFallback = this.fallbackSnapshot;
      const existingById = new Map<string, string>();
      for (const prev of this.fallbackSnapshot?.animalPhotos ?? []) {
        if (prev.dataUrl) existingById.set(prev.id, prev.dataUrl);
      }
      const nextPhotos = (snapshot.animalPhotos ?? []).map((p) =>
        p.dataUrl ? p : { ...p, dataUrl: existingById.get(p.id) || p.thumbnailDataUrl || '' }
      );
      const nextSnap: WorkspaceSnapshot = { ...snapshot, animalPhotos: nextPhotos };
      this.fallbackSnapshot = nextSnap;
      try {
        await this.persistToDiskLocked(nextSnap, reason);
      } catch (err) {
        if ((err as { primaryCommitted?: unknown } | null)?.primaryCommitted !== true) {
          this.fallbackSnapshot = previousFallback;
        }
        throw err;
      }
      return;
    }

    const photos = snapshot.animalPhotos ?? [];
    const hasDehydratedPhoto = photos.some((p) => !p.dataUrl);
    const incomingPhotoIds = new Set(photos.map((p) => p.id));

    const db = this.db;
    let nextDb: Database | null = null;
    try {
      nextDb = new this.SQL!.Database(db.export());
      this.replaceSnapshotRows(nextDb, snapshot, photos, incomingPhotoIds);
      this.db = nextDb;
      await this.persistToDiskLocked(hasDehydratedPhoto ? undefined : snapshot, reason);
      try {
        db.close();
      } catch {
        // The old in-memory image is no longer used.
      }
    } catch (err) {
      if ((err as { primaryCommitted?: unknown } | null)?.primaryCommitted === true) {
        // The replacement is already on disk; keep nextDb as this tab's live database.
        try {
          db.close();
        } catch {
          // Ignore close error on the superseded database.
        }
        throw err;
      }
      // Keep the pre-replacement database if the disk write is refused.
      this.db = db;
      try {
        nextDb?.close();
      } catch {
        // Ignore close error on the rejected snapshot database.
      }
      throw err;
    }
  }

  private replaceSnapshotRows(
    db: Database,
    snapshot: WorkspaceSnapshot,
    photos: WorkspaceSnapshot['animalPhotos'],
    incomingPhotoIds: Set<string>
  ): void {
    runSqliteTransaction(db, (txDb) => {
      txDb.run('DELETE FROM workspace_settings;');
      txDb.run('DELETE FROM species_profiles;');
      txDb.run('DELETE FROM animals;');
      // Keep rows the incoming snapshot still names: upsertAnimalPhotoRow reads each matched
      // row's stored data_url inside this transaction, so a dehydrated photo keeps its full-res
      // payload without first loading the whole photo table into a map.
      const stalePhotoIds: string[] = [];
      const photoIdStmt = txDb.prepare('SELECT id FROM animal_photos');
      try {
        while (photoIdStmt.step()) {
          const id = String((photoIdStmt.getAsObject() as { id?: unknown }).id || '');
          if (id && !incomingPhotoIds.has(id)) stalePhotoIds.push(id);
        }
      } finally {
        photoIdStmt.free();
      }
      if (stalePhotoIds.length > 0) {
        const deletePhotoStmt = txDb.prepare('DELETE FROM animal_photos WHERE id = ?');
        try {
          for (const id of stalePhotoIds) {
            deletePhotoStmt.bind([id]);
            deletePhotoStmt.step();
            deletePhotoStmt.reset();
          }
        } finally {
          deletePhotoStmt.free();
        }
      }
      txDb.run('DELETE FROM cages;');
      txDb.run('DELETE FROM breedings;');
      txDb.run('DELETE FROM workspace_tasks;');
      txDb.run('DELETE FROM care_logs;');
      txDb.run('DELETE FROM shows;');
      txDb.run('DELETE FROM feed_batches;');
      txDb.run('DELETE FROM feed_allocations;');
      txDb.run('DELETE FROM ledger_entries;');
      txDb.run('DELETE FROM processing_logs;');
      txDb.run('DELETE FROM youth_project_books;');
      txDb.run('DELETE FROM client_contacts;');
      txDb.run('DELETE FROM waitlist_entries;');
      txDb.run('DELETE FROM animal_reservations;');
      txDb.run('DELETE FROM wool_harvests;');
      txDb.run('DELETE FROM mileage_logs;');
      txDb.run('DELETE FROM journal_entries;');
      txDb.run('DELETE FROM judge_clubs;');
      txDb.run('DELETE FROM judge_assignments;');
      txDb.run('DELETE FROM judge_expenses;');

      upsertSettingsRow(txDb, snapshot.settings);
      for (const sp of snapshot.speciesProfiles) upsertSpeciesRow(txDb, sp);
      for (const a of snapshot.animals) upsertAnimalRow(txDb, a);
      for (const p of photos) {
        upsertAnimalPhotoRow(txDb, p);
        // The old replace deleted every photo row first, so a blank incoming preview always won;
        // upsertAnimalPhotoRow would otherwise keep the stored preview for a blank incoming one.
        if (!p.thumbnailDataUrl) {
          txDb.run('UPDATE animal_photos SET thumbnail_data_url = ? WHERE id = ?', ['', p.id]);
        }
      }
      for (const c of snapshot.cages) upsertCageRow(txDb, c);
      for (const b of snapshot.breedings) upsertBreedingRow(txDb, b);
      for (const t of snapshot.tasks) upsertTaskRow(txDb, t);
      for (const l of snapshot.careLogs) upsertCareLogRow(txDb, l);
      for (const s of snapshot.shows) upsertShowRow(txDb, s);
      for (const fb of snapshot.feedBatches ?? []) upsertFeedBatchRow(txDb, fb);
      for (const fa of snapshot.feedAllocations ?? []) upsertFeedAllocationRow(txDb, fa);
      for (const le of snapshot.ledgerEntries ?? []) upsertLedgerEntryRow(txDb, le);
      for (const pl of snapshot.processingLogs ?? []) upsertProcessingLogRow(txDb, pl);
      for (const yp of snapshot.youthProjectBooks ?? []) upsertYouthProjectBookRow(txDb, yp);
      for (const cc of snapshot.clientContacts ?? []) upsertClientContactRow(txDb, cc);
      for (const wl of snapshot.waitlistEntries ?? []) upsertWaitlistEntryRow(txDb, wl);
      for (const ar of snapshot.animalReservations ?? []) upsertAnimalReservationRow(txDb, ar);
      for (const wh of snapshot.woolHarvests ?? []) upsertWoolHarvestRow(txDb, wh);
      for (const ml of snapshot.mileageLogs ?? []) upsertMileageLogRow(txDb, ml);
      for (const je of snapshot.journalEntries ?? []) upsertJournalEntryRow(txDb, je);
      for (const jc of snapshot.judgeClubs ?? []) upsertJudgeClubRow(txDb, jc);
      for (const ja of snapshot.judgeAssignments ?? []) upsertJudgeAssignmentRow(txDb, ja);
      for (const jx of snapshot.judgeExpenses ?? []) upsertJudgeExpenseRow(txDb, jx);
    });
  }

  protected snapshotReaderDeps(): SnapshotReaderDeps {
    return {
      safeParseJson: (raw, fallback, label) => this.safeParseJson(raw, fallback, label),
    };
  }

  /**
   * Refuses a write when the open database was stamped by a build newer than this one. The tab was
   * already open when the other copy migrated, so this is also where the reload notice is raised.
   */
  protected assertDatabaseNotNewerForWrite(): void {
    if (!this.db) return;
    const version = readSqliteUserVersion(this.db);
    if (version <= SQLITE_SCHEMA_VERSION) return;
    reportNewerDatabaseInOpenTab(version, SQLITE_SCHEMA_VERSION);
    throw new Error(NEWER_DATABASE_RELOAD_SENTENCE);
  }
}
