/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Exports, inspects and imports the whole local database file as bytes, with a seal check, and can reset the connection or rebuild the database empty.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Raw byte seam for `WebSqliteAdapter`: sealed SQLite export, validated preview, import with rollback on write failure, duplicate-mirror release, connection reset and clean rebuild.
 */

import {
  checkSqliteBackupSeal,
  sealSqliteBackupBytes,
  SQLITE_BACKUP_SEAL_MISMATCH_ERROR,
  stripSqliteBackupSeal,
} from '../../domain/backupIntegrity';
import { validateSqliteFileHeader } from '../../domain/inputSanitization';
import type { WorkspaceSnapshot } from '../../domain/models';
import { capSnapshotThumbnails } from '../photoHydration';
import { clearDatabaseBytes } from '../databaseStore';
import { IDB_FALLBACK_SNAPSHOT_KEY, idbDelete } from '../sqliteIdbPersistence';
import { readSnapshotFromDatabase } from '../sqliteSnapshotReaders';
import { getSafeIndexedDb, isIndexedDbBlockedError } from '../storageProbes';
import type { SnapshotLoadOptions } from '../storageAdapter';
import { createSqlJsStatic } from '../webSqliteRuntime';
import {
  applySchemaMigrations,
  assertDatabaseIsAppBackup,
  assertDatabaseNotFromFuture,
} from '../webSqliteSchema';
import { WebSqliteAdapterSnapshotReplacement } from './snapshotReplacement';
import { repairSchemaAndLog } from './shared';

const SQLITE_WASM_UNAVAILABLE_MESSAGE = 'SQLite WebAssembly engine is not available in this browser.';

export abstract class WebSqliteAdapterRawBytes extends WebSqliteAdapterSnapshotReplacement {
  /**
   * Deletes the JSON fallback mirror: a second whole-workspace copy, photo text included, that the
   * next write regenerates. The primary database and the rolling vault are not touched. Used by the
   * Storage Stress page's Clear, which otherwise freed the rows but not their bytes.
   */
  async releaseDuplicateMirror(): Promise<void> {
    await idbDelete(IDB_FALLBACK_SNAPSHOT_KEY);
  }

  async exportRawSqliteBytes(): Promise<Uint8Array | null> {
    return this.withDbWriteLock(async () => {
      await this.syncFromPersistedStorageIfStaleLocked();
      if (!this.db) return null;
      return sealSqliteBackupBytes(this.db.export());
    });
  }

  async inspectRawSqliteBytes(
    bytes: Uint8Array,
    options?: SnapshotLoadOptions
  ): Promise<WorkspaceSnapshot> {
    const headerCheck = validateSqliteFileHeader(bytes);
    if (!headerCheck.ok) {
      throw new Error(headerCheck.error);
    }
    if (checkSqliteBackupSeal(bytes) === 'mismatch') {
      throw new Error(SQLITE_BACKUP_SEAL_MISMATCH_ERROR);
    }
    const readableBytes = stripSqliteBackupSeal(bytes);
    if (!this.SQL) {
      this.SQL = await createSqlJsStatic();
    }
    if (!this.SQL) {
      throw new Error(SQLITE_WASM_UNAVAILABLE_MESSAGE);
    }
    const tempDb = new this.SQL.Database(readableBytes);
    try {
      assertDatabaseNotFromFuture(tempDb);
      assertDatabaseIsAppBackup(tempDb);
      applySchemaMigrations(tempDb);
      repairSchemaAndLog(tempDb);
      const inspected = readSnapshotFromDatabase(tempDb, options, this.snapshotReaderDeps());
      // The pre-import preview is a lightweight snapshot like any other: the restore screen must
      // not materialise one preview per photo of a 500-photo database it has not accepted yet.
      return options?.lightweightPhotos
        ? capSnapshotThumbnails(inspected, this.getSnapshotThumbnailBudgetChars())
        : inspected;
    } finally {
      try {
        tempDb.close();
      } catch {
        // Ignore close error on inspection database
      }
    }
  }

  async importRawSqliteBytes(
    bytes: Uint8Array,
    options?: SnapshotLoadOptions
  ): Promise<WorkspaceSnapshot> {
    return this.withDbWriteLock(async () => {
      if (!this.SQL) {
        this.SQL = await createSqlJsStatic();
      }
      if (!this.SQL) {
        throw new Error(SQLITE_WASM_UNAVAILABLE_MESSAGE);
      }
      const headerCheck = validateSqliteFileHeader(bytes);
      if (!headerCheck.ok) {
        throw new Error(headerCheck.error);
      }
      if (checkSqliteBackupSeal(bytes) === 'mismatch') {
        throw new Error(SQLITE_BACKUP_SEAL_MISMATCH_ERROR);
      }
      const readableBytes = stripSqliteBackupSeal(bytes);
      const importedDb = new this.SQL.Database(readableBytes);
      try {
        assertDatabaseNotFromFuture(importedDb);
        assertDatabaseIsAppBackup(importedDb);
      } catch (guardErr) {
        try {
          importedDb.close();
        } catch {
          // Ignore close error on the rejected database
        }
        throw guardErr;
      }
      try {
        applySchemaMigrations(importedDb);
        repairSchemaAndLog(importedDb);
      } catch (migErr) {
        try { importedDb.close(); } catch { /* dropped either way */ }
        throw migErr;
      }
      // The import's working copy is the instance until its write holds. A write that fails puts the
      // keeper's own database back, so no later save can commit the file they were told did not load.
      const previousDb = this.db;
      const previousFallback = this.fallbackSnapshot;
      this.db = importedDb;
      this.fallbackSnapshot = null;
      try {
        // The imported workspace is read before its image is written: only an image this app can
        // read back may become the saved store, so a read that throws cannot leave the keeper's
        // herd replaced by half an import.
        const importedSnapshot = this.loadSnapshotUnlocked(options, 'snapshot');
        await this.persistToDiskLocked(undefined, 'importRawSqliteBytes');
        if (previousDb) {
          try {
            previousDb.close();
          } catch {
            // Ignore close error on superseded DB
          }
        }
        return importedSnapshot;
      } catch (err) {
        if ((err as { primaryCommitted?: unknown } | null)?.primaryCommitted === true) {
          if (previousDb) {
            try {
              previousDb.close();
            } catch {
              // Ignore close error on the superseded DB
            }
          }
        } else {
          this.db = previousDb;
          this.fallbackSnapshot = previousFallback;
          try {
            importedDb.close();
          } catch {
            // Ignore close error on the rejected import
          }
        }
        throw err;
      }
    });
  }

  async resetConnection(options?: SnapshotLoadOptions): Promise<WorkspaceSnapshot> {
    return this.withDbWriteLock(async () => {
      if (this.db) {
        try {
          this.db.close();
        } catch {
          // Ignore close error on already-closed WASM DB
        }
        this.db = null;
      }
      this.SQL = null;
      this.fallbackSnapshot = null;
      this.loadedEpoch = 0;
      this.ephemeralMode = false;
      if (getSafeIndexedDb()) {
        try {
          await idbDelete(IDB_FALLBACK_SNAPSHOT_KEY);
        } catch {
          // Ignore fallback delete failure
        }
      }
      return this.initializeLocked(options);
    });
  }

  async rebuildCleanDatabase(options?: SnapshotLoadOptions): Promise<WorkspaceSnapshot> {
    return this.withDbWriteLock(async () => {
      if (this.db) {
        try {
          this.db.close();
        } catch {
          // Ignore close error
        }
        this.db = null;
      }
      this.SQL = null;
      this.fallbackSnapshot = null;
      this.loadedEpoch = 0;
      this.ephemeralMode = false;
      if (getSafeIndexedDb()) {
        try {
          // `/db` only, and only because a reset asked: the store never touches another namespace.
          await clearDatabaseBytes('rebuildCleanDatabase');
          await idbDelete(IDB_FALLBACK_SNAPSHOT_KEY);
        } catch (err) {
          if (!isIndexedDbBlockedError(err)) {
            throw err;
          }
        }
      }
      // A reset is explicit, so it must not re-enter the wiped-storage pause; it still starts empty
      // unless the caller asked for the sample herds back with `initialSeed: 'sample'`.
      return this.initializeLocked({
        ...options,
        allowSeedFresh: options?.allowSeedFresh ?? true,
        skipRecoveryRestore: true,
      });
    });
  }
}
