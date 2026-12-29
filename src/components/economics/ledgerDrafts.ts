/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The forms behind the ledger, processing and youth-project tabs: how a saved
 * record becomes editable text, and how an empty form starts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Draft shapes and the pure conversions between persisted records and the string fields the forms
 * edit. Moved verbatim out of `src/components/EconomicsLedgerScreen.tsx` so the screen reads as layout
 * and handlers; nothing here touches React, storage or the DOM, and every name and body is unchanged.
 */

import {
  LedgerCategory,
  LedgerEntry,
  LedgerEntryType,
  PeltGrade,
  ProcessingLog,
  parseDollarsToCents,
  ProcessingStatus,
  resolveSpeciesWeightUnit,
  todayDateIso,
  WeightUnit,
  YouthOrgType,
  YouthProjectBook,
} from '../../domain/models';
import { formatWeightInputValue } from '../../domain/models/weightInput';

export type EconomicsTab = 'ledger' | 'processing' | 'youth' | 'mileage';

export interface LedgerFormDraft {
  id?: string;
  _rev?: number;
  dateIso: string;
  entryType: LedgerEntryType;
  category: LedgerCategory;
  amount: string;
  title: string;
  vendorOrParty: string;
  linkedAnimalId: string;
  linkedBreedingId: string;
  linkedFeedBatchId: string;
  linkedProjectId: string;
  receiptPhotoDataUrl?: string;
  receiptPhotoThumbnailDataUrl?: string;
  receiptPhotoMimeType?: string;
  receiptPhotoBytes?: number;
  notes: string;
}

export interface ProcessingFormDraft {
  id?: string;
  _rev?: number;
  title: string;
  status: ProcessingStatus;
  scheduledDateIso: string;
  harvestDateIso: string;
  linkedAnimalId: string;
  linkedBreedingId: string;
  animalCount: string;
  liveWeightInput: string;
  dressedWeightInput: string;
  liveWeightUnit?: WeightUnit;
  dressedWeightUnit?: WeightUnit;
  peltCount: string;
  peltGrade: PeltGrade;
  peltColorNotes: string;
  processingCost: string;
  meatValue: string;
  peltValue: string;
  notes: string;
}

export interface YouthProjectFormDraft {
  id?: string;
  _rev?: number;
  organization: YouthOrgType;
  projectTitle: string;
  memberName: string;
  clubOrChapter: string;
  leaderOrAdvisor: string;
  projectYear: string;
  startDateIso: string;
  endDateIso: string;
  status: 'Active' | 'Completed';
  linkedAnimalIds: string[];
  linkedBreedingIds: string[];
  startingInventoryValue: string;
  endingInventoryValue: string;
  goalsAndReflection: string;
  showAndCommunityNotes: string;
  notes: string;
}

export function parseCurrencyInputToCents(input: string): number {
  return parseDollarsToCents(input);
}

export function formatCentsToInput(cents: number | undefined): string {
  if (typeof cents !== 'number' || !Number.isFinite(cents) || cents <= 0) return '';
  return (cents / 100).toFixed(2);
}

export function makeEmptyLedgerDraft(): LedgerFormDraft {
  return {
    dateIso: todayDateIso(),
    entryType: 'expense',
    category: 'feed',
    amount: '',
    title: '',
    vendorOrParty: '',
    linkedAnimalId: '',
    linkedBreedingId: '',
    linkedFeedBatchId: '',
    linkedProjectId: '',
    notes: '',
  };
}

export function ledgerToDraft(entry: LedgerEntry): LedgerFormDraft {
  return {
    id: entry.id,
    ...(entry._rev !== undefined ? { _rev: entry._rev } : {}),
    dateIso: entry.dateIso || todayDateIso(),
    entryType: entry.entryType,
    category: entry.category,
    amount: formatCentsToInput(entry.amountCents),
    title: entry.title,
    vendorOrParty: entry.vendorOrParty,
    linkedAnimalId: entry.linkedAnimalId || '',
    linkedBreedingId: entry.linkedBreedingId || '',
    linkedFeedBatchId: entry.linkedFeedBatchId || '',
    linkedProjectId: entry.linkedProjectId || '',
    receiptPhotoDataUrl: entry.receiptPhotoDataUrl,
    receiptPhotoThumbnailDataUrl: entry.receiptPhotoThumbnailDataUrl,
    receiptPhotoMimeType: entry.receiptPhotoMimeType,
    receiptPhotoBytes: entry.receiptPhotoBytes,
    notes: entry.notes,
  };
}

export function makeEmptyProcessingDraft(): ProcessingFormDraft {
  const today = todayDateIso();
  return {
    title: '',
    status: 'Processed',
    scheduledDateIso: today,
    harvestDateIso: today,
    linkedAnimalId: '',
    linkedBreedingId: '',
    animalCount: '1',
    liveWeightInput: '',
    dressedWeightInput: '',
    peltCount: '0',
    peltGrade: '',
    peltColorNotes: '',
    processingCost: '',
    meatValue: '',
    peltValue: '',
    notes: '',
  };
}

export function processingToDraft(
  log: ProcessingLog,
  weightUnit: ReturnType<typeof resolveSpeciesWeightUnit>
): ProcessingFormDraft {
  return {
    id: log.id,
    ...(log._rev !== undefined ? { _rev: log._rev } : {}),
    title: log.title,
    status: log.status,
    scheduledDateIso: log.scheduledDateIso || '',
    harvestDateIso: log.harvestDateIso || '',
    linkedAnimalId: log.linkedAnimalId || '',
    linkedBreedingId: log.linkedBreedingId || '',
    animalCount: String(log.animalCount || 1),
    liveWeightInput: formatWeightInputValue(log.liveWeightGrams, weightUnit),
    dressedWeightInput: formatWeightInputValue(log.dressedWeightGrams, weightUnit),
    liveWeightUnit: weightUnit,
    dressedWeightUnit: weightUnit,
    peltCount: String(log.peltCount || 0),
    peltGrade: log.peltGrade || '',
    peltColorNotes: log.peltColorNotes || '',
    processingCost: formatCentsToInput(log.processingCostCents),
    meatValue: formatCentsToInput(log.meatValueCents),
    peltValue: formatCentsToInput(log.peltValueCents),
    notes: log.notes || '',
  };
}

export function makeEmptyProjectDraft(
  defaultMemberName: string,
  organization: YouthOrgType = '4-H'
): YouthProjectFormDraft {
  const today = todayDateIso();
  return {
    organization,
    projectTitle: '',
    memberName: defaultMemberName,
    clubOrChapter: '',
    leaderOrAdvisor: '',
    projectYear: today.slice(0, 4),
    startDateIso: today,
    endDateIso: '',
    status: 'Active',
    linkedAnimalIds: [],
    linkedBreedingIds: [],
    startingInventoryValue: '',
    endingInventoryValue: '',
    goalsAndReflection: '',
    showAndCommunityNotes: '',
    notes: '',
  };
}

export function projectToDraft(project: YouthProjectBook): YouthProjectFormDraft {
  return {
    id: project.id,
    ...(project._rev !== undefined ? { _rev: project._rev } : {}),
    organization: project.organization,
    projectTitle: project.projectTitle,
    memberName: project.memberName,
    clubOrChapter: project.clubOrChapter,
    leaderOrAdvisor: project.leaderOrAdvisor,
    projectYear: project.projectYear,
    startDateIso: project.startDateIso,
    endDateIso: project.endDateIso,
    status: project.status,
    linkedAnimalIds: [...(project.linkedAnimalIds ?? [])],
    linkedBreedingIds: [...(project.linkedBreedingIds ?? [])],
    startingInventoryValue: formatCentsToInput(project.startingInventoryValueCents),
    endingInventoryValue: formatCentsToInput(project.endingInventoryValueCents),
    // A book saved before these free-text fields existed has no value here, and the form's submit
    // path calls `.trim()` on every draft string, so a legacy row must open with '' not `undefined`.
    goalsAndReflection: project.goalsAndReflection ?? '',
    showAndCommunityNotes: project.showAndCommunityNotes ?? '',
    notes: project.notes ?? '',
  };
}
