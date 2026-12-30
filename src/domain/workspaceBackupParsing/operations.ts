/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads feed, ledger, processing, youth-project, wool, mileage, journal and judge records from a backup.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Operations reader moved verbatim out of `src/domain/workspaceBackupParsing.ts` (R10(a)); the barrel re-exports it.
 */
import { normalizeJournalEntry } from '@askkim/pedigree-journal/journal';
import {
  normalizeJudgeAssignment,
  normalizeJudgeClubContact,
  normalizeJudgeExpense,
} from '@askkim/pedigree-judge/judgeNotebook';
import { normalizeMileageLog } from '../mileageTaxLog';
import {
  FeedAllocation,
  FeedAllocationTargetType,
  FeedBatch,
  JournalEntry,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  LedgerEntry,
  MileageLog,
  ProcessingLog,
  WorkspaceSettings,
  WoolHarvest,
  YMD_DATE,
  YouthProjectBook,
  normalizeLedgerCategory,
  normalizeLedgerEntryType,
  normalizePeltGrade,
  normalizeProcessingStatus,
  normalizeYouthOrgType,
  normalizeYouthProjectFeedLogs,
  todayDateIso,
} from '../models';
import { normalizeWoolHarvest } from '@askkim/wool/woolFiber';
import {
  isSafeRecordKey,
  sanitizePlainText,
  sanitizeSafeRasterImageDataUrl,
  sanitizeSingleLineText,
} from '../inputSanitization';
import { backupFiniteNonNeg, isObj, safeId, stampOrFileStamp } from './shared';

/** Feed, ledger, processing, youth-project, wool, mileage, journal and judge records. */
export function parseWorkspaceBackupOperations(
  raw: Record<string, unknown>,
  ts: string,
  settings: WorkspaceSettings
): {
  feedBatches: FeedBatch[];
  feedAllocations: FeedAllocation[];
  ledgerEntries: LedgerEntry[];
  processingLogs: ProcessingLog[];
  youthProjectBooks: YouthProjectBook[];
  woolHarvests: WoolHarvest[];
  mileageLogs: MileageLog[];
  journalEntries: JournalEntry[];
  judgeClubs: JudgeClubContact[];
  judgeAssignments: JudgeAssignment[];
  judgeExpenses: JudgeExpense[];
} {
  const feedBatches: FeedBatch[] = (Array.isArray(raw.feedBatches) ? raw.feedBatches : [])
    .filter(isObj)
    .map((f: Record<string, unknown>) => {
      const safeTagPhoto = sanitizeSafeRasterImageDataUrl(f.tagPhotoDataUrl) || undefined;
      const safeTagThumb =
        sanitizeSafeRasterImageDataUrl(f.tagPhotoThumbnailDataUrl) || safeTagPhoto || undefined;
      const rawCapDate =
        typeof f.tagPhotoCapturedDateIso === 'string' ? f.tagPhotoCapturedDateIso.trim() : '';
      const rawMfgDate =
        typeof f.manufactureDateIso === 'string' ? f.manufactureDateIso.trim() : '';
      const rawPurchaseDate =
        typeof f.purchaseDateIso === 'string' ? f.purchaseDateIso.trim() : '';
      return {
        id: safeId(f.id),
        species: sanitizeSingleLineText(f.species, 100) || 'Rabbit',
        brand: sanitizeSingleLineText(f.brand || '', 140),
        productName: sanitizeSingleLineText(f.productName || '', 180) || 'Feed Batch',
        lotNumber: sanitizeSingleLineText(f.lotNumber || '', 80),
        millCode: sanitizeSingleLineText(f.millCode || '', 80),
        manufactureDateIso: YMD_DATE.test(rawMfgDate) ? rawMfgDate : '',
        purchaseDateIso: YMD_DATE.test(rawPurchaseDate)
          ? rawPurchaseDate
          : todayDateIso(),
        bagCount: backupFiniteNonNeg(f.bagCount, 0),
        bagWeightValue: backupFiniteNonNeg(f.bagWeightValue, 0),
        bagWeightUnit: sanitizeSingleLineText(f.bagWeightUnit || 'lbs', 30) || 'lbs',
        totalQuantity: backupFiniteNonNeg(f.totalQuantity, 0),
        remainingQuantity: backupFiniteNonNeg(f.remainingQuantity, 0),
        lowStockThreshold: backupFiniteNonNeg(f.lowStockThreshold, 0),
        totalCostCents:
          f.totalCostCents !== undefined ? Math.round(backupFiniteNonNeg(f.totalCostCents, 0)) : undefined,
        supplierName: sanitizeSingleLineText(f.supplierName || '', 160),
        proteinPercent:
          f.proteinPercent !== undefined && backupFiniteNonNeg(f.proteinPercent, 0) > 0
            ? backupFiniteNonNeg(f.proteinPercent, 0)
            : undefined,
        notes: sanitizePlainText(f.notes || '', 20_000),
        ...(safeTagPhoto ? { tagPhotoDataUrl: safeTagPhoto } : {}),
        ...(safeTagThumb ? { tagPhotoThumbnailDataUrl: safeTagThumb } : {}),
        ...(f.tagPhotoMimeType ? { tagPhotoMimeType: sanitizeSingleLineText(f.tagPhotoMimeType, 80) } : {}),
        ...(backupFiniteNonNeg(f.tagPhotoBytes, 0) > 0 ? { tagPhotoBytes: backupFiniteNonNeg(f.tagPhotoBytes, 0) } : {}),
        ...( YMD_DATE.test(rawCapDate) ? { tagPhotoCapturedDateIso: rawCapDate } : {}),
        ...(typeof f.tagPhotoPurgedAtIso === 'string' && f.tagPhotoPurgedAtIso
          ? { tagPhotoPurgedAtIso: sanitizeSingleLineText(f.tagPhotoPurgedAtIso, 64) }
          : {}),
        ...(backupFiniteNonNeg(f.tagPhotoBytesReclaimed, 0) > 0
          ? { tagPhotoBytesReclaimed: backupFiniteNonNeg(f.tagPhotoBytesReclaimed, 0) }
          : {}),
        ...(typeof f.ocrRawText === 'string' && f.ocrRawText
          ? { ocrRawText: sanitizePlainText(f.ocrRawText, 6000) }
          : {}),
        ...(f.ocrConfidence !== undefined && Number.isFinite(Number(f.ocrConfidence))
          ? { ocrConfidence: Math.max(0, Math.min(100, Number(f.ocrConfidence))) }
          : {}),
        ...(f.ocrManualOverride ? { ocrManualOverride: true } : {}),
        ...(f.recallFlagged ? { recallFlagged: true } : {}),
        ...(f.recallNote ? { recallNote: sanitizePlainText(f.recallNote, 1000) } : {}),
        ...(typeof f._rev === 'number' && Number.isFinite(f._rev) ? { _rev: Math.floor(f._rev) } : {}),
        createdAt: stampOrFileStamp(f.createdAt, ts),
        updatedAt: stampOrFileStamp(f.updatedAt, ts),
      } satisfies FeedBatch;
    });

  const feedAllocations: FeedAllocation[] = (
    Array.isArray(raw.feedAllocations) ? raw.feedAllocations : []
  )
    .filter(isObj)
    .map((fa: Record<string, unknown>) => {
      const targetType: FeedAllocationTargetType =
        fa.targetType === 'cage' ||
        fa.targetType === 'litter' ||
        fa.targetType === 'animal'
          ? fa.targetType
          : 'general';
      const rawDate = typeof fa.dateIso === 'string' ? fa.dateIso.trim() : '';
      return {
        id: safeId(fa.id),
        species: sanitizeSingleLineText(fa.species, 100) || 'Rabbit',
        feedBatchId: typeof fa.feedBatchId === 'string' && isSafeRecordKey(fa.feedBatchId) ? fa.feedBatchId : '',
        targetType,
        targetId: typeof fa.targetId === 'string' && isSafeRecordKey(fa.targetId) ? fa.targetId : '',
        targetLabel: sanitizeSingleLineText(fa.targetLabel || '', 160),
        dateIso: YMD_DATE.test(rawDate) ? rawDate : todayDateIso(),
        quantity: backupFiniteNonNeg(fa.quantity, 0),
        unit: sanitizeSingleLineText(fa.unit || 'lbs', 30) || 'lbs',
        notes: sanitizePlainText(fa.notes || '', 5000),
        ...(typeof fa._rev === 'number' && Number.isFinite(fa._rev) ? { _rev: Math.floor(fa._rev) } : {}),
        createdAt: stampOrFileStamp(fa.createdAt, ts),
        updatedAt: stampOrFileStamp(fa.updatedAt, ts),
      } satisfies FeedAllocation;
    });

  const ledgerEntries: LedgerEntry[] = (
    Array.isArray(raw.ledgerEntries) ? raw.ledgerEntries : []
  )
    .filter(isObj)
    .map((le: Record<string, unknown>) => {
      const rawDate = typeof le.dateIso === 'string' ? le.dateIso.trim() : '';
      const receiptData = sanitizeSafeRasterImageDataUrl(le.receiptPhotoDataUrl);
      const receiptThumb = sanitizeSafeRasterImageDataUrl(le.receiptPhotoThumbnailDataUrl);
      return {
        id: safeId(le.id),
        species: sanitizeSingleLineText(le.species, 100) || 'Rabbit',
        dateIso: YMD_DATE.test(rawDate) ? rawDate : todayDateIso(),
        entryType: normalizeLedgerEntryType(le.entryType, 'expense'),
        category: normalizeLedgerCategory(le.category, 'other'),
        amountCents: Math.round(backupFiniteNonNeg(le.amountCents, 0)),
        title: sanitizeSingleLineText(le.title || 'Transaction', 200) || 'Transaction',
        vendorOrParty: sanitizeSingleLineText(le.vendorOrParty || '', 160),
        ...(typeof le.linkedAnimalId === 'string' && isSafeRecordKey(le.linkedAnimalId)
          ? { linkedAnimalId: le.linkedAnimalId }
          : {}),
        ...(typeof le.linkedBreedingId === 'string' && isSafeRecordKey(le.linkedBreedingId)
          ? { linkedBreedingId: le.linkedBreedingId }
          : {}),
        ...(typeof le.linkedFeedBatchId === 'string' && isSafeRecordKey(le.linkedFeedBatchId)
          ? { linkedFeedBatchId: le.linkedFeedBatchId }
          : {}),
        ...(typeof le.linkedProjectId === 'string' && isSafeRecordKey(le.linkedProjectId)
          ? { linkedProjectId: le.linkedProjectId }
          : {}),
        ...(receiptData ? { receiptPhotoDataUrl: receiptData } : {}),
        ...(receiptThumb ? { receiptPhotoThumbnailDataUrl: receiptThumb } : {}),
        ...(typeof le.receiptPhotoMimeType === 'string' && le.receiptPhotoMimeType
          ? { receiptPhotoMimeType: sanitizeSingleLineText(le.receiptPhotoMimeType, 60) }
          : {}),
        ...(le.receiptPhotoBytes !== undefined
          ? { receiptPhotoBytes: Math.round(backupFiniteNonNeg(le.receiptPhotoBytes, 0)) }
          : {}),
        notes: sanitizePlainText(le.notes || '', 5000),
        ...(typeof le._rev === 'number' && Number.isFinite(le._rev) ? { _rev: Math.floor(le._rev) } : {}),
        createdAt: stampOrFileStamp(le.createdAt, ts),
        updatedAt: stampOrFileStamp(le.updatedAt, ts),
      } satisfies LedgerEntry;
    });

  const processingLogs: ProcessingLog[] = (
    Array.isArray(raw.processingLogs) ? raw.processingLogs : []
  )
    .filter(isObj)
    .map((pl: Record<string, unknown>) => {
      const schedDate = typeof pl.scheduledDateIso === 'string' ? pl.scheduledDateIso.trim() : '';
      const harvDate = typeof pl.harvestDateIso === 'string' ? pl.harvestDateIso.trim() : '';
      const liveW = Math.round(backupFiniteNonNeg(pl.liveWeightGrams, 0));
      const dressedW = Math.round(backupFiniteNonNeg(pl.dressedWeightGrams, 0));
      const dressPct =
        liveW > 0 && dressedW > 0
          ? Math.round((dressedW / liveW) * 1000) / 10
          : typeof pl.dressOutPercent === 'number' && Number.isFinite(pl.dressOutPercent)
          ? Math.round(pl.dressOutPercent * 10) / 10
          : undefined;
      return {
        id: safeId(pl.id),
        species: sanitizeSingleLineText(pl.species, 100) || 'Rabbit',
        title: sanitizeSingleLineText(pl.title || 'Processing Batch', 200) || 'Processing Batch',
        ...(typeof pl.linkedAnimalId === 'string' && isSafeRecordKey(pl.linkedAnimalId)
          ? { linkedAnimalId: pl.linkedAnimalId }
          : {}),
        ...(typeof pl.linkedBreedingId === 'string' && isSafeRecordKey(pl.linkedBreedingId)
          ? { linkedBreedingId: pl.linkedBreedingId }
          : {}),
        scheduledDateIso: YMD_DATE.test(schedDate) ? schedDate : '',
        harvestDateIso: YMD_DATE.test(harvDate) ? harvDate : '',
        status: normalizeProcessingStatus(pl.status, 'Processed'),
        animalCount: Math.max(1, Math.round(backupFiniteNonNeg(pl.animalCount, 1))),
        liveWeightGrams: liveW,
        dressedWeightGrams: dressedW,
        ...(dressPct !== undefined ? { dressOutPercent: dressPct } : {}),
        peltCount: Math.round(backupFiniteNonNeg(pl.peltCount, 0)),
        peltGrade: normalizePeltGrade(pl.peltGrade),
        peltColorNotes: sanitizeSingleLineText(pl.peltColorNotes || '', 240),
        ...(pl.processingCostCents !== undefined
          ? { processingCostCents: Math.round(backupFiniteNonNeg(pl.processingCostCents, 0)) }
          : {}),
        ...(pl.meatValueCents !== undefined
          ? { meatValueCents: Math.round(backupFiniteNonNeg(pl.meatValueCents, 0)) }
          : {}),
        ...(pl.peltValueCents !== undefined
          ? { peltValueCents: Math.round(backupFiniteNonNeg(pl.peltValueCents, 0)) }
          : {}),
        notes: sanitizePlainText(pl.notes || '', 5000),
        ...(typeof pl._rev === 'number' && Number.isFinite(pl._rev) ? { _rev: Math.floor(pl._rev) } : {}),
        createdAt: stampOrFileStamp(pl.createdAt, ts),
        updatedAt: stampOrFileStamp(pl.updatedAt, ts),
      } satisfies ProcessingLog;
    });

  const youthProjectBooks: YouthProjectBook[] = (
    Array.isArray(raw.youthProjectBooks) ? raw.youthProjectBooks : []
  )
    .filter(isObj)
    .map((yp: Record<string, unknown>) => {
      const startDate = typeof yp.startDateIso === 'string' ? yp.startDateIso.trim() : '';
      const endDate = typeof yp.endDateIso === 'string' ? yp.endDateIso.trim() : '';
      return {
        id: safeId(yp.id),
        species: sanitizeSingleLineText(yp.species, 100) || 'Rabbit',
        organization: normalizeYouthOrgType(yp.organization, '4-H'),
        projectTitle: sanitizeSingleLineText(yp.projectTitle || 'Youth Livestock Project', 180) || 'Youth Livestock Project',
        memberName: sanitizeSingleLineText(yp.memberName || '', 140),
        clubOrChapter: sanitizeSingleLineText(yp.clubOrChapter || '', 160),
        leaderOrAdvisor: sanitizeSingleLineText(yp.leaderOrAdvisor || '', 140),
        projectYear: sanitizeSingleLineText(yp.projectYear || todayDateIso().slice(0, 4), 16) || todayDateIso().slice(0, 4),
        startDateIso: YMD_DATE.test(startDate) ? startDate : todayDateIso(),
        endDateIso: YMD_DATE.test(endDate) ? endDate : '',
        status: yp.status === 'Completed' ? 'Completed' : 'Active',
        linkedAnimalIds: Array.isArray(yp.linkedAnimalIds)
          ? yp.linkedAnimalIds.filter((id: unknown): id is string => typeof id === 'string' && isSafeRecordKey(id))
          : [],
        linkedBreedingIds: Array.isArray(yp.linkedBreedingIds)
          ? yp.linkedBreedingIds.filter((id: unknown): id is string => typeof id === 'string' && isSafeRecordKey(id))
          : [],
        startingInventoryValueCents: Math.round(backupFiniteNonNeg(yp.startingInventoryValueCents, 0)),
        endingInventoryValueCents: Math.round(backupFiniteNonNeg(yp.endingInventoryValueCents, 0)),
        feedLogs: normalizeYouthProjectFeedLogs(yp.feedLogs),
        goalsAndReflection: sanitizePlainText(yp.goalsAndReflection || '', 10_000),
        showAndCommunityNotes: sanitizePlainText(yp.showAndCommunityNotes || '', 10_000),
        notes: sanitizePlainText(yp.notes || '', 5000),
        ...(typeof yp._rev === 'number' && Number.isFinite(yp._rev) ? { _rev: Math.floor(yp._rev) } : {}),
        createdAt: stampOrFileStamp(yp.createdAt, ts),
        updatedAt: stampOrFileStamp(yp.updatedAt, ts),
      } satisfies YouthProjectBook;
    });

  const woolHarvests: WoolHarvest[] = (
    Array.isArray(raw.woolHarvests) ? raw.woolHarvests : []
  )
    .map((wh: unknown) => normalizeWoolHarvest(wh, settings.defaultSpecies || 'Rabbit'))
    .filter((wh: WoolHarvest | null): wh is WoolHarvest => Boolean(wh));

  const mileageLogs: MileageLog[] = (
    Array.isArray(raw.mileageLogs) ? raw.mileageLogs : []
  )
    .map((ml: unknown) => normalizeMileageLog(ml))
    .filter((ml: MileageLog | null): ml is MileageLog => Boolean(ml));

  const journalEntries: JournalEntry[] = (
    Array.isArray(raw.journalEntries) ? raw.journalEntries : []
  )
    .map((je: unknown) => normalizeJournalEntry(je))
    .filter((je: JournalEntry | null): je is JournalEntry => Boolean(je));

  const judgeClubs: JudgeClubContact[] = (
    Array.isArray(raw.judgeClubs) ? raw.judgeClubs : []
  )
    .map((jc: unknown) => normalizeJudgeClubContact(jc))
    .filter((jc: JudgeClubContact | null): jc is JudgeClubContact => Boolean(jc));

  const judgeAssignments: JudgeAssignment[] = (
    Array.isArray(raw.judgeAssignments) ? raw.judgeAssignments : []
  )
    .map((ja: unknown) => normalizeJudgeAssignment(ja))
    .filter((ja: JudgeAssignment | null): ja is JudgeAssignment => Boolean(ja));

  const judgeExpenses: JudgeExpense[] = (
    Array.isArray(raw.judgeExpenses) ? raw.judgeExpenses : []
  )
    .map((jx: unknown) => normalizeJudgeExpense(jx))
    .filter((jx: JudgeExpense | null): jx is JudgeExpense => Boolean(jx));

  return {
    feedBatches,
    feedAllocations,
    ledgerEntries,
    processingLogs,
    youthProjectBooks,
    woolHarvests,
    mileageLogs,
    journalEntries,
    judgeClubs,
    judgeAssignments,
    judgeExpenses,
  };
}
