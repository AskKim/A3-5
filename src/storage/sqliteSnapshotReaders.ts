/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads every table back out of the database and rebuilds the in-memory snapshot.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * SQLite Snapshot Row Readers (`src/storage/sqliteSnapshotReaders.ts`).
 *
 * Reads every workspace table out of an in-memory `sql.js` database and rebuilds the
 * domain snapshot. Kept out of `WebSqliteAdapter` so the adapter owns only
 * connection lifecycle, persistence and write routing.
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
import { logDiagnosticEvent } from './crashLogger';
// The same cap the snapshot applies, so a reader cannot promote a stored preview the hydration
// step would refuse, and the two numbers can never drift apart.
import { MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS } from './photoHydration';
import {
  createSqliteRowMapperContext,
  mapAnimalPhotoRow,
  mapAnimalReservationRow,
  mapBreedingRow,
  mapCageRow,
  mapCareLogRow,
  mapClientContactRow,
  mapFeedAllocationRow,
  mapFeedBatchRow,
  mapJournalEntryRow,
  mapJudgeAssignmentRow,
  mapJudgeClubRow,
  mapJudgeExpenseRow,
  mapLedgerEntryRow,
  mapMileageLogRow,
  mapProcessingLogRow,
  mapSettingsRow,
  mapShowRow,
  mapSpeciesProfileRow,
  mapSqliteAnimalRow,
  mapTaskRow,
  mapWaitlistEntryRow,
  mapWoolHarvestRow,
  mapYouthProjectBookRow,
  type SafeParseSqliteJsonFn,
} from './sqliteRowMappers';
import { attachUnknownFields, knownFieldsFromColumns } from './sqliteRowWriters';
import type { SnapshotLoadOptions } from './storageAdapter';

export interface SnapshotReaderDeps {
  safeParseJson: SafeParseSqliteJsonFn;
}

/** Where a capped read runs: a backup snapshot/restore file or the live workspace. */
export type SnapshotReadContext = 'snapshot' | 'live';

/**
 * Cap on rows any one table may hold in a snapshot or live read. 25,000 is far
 * above a real herd — hundreds to a few thousand animals, with tens of thousands of history rows
 * at most — and far below a phone-breaking count: a 250 MB file of tiny rows can hold millions.
 * The cap is the same for both reads; only the words differ so a live keeper herd never names a file.
 */
const MAX_SNAPSHOT_TABLE_ROWS = 25_000;

/** The capped tables, in the same order the snapshot reader loads them. */
const CAPPED_TABLES = [
  'species_profiles',
  'animals',
  'animal_photos',
  'cages',
  'breedings',
  'workspace_tasks',
  'care_logs',
  'shows',
  'feed_batches',
  'feed_allocations',
  'ledger_entries',
  'processing_logs',
  'youth_project_books',
  'client_contacts',
  'waitlist_entries',
  'animal_reservations',
  'wool_harvests',
  'mileage_logs',
  'journal_entries',
  'judge_clubs',
  'judge_assignments',
  'judge_expenses',
] as const;

/** The refusal sentence a read shows, shared with the pre-write check so the words match. */
function snapshotTableRowLimitMessage(
  table: string,
  countText: string,
  context: SnapshotReadContext
): string {
  return context === 'live'
    ? `This herd's ${table} records (${countText}) exceed the ${MAX_SNAPSHOT_TABLE_ROWS.toLocaleString('en-US')} per-collection limit, so it was not opened and nothing was changed. Download a backup or raw database file, then split the herd or remove old ${table} records.`
    : `File "database.sqlite" holds ${countText} ${table} rows, over the ${MAX_SNAPSHOT_TABLE_ROWS.toLocaleString('en-US')} limit, so it was not opened and nothing was changed. Split the herd or remove old ${table} records, then export again.`;
}

/** Refuses a write whose working database crossed a capped table, before any byte hits disk. */
export function assertSnapshotWriteRowLimits(db: Database): void {
  for (const table of CAPPED_TABLES) {
    let count = 0;
    try {
      const stmt = db.prepare(`SELECT COUNT(*) AS n FROM "${table}"`);
      try {
        count = stmt.step() ? Number(stmt.get()[0]) : 0;
      } finally {
        stmt.free();
      }
    } catch {
      // Optional legacy tables may not exist; the reader skips them too.
      continue;
    }
    if (count > MAX_SNAPSHOT_TABLE_ROWS) {
      throw new Error(
        snapshotTableRowLimitMessage(table, count.toLocaleString('en-US'), 'live')
      );
    }
  }
}

/** The table a capped read names, from its `FROM` clause; `records` when it cannot be read. */
function tableNameOf(sql: string): string {
  const match = /\bfrom\s+"?([A-Za-z0-9_]+)"?/i.exec(sql);
  return match ? match[1] : 'records';
}

/** Exact row count for the refusal sentence, without materialising the rows. */
function countRows(db: Database, sql: string): number | null {
  const from = /\bfrom\b[\s\S]*$/i.exec(sql.replace(/\border\s+by\b[\s\S]*$/i, ''));
  if (!from) return null;
  try {
    const stmt = db.prepare(`SELECT COUNT(*) AS n ${from[0]}`);
    try {
      return stmt.step() ? Number(stmt.get()[0]) : null;
    } finally {
      stmt.free();
    }
  } catch {
    // The count only words the refusal; the cap refusal itself is thrown either way.
    return null;
  }
}

export function queryObjectsFromDb(
  db: Database,
  sql: string,
  context: SnapshotReadContext = 'snapshot'
): Record<string, unknown>[] {
  const stmt = db.prepare(sql);
  const rows: Record<string, unknown>[] = [];
  // Array reads with the column names taken once: `getAsObject()` rebuilt the
  // name map for every row and cost 3-6x the array read at herd scale
  // (batch 11). Duplicate column names keep the last value, as before.
  const columns = stmt.getColumnNames();
  try {
    while (stmt.step()) {
      if (rows.length >= MAX_SNAPSHOT_TABLE_ROWS) {
        const table = tableNameOf(sql);
        const count = countRows(db, sql);
        const countText = count !== null && count > MAX_SNAPSHOT_TABLE_ROWS
          ? count.toLocaleString('en-US')
          : `over ${MAX_SNAPSHOT_TABLE_ROWS.toLocaleString('en-US')}`;
        // Read-only refusal: nothing was written, and the sentence names the collection, its
        // size, and the way out, instead of a bare "too large" the keeper cannot act on.
        throw new Error(snapshotTableRowLimitMessage(table, countText, context));
      }
      const values = stmt.get();
      const row: Record<string, unknown> = {};
      for (let c = 0; c < columns.length; c += 1) row[columns[c]] = values[c];
      rows.push(row);
    }
    return rows;
  } finally {
    stmt.free();
  }
}

const SALVAGE_BATCH_ROWS = 200;

/**
 * Streams a whole-table read in `SALVAGE_BATCH_ROWS`-row batches instead of accumulating every row:
 * the migration-failure rescue must not materialise a photo-bearing table while the device is
 * already out of headroom. Yields nothing for an empty table.
 */
export function* queryObjectBatchesFromDb(
  db: Database,
  sql: string,
  batchSize: number = SALVAGE_BATCH_ROWS
): Generator<Record<string, unknown>[]> {
  const limit = Math.max(1, Math.floor(batchSize));
  const stmt = db.prepare(sql);
  const columns = stmt.getColumnNames();
  try {
    let batch: Record<string, unknown>[] = [];
    while (stmt.step()) {
      const values = stmt.get();
      const row: Record<string, unknown> = {};
      for (let c = 0; c < columns.length; c += 1) row[columns[c]] = values[c];
      batch.push(row);
      if (batch.length >= limit) {
        yield batch;
        batch = [];
      }
    }
    if (batch.length > 0) yield batch;
  } finally {
    stmt.free();
  }
}

export function mapAnimalRow(
  r: Record<string, unknown>,
  safeParseJson: SafeParseSqliteJsonFn,
  finiteNonNeg?: (raw: unknown, fallback?: number) => number,
  safeArray?: <T>(val: unknown) => T[]
): Animal {
  return mapSqliteAnimalRow(r, safeParseJson, finiteNonNeg, safeArray);
}

export function readSnapshotFromDatabase(
  db: Database,
  options: SnapshotLoadOptions | undefined,
  deps: SnapshotReaderDeps,
  context: SnapshotReadContext = 'snapshot'
): WorkspaceSnapshot {
  const runQuery = (sql: string) => queryObjectsFromDb(db, sql, context);
  const ctx = createSqliteRowMapperContext(deps.safeParseJson);
  const mapRows = <T>(
    rows: Record<string, unknown>[],
    fn: (row: Record<string, unknown>, index: number) => T
  ): T[] =>
    rows.map((row, index) => {
      const mapped = fn(row, index);
      const raw = row.unknown_json;
      if (!mapped || typeof raw !== 'string' || !raw || raw === '{}') return mapped;
      return attachUnknownFields(
        mapped as object,
        ctx.safeParseJson<Record<string, unknown>>(raw, {}, 'row.unknown_json'),
        knownFieldsFromColumns(Object.keys(row))
      ) as T;
    });

  const safeTableQuery = (tableName: string, sql: string): Record<string, unknown>[] => {
    let exists = false;
    try {
      const existsStmt = db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name=? LIMIT 1"
      );
      try {
        existsStmt.bind([tableName]);
        exists = existsStmt.step();
      } finally {
        existsStmt.free();
      }
    } catch {
      // Absence is the answer: missing legacy table returns empty rows.
      return [];
    }
    // A cap refusal is a refusal of the whole file, never an empty table.
    return exists ? runQuery(sql) : [];
  };

  const mappedSettings = mapSettingsRow(runQuery('SELECT * FROM workspace_settings LIMIT 1')[0], ctx);
  const settings: WorkspaceSettings = {
    ...mappedSettings,
    enableJudgeNotebook: Boolean(mappedSettings.enableJudgeNotebook),
  };

  const speciesProfiles: SpeciesProfile[] = mapRows(
    runQuery('SELECT * FROM species_profiles ORDER BY sort_order ASC, name ASC'),
    (r, idx) => mapSpeciesProfileRow(r, idx, ctx)
  );

  const animals: Animal[] = runQuery('SELECT * FROM animals ORDER BY name ASC').map((r) =>
    mapAnimalRow(r, deps.safeParseJson, ctx.finiteNonNeg, ctx.safeArray)
  );

  const photoQuerySql = options?.lightweightPhotos
    ? `SELECT id, species, animal_id, is_primary, sort_order, caption, original_file_name, mime_type,
                width, height, original_bytes, stored_bytes,
                CASE WHEN (CASE WHEN length(thumbnail_data_url) > 0 THEN length(thumbnail_data_url) ELSE length(data_url) END) > ${MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS}
                     THEN ''
                     WHEN length(thumbnail_data_url) > 0 THEN thumbnail_data_url
                     WHEN length(data_url) > 0 THEN data_url
                     ELSE '' END AS thumbnail_data_url,
                '' AS data_url, created_at, updated_at, unknown_json
         FROM animal_photos ORDER BY is_primary DESC, sort_order ASC, created_at ASC`
    : 'SELECT * FROM animal_photos ORDER BY is_primary DESC, sort_order ASC, created_at ASC';

  const animalPhotos: AnimalPhoto[] = mapRows(runQuery(photoQuerySql), (r) =>
    mapAnimalPhotoRow(r, ctx, options?.lightweightPhotos)
  );

  const cages: CageLocation[] = mapRows(
    runQuery('SELECT * FROM cages ORDER BY label ASC'),
    (r) => mapCageRow(r, ctx)
  );

  const breedings: BreedingRecord[] = mapRows(
    runQuery('SELECT * FROM breedings ORDER BY bred_date_iso DESC'),
    (r) => mapBreedingRow(r, ctx)
  );

  const tasks: WorkspaceTask[] = mapRows(
    runQuery('SELECT * FROM workspace_tasks ORDER BY completed ASC, due_date_iso ASC'),
    (r) => mapTaskRow(r)
  );

  const careLogs: CareLog[] = mapRows(
    runQuery('SELECT * FROM care_logs ORDER BY date_iso DESC'),
    (r) => mapCareLogRow(r, ctx)
  );

  const shows: ShowEvent[] = mapRows(
    runQuery('SELECT * FROM shows ORDER BY event_date_iso ASC'),
    (r) => mapShowRow(r, ctx)
  );

  const feedBatchQuerySql = options?.lightweightPhotos
    ? `SELECT id, species, brand, product_name, lot_number, mill_code, manufacture_date_iso,
                purchase_date_iso, bag_count, bag_weight_value, bag_weight_unit, total_quantity,
                remaining_quantity, low_stock_threshold, total_cost_cents, supplier_name,
                protein_percent, notes, '' AS tag_photo_data_url,
                CASE WHEN (CASE WHEN length(tag_photo_thumbnail_data_url) > 0 THEN length(tag_photo_thumbnail_data_url) ELSE length(tag_photo_data_url) END) > ${MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS}
                     THEN ''
                     WHEN length(tag_photo_thumbnail_data_url) > 0 THEN tag_photo_thumbnail_data_url
                     WHEN length(tag_photo_data_url) > 0 THEN tag_photo_data_url
                     ELSE '' END AS tag_photo_thumbnail_data_url,
                tag_photo_mime_type, tag_photo_bytes, tag_photo_captured_date_iso,
                tag_photo_purged_at_iso, tag_photo_bytes_reclaimed, ocr_raw_text, ocr_confidence,
                ocr_manual_override, recall_flagged, recall_note, created_at, updated_at, unknown_json
         FROM feed_batches ORDER BY purchase_date_iso DESC, created_at DESC`
    : 'SELECT * FROM feed_batches ORDER BY purchase_date_iso DESC, created_at DESC';

  const feedBatches: FeedBatch[] = mapRows(
    safeTableQuery('feed_batches', feedBatchQuerySql),
    (r) => mapFeedBatchRow(r, ctx, options?.lightweightPhotos)
  );

  const feedAllocations: FeedAllocation[] = mapRows(
    safeTableQuery(
      'feed_allocations',
      'SELECT * FROM feed_allocations ORDER BY date_iso DESC, created_at DESC'
    ),
    (r) => mapFeedAllocationRow(r, ctx)
  );

  const ledgerEntryQuerySql = options?.lightweightPhotos
    ? `SELECT id, species, date_iso, entry_type, category, amount_cents, title, vendor_or_party,
                linked_animal_id, linked_breeding_id, linked_feed_batch_id, linked_project_id,
                '' AS receipt_photo_data_url,
                CASE WHEN (CASE WHEN length(receipt_photo_thumbnail_data_url) > 0 THEN length(receipt_photo_thumbnail_data_url) ELSE length(receipt_photo_data_url) END) > ${MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS}
                     THEN ''
                     WHEN length(receipt_photo_thumbnail_data_url) > 0 THEN receipt_photo_thumbnail_data_url
                     WHEN length(receipt_photo_data_url) > 0 THEN receipt_photo_data_url
                     ELSE '' END AS receipt_photo_thumbnail_data_url,
                receipt_photo_mime_type, receipt_photo_bytes, notes, created_at, updated_at, unknown_json
         FROM ledger_entries ORDER BY date_iso DESC, created_at DESC`
    : 'SELECT * FROM ledger_entries ORDER BY date_iso DESC, created_at DESC';

  const ledgerEntries: LedgerEntry[] = mapRows(
    safeTableQuery('ledger_entries', ledgerEntryQuerySql),
    (r) => mapLedgerEntryRow(r, ctx, options?.lightweightPhotos)
  );

  const processingLogs: ProcessingLog[] = mapRows(
    safeTableQuery(
      'processing_logs',
      'SELECT * FROM processing_logs ORDER BY harvest_date_iso DESC, scheduled_date_iso DESC, created_at DESC'
    ),
    (r) => mapProcessingLogRow(r, ctx)
  );

  const youthProjectBooks: YouthProjectBook[] = mapRows(
    safeTableQuery(
      'youth_project_books',
      'SELECT * FROM youth_project_books ORDER BY project_year DESC, start_date_iso DESC, created_at DESC'
    ),
    (r) => mapYouthProjectBookRow(r, ctx)
  );

  const clientContacts: ClientContact[] = mapRows(
    safeTableQuery(
      'client_contacts',
      'SELECT * FROM client_contacts ORDER BY full_name ASC, created_at DESC'
    ),
    (r) => mapClientContactRow(r, ctx)
  );

  const waitlistEntries: WaitlistEntry[] = mapRows(
    safeTableQuery(
      'waitlist_entries',
      'SELECT * FROM waitlist_entries ORDER BY priority_rank ASC, inquiry_date_iso ASC, created_at ASC'
    ),
    (r) => mapWaitlistEntryRow(r, ctx)
  );

  const animalReservations: AnimalReservation[] = mapRows(
    safeTableQuery(
      'animal_reservations',
      'SELECT * FROM animal_reservations ORDER BY reserved_date_iso DESC, created_at DESC'
    ),
    (r) => mapAnimalReservationRow(r, ctx)
  );

  const woolHarvests: WoolHarvest[] = mapRows(
    safeTableQuery(
      'wool_harvests',
      'SELECT * FROM wool_harvests ORDER BY harvest_date_iso DESC, created_at DESC'
    ),
    (r) => mapWoolHarvestRow(r, ctx)
  );

  const mileageLogs: MileageLog[] = mapRows(
    safeTableQuery(
      'mileage_logs',
      'SELECT * FROM mileage_logs ORDER BY date_iso DESC, created_at DESC'
    ),
    (r) => mapMileageLogRow(r, ctx)
  );

  const journalEntries: JournalEntry[] = mapRows(
    safeTableQuery(
      'journal_entries',
      'SELECT * FROM journal_entries ORDER BY entry_date_iso DESC, pinned DESC, created_at DESC'
    ),
    (r) => mapJournalEntryRow(r, ctx)
  );

  const judgeClubs: JudgeClubContact[] = mapRows(
    safeTableQuery(
      'judge_clubs',
      'SELECT * FROM judge_clubs ORDER BY club_name ASC, created_at DESC'
    ),
    (r) => mapJudgeClubRow(r)
  ).filter((c): c is JudgeClubContact => Boolean(c));

  const judgeAssignments: JudgeAssignment[] = mapRows(
    safeTableQuery(
      'judge_assignments',
      'SELECT * FROM judge_assignments ORDER BY show_date_iso ASC, created_at DESC'
    ),
    (r) => mapJudgeAssignmentRow(r, ctx)
  ).filter((a): a is JudgeAssignment => Boolean(a));

  const judgeExpenses: JudgeExpense[] = mapRows(
    safeTableQuery(
      'judge_expenses',
      'SELECT * FROM judge_expenses ORDER BY date_iso DESC, created_at DESC'
    ),
    (r) => mapJudgeExpenseRow(r, ctx)
  ).filter((e): e is JudgeExpense => Boolean(e));

  const sanitizedNumericCount = ctx.getSanitizedNumericCount();
  if (sanitizedNumericCount > 0) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: `Sanitized ${sanitizedNumericCount} bad SQLite numeric fields`,
    });
  }

  return {
    settings,
    speciesProfiles,
    animals,
    animalPhotos,
    cages,
    breedings,
    tasks,
    careLogs,
    shows,
    feedBatches,
    feedAllocations,
    ledgerEntries,
    processingLogs,
    youthProjectBooks,
    clientContacts,
    waitlistEntries,
    animalReservations,
    woolHarvests,
    mileageLogs,
    journalEntries,
    judgeClubs,
    judgeAssignments,
    judgeExpenses,
  };
}
