/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Maps feed batch, feed allocation, ledger entry and processing log rows back into app records.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Feed and ledger mappers moved verbatim out of `src/storage/sqliteRowMappers.ts` (R10(a)); the barrel re-exports them.
 */
import { sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';
import {
  FeedAllocation,
  FeedAllocationTargetType,
  FeedBatch,
  LedgerEntry,
  ProcessingLog,
  normalizeLedgerCategory,
  normalizeLedgerEntryType,
  normalizePeltGrade,
  normalizeProcessingStatus,
} from '../../domain/models';
import type { SqliteRowMapperContext } from './context';

export function mapFeedBatchRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext,
  lightweightPhotos?: boolean
): FeedBatch {
  const totalCostRaw = ctx.finiteNonNeg(r.total_cost_cents, 0);
  const proteinRaw = ctx.finiteNonNeg(r.protein_percent, 0);
  const tagPhotoDataUrl = lightweightPhotos
    ? undefined
    : r.tag_photo_data_url
      ? sanitizeSafeRasterImageDataUrl(String(r.tag_photo_data_url)) || undefined
      : undefined;
  const tagPhotoThumbnailDataUrl = r.tag_photo_thumbnail_data_url
    ? sanitizeSafeRasterImageDataUrl(String(r.tag_photo_thumbnail_data_url)) || tagPhotoDataUrl
    : tagPhotoDataUrl;
  const tagPhotoBytes = ctx.finiteNonNeg(r.tag_photo_bytes, 0);
  const tagPhotoBytesReclaimed = ctx.finiteNonNeg(r.tag_photo_bytes_reclaimed, 0);
  const ocrConf = ctx.finiteNonNeg(r.ocr_confidence, 0);
  return {
    id: String(r.id),
    species: String(r.species),
    brand: String(r.brand || ''),
    productName: String(r.product_name),
    lotNumber: String(r.lot_number || ''),
    millCode: String(r.mill_code || ''),
    manufactureDateIso: String(r.manufacture_date_iso || ''),
    purchaseDateIso: String(r.purchase_date_iso),
    bagCount: ctx.finiteNonNeg(r.bag_count, 0),
    bagWeightValue: ctx.finiteNonNeg(r.bag_weight_value, 0),
    bagWeightUnit: String(r.bag_weight_unit || 'lbs'),
    totalQuantity: ctx.finiteNonNeg(r.total_quantity, 0),
    remainingQuantity: ctx.finiteNonNeg(r.remaining_quantity, 0),
    lowStockThreshold: ctx.finiteNonNeg(r.low_stock_threshold, 0),
    ...(totalCostRaw > 0 ? { totalCostCents: Math.round(totalCostRaw) } : {}),
    supplierName: String(r.supplier_name || ''),
    ...(proteinRaw > 0 ? { proteinPercent: proteinRaw } : {}),
    notes: String(r.notes || ''),
    ...(tagPhotoDataUrl ? { tagPhotoDataUrl } : {}),
    ...(tagPhotoThumbnailDataUrl ? { tagPhotoThumbnailDataUrl } : {}),
    ...(r.tag_photo_mime_type ? { tagPhotoMimeType: String(r.tag_photo_mime_type) } : {}),
    ...(tagPhotoBytes > 0 ? { tagPhotoBytes } : {}),
    ...(r.tag_photo_captured_date_iso
      ? { tagPhotoCapturedDateIso: String(r.tag_photo_captured_date_iso) }
      : {}),
    ...(r.tag_photo_purged_at_iso
      ? { tagPhotoPurgedAtIso: String(r.tag_photo_purged_at_iso) }
      : {}),
    ...(tagPhotoBytesReclaimed > 0 ? { tagPhotoBytesReclaimed } : {}),
    ...(r.ocr_raw_text ? { ocrRawText: String(r.ocr_raw_text) } : {}),
    ...(ocrConf > 0 ? { ocrConfidence: ocrConf } : {}),
    ...(Number(r.ocr_manual_override) === 1 ? { ocrManualOverride: true } : {}),
    ...(Number(r.recall_flagged) === 1 ? { recallFlagged: true } : {}),
    ...(r.recall_note ? { recallNote: String(r.recall_note) } : {}),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function mapFeedAllocationRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext
): FeedAllocation {
  const tType = String(r.target_type || 'general');
  const targetType: FeedAllocationTargetType =
    tType === 'cage' || tType === 'litter' || tType === 'animal' ? tType : 'general';
  return {
    id: String(r.id),
    species: String(r.species),
    feedBatchId: String(r.feed_batch_id),
    targetType,
    targetId: String(r.target_id || ''),
    targetLabel: String(r.target_label || ''),
    dateIso: String(r.date_iso),
    quantity: ctx.finiteNonNeg(r.quantity, 0),
    unit: String(r.unit || 'lbs'),
    notes: String(r.notes || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function mapLedgerEntryRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext,
  lightweightPhotos?: boolean
): LedgerEntry {
  const receiptPhotoDataUrl = lightweightPhotos
    ? undefined
    : r.receipt_photo_data_url
      ? sanitizeSafeRasterImageDataUrl(String(r.receipt_photo_data_url)) || undefined
      : undefined;
  const receiptPhotoThumbnailDataUrl = r.receipt_photo_thumbnail_data_url
    ? sanitizeSafeRasterImageDataUrl(String(r.receipt_photo_thumbnail_data_url)) ||
      receiptPhotoDataUrl
    : receiptPhotoDataUrl;
  const receiptPhotoBytes = ctx.finiteNonNeg(r.receipt_photo_bytes, 0);
  return {
    id: String(r.id),
    species: String(r.species),
    dateIso: String(r.date_iso || ''),
    entryType: normalizeLedgerEntryType(r.entry_type, 'expense'),
    category: normalizeLedgerCategory(r.category, 'other'),
    amountCents: Math.round(ctx.finiteNonNeg(r.amount_cents, 0)),
    title: String(r.title || ''),
    vendorOrParty: String(r.vendor_or_party || ''),
    ...(r.linked_animal_id ? { linkedAnimalId: String(r.linked_animal_id) } : {}),
    ...(r.linked_breeding_id ? { linkedBreedingId: String(r.linked_breeding_id) } : {}),
    ...(r.linked_feed_batch_id ? { linkedFeedBatchId: String(r.linked_feed_batch_id) } : {}),
    ...(r.linked_project_id ? { linkedProjectId: String(r.linked_project_id) } : {}),
    ...(receiptPhotoDataUrl ? { receiptPhotoDataUrl } : {}),
    ...(receiptPhotoThumbnailDataUrl ? { receiptPhotoThumbnailDataUrl } : {}),
    ...(r.receipt_photo_mime_type
      ? { receiptPhotoMimeType: String(r.receipt_photo_mime_type) }
      : {}),
    ...(receiptPhotoBytes > 0 ? { receiptPhotoBytes } : {}),
    notes: String(r.notes || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function mapProcessingLogRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext
): ProcessingLog {
  const dressPctRaw = ctx.finiteNonNeg(r.dress_out_percent, 0);
  const procCostRaw = Math.round(ctx.finiteNonNeg(r.processing_cost_cents, 0));
  const meatValRaw = Math.round(ctx.finiteNonNeg(r.meat_value_cents, 0));
  const peltValRaw = Math.round(ctx.finiteNonNeg(r.pelt_value_cents, 0));
  return {
    id: String(r.id),
    species: String(r.species),
    title: String(r.title || ''),
    ...(r.linked_animal_id ? { linkedAnimalId: String(r.linked_animal_id) } : {}),
    ...(r.linked_breeding_id ? { linkedBreedingId: String(r.linked_breeding_id) } : {}),
    scheduledDateIso: String(r.scheduled_date_iso || ''),
    harvestDateIso: String(r.harvest_date_iso || ''),
    status: normalizeProcessingStatus(r.status, 'Processed'),
    animalCount: Math.max(1, Math.round(ctx.finiteNonNeg(r.animal_count, 1))),
    liveWeightGrams: Math.round(ctx.finiteNonNeg(r.live_weight_grams, 0)),
    dressedWeightGrams: Math.round(ctx.finiteNonNeg(r.dressed_weight_grams, 0)),
    ...(dressPctRaw > 0 ? { dressOutPercent: dressPctRaw } : {}),
    peltCount: Math.round(ctx.finiteNonNeg(r.pelt_count, 0)),
    peltGrade: normalizePeltGrade(r.pelt_grade),
    peltColorNotes: String(r.pelt_color_notes || ''),
    ...(procCostRaw > 0 ? { processingCostCents: procCostRaw } : {}),
    ...(meatValRaw > 0 ? { meatValueCents: meatValRaw } : {}),
    ...(peltValRaw > 0 ? { peltValueCents: peltValRaw } : {}),
    notes: String(r.notes || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}
