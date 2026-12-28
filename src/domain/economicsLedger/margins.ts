/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Works out per-animal and per-litter profit margins from animals, breedings, ledger entries, feed batches, feed allocations and processing logs.
 * PART 2 — FOR AI / DEVELOPERS: Per-animal and per-litter profit margins.
 * Split unchanged out of `economicsLedger.ts`.
 */

import {
  Animal,
  BreedingRecord,
  FeedAllocation,
  FeedBatch,
  LedgerEntry,
  ProcessingLog,
  localDateOfTimestamp,
  safeCents,
  isDateInRange,
  AnimalProfitMarginRow,
  LitterProfitMarginRow,
} from './shared';
import { buildFeedAllocationCostById } from './feed';

export function computeAnimalProfitMargins(params: {
  animals: readonly Animal[];
  breedings: readonly BreedingRecord[];
  ledgerEntries: readonly LedgerEntry[];
  feedBatches: readonly FeedBatch[];
  feedAllocations: readonly FeedAllocation[];
  processingLogs: readonly ProcessingLog[];
  dateFromIso?: string;
  dateToIso?: string;
}): AnimalProfitMarginRow[] {
  const { animals, breedings, ledgerEntries, feedBatches, feedAllocations, processingLogs } = params;
  const from = (params.dateFromIso || '').trim();
  const to = (params.dateToIso || '').trim();
  const inRange = (d: string | undefined) => isDateInRange(d, from, to);

  const batchById = new Map(feedBatches.map((b) => [b.id, b]));
  const feedAllocationCostById = buildFeedAllocationCostById(feedAllocations, batchById);
  const rows: AnimalProfitMarginRow[] = [];

  const addToIndex = <T>(map: Map<string, T[]>, key: unknown, item: T) => {
    if (typeof key !== 'string') return;
    const list = map.get(key);
    if (list) list.push(item);
    else map.set(key, [item]);
  };
  const breedingsByAnimalId = new Map<string, BreedingRecord[]>();
  for (const b of breedings) {
    addToIndex(breedingsByAnimalId, b.sireId, b);
    if (b.damId !== b.sireId) addToIndex(breedingsByAnimalId, b.damId, b);
  }
  const ledgerByAnimalId = new Map<string, LedgerEntry[]>();
  for (const e of ledgerEntries) addToIndex(ledgerByAnimalId, e.linkedAnimalId, e);
  const feedAllocsByAnimalId = new Map<string, FeedAllocation[]>();
  for (const a of feedAllocations) {
    if (a.targetType === 'animal') addToIndex(feedAllocsByAnimalId, a.targetId, a);
  }
  const processingByAnimalId = new Map<string, ProcessingLog[]>();
  for (const l of processingLogs) {
    if (l.status !== 'Cancelled') addToIndex(processingByAnimalId, l.linkedAnimalId, l);
  }

  for (const animal of animals) {
    const directSaleCents =
      (animal.status === 'Sold' || (animal.salePriceCents || 0) > 0) &&
      inRange(animal.soldDateIso || localDateOfTimestamp(animal.updatedAt))
        ? safeCents(animal.salePriceCents)
        : 0;

    const purchaseCostCents =
      (animal.purchaseCostCents || 0) > 0 &&
      inRange(animal.birthDateIso || localDateOfTimestamp(animal.createdAt))
        ? safeCents(animal.purchaseCostCents)
        : 0;

    let studFeesEarnedCents = 0;
    let studFeesPaidCents = 0;
    for (const b of breedingsByAnimalId.get(animal.id) ?? []) {
      if (!inRange(b.actualBirthDateIso || b.bredDateIso)) continue;
      const fee = safeCents(b.serviceFeeCents);
      if (fee <= 0) continue;
      if (b.sireId === animal.id && b.serviceFeeDirection !== 'paid') {
        studFeesEarnedCents += fee;
      }
      if (b.damId === animal.id && b.serviceFeeDirection === 'paid') {
        studFeesPaidCents += fee;
      }
    }

    let ledgerIncomeCents = 0;
    let ledgerExpenseCents = 0;
    for (const entry of ledgerByAnimalId.get(animal.id) ?? []) {
      if (!inRange(entry.dateIso)) continue;
      const amt = safeCents(entry.amountCents);
      if (entry.entryType === 'income') {
        ledgerIncomeCents += amt;
      } else {
        ledgerExpenseCents += amt;
      }
    }

    let allocatedFeedCostCents = 0;
    for (const alloc of feedAllocsByAnimalId.get(animal.id) ?? []) {
      if (!inRange(alloc.dateIso)) continue;
      allocatedFeedCostCents += feedAllocationCostById.get(alloc.id) ?? 0;
    }

    let processingRevenueCents = 0;
    let processingCostCents = 0;
    for (const log of processingByAnimalId.get(animal.id) ?? []) {
      if (!inRange(log.harvestDateIso || log.scheduledDateIso)) continue;
      processingCostCents += safeCents(log.processingCostCents);
      if (log.status === 'Processed') {
        processingRevenueCents +=
          safeCents(log.meatValueCents) +
          safeCents(log.peltValueCents);
      }
    }

    const totalRevenueCents =
      directSaleCents + studFeesEarnedCents + ledgerIncomeCents + processingRevenueCents;
    const totalCostCents =
      purchaseCostCents +
      studFeesPaidCents +
      allocatedFeedCostCents +
      ledgerExpenseCents +
      processingCostCents;
    const netProfitCents = totalRevenueCents - totalCostCents;
    const marginPercent =
      totalRevenueCents > 0
        ? Math.round(((netProfitCents / totalRevenueCents) * 100) * 10) / 10
        : null;

    if (totalRevenueCents === 0 && totalCostCents === 0) continue;

    rows.push({
      animal,
      directSaleCents,
      studFeesEarnedCents,
      ledgerIncomeCents,
      processingRevenueCents,
      totalRevenueCents,
      purchaseCostCents,
      studFeesPaidCents,
      allocatedFeedCostCents,
      ledgerExpenseCents,
      processingCostCents,
      totalCostCents,
      netProfitCents,
      marginPercent,
    });
  }

  return rows.sort(
    (a, b) =>
      b.netProfitCents - a.netProfitCents ||
      b.totalRevenueCents - a.totalRevenueCents ||
      a.animal.name.localeCompare(b.animal.name)
  );
}

export function computeLitterProfitMargins(params: {
  animals: readonly Animal[];
  breedings: readonly BreedingRecord[];
  ledgerEntries: readonly LedgerEntry[];
  feedBatches: readonly FeedBatch[];
  feedAllocations: readonly FeedAllocation[];
  processingLogs: readonly ProcessingLog[];
  dateFromIso?: string;
  dateToIso?: string;
}): LitterProfitMarginRow[] {
  const { animals, breedings, ledgerEntries, feedBatches, feedAllocations, processingLogs } = params;
  const from = (params.dateFromIso || '').trim();
  const to = (params.dateToIso || '').trim();
  const inRange = (d: string | undefined) => isDateInRange(d, from, to);

  const batchById = new Map(feedBatches.map((b) => [b.id, b]));
  const feedAllocationCostById = buildFeedAllocationCostById(feedAllocations, batchById);
  const rows: LitterProfitMarginRow[] = [];

  const offspringByKey = new Map<string, Animal[]>();
  for (const a of animals) {
    const birth = (a.birthDateIso || '').trim();
    if (!birth) continue;
    const key = `${a.sireId}\u0000${a.damId}\u0000${birth}`;
    const list = offspringByKey.get(key);
    if (list) list.push(a);
    else offspringByKey.set(key, [a]);
  }
  const ledgerByBreeding = new Map<string, LedgerEntry[]>();
  for (const entry of ledgerEntries) {
    const key = entry.linkedBreedingId;
    if (typeof key !== 'string') continue;
    const list = ledgerByBreeding.get(key);
    if (list) list.push(entry);
    else ledgerByBreeding.set(key, [entry]);
  }
  const feedAllocsByBreeding = new Map<string, FeedAllocation[]>();
  for (const alloc of feedAllocations) {
    if (alloc.targetType !== 'litter' || typeof alloc.targetId !== 'string') continue;
    const list = feedAllocsByBreeding.get(alloc.targetId);
    if (list) list.push(alloc);
    else feedAllocsByBreeding.set(alloc.targetId, [alloc]);
  }
  const processingByBreeding = new Map<string, ProcessingLog[]>();
  for (const log of processingLogs) {
    if (log.status === 'Cancelled') continue;
    const key = log.linkedBreedingId;
    if (typeof key !== 'string') continue;
    const list = processingByBreeding.get(key);
    if (list) list.push(log);
    else processingByBreeding.set(key, [log]);
  }

  for (const b of breedings) {
    const birthDate = (b.actualBirthDateIso || '').trim();
    if (!inRange(birthDate || b.bredDateIso)) continue;

    const matchedOffspring = birthDate
      ? offspringByKey.get(`${b.sireId}\u0000${b.damId}\u0000${birthDate}`) ?? []
      : [];

    const offspringSalesCents = matchedOffspring.reduce((sum, child) => {
      if (child.status !== 'Sold' && (child.salePriceCents || 0) <= 0) return sum;
      if (!inRange(child.soldDateIso || birthDate)) return sum;
      return sum + safeCents(child.salePriceCents);
    }, 0);

    const fee = safeCents(b.serviceFeeCents);
    const studFeesEarnedCents = b.serviceFeeDirection === 'paid' ? 0 : fee;
    const studFeesPaidCents = b.serviceFeeDirection === 'paid' ? fee : 0;

    let ledgerIncomeCents = 0;
    let ledgerExpenseCents = 0;
    for (const entry of ledgerByBreeding.get(b.id) ?? []) {
      if (!inRange(entry.dateIso)) continue;
      const amt = safeCents(entry.amountCents);
      if (entry.entryType === 'income') {
        ledgerIncomeCents += amt;
      } else {
        ledgerExpenseCents += amt;
      }
    }

    let allocatedFeedCostCents = 0;
    for (const alloc of feedAllocsByBreeding.get(b.id) ?? []) {
      if (!inRange(alloc.dateIso)) continue;
      allocatedFeedCostCents += feedAllocationCostById.get(alloc.id) ?? 0;
    }

    let processingRevenueCents = 0;
    let processingCostCents = 0;
    for (const log of processingByBreeding.get(b.id) ?? []) {
      if (!inRange(log.harvestDateIso || log.scheduledDateIso)) continue;
      processingCostCents += safeCents(log.processingCostCents);
      if (log.status === 'Processed') {
        processingRevenueCents +=
          safeCents(log.meatValueCents) +
          safeCents(log.peltValueCents);
      }
    }

    const totalRevenueCents =
      offspringSalesCents + studFeesEarnedCents + ledgerIncomeCents + processingRevenueCents;
    const totalCostCents =
      studFeesPaidCents + allocatedFeedCostCents + ledgerExpenseCents + processingCostCents;
    const netProfitCents = totalRevenueCents - totalCostCents;
    const marginPercent =
      totalRevenueCents > 0
        ? Math.round(((netProfitCents / totalRevenueCents) * 100) * 10) / 10
        : null;
    const denominator = b.weanedCount > 0 ? b.weanedCount : b.liveCount > 0 ? b.liveCount : 0;
    const costPerWeanedCents =
      denominator > 0 && totalCostCents > 0 ? Math.round(totalCostCents / denominator) : null;

    const dateLabel = birthDate || b.bredDateIso;
    const label = `${b.damName || 'Dam'} × ${b.sireName || 'Sire'} (${dateLabel})`;

    rows.push({
      breeding: b,
      label,
      offspringMatchedCount: matchedOffspring.length,
      offspringSalesCents,
      studFeesEarnedCents,
      ledgerIncomeCents,
      processingRevenueCents,
      totalRevenueCents,
      studFeesPaidCents,
      allocatedFeedCostCents,
      ledgerExpenseCents,
      processingCostCents,
      totalCostCents,
      netProfitCents,
      marginPercent,
      costPerWeanedCents,
    });
  }

  return rows.sort(
    (a, b) =>
      (b.breeding.actualBirthDateIso || b.breeding.bredDateIso).localeCompare(
        a.breeding.actualBirthDateIso || a.breeding.bredDateIso
      ) || b.netProfitCents - a.netProfitCents
  );
}
