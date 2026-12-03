/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A photo preview that is too big to keep in memory is now dropped on every
 * read of the database, not only on the ones that go through the hydration helper.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/sqliteSnapshotReaders.ts` — `readSnapshotFromDatabase`'s lightweight queries picked
 * the stored preview with `CASE WHEN length(thumbnail_data_url) > 0`, which promoted a stored
 * preview of any size while the full-resolution arm below it honoured
 * `MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS`. A row carrying a 60 KiB preview therefore entered the
 * snapshot as a per-photo image retained for the whole session — exactly what `photoHydration`'s
 * `compactSnapshotThumbnail` refuses, and what the import comment beside this module promises the
 * reader cannot do. The three preview arms now bound the stored value by the same constant.
 */
import path from 'node:path';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { PEDIGREE_SQLITE_SCHEMA } from '../sqliteSchema';
import { readSnapshotFromDatabase } from '../sqliteSnapshotReaders';
import {
  MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS,
  compactSnapshotThumbnail,
} from '../photoHydration';

const OVER_CAP = 'data:image/png;base64,' + 'A'.repeat(60 * 1024);
const SMALL_PREVIEW = 'data:image/png;base64,' + 'B'.repeat(512);

let SQL: SqlJsStatic;
beforeAll(async () => {
  SQL = await initSqlJs({
    locateFile: (file: string) => path.resolve(process.cwd(), 'node_modules/sql.js/dist', file),
  });
});

const newDb = (): Database => {
  const db = new SQL.Database();
  db.exec(PEDIGREE_SQLITE_SCHEMA);
  return db;
};

const insertPhoto = (db: Database, id: string, preview: string, full = ''): void => {
  db.run(
    `INSERT INTO animal_photos (id, species, animal_id, is_primary, sort_order, caption, original_file_name, mime_type, width, height, original_bytes, stored_bytes, thumbnail_data_url, data_url, created_at, updated_at)
     VALUES (?,'Rabbit','a1',1,0,'','p.png','image/png',1,1,1,1,?,?,'t','t')`,
    [id, preview, full]
  );
};

const insertFeedBatch = (db: Database, id: string, preview: string, full = ''): void => {
  db.run(
    `INSERT INTO feed_batches (id, species, brand, product_name, purchase_date_iso, created_at, updated_at, tag_photo_thumbnail_data_url, tag_photo_data_url)
     VALUES (?,'Rabbit','B','P','2026-01-01','t','t',?,?)`,
    [id, preview, full]
  );
};

const insertLedgerEntry = (db: Database, id: string, preview: string, full = ''): void => {
  db.run(
    `INSERT INTO ledger_entries (id, species, date_iso, entry_type, category, title, amount_cents, created_at, updated_at, receipt_photo_thumbnail_data_url, receipt_photo_data_url)
     VALUES (?,'Rabbit','2026-01-01','expense','feed','x',1,'t','t',?,?)`,
    [id, preview, full]
  );
};

const readLight = (db: Database) =>
  readSnapshotFromDatabase(db, { lightweightPhotos: true }, {
    safeParseJson: (raw: unknown) => JSON.parse(String(raw)),
  });

describe('a lightweight snapshot read keeps every promoted preview inside the cap', () => {
  it('drops a stored preview over the cap the hydration helper refuses', () => {
    // The contract this read has to match: the helper blanks exactly this payload.
    expect(compactSnapshotThumbnail(OVER_CAP, undefined)).toBe('');

    const db = newDb();
    insertPhoto(db, 'p1', OVER_CAP);
    insertFeedBatch(db, 'f1', OVER_CAP);
    insertLedgerEntry(db, 'l1', OVER_CAP);

    const snap = readLight(db);
    expect({
      photo: snap.animalPhotos.find((p) => p.id === 'p1')?.thumbnailDataUrl ?? '',
      feed: snap.feedBatches.find((b) => b.id === 'f1')?.tagPhotoThumbnailDataUrl ?? '',
      ledger: (snap.ledgerEntries ?? []).find((e) => e.id === 'l1')?.receiptPhotoThumbnailDataUrl ?? '',
    }).toEqual({ photo: '', feed: '', ledger: '' });
  });

  it('keeps a preview under the cap unchanged, and promotes an under-cap full image as before', () => {
    const db = newDb();
    insertPhoto(db, 'p2', SMALL_PREVIEW);
    insertFeedBatch(db, 'f2', '', SMALL_PREVIEW);
    insertLedgerEntry(db, 'l2', '', SMALL_PREVIEW);

    const snap = readLight(db);
    expect(snap.animalPhotos.find((p) => p.id === 'p2')?.thumbnailDataUrl).toBe(SMALL_PREVIEW);
    // The second arm is untouched: a full-resolution payload under the cap still becomes the preview.
    expect(snap.feedBatches.find((b) => b.id === 'f2')?.tagPhotoThumbnailDataUrl).toBe(SMALL_PREVIEW);
    expect((snap.ledgerEntries ?? []).find((e) => e.id === 'l2')?.receiptPhotoThumbnailDataUrl).toBe(
      SMALL_PREVIEW
    );
    // Lightweight still means no full-resolution payload in the snapshot.
    expect(snap.animalPhotos.find((p) => p.id === 'p2')?.dataUrl).toBe('');
    expect(MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS).toBe(48 * 1024);
  });
});
