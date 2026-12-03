/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Editing a feed bag's or a receipt's text no longer throws away the picture
 * preview that was already stored with it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/sqliteRowWriters.ts` — `upsertFeedBatchRow` and `upsertLedgerEntryRow` preserved the
 * full-resolution column when a lightweight-hydrated row came back without images, but computed the
 * thumbnail column before that fallback, so the preview was written as a blank string: the image
 * survived while its preview disappeared. `photoHydration.capSnapshotThumbnails` produces exactly
 * that row shape by design. A blanked preview is refilled from the stored row; an absent one still
 * means the caller removed the image, which is what the adapter-level suite pins.
 */
import path from 'node:path';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { PEDIGREE_SQLITE_SCHEMA } from '../sqliteSchema';
import { upsertFeedBatchRow, upsertLedgerEntryRow } from '../sqliteRowWriters';
import { makeFeedBatch, makeLedgerEntry } from './support/collectionFixtures';

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const THUMB =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

let SQL: SqlJsStatic;
let db: Database;

const readColumn = (table: string, column: string, id: string): string => {
  const stmt = db.prepare(`SELECT ${column} AS val FROM ${table} WHERE id = ? LIMIT 1`);
  try {
    stmt.bind([id]);
    if (!stmt.step()) return '';
    const row = stmt.getAsObject() as { val?: unknown };
    return String(row.val ?? '');
  } finally {
    stmt.free();
  }
};

beforeAll(async () => {
  SQL = await initSqlJs({
    locateFile: (file: string) => path.resolve(process.cwd(), 'node_modules/sql.js/dist', file),
  });
});

beforeEach(() => {
  db = new SQL.Database();
  db.run(PEDIGREE_SQLITE_SCHEMA);
});

describe('a metadata-only save keeps the stored tag and receipt previews', () => {
  it('keeps both feed tag columns when a hydrated row comes back without images', () => {
    const batch = makeFeedBatch('feed-1', {
      tagPhotoDataUrl: PNG,
      tagPhotoThumbnailDataUrl: THUMB,
      tagPhotoPurgedAtIso: '',
    });
    upsertFeedBatchRow(db, batch);
    // What `capSnapshotThumbnails` hands back on a notes edit: text only, both images trimmed.
    upsertFeedBatchRow(db, {
      ...batch,
      notes: 'second cutting, dusty',
      tagPhotoDataUrl: '',
      tagPhotoThumbnailDataUrl: '',
    });

    expect(readColumn('feed_batches', 'notes', 'feed-1')).toBe('second cutting, dusty');
    expect(readColumn('feed_batches', 'tag_photo_data_url', 'feed-1')).toBe(PNG);
    expect(readColumn('feed_batches', 'tag_photo_thumbnail_data_url', 'feed-1')).toBe(THUMB);
  });

  it('keeps both receipt columns when a hydrated row comes back without images', () => {
    const entry = makeLedgerEntry('ledger-1');
    const withPhoto = {
      ...entry,
      receiptPhotoDataUrl: PNG,
      receiptPhotoThumbnailDataUrl: THUMB,
    };
    upsertLedgerEntryRow(db, withPhoto);
    upsertLedgerEntryRow(db, {
      ...withPhoto,
      notes: 'corrected vendor',
      receiptPhotoDataUrl: '',
      receiptPhotoThumbnailDataUrl: '',
    });

    expect(readColumn('ledger_entries', 'notes', 'ledger-1')).toBe('corrected vendor');
    expect(readColumn('ledger_entries', 'receipt_photo_data_url', 'ledger-1')).toBe(PNG);
    expect(
      readColumn('ledger_entries', 'receipt_photo_thumbnail_data_url', 'ledger-1')
    ).toBe(THUMB);
  });

  it('still clears the image when both fields are absent, and when a tag photo is purged', () => {
    const batch = makeFeedBatch('feed-2', {
      tagPhotoDataUrl: PNG,
      tagPhotoThumbnailDataUrl: THUMB,
    });
    upsertFeedBatchRow(db, batch);
    upsertFeedBatchRow(db, {
      ...batch,
      tagPhotoDataUrl: undefined,
      tagPhotoThumbnailDataUrl: undefined,
      tagPhotoPurgedAtIso: '2026-12-02T00:00:00.000Z',
    });
    expect(readColumn('feed_batches', 'tag_photo_data_url', 'feed-2')).toBe('');
    expect(readColumn('feed_batches', 'tag_photo_thumbnail_data_url', 'feed-2')).toBe('');
  });
});
