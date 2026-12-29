/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes feed, ledger, processing and youth-project rows into SQLite.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Upsert writers for feed, economics and project-book tables with sanitized fields.
 */

import {
  Database,
  sanitizeSafeRasterImageDataUrl,
  FeedAllocation,
  FeedBatch,
  LedgerEntry,
  normalizeLedgerCategory,
  normalizeLedgerEntryType,
  normalizePeltGrade,
  normalizeProcessingStatus,
  normalizeYouthOrgType,
  normalizeYouthProjectFeedLogs,
  ProcessingLog,
  YouthProjectBook,
  queryExistingImageColumnValue,
} from './shared';
import { saveUnknownFields, extractUnknownFields, isKnownAnimalField, isKnownSettingsField, knownFieldsFromColumns, attachUnknownFields } from './judgeRows';

export function upsertFeedBatchRow(db: Database, f: FeedBatch): void {
  let safePhoto = f.tagPhotoDataUrl
    ? sanitizeSafeRasterImageDataUrl(f.tagPhotoDataUrl) || ''
    : '';
  // Hydration blanks a trimmed preview to a blank string while the record still owns the photo; an
  // absent field means the caller removed the image. Only the blank string may be filled from the
  // stored row, or a deliberate removal would silently restore the picture.
  const thumbBlanked = f.tagPhotoThumbnailDataUrl === '';
  let safeThumb = f.tagPhotoThumbnailDataUrl
    ? sanitizeSafeRasterImageDataUrl(f.tagPhotoThumbnailDataUrl) || safePhoto
    : safePhoto;
  if (!f.tagPhotoPurgedAtIso && (thumbBlanked || (!safePhoto && safeThumb))) {
    if (!safePhoto) {
      safePhoto = queryExistingImageColumnValue(db, 'feed_batches', 'tag_photo_data_url', f.id);
    }
    if (thumbBlanked) {
      safeThumb =
        queryExistingImageColumnValue(db, 'feed_batches', 'tag_photo_thumbnail_data_url', f.id) ||
        safePhoto;
    }
  }
  db.run(
    `INSERT OR REPLACE INTO feed_batches
     (id, species, brand, product_name, lot_number, mill_code, manufacture_date_iso, purchase_date_iso, bag_count, bag_weight_value, bag_weight_unit, total_quantity, remaining_quantity, low_stock_threshold, total_cost_cents, supplier_name, protein_percent, notes, tag_photo_data_url, tag_photo_thumbnail_data_url, tag_photo_mime_type, tag_photo_bytes, tag_photo_captured_date_iso, tag_photo_purged_at_iso, tag_photo_bytes_reclaimed, ocr_raw_text, ocr_confidence, ocr_manual_override, recall_flagged, recall_note, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      f.id,
      f.species,
      f.brand || '',
      f.productName,
      f.lotNumber || '',
      f.millCode || '',
      f.manufactureDateIso || '',
      f.purchaseDateIso,
      Number.isFinite(Number(f.bagCount)) && Number(f.bagCount) >= 0 ? Number(f.bagCount) : 0,
      Number.isFinite(Number(f.bagWeightValue)) && Number(f.bagWeightValue) >= 0
        ? Number(f.bagWeightValue)
        : 0,
      f.bagWeightUnit || 'lbs',
      Number.isFinite(Number(f.totalQuantity)) && Number(f.totalQuantity) >= 0
        ? Number(f.totalQuantity)
        : 0,
      Number.isFinite(Number(f.remainingQuantity)) && Number(f.remainingQuantity) >= 0
        ? Number(f.remainingQuantity)
        : 0,
      Number.isFinite(Number(f.lowStockThreshold)) && Number(f.lowStockThreshold) >= 0
        ? Number(f.lowStockThreshold)
        : 0,
      f.totalCostCents && f.totalCostCents > 0 ? Math.round(f.totalCostCents) : 0,
      f.supplierName || '',
      f.proteinPercent && f.proteinPercent > 0 ? Number(f.proteinPercent) : 0,
      f.notes || '',
      safePhoto,
      safeThumb,
      f.tagPhotoMimeType || '',
      f.tagPhotoBytes && f.tagPhotoBytes > 0 ? Math.round(f.tagPhotoBytes) : 0,
      f.tagPhotoCapturedDateIso || '',
      f.tagPhotoPurgedAtIso || '',
      f.tagPhotoBytesReclaimed && f.tagPhotoBytesReclaimed > 0
        ? Math.round(f.tagPhotoBytesReclaimed)
        : 0,
      f.ocrRawText || '',
      f.ocrConfidence && f.ocrConfidence > 0 ? Number(f.ocrConfidence) : 0,
      f.ocrManualOverride ? 1 : 0,
      f.recallFlagged ? 1 : 0,
      f.recallNote || '',
      f.createdAt,
      f.updatedAt,
    ]
  );
  saveUnknownFields(db, 'feed_batches', f);
}

export function upsertFeedAllocationRow(db: Database, fa: FeedAllocation): void {
  db.run(
    `INSERT OR REPLACE INTO feed_allocations
     (id, species, feed_batch_id, target_type, target_id, target_label, date_iso, quantity, unit, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      fa.id,
      fa.species,
      fa.feedBatchId,
      fa.targetType,
      fa.targetId || '',
      fa.targetLabel || '',
      fa.dateIso,
      Number.isFinite(Number(fa.quantity)) && Number(fa.quantity) >= 0 ? Number(fa.quantity) : 0,
      fa.unit || 'lbs',
      fa.notes || '',
      fa.createdAt,
      fa.updatedAt,
    ]
  );
  saveUnknownFields(db, 'feed_allocations', fa);
}

export function upsertLedgerEntryRow(db: Database, le: LedgerEntry): void {
  let safePhoto = le.receiptPhotoDataUrl
    ? sanitizeSafeRasterImageDataUrl(le.receiptPhotoDataUrl) || ''
    : '';
  const thumbBlanked = le.receiptPhotoThumbnailDataUrl === '';
  let safeThumb = le.receiptPhotoThumbnailDataUrl
    ? sanitizeSafeRasterImageDataUrl(le.receiptPhotoThumbnailDataUrl) || safePhoto
    : safePhoto;
  // Same rule as the tag photo: a blanked preview is filled back, an absent one stays removed.
  if (thumbBlanked || (!safePhoto && safeThumb)) {
    if (!safePhoto) {
      safePhoto = queryExistingImageColumnValue(db, 'ledger_entries', 'receipt_photo_data_url', le.id);
    }
    if (thumbBlanked) {
      safeThumb =
        queryExistingImageColumnValue(
          db,
          'ledger_entries',
          'receipt_photo_thumbnail_data_url',
          le.id
        ) || safePhoto;
    }
  }
  db.run(
    `INSERT OR REPLACE INTO ledger_entries
     (id, species, date_iso, entry_type, category, amount_cents, title, vendor_or_party, linked_animal_id, linked_breeding_id, linked_feed_batch_id, linked_project_id, receipt_photo_data_url, receipt_photo_thumbnail_data_url, receipt_photo_mime_type, receipt_photo_bytes, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      le.id,
      le.species,
      le.dateIso || '',
      normalizeLedgerEntryType(le.entryType, 'expense'),
      normalizeLedgerCategory(le.category, 'other'),
      Number.isFinite(Number(le.amountCents)) && Number(le.amountCents) >= 0
        ? Math.round(Number(le.amountCents))
        : 0,
      le.title || '',
      le.vendorOrParty || '',
      le.linkedAnimalId || '',
      le.linkedBreedingId || '',
      le.linkedFeedBatchId || '',
      le.linkedProjectId || '',
      safePhoto,
      safeThumb,
      le.receiptPhotoMimeType || '',
      le.receiptPhotoBytes && le.receiptPhotoBytes > 0 ? Math.round(le.receiptPhotoBytes) : 0,
      le.notes || '',
      le.createdAt,
      le.updatedAt,
    ]
  );
  saveUnknownFields(db, 'ledger_entries', le);
}

export function upsertProcessingLogRow(db: Database, pl: ProcessingLog): void {
  db.run(
    `INSERT OR REPLACE INTO processing_logs
     (id, species, title, linked_animal_id, linked_breeding_id, scheduled_date_iso, harvest_date_iso, status, animal_count, live_weight_grams, dressed_weight_grams, dress_out_percent, pelt_count, pelt_grade, pelt_color_notes, processing_cost_cents, meat_value_cents, pelt_value_cents, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      pl.id,
      pl.species,
      pl.title || '',
      pl.linkedAnimalId || '',
      pl.linkedBreedingId || '',
      pl.scheduledDateIso || '',
      pl.harvestDateIso || '',
      normalizeProcessingStatus(pl.status, 'Processed'),
      Number.isFinite(Number(pl.animalCount)) && Number(pl.animalCount) >= 1
        ? Math.round(Number(pl.animalCount))
        : 1,
      Number.isFinite(Number(pl.liveWeightGrams)) && Number(pl.liveWeightGrams) >= 0
        ? Math.round(Number(pl.liveWeightGrams))
        : 0,
      Number.isFinite(Number(pl.dressedWeightGrams)) && Number(pl.dressedWeightGrams) >= 0
        ? Math.round(Number(pl.dressedWeightGrams))
        : 0,
      typeof pl.dressOutPercent === 'number' &&
      Number.isFinite(pl.dressOutPercent) &&
      pl.dressOutPercent > 0
        ? pl.dressOutPercent
        : 0,
      Number.isFinite(Number(pl.peltCount)) && Number(pl.peltCount) >= 0
        ? Math.round(Number(pl.peltCount))
        : 0,
      normalizePeltGrade(pl.peltGrade),
      pl.peltColorNotes || '',
      pl.processingCostCents && pl.processingCostCents > 0
        ? Math.round(pl.processingCostCents)
        : 0,
      pl.meatValueCents && pl.meatValueCents > 0 ? Math.round(pl.meatValueCents) : 0,
      pl.peltValueCents && pl.peltValueCents > 0 ? Math.round(pl.peltValueCents) : 0,
      pl.notes || '',
      pl.createdAt,
      pl.updatedAt,
    ]
  );
  saveUnknownFields(db, 'processing_logs', pl);
}

export function upsertYouthProjectBookRow(db: Database, yp: YouthProjectBook): void {
  db.run(
    `INSERT OR REPLACE INTO youth_project_books
     (id, species, organization, project_title, member_name, club_or_chapter, leader_or_advisor, project_year, start_date_iso, end_date_iso, status, linked_animal_ids_json, linked_breeding_ids_json, starting_inventory_value_cents, ending_inventory_value_cents, feed_logs_json, goals_and_reflection, show_and_community_notes, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      yp.id,
      yp.species,
      normalizeYouthOrgType(yp.organization, '4-H'),
      yp.projectTitle || '',
      yp.memberName || '',
      yp.clubOrChapter || '',
      yp.leaderOrAdvisor || '',
      yp.projectYear || '',
      yp.startDateIso || '',
      yp.endDateIso || '',
      yp.status === 'Completed' ? 'Completed' : 'Active',
      JSON.stringify(Array.isArray(yp.linkedAnimalIds) ? yp.linkedAnimalIds : []),
      JSON.stringify(Array.isArray(yp.linkedBreedingIds) ? yp.linkedBreedingIds : []),
      Number.isFinite(Number(yp.startingInventoryValueCents)) &&
      Number(yp.startingInventoryValueCents) >= 0
        ? Math.round(Number(yp.startingInventoryValueCents))
        : 0,
      Number.isFinite(Number(yp.endingInventoryValueCents)) &&
      Number(yp.endingInventoryValueCents) >= 0
        ? Math.round(Number(yp.endingInventoryValueCents))
        : 0,
      JSON.stringify(normalizeYouthProjectFeedLogs(yp.feedLogs)),
      yp.goalsAndReflection || '',
      yp.showAndCommunityNotes || '',
      yp.notes || '',
      yp.createdAt,
      yp.updatedAt,
    ]
  );
  saveUnknownFields(db, 'youth_project_books', yp);
}


