import path from 'node:path';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { PEDIGREE_SQLITE_SCHEMA } from '../sqliteSchema';
import {
  loadAnimalPhotoDataUrlFromDb,
  loadAnimalPhotoDataUrlsBatchFromDb,
  loadFeedBatchTagPhotoDataUrlFromDb,
} from '../webSqlitePhotoReads';

let SQL: SqlJsStatic;
beforeAll(async () => {
  SQL = await initSqlJs({
    locateFile: (file: string) => path.resolve(process.cwd(), 'node_modules/sql.js/dist', file),
  });
});

describe('repro: animal photo reads return an unsanitised payload', () => {
  it('strips a non-raster data URL the way the feed reader does', async () => {
    const db: Database = new SQL.Database();
    db.exec(PEDIGREE_SQLITE_SCHEMA);
    db.run(
      `INSERT INTO animal_photos (id, species, animal_id, is_primary, sort_order, caption, original_file_name, mime_type, width, height, original_bytes, stored_bytes, thumbnail_data_url, data_url, created_at, updated_at)
       VALUES ('p1','Rabbit','a1',1,0,'','p.jpg','image/jpeg',1,1,1,1,'javascript:alert(2)','javascript:alert(1)','t','t')`
    );
    db.run(
      `INSERT INTO feed_batches (id, species, brand, product_name, purchase_date_iso, created_at, updated_at, tag_photo_data_url)
       VALUES ('f1','Rabbit','B','P','2026-01-01','t','t','javascript:alert(3)')`
    );

    const animal = await loadAnimalPhotoDataUrlFromDb(db, null, 'p1');
    const batch = await loadAnimalPhotoDataUrlsBatchFromDb(db, null, ['p1']);
    const feed = await loadFeedBatchTagPhotoDataUrlFromDb(db, null, 'f1');

    expect({ animal, batch, feed }).toEqual({ animal: null, batch: {}, feed: null });
  });
});
