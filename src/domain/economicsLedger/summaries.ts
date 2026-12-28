/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Works out species economics, processing and youth-project summaries from the animals, breedings, ledger entries, feed batches and processing logs.
 * PART 2 — FOR AI / DEVELOPERS: Species, processing and youth-project summaries.
 * Split unchanged out of `economicsLedger.ts`.
 */

import {
  Animal,
  BreedingRecord,
  LedgerEntry,
  FeedBatch,
  ProcessingLog,
  YouthProjectBook,
  normalizeCurrencyCode,
  getLedgerCategoryLabel,
  safeCents,
  isDateInRange,
  localDateOfTimestamp,
  calculateDressOutPercent,
  todayDateIso,
  SpeciesEconomicsSummary,
  ExpenseCategoryBreakdownItem,
  ProcessingSummary,
  YouthProjectSummary,
} from './shared';
import type { PeltGrade } from './shared';

export function evaluateSpeciesEconomicsSummary(params: {
  animals: readonly Animal[];
  breedings: readonly BreedingRecord[];
  ledgerEntries: readonly LedgerEntry[];
  feedBatches: readonly FeedBatch[];
  processingLogs: readonly ProcessingLog[];
  currencyCode?: string;
  dateFromIso?: string;
  dateToIso?: string;
}): SpeciesEconomicsSummary {
  const currencyCode = normalizeCurrencyCode(params.currencyCode, 'USD');
  const from = (params.dateFromIso || '').trim();
  const to = (params.dateToIso || '').trim();
  const inRange = (d: string | undefined) => isDateInRange(d, from, to);

  let animalSalesRevenueCents = 0;
  let animalPurchaseCostsCents = 0;
  for (const a of params.animals) {
    if (
      (a.status === 'Sold' || (a.salePriceCents || 0) > 0) &&
      inRange(a.soldDateIso || localDateOfTimestamp(a.updatedAt))
    ) {
      animalSalesRevenueCents += safeCents(a.salePriceCents);
    }
    if (
      (a.purchaseCostCents || 0) > 0 &&
      inRange(a.birthDateIso || localDateOfTimestamp(a.createdAt))
    ) {
      animalPurchaseCostsCents += safeCents(a.purchaseCostCents);
    }
  }

  let studFeesEarnedCents = 0;
  let studFeesPaidCents = 0;
  for (const b of params.breedings) {
    if (!inRange(b.actualBirthDateIso || b.bredDateIso)) continue;
    const fee = safeCents(b.serviceFeeCents);
    if (fee <= 0) continue;
    if (b.serviceFeeDirection === 'paid') {
      studFeesPaidCents += fee;
    } else {
      studFeesEarnedCents += fee;
    }
  }

  let ledgerIncomeCents = 0;
  let ledgerExpensesCents = 0;
  let receiptAttachedCount = 0;
  const linkedFeedBatchIdsInLedger = new Set<string>();
  const expenseByCat = new Map<string, { label: string; amountCents: number }>();

  const addCatExpense = (categoryKey: string, label: string, cents: number) => {
    if (cents <= 0) return;
    const existing = expenseByCat.get(categoryKey);
    if (existing) {
      existing.amountCents += cents;
    } else {
      expenseByCat.set(categoryKey, { label, amountCents: cents });
    }
  };

  for (const entry of params.ledgerEntries) {
    if (!inRange(entry.dateIso)) continue;
    if (entry.receiptPhotoDataUrl || entry.receiptPhotoThumbnailDataUrl) {
      receiptAttachedCount += 1;
    }
    const amt = safeCents(entry.amountCents);
    if (entry.entryType === 'income') {
      ledgerIncomeCents += amt;
    } else {
      ledgerExpensesCents += amt;
      if (entry.linkedFeedBatchId) {
        linkedFeedBatchIdsInLedger.add(entry.linkedFeedBatchId);
      }
      addCatExpense(entry.category, getLedgerCategoryLabel(entry.category), amt);
    }
  }

  let unlinkedFeedBatchCostCents = 0;
  for (const batch of params.feedBatches) {
    if (linkedFeedBatchIdsInLedger.has(batch.id)) continue;
    if (!inRange(batch.purchaseDateIso)) continue;
    const cost = safeCents(batch.totalCostCents);
    if (cost > 0) {
      unlinkedFeedBatchCostCents += cost;
    }
  }
  addCatExpense('feed', 'Feed & Supplements', unlinkedFeedBatchCostCents);
  addCatExpense('animal_purchase', 'Stock Purchases', animalPurchaseCostsCents);
  addCatExpense('stud_fee_paid', 'Stud Fees Paid', studFeesPaidCents);

  let processingRevenueCents = 0;
  let processingCostCents = 0;
  for (const log of params.processingLogs) {
    if (log.status === 'Cancelled') continue;
    if (!inRange(log.harvestDateIso || log.scheduledDateIso)) continue;
    const pCost = safeCents(log.processingCostCents);
    processingCostCents += pCost;
    if (log.status === 'Processed') {
      processingRevenueCents +=
        safeCents(log.meatValueCents) +
        safeCents(log.peltValueCents);
    }
  }
  addCatExpense('processing', 'Butcher & Pelt Processing', processingCostCents);

  const totalRevenueCents =
    animalSalesRevenueCents + studFeesEarnedCents + ledgerIncomeCents + processingRevenueCents;
  const totalExpenseCents =
    animalPurchaseCostsCents +
    studFeesPaidCents +
    unlinkedFeedBatchCostCents +
    ledgerExpensesCents +
    processingCostCents;
  const netProfitCents = totalRevenueCents - totalExpenseCents;
  const marginPercent =
    totalRevenueCents > 0
      ? Math.round(((netProfitCents / totalRevenueCents) * 100) * 10) / 10
      : null;

  const expenseRows = Array.from(expenseByCat.entries())
    .map(([categoryKey, info]) => ({
      categoryKey,
      label: info.label,
      amountCents: info.amountCents,
      shareTenths:
        totalExpenseCents > 0
          ? Math.round((info.amountCents / totalExpenseCents) * 1000)
          : 0,
    }))
    .sort((a, b) => b.amountCents - a.amountCents);
  if (totalExpenseCents > 0 && expenseRows.length > 0) {
    const totalTenths = expenseRows.reduce((sum, item) => sum + item.shareTenths, 0);
    expenseRows[0].shareTenths += 1000 - totalTenths;
  }
  const expenseBreakdown: ExpenseCategoryBreakdownItem[] = expenseRows.map(
    ({ shareTenths, ...item }) => ({
      ...item,
      sharePercent: shareTenths / 10,
    })
  );

  return {
    currencyCode,
    totalRevenueCents,
    totalExpenseCents,
    netProfitCents,
    marginPercent,
    animalSalesRevenueCents,
    studFeesEarnedCents,
    ledgerIncomeCents,
    processingRevenueCents,
    animalPurchaseCostsCents,
    studFeesPaidCents,
    unlinkedFeedBatchCostCents,
    ledgerExpensesCents,
    processingCostCents,
    receiptAttachedCount,
    expenseBreakdown,
  };
}

export function evaluateProcessingSummary(
  logs: readonly ProcessingLog[],
  referenceDateIso: string = todayDateIso()
): ProcessingSummary {
  let scheduledCount = 0;
  let processedCount = 0;
  let cancelledCount = 0;
  const upcomingScheduledLogs: ProcessingLog[] = [];
  const overdueScheduledLogs: ProcessingLog[] = [];
  let totalAnimalsProcessed = 0;
  let totalLiveWeightGrams = 0;
  let totalDressedWeightGrams = 0;
  let pairedLiveWeightGrams = 0;
  let pairedDressedWeightGrams = 0;
  let totalPelts = 0;
  const peltGradeCounts: Record<string, number> = {};
  let totalMeatValueCents = 0;
  let totalPeltValueCents = 0;
  let totalProcessingCostCents = 0;

  for (const log of logs) {
    if (log.status === 'Cancelled') {
      cancelledCount += 1;
      continue;
    }
    if (log.status === 'Scheduled') {
      scheduledCount += 1;
      if (log.scheduledDateIso && log.scheduledDateIso < referenceDateIso) {
        overdueScheduledLogs.push(log);
      } else {
        upcomingScheduledLogs.push(log);
      }
      continue;
    }
    processedCount += 1;
    totalAnimalsProcessed += Math.max(1, safeCents(log.animalCount) || 1);
    const live = Number.isFinite(log.liveWeightGrams) ? Math.max(0, Math.round(log.liveWeightGrams)) : 0;
    const dressed = Number.isFinite(log.dressedWeightGrams)
      ? Math.max(0, Math.round(log.dressedWeightGrams))
      : 0;
    totalLiveWeightGrams += live;
    totalDressedWeightGrams += dressed;
    if (live > 0 && dressed > 0) {
      pairedLiveWeightGrams += live;
      pairedDressedWeightGrams += dressed;
    }
    const pCount = safeCents(log.peltCount);
    totalPelts += pCount;
    const gradeKey: PeltGrade | 'Unspecified' = log.peltGrade || 'Unspecified';
    if (pCount > 0) {
      peltGradeCounts[gradeKey] = (peltGradeCounts[gradeKey] || 0) + pCount;
    }
    totalMeatValueCents += safeCents(log.meatValueCents);
    totalPeltValueCents += safeCents(log.peltValueCents);
    totalProcessingCostCents += safeCents(log.processingCostCents);
  }

  upcomingScheduledLogs.sort((a, b) =>
    (a.scheduledDateIso || '9999-12-31').localeCompare(b.scheduledDateIso || '9999-12-31')
  );
  overdueScheduledLogs.sort((a, b) =>
    (a.scheduledDateIso || '').localeCompare(b.scheduledDateIso || '')
  );

  const avg = calculateDressOutPercent(pairedLiveWeightGrams, pairedDressedWeightGrams);

  return {
    totalLogs: logs.length,
    scheduledCount,
    processedCount,
    cancelledCount,
    upcomingScheduledLogs,
    overdueScheduledLogs,
    totalAnimalsProcessed,
    totalLiveWeightGrams,
    totalDressedWeightGrams,
    averageDressOutPercent: avg === undefined ? null : avg,
    totalPelts,
    peltGradeCounts,
    totalMeatValueCents,
    totalPeltValueCents,
    totalProcessingCostCents,
  };
}

export function evaluateYouthProjectSummary(
  project: YouthProjectBook,
  params: {
    animals: readonly Animal[];
    breedings: readonly BreedingRecord[];
    ledgerEntries: readonly LedgerEntry[];
  }
): YouthProjectSummary {
  const animalIdSet = new Set(project.linkedAnimalIds ?? []);
  const breedingIdSet = new Set(project.linkedBreedingIds ?? []);

  const enrolledAnimals = params.animals.filter((a) => animalIdSet.has(a.id));
  const enrolledBreedings = params.breedings.filter((b) => breedingIdSet.has(b.id));
  const linkedLedgerEntries = params.ledgerEntries
    .filter((e) => e.linkedProjectId === project.id)
    .sort((a, b) => (b.dateIso || '').localeCompare(a.dateIso || ''));

  const feedLogs = project.feedLogs ?? [];
  const totalFeedQuantity = feedLogs.reduce(
    (s, f) => s + (Number.isFinite(f.quantity) ? Math.max(0, f.quantity) : 0),
    0
  );
  const totalFeedLogCostCents = feedLogs.reduce(
    (s, f) => s + safeCents(f.costCents),
    0
  );

  let ledgerIncomeCents = 0;
  let ledgerExpenseCents = 0;
  const animalsWithLedgerSale = new Set<string>();
  for (const e of linkedLedgerEntries) {
    const amt = safeCents(e.amountCents);
    if (e.entryType === 'income') {
      ledgerIncomeCents += amt;
      if (e.linkedAnimalId && e.category === 'animal_sale') {
        animalsWithLedgerSale.add(e.linkedAnimalId);
      }
    } else {
      ledgerExpenseCents += amt;
    }
  }

  let enrolledAnimalSalesCents = 0;
  let enrolledAnimalPurchaseCents = 0;
  for (const a of enrolledAnimals) {
    if (!animalsWithLedgerSale.has(a.id)) {
      enrolledAnimalSalesCents += safeCents(a.salePriceCents);
    }
    enrolledAnimalPurchaseCents += safeCents(a.purchaseCostCents);
  }

  const totalIncomeCents = ledgerIncomeCents + enrolledAnimalSalesCents;
  const totalExpenseCents =
    totalFeedLogCostCents + ledgerExpenseCents + enrolledAnimalPurchaseCents;
  const cashNetCents = totalIncomeCents - totalExpenseCents;
  const inventoryDeltaCents =
    safeCents(project.endingInventoryValueCents) -
    safeCents(project.startingInventoryValueCents);
  const netProjectProfitCents = cashNetCents + inventoryDeltaCents;

  return {
    project,
    enrolledAnimals,
    enrolledBreedings,
    linkedLedgerEntries,
    feedLogCount: feedLogs.length,
    totalFeedQuantity: Number(totalFeedQuantity.toFixed(2)),
    totalFeedLogCostCents,
    ledgerIncomeCents,
    ledgerExpenseCents,
    enrolledAnimalSalesCents,
    enrolledAnimalPurchaseCents,
    totalIncomeCents,
    totalExpenseCents,
    cashNetCents,
    inventoryDeltaCents,
    netProjectProfitCents,
  };
}
