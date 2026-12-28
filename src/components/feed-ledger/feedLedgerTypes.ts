/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared feed-ledger types and display helpers the screen and its tabs pass around: the screen props, the tab and filter unions, the batch form draft and the functions that fill and clear it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Feed Inventory Ledger, Pre-Compression Tag Lot-Number OCR & Biosecurity Auto-Purge
 * (`src/components/FeedLedgerScreen.tsx`).
 *
 * Features:
 * - Strictly species-isolated Feed Batch purchases & Intake Allocations linked to
 *   Cages/Pens, Active Litters, Animals, or General Facility.
 * - Pre-compression client-side OCR (`captureFeedTagWithPreCompressionOcr`) on feed tag
 *   photos to index mill lot numbers, mill codes, net weights, crude protein %, and brands,
 *   with clickable candidate chips and full manual override for faded mill stamps.
 * - Biosecurity Auto-Purge policy (30 / 60 / 90 days or Manual Only) that reclaims heavy
 *   tag photo storage once a lot number is indexed while preserving all lot metadata.
 * - Offline Manufacturer Emergency Directory & Lot Traceability lookup across pens/litters.
 */

import {
  FeedAllocation,
  FeedBatch,
  FeedPurgeWindowDays,
  WorkspaceSettings,
  WorkspaceSnapshot,
} from '../../domain/models';
import {
  ActiveSpeciesData,
} from '../../hooks/workspaceStore/storeFacades';

export interface FeedLedgerScreenProps {
  snapshot: WorkspaceSnapshot;
  activeData: ActiveSpeciesData;
  settings: WorkspaceSettings;
  onBackToHub: () => void;
  onOpenAnimal: (animalId: string) => void;
  onSaveFeedBatch: (
    draft: Omit<FeedBatch, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<boolean>;
  onDeleteFeedBatch: (id: string) => Promise<void> | void;
  onLogFeedAllocation: (
    draft: Omit<FeedAllocation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    options?: { syncLinkedCageFeed?: boolean }
  ) => Promise<boolean>;
  onDeleteFeedAllocation: (id: string) => Promise<void> | void;
  onRunBiosecurityPurge: (options?: {
    windowDays?: FeedPurgeWindowDays;
    silent?: boolean;
  }) => Promise<{ purgedCount: number; reclaimedBytes: number }>;
  onUpdateSettings: (patch: Partial<WorkspaceSettings>, options?: { silent?: boolean }) => void;
  onLoadFullTagPhoto?: (batchId: string) => Promise<string | null>;
}

export type FeedLedgerTab = 'inventory' | 'allocations' | 'biosecurity';
export type BatchFilter = 'all' | 'active' | 'low_stock' | 'recalled' | 'has_photo';

export interface BatchFormDraft {
  id?: string;
  _rev?: number;
  brand: string;
  productName: string;
  lotNumber: string;
  millCode: string;
  manufactureDateIso: string;
  purchaseDateIso: string;
  bagCount: string;
  bagWeightValue: string;
  bagWeightUnit: string;
  totalQuantity: string;
  totalManuallyEdited: boolean;
  remainingQuantity: string;
  remainingManuallyEdited: boolean;
  lowStockThreshold: string;
  totalCost: string;
  supplierName: string;
  proteinPercent: string;
  notes: string;
  tagPhotoDataUrl?: string;
  tagPhotoThumbnailDataUrl?: string;
  tagPhotoMimeType?: string;
  tagPhotoBytes?: number;
  tagPhotoCapturedDateIso?: string;
  tagPhotoPurgedAtIso?: string;
  tagPhotoBytesReclaimed?: number;
  ocrRawText?: string;
  ocrConfidence?: number;
  ocrManualOverride: boolean;
  recallFlagged: boolean;
  recallNote: string;
}

export function makeEmptyBatchDraft(): BatchFormDraft {
  return {
    brand: '',
    productName: '',
    lotNumber: '',
    millCode: '',
    manufactureDateIso: '',
    purchaseDateIso: '',
    bagCount: '1',
    bagWeightValue: '50',
    bagWeightUnit: 'lbs',
    totalQuantity: '50',
    totalManuallyEdited: false,
    remainingQuantity: '50',
    remainingManuallyEdited: false,
    lowStockThreshold: '25',
    totalCost: '',
    supplierName: '',
    proteinPercent: '',
    notes: '',
    ocrManualOverride: false,
    recallFlagged: false,
    recallNote: '',
  };
}

export function batchToFormDraft(batch: FeedBatch): BatchFormDraft {
  return {
    id: batch.id,
    ...(batch._rev !== undefined ? { _rev: batch._rev } : {}),
    brand: batch.brand,
    productName: batch.productName,
    lotNumber: batch.lotNumber,
    millCode: batch.millCode,
    manufactureDateIso: batch.manufactureDateIso,
    purchaseDateIso: batch.purchaseDateIso,
    bagCount: String(batch.bagCount || 0),
    bagWeightValue: String(batch.bagWeightValue || 0),
    bagWeightUnit: batch.bagWeightUnit || 'lbs',
    totalQuantity: String(batch.totalQuantity || 0),
    totalManuallyEdited: true,
    remainingQuantity: String(batch.remainingQuantity || 0),
    remainingManuallyEdited: true,
    lowStockThreshold: batch.lowStockThreshold > 0 ? String(batch.lowStockThreshold) : '',
    totalCost:
      typeof batch.totalCostCents === 'number' && batch.totalCostCents > 0
        ? (batch.totalCostCents / 100).toFixed(2)
        : '',
    supplierName: batch.supplierName,
    proteinPercent:
      typeof batch.proteinPercent === 'number' && batch.proteinPercent > 0
        ? String(batch.proteinPercent)
        : '',
    notes: batch.notes,
    tagPhotoDataUrl: batch.tagPhotoDataUrl,
    tagPhotoThumbnailDataUrl: batch.tagPhotoThumbnailDataUrl,
    tagPhotoMimeType: batch.tagPhotoMimeType,
    tagPhotoBytes: batch.tagPhotoBytes,
    tagPhotoCapturedDateIso: batch.tagPhotoCapturedDateIso,
    tagPhotoPurgedAtIso: batch.tagPhotoPurgedAtIso,
    tagPhotoBytesReclaimed: batch.tagPhotoBytesReclaimed,
    ocrRawText: batch.ocrRawText,
    ocrConfidence: batch.ocrConfidence,
    ocrManualOverride: Boolean(batch.ocrManualOverride),
    recallFlagged: Boolean(batch.recallFlagged),
    recallNote: batch.recallNote || '',
  };
}

