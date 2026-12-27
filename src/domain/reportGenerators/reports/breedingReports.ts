/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding reports: pairing history, litter survival and parent performance, and the breed-with compatibility matrix.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from `reportGenerators.ts` unchanged: the report body builders for this family, moved
 * with the same column keys, row order, rounding, labels, empty messages and summary metrics.
 * Each builder still takes the same `ReportContext` and `ReportBodyHelpers` and returns the same
 * `ReportBody`, so `buildReportBody`'s one-line-per-case dispatch is untouched.
 */
import { ReportRow } from '../reportTypes';
import { AnimalCarrierLineageAnalysis, analyzeAnimalCarrierLineage, analyzePairingCarrierRisksFromAnalyses } from '../../carrierGenetics';
import { Animal, formatBreedingStatusForSpecies, formatCurrencyCents, formatReadableDate, formatWeight, isAnimalAvailableForBreeding } from '../../models';

function formatKeeperBreedingStatus(
  status: Parameters<typeof formatBreedingStatusForSpecies>[0],
  sp?: Parameters<typeof formatBreedingStatusForSpecies>[1]
): string {
  if (status === 'Planned') return 'Planned pairing';
  if (status === 'Palpated Positive') return 'Pregnancy check confirmed';
  if (status === 'Missed') return 'Missed or slipped';
  return formatBreedingStatusForSpecies(status, sp);
}
import { evaluateLitterSurvivalAndMilestones } from '../../growthAnalytics';
import { createSpeciesCoiEvaluator } from '../../pedigreeCalculator';
import { isIsoWithinRange, formatAnimalRef, formatWeightRatePerDay } from '../reportHelpers';
import type { ReportBody, ReportBodyHelpers, ReportContext } from '../reportContext';

export function breedingHistoryReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, dateFromIso, dateToIso, currencyCode, birthLabel, offspringPlural, animalById, speciesBreedings } = ctx;
  const { matchesBreedingFilter } = helpers;
  const history = speciesBreedings
    .filter(
      (b) =>
        isIsoWithinRange(
          b.actualBirthDateIso || b.bredDateIso,
          dateFromIso,
          dateToIso
        ) && matchesBreedingFilter(b)
    )
    .sort((a, b) => (b.bredDateIso || '').localeCompare(a.bredDateIso || ''));

  let totalLive = 0;
  let totalStillborn = 0;
  let totalWeaned = 0;
  let settledCount = 0;
  let positiveCount = 0;

  const rows: ReportRow[] = history.map((b) => {
    const sire = animalById.get(b.sireId);
    const dam = animalById.get(b.damId);
    totalLive += b.liveCount || 0;
    totalStillborn += b.stillbornCount || 0;
    totalWeaned += b.weanedCount || 0;

    if (b.status !== 'Planned') {
      settledCount += 1;
      if (b.status === 'Born' || b.status === 'Weaned' || b.status === 'Palpated Positive') {
        positiveCount += 1;
      }
    }

    const feeText =
      b.serviceFeeCents && b.serviceFeeCents > 0
        ? `${formatCurrencyCents(b.serviceFeeCents, currencyCode)} (${
            b.serviceFeeDirection === 'paid' ? 'Paid' : 'Earned'
          })`
        : '—';

    const usText = b.ultrasoundResult
      ? `${b.ultrasoundResult}${b.ultrasoundFetalCount ? ` (${b.ultrasoundFetalCount})` : ''}`
      : '—';

    return {
      id: b.id,
      animalId: dam?.id,
      highlightTone:
        b.status === 'Missed'
          ? 'warning'
          : b.status === 'Born' || b.status === 'Weaned'
          ? 'success'
          : 'normal',
      cells: {
        bredDate: formatReadableDate(b.bredDateIso),
        dam: formatAnimalRef(dam, b.damName),
        sire: formatAnimalRef(sire, b.sireName),
        status: formatKeeperBreedingStatus(b.status, speciesProfile),
        dueDate: formatReadableDate(b.ultrasoundProjectedDueIso || b.expectedDueDateIso),
        actualBirth: b.actualBirthDateIso ? formatReadableDate(b.actualBirthDateIso) : '—',
        live: b.liveCount,
        stillborn: b.stillbornCount,
        fostered: b.fosteredCount,
        weaned: b.weanedCount,
        ultrasound: usText,
        serviceFee: feeText,
        coi: `${(b.projectedCoiPercent || 0).toFixed(2)}%`,
      },
    };
  });

  const conceptionRate =
    settledCount > 0 ? `${Math.round((positiveCount / settledCount) * 100)}%` : 'N/A';

  return {
    columns: [
      { key: 'bredDate', label: 'Bred Date' },
      { key: 'dam', label: 'Female' },
      { key: 'sire', label: 'Male' },
      { key: 'status', label: 'Outcome' },
      { key: 'dueDate', label: 'Due Date' },
      { key: 'actualBirth', label: `Actual ${birthLabel}` },
      { key: 'live', label: 'Live', align: 'right' },
      { key: 'stillborn', label: 'Stillborn', align: 'right' },
      { key: 'fostered', label: 'Fostered', align: 'right' },
      { key: 'weaned', label: 'Weaned', align: 'right' },
      { key: 'ultrasound', label: 'Ultrasound' },
      { key: 'serviceFee', label: 'Service Fee', align: 'right' },
      { key: 'coi', label: 'COI %', align: 'right' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Total Pairings', value: String(rows.length) },
      { label: 'Conception Rate', value: conceptionRate },
      { label: `Total Live ${offspringPlural}`, value: String(totalLive), tone: 'positive' },
      { label: `Total Weaned / Stillborn`, value: `${totalWeaned} / ${totalStillborn}` },
    ],
  };
}

export function litterSurvivalPerformanceReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, dateFromIso, dateToIso, weightUnit, idShortLabel, speciesAnimals, animalById, speciesBreedings, speciesCareLogs } = ctx;
  const { matchesFilter } = helpers;
  const filteredBreedings = speciesBreedings.filter((b) => {
    if (!isIsoWithinRange(b.actualBirthDateIso || b.bredDateIso, dateFromIso, dateToIso)) {
      return false;
    }
    if (filter === 'Male' || filter === 'Non-Adult Male') {
      return matchesFilter(animalById.get(b.sireId));
    }
    if (filter === 'Female' || filter === 'Non-Adult Female') {
      return matchesFilter(animalById.get(b.damId));
    }
    return true;
  });

  const evalRes = evaluateLitterSurvivalAndMilestones({
    speciesProfile,
    breedings: filteredBreedings,
    animals: speciesAnimals,
    careLogs: speciesCareLogs,
  });

  const summaries =
    filter === 'Male' || filter === 'Non-Adult Male'
      ? evalRes.sireSummaries
      : evalRes.damSummaries;

  const roleLabel =
    filter === 'Male' || filter === 'Non-Adult Male' ? 'Male' : 'Female';

  const rows: ReportRow[] = summaries.map((p) => ({
    id: `${p.role}-${p.parentId || p.parentName}`,
    animalId: p.parentId || undefined,
    highlightTone:
      p.weaningSurvivalRatePct !== null && p.weaningSurvivalRatePct >= 85
        ? 'success'
        : p.weaningSurvivalRatePct !== null && p.weaningSurvivalRatePct < 60
        ? 'warning'
        : 'normal',
    cells: {
      parent: p.parentName,
      idTag: p.parentTattoo || 'Unmarked',
      role: roleLabel,
      litters: String(p.littersBornCount),
      liveBorn: String(p.totalLiveBorn),
      stillborn: String(p.totalStillborn),
      weaned: String(p.totalWeaned),
      liveBirthPct: p.liveBirthRatePct !== null ? `${p.liveBirthRatePct.toFixed(1)}%` : '—',
      weanSurvivalPct:
        p.weaningSurvivalRatePct !== null ? `${p.weaningSurvivalRatePct.toFixed(1)}%` : '—',
      avg3w: p.avg3WeekGrams !== null ? formatWeight(p.avg3WeekGrams, weightUnit) : '—',
      avg6w: p.avg6WeekGrams !== null ? formatWeight(p.avg6WeekGrams, weightUnit) : '—',
      avg8w: p.avg8WeekGrams !== null ? formatWeight(p.avg8WeekGrams, weightUnit) : '—',
      litterAdg:
        p.meanLitterAdgGramsPerDay !== null
          ? formatWeightRatePerDay(p.meanLitterAdgGramsPerDay, weightUnit)
          : '—',
    },
  }));

  return {
    columns: [
      { key: 'parent', label: roleLabel },
      { key: 'idTag', label: idShortLabel },
      { key: 'litters', label: 'Litters', align: 'right' },
      { key: 'liveBorn', label: 'Live Born', align: 'right' },
      { key: 'stillborn', label: 'Stillborn', align: 'right' },
      { key: 'weaned', label: 'Weaned', align: 'right' },
      { key: 'liveBirthPct', label: 'Live Birth %', align: 'right' },
      { key: 'weanSurvivalPct', label: 'Wean Survival %', align: 'right' },
      { key: 'avg3w', label: '3w Avg', align: 'right' },
      { key: 'avg6w', label: '6w Avg', align: 'right' },
      { key: 'avg8w', label: '8w Avg', align: 'right' },
      { key: 'litterAdg', label: 'Litter ADG', align: 'right' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Litters Born', value: String(evalRes.overallSummary.littersBornCount) },
      {
        label: 'Live Birth Survival',
        value:
          evalRes.overallSummary.liveBirthRatePct !== null
            ? `${evalRes.overallSummary.liveBirthRatePct.toFixed(1)}%`
            : 'N/A',
        tone: 'positive',
      },
      {
        label: 'Weaning Survival',
        value:
          evalRes.overallSummary.weaningSurvivalRatePct !== null
            ? `${evalRes.overallSummary.weaningSurvivalRatePct.toFixed(1)}%`
            : 'N/A',
      },
      {
        label: 'Mean 8w Avg',
        value:
          evalRes.overallSummary.avg8WeekGrams !== null
            ? formatWeight(evalRes.overallSummary.avg8WeekGrams, weightUnit)
            : '—',
      },
    ],
  };
}

export function breedWithReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { filter, subjectAnimalId, idShortLabel, speciesAnimals, animalById, herdMap } = ctx;
  const { matchesFilter } = helpers;
  const eligible = speciesAnimals.filter((a) => isAnimalAvailableForBreeding(a));
  const subject = subjectAnimalId ? animalById.get(subjectAnimalId) : undefined;

  let candidateSires = eligible.filter((a) => a.sex === 'Male');
  let candidateDams = eligible.filter((a) => a.sex === 'Female');

  if (subject) {
    if (subject.sex === 'Male') {
      candidateSires = [subject];
    } else if (subject.sex === 'Female') {
      candidateDams = [subject];
    }
  }

  if (filter === 'Male' || filter === 'Non-Adult Male') {
    candidateSires = candidateSires.filter((s) => matchesFilter(s));
  } else if (filter === 'Female' || filter === 'Non-Adult Female') {
    candidateDams = candidateDams.filter((d) => matchesFilter(d));
  }

  interface PairEval {
    id: string;
    sire: Animal;
    dam: Animal;
    coiPercent: number;
    riskLabel: string;
    carrierWarnings: string;
    dangerCount: number;
    warningCount: number;
    sameBreed: boolean;
  }

  const coiEvaluator = createSpeciesCoiEvaluator(herdMap);
  const sireCarrierCache = new Map<string, AnimalCarrierLineageAnalysis>();
  for (const s of candidateSires) {
    sireCarrierCache.set(s.id, analyzeAnimalCarrierLineage(s, herdMap));
  }
  const damCarrierCache = new Map<string, AnimalCarrierLineageAnalysis>();
  for (const d of candidateDams) {
    damCarrierCache.set(
      d.id,
      sireCarrierCache.get(d.id) ?? analyzeAnimalCarrierLineage(d, herdMap)
    );
  }

  const pairs: PairEval[] = [];
  for (const sire of candidateSires) {
    const sireAnalysis =
      sireCarrierCache.get(sire.id) ?? analyzeAnimalCarrierLineage(sire, herdMap);
    for (const dam of candidateDams) {
      if (sire.id === dam.id) continue;
      const coi = coiEvaluator.calculatePairingCoi(sire.id, dam.id);
      const damAnalysis =
        damCarrierCache.get(dam.id) ?? analyzeAnimalCarrierLineage(dam, herdMap);
      const risks = analyzePairingCarrierRisksFromAnalyses(sireAnalysis, damAnalysis);
      const dangerCount = risks.filter((r) => r.severity === 'danger').length;
      const warningCount = risks.filter((r) => r.severity === 'warning').length;
      const carrierText =
        risks.length > 0
          ? risks
              .slice(0, 3)
              .map((r) => `${r.trait} (${r.severity.toUpperCase()})`)
              .join('; ') + (risks.length > 3 ? ` +${risks.length - 3}` : '')
          : 'None detected';
      pairs.push({
        id: `${sire.id}__${dam.id}`,
        sire,
        dam,
        coiPercent: coi.coiPercent,
        riskLabel: coi.risk.label,
        carrierWarnings: carrierText,
        dangerCount,
        warningCount,
        sameBreed:
          Boolean(sire.breed && dam.breed) &&
          sire.breed.trim().toLowerCase() === dam.breed.trim().toLowerCase(),
      });
    }
  }

  pairs.sort((a, b) => {
    if (a.dangerCount !== b.dangerCount) return a.dangerCount - b.dangerCount;
    if (Math.abs(a.coiPercent - b.coiPercent) > 0.0001) return a.coiPercent - b.coiPercent;
    if (a.warningCount !== b.warningCount) return a.warningCount - b.warningCount;
    return a.sire.name.localeCompare(b.sire.name) || a.dam.name.localeCompare(b.dam.name);
  });

  const capped = pairs.slice(0, 100);
  const lowCoiCount = pairs.filter((p) => p.coiPercent < 6.25 && p.dangerCount === 0).length;

  const rows: ReportRow[] = capped.map((p) => ({
    id: p.id,
    animalId: p.dam.id,
    highlightTone:
      p.dangerCount > 0 || p.coiPercent >= 25
        ? 'danger'
        : p.warningCount > 0 || p.coiPercent >= 12.5
        ? 'warning'
        : 'success',
    cells: {
      sire: p.sire.name,
      sireId: p.sire.tattoo || 'Unmarked',
      dam: p.dam.name,
      damId: p.dam.tattoo || 'Unmarked',
      coi: `${p.coiPercent.toFixed(2)}%`,
      riskTier: p.riskLabel,
      carriers: p.carrierWarnings,
      breedMatch: p.sameBreed
        ? `${p.sire.breed} (Matched)`
        : `${p.sire.breed || '—'} × ${p.dam.breed || '—'}`,
    },
  }));

  return {
    columns: [
      { key: 'sire', label: 'Male' },
      { key: 'sireId', label: `Male ${idShortLabel}` },
      { key: 'dam', label: 'Female' },
      { key: 'damId', label: `Female ${idShortLabel}` },
      { key: 'coi', label: 'Projected COI', align: 'right' },
      { key: 'riskTier', label: 'COI Tier' },
      { key: 'carriers', label: 'Shared Carrier Alerts' },
      { key: 'breedMatch', label: 'Breed Compatibility' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Pairings Evaluated', value: String(pairs.length) },
      { label: 'Low COI & Clear (<6.25%)', value: String(lowCoiCount), tone: 'positive' },
    ],
  };
}
