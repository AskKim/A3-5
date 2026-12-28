/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared types and helpers for the economics ledger split.
 * PART 2 — FOR AI / DEVELOPERS: Split unchanged out of `economicsLedger.ts`.
 */

import { escapeCsvCell, UTF8_BOM } from '../csvExport';
import { escapeSafeHtml } from '../inputSanitization';
import {
  Animal,
  WorkspaceSettings,
  BreedingRecord,
  FeedAllocation,
  FeedBatch,
  formatCurrencyCents,
  formatReadableDate,
  formatWeight,
  LEDGER_CATEGORY_OPTIONS,
  localDateOfTimestamp,
  LedgerCategory,
  LedgerEntry,
  normalizeCurrencyCode,
  PeltGrade,
  ProcessingLog,
  resolveSpeciesWeightUnit,
  SpeciesProfile,
  todayDateIso,
  WeightUnit,
  YouthProjectBook,
} from '../models';
import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';

export { escapeCsvCell, UTF8_BOM } from '../csvExport';
export { escapeSafeHtml } from '../inputSanitization';
export type {
  Animal,
  WorkspaceSettings,
  BreedingRecord,
  FeedAllocation,
  FeedBatch,
  LedgerCategory,
  LedgerEntry,
  PeltGrade,
  ProcessingLog,
  SpeciesProfile,
  WeightUnit,
  YouthProjectBook,
} from '../models';
export {
  formatCurrencyCents,
  formatReadableDate,
  formatWeight,
  LEDGER_CATEGORY_OPTIONS,
  localDateOfTimestamp,
  normalizeCurrencyCode,
  resolveSpeciesWeightUnit,
  todayDateIso,
} from '../models';
export { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';

export interface AnimalProfitMarginRow {
  animal: Animal;
  directSaleCents: number;
  studFeesEarnedCents: number;
  ledgerIncomeCents: number;
  processingRevenueCents: number;
  totalRevenueCents: number;
  purchaseCostCents: number;
  studFeesPaidCents: number;
  allocatedFeedCostCents: number;
  ledgerExpenseCents: number;
  processingCostCents: number;
  totalCostCents: number;
  netProfitCents: number;
  marginPercent: number | null;
}

export interface LitterProfitMarginRow {
  breeding: BreedingRecord;
  label: string;
  offspringMatchedCount: number;
  offspringSalesCents: number;
  studFeesEarnedCents: number;
  ledgerIncomeCents: number;
  processingRevenueCents: number;
  totalRevenueCents: number;
  studFeesPaidCents: number;
  allocatedFeedCostCents: number;
  ledgerExpenseCents: number;
  processingCostCents: number;
  totalCostCents: number;
  netProfitCents: number;
  marginPercent: number | null;
  costPerWeanedCents: number | null;
}

export interface ExpenseCategoryBreakdownItem {
  categoryKey: string;
  label: string;
  amountCents: number;
  sharePercent: number;
}

export interface SpeciesEconomicsSummary {
  currencyCode: string;
  totalRevenueCents: number;
  totalExpenseCents: number;
  netProfitCents: number;
  marginPercent: number | null;
  animalSalesRevenueCents: number;
  studFeesEarnedCents: number;
  ledgerIncomeCents: number;
  processingRevenueCents: number;
  animalPurchaseCostsCents: number;
  studFeesPaidCents: number;
  unlinkedFeedBatchCostCents: number;
  ledgerExpensesCents: number;
  processingCostCents: number;
  receiptAttachedCount: number;
  expenseBreakdown: ExpenseCategoryBreakdownItem[];
}

export interface ProcessingSummary {
  totalLogs: number;
  scheduledCount: number;
  processedCount: number;
  cancelledCount: number;
  upcomingScheduledLogs: ProcessingLog[];
  overdueScheduledLogs: ProcessingLog[];
  totalAnimalsProcessed: number;
  totalLiveWeightGrams: number;
  totalDressedWeightGrams: number;
  averageDressOutPercent: number | null;
  totalPelts: number;
  peltGradeCounts: Record<string, number>;
  totalMeatValueCents: number;
  totalPeltValueCents: number;
  totalProcessingCostCents: number;
}

export interface YouthProjectSummary {
  project: YouthProjectBook;
  enrolledAnimals: Animal[];
  enrolledBreedings: BreedingRecord[];
  linkedLedgerEntries: LedgerEntry[];
  feedLogCount: number;
  totalFeedQuantity: number;
  totalFeedLogCostCents: number;
  ledgerIncomeCents: number;
  ledgerExpenseCents: number;
  enrolledAnimalSalesCents: number;
  enrolledAnimalPurchaseCents: number;
  totalIncomeCents: number;
  totalExpenseCents: number;
  cashNetCents: number;
  inventoryDeltaCents: number;
  netProjectProfitCents: number;
}

export function getLedgerCategoryLabel(category: LedgerCategory | string): string {
  const found = LEDGER_CATEGORY_OPTIONS.find((opt) => opt.value === category);
  return found ? found.label : category || 'Other';
}

export function safeCents(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.round(value))
    : 0;
}

export function isDateInRange(d: string | undefined, from: string, to: string): boolean {
  if (!from && !to) return true;
  const clean = (d || '').trim();
  if (!clean) return false;
  if (from && clean < from) return false;
  if (to && clean > to) return false;
  return true;
}

export function calculateDressOutPercent(
  liveWeightGrams: number,
  dressedWeightGrams: number
): number | undefined {
  if (
    !Number.isFinite(liveWeightGrams) ||
    !Number.isFinite(dressedWeightGrams) ||
    liveWeightGrams <= 0 ||
    dressedWeightGrams <= 0
  ) {
    return undefined;
  }
  const pct = (dressedWeightGrams / liveWeightGrams) * 100;
  return Math.round(pct * 10) / 10;
}
