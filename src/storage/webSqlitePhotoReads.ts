/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads the stored photo payloads (animal galleries, feed-bag tags and ledger receipts) without loading every other record.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The six photo data-URL readers moved out of `src/storage/webSqliteAdapter.ts`. The method bodies are
 * the same statements with two bindings passed in — `db` (or null in the fallback path) and
 * `fallbackSnapshot` — and the adapter still performs the cross-tab staleness check before calling
 * them. Every SQL string, chunk size (200 ids per query) and sanitizer call is unchanged.
 */
import type { Database } from 'sql.js';
import { sanitizeSafeRasterImageDataUrl } from '../domain/inputSanitization';
import type { WorkspaceSnapshot } from '../domain/models';
import { queryObjectsFromDb } from './sqliteSnapshotReaders';

  export async function loadAnimalPhotoDataUrlFromDb(
  db: Database | null,
  fallbackSnapshot: WorkspaceSnapshot | null,
  photoId: string
): Promise<string | null> {
    if (!photoId) return null;
    if (!db) {
      const found = (fallbackSnapshot?.animalPhotos ?? []).find((p) => p.id === photoId);
      const raw = found?.dataUrl || found?.thumbnailDataUrl || '';
      return raw ? sanitizeSafeRasterImageDataUrl(raw) || null : null;
    }
    const stmt = db.prepare('SELECT data_url, thumbnail_data_url FROM animal_photos WHERE id = ? LIMIT 1');
    try {
      stmt.bind([photoId]);
      if (!stmt.step()) return null;
      const row = stmt.getAsObject() as { data_url?: unknown; thumbnail_data_url?: unknown };
      const resolved = String(row.data_url || row.thumbnail_data_url || '');
      return resolved ? sanitizeSafeRasterImageDataUrl(resolved) || null : null;
    } finally {
      stmt.free();
    }
  }

  export async function loadAnimalPhotoDataUrlsBatchFromDb(
  db: Database | null,
  fallbackSnapshot: WorkspaceSnapshot | null,
  photoIds?: string[]
): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    // IDs are required. Reading the whole table would hold every full-resolution data URL in
    // one map, so an id-less call returns nothing instead of hydrating the entire photo table.
    if (!photoIds || photoIds.length === 0) return out;

    if (!db) {
      const wanted = new Set(photoIds);
      for (const p of fallbackSnapshot?.animalPhotos ?? []) {
        if (!wanted.has(p.id)) continue;
        const safe = p.dataUrl || p.thumbnailDataUrl || '';
        if (safe && sanitizeSafeRasterImageDataUrl(safe)) out[p.id] = safe;
      }
      return out;
    }

    // Query in chunks of 200 to stay comfortably within SQLite parameter limits
    for (let i = 0; i < photoIds.length; i += 200) {
      const chunk = photoIds.slice(i, i + 200);
      const placeholders = chunk.map(() => '?').join(', ');
      const stmt = db.prepare(
        `SELECT id, data_url, thumbnail_data_url FROM animal_photos WHERE id IN (${placeholders})`
      );
      try {
        stmt.bind(chunk);
        while (stmt.step()) {
          const r = stmt.getAsObject() as { id?: unknown; data_url?: unknown; thumbnail_data_url?: unknown };
          const id = String(r.id || '');
          const val = String(r.data_url || r.thumbnail_data_url || '');
          if (id && val && sanitizeSafeRasterImageDataUrl(val)) out[id] = val;
        }
      } finally {
        stmt.free();
      }
    }
    return out;
  }

  export async function loadFeedBatchTagPhotoDataUrlFromDb(
  db: Database | null,
  fallbackSnapshot: WorkspaceSnapshot | null,
  batchId: string
): Promise<string | null> {
    if (!batchId) return null;
    if (!db) {
      const found = (fallbackSnapshot?.feedBatches ?? []).find((b) => b.id === batchId);
      return found?.tagPhotoDataUrl || found?.tagPhotoThumbnailDataUrl || null;
    }
    const stmt = db.prepare(
      'SELECT tag_photo_data_url, tag_photo_thumbnail_data_url FROM feed_batches WHERE id = ? LIMIT 1'
    );
    try {
      stmt.bind([batchId]);
      if (!stmt.step()) return null;
      const row = stmt.getAsObject() as {
        tag_photo_data_url?: unknown;
        tag_photo_thumbnail_data_url?: unknown;
      };
      const resolved = String(row.tag_photo_data_url || row.tag_photo_thumbnail_data_url || '');
      return resolved ? sanitizeSafeRasterImageDataUrl(resolved) || null : null;
    } finally {
      stmt.free();
    }
  }

  export async function loadFeedBatchTagPhotoDataUrlsBatchFromDb(
  db: Database | null,
  fallbackSnapshot: WorkspaceSnapshot | null,
  batchIds?: string[]
): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    // IDs are required; there is deliberately no full-table tag-photo hydration mode.
    if (!batchIds || batchIds.length === 0) return out;

    if (!db) {
      const wanted = new Set(batchIds);
      for (const b of fallbackSnapshot?.feedBatches ?? []) {
        if (!wanted.has(b.id)) continue;
        const val = b.tagPhotoDataUrl || b.tagPhotoThumbnailDataUrl || '';
        const safe = val ? sanitizeSafeRasterImageDataUrl(val) : '';
        if (safe) out[b.id] = safe;
      }
      return out;
    }

    for (let i = 0; i < batchIds.length; i += 200) {
      const chunk = batchIds.slice(i, i + 200);
      const placeholders = chunk.map(() => '?').join(', ');
      const stmt = db.prepare(
        `SELECT id, tag_photo_data_url, tag_photo_thumbnail_data_url FROM feed_batches WHERE id IN (${placeholders})`
      );
      try {
        stmt.bind(chunk);
        while (stmt.step()) {
          const r = stmt.getAsObject() as {
            id?: unknown;
            tag_photo_data_url?: unknown;
            tag_photo_thumbnail_data_url?: unknown;
          };
          const id = String(r.id || '');
          const val = String(r.tag_photo_data_url || r.tag_photo_thumbnail_data_url || '');
          const safe = val ? sanitizeSafeRasterImageDataUrl(val) : '';
          if (id && safe) out[id] = safe;
        }
      } finally {
        stmt.free();
      }
    }
    return out;
  }

  export async function loadLedgerEntryReceiptPhotoDataUrlFromDb(
  db: Database | null,
  fallbackSnapshot: WorkspaceSnapshot | null,
  entryId: string
): Promise<string | null> {
    if (!entryId) return null;
    if (!db) {
      const found = (fallbackSnapshot?.ledgerEntries ?? []).find((le) => le.id === entryId);
      return found?.receiptPhotoDataUrl || found?.receiptPhotoThumbnailDataUrl || null;
    }
    const stmt = db.prepare(
      'SELECT receipt_photo_data_url, receipt_photo_thumbnail_data_url FROM ledger_entries WHERE id = ? LIMIT 1'
    );
    try {
      stmt.bind([entryId]);
      if (!stmt.step()) return null;
      const row = stmt.getAsObject() as {
        receipt_photo_data_url?: unknown;
        receipt_photo_thumbnail_data_url?: unknown;
      };
      const resolved = String(
        row.receipt_photo_data_url || row.receipt_photo_thumbnail_data_url || ''
      );
      return resolved ? sanitizeSafeRasterImageDataUrl(resolved) || null : null;
    } finally {
      stmt.free();
    }
  }

  export async function loadLedgerEntryReceiptPhotoDataUrlsBatchFromDb(
  db: Database | null,
  fallbackSnapshot: WorkspaceSnapshot | null,
  entryIds?: string[]
): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    // IDs are required; there is deliberately no full-table receipt-photo hydration mode.
    if (!entryIds || entryIds.length === 0) return out;

    if (!db) {
      const wanted = new Set(entryIds);
      for (const le of fallbackSnapshot?.ledgerEntries ?? []) {
        if (!wanted.has(le.id)) continue;
        const val = le.receiptPhotoDataUrl || le.receiptPhotoThumbnailDataUrl || '';
        const safe = val ? sanitizeSafeRasterImageDataUrl(val) : '';
        if (safe) out[le.id] = safe;
      }
      return out;
    }

    if (!entryIds) {
      const rows = queryObjectsFromDb(db, 
        'SELECT id, receipt_photo_data_url, receipt_photo_thumbnail_data_url FROM ledger_entries',
        'live'
      );
      for (const r of rows) {
        const id = String(r.id || '');
        const val = String(r.receipt_photo_data_url || r.receipt_photo_thumbnail_data_url || '');
        const safe = val ? sanitizeSafeRasterImageDataUrl(val) : '';
        if (id && safe) out[id] = safe;
      }
      return out;
    }

    for (let i = 0; i < entryIds.length; i += 200) {
      const chunk = entryIds.slice(i, i + 200);
      const placeholders = chunk.map(() => '?').join(', ');
      const stmt = db.prepare(
        `SELECT id, receipt_photo_data_url, receipt_photo_thumbnail_data_url FROM ledger_entries WHERE id IN (${placeholders})`
      );
      try {
        stmt.bind(chunk);
        while (stmt.step()) {
          const r = stmt.getAsObject() as {
            id?: unknown;
            receipt_photo_data_url?: unknown;
            receipt_photo_thumbnail_data_url?: unknown;
          };
          const id = String(r.id || '');
          const val = String(r.receipt_photo_data_url || r.receipt_photo_thumbnail_data_url || '');
          const safe = val ? sanitizeSafeRasterImageDataUrl(val) : '';
          if (id && safe) out[id] = safe;
        }
      } finally {
        stmt.free();
      }
    }
    return out;
  }
