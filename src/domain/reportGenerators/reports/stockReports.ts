/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The stock reports: non-adults, males, females, cull decisions, ID cross-reference, and owned versus reference stock.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from `reportGenerators.ts` unchanged: the report body builders for this family, moved
 * with the same column keys, row order, rounding, labels, empty messages and summary metrics.
 * Each builder still takes the same `ReportContext` and `ReportBodyHelpers` and returns the same
 * `ReportBody`, so `buildReportBody`'s one-line-per-case dispatch is untouched.
 */
import { ReportRow, ReportSummaryMetric } from '@askkim/pedigree-reports/reportTypes';
import { formatCurrencyCents, formatReadableDate, formatSexForSpecies, formatWeight, isAnimalActive, isAnimalNonAdult, localDayIso, normalizeOwnershipType } from '../../models';
import { createSpeciesCoiEvaluator } from '../../pedigreeCalculator';
import { computeAnimalShowSummary, formatLegCount } from '@askkim/pedigree-shows/showResults';
import { formatGrandChampionNumber } from '../../grandChampionLabel';
import { diffDaysIso, isIsoWithinRange, formatAnimalRef, formatStageLabel } from '@askkim/pedigree-reports/reportHelpers';
import type { ReportColumn } from '@askkim/pedigree-reports/reportTypes';
import type { ReportBody, ReportBodyHelpers, ReportContext } from '../reportContext';

export function nonAdultReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, referenceDateIso, weightUnit, idShortLabel, speciesAnimals, animalById } = ctx;
  const { matchesFilter } = helpers;
  const nonAdults = speciesAnimals
    .filter(
      (a) =>
        isAnimalActive(a) &&
        isAnimalNonAdult(a, speciesProfile, referenceDateIso) &&
        matchesFilter(a)
    )
    .sort((a, b) => (b.birthDateIso || '').localeCompare(a.birthDateIso || ''));

  let maleCount = 0;
  let femaleCount = 0;
  const weanCutoff = speciesProfile.weanDaysAfterBirth || 42;

  const rows: ReportRow[] = nonAdults.map((a) => {
    if (a.sex === 'Male') maleCount += 1;
    else if (a.sex === 'Female') femaleCount += 1;

    const ageDays = diffDaysIso(a.birthDateIso, referenceDateIso);
    const weanStatus =
      ageDays === null
        ? a.status === 'Junior'
          ? 'Junior'
          : a.status === 'Kit'
            ? 'Kit'
            : 'Unknown'
        : ageDays >= weanCutoff
        ? `Weaned / Weaning Ready (>= ${weanCutoff}d)`
        : `Nursing (${weanCutoff - ageDays}d to wean)`;

    return {
      id: a.id,
      animalId: a.id,
      cells: {
        name: a.name,
        idTag: a.tattoo || 'Unmarked',
        sex: formatSexForSpecies(a.sex, speciesProfile),
        dob: formatReadableDate(a.birthDateIso),
        ageDays: ageDays !== null ? String(ageDays) : '—',
        weanStatus,
        weight: formatWeight(a.weightGrams, weightUnit),
        housing: a.cageLocation || 'Unassigned',
        sire: formatAnimalRef(animalById.get(a.sireId)),
        dam: formatAnimalRef(animalById.get(a.damId)),
        status: a.status,
      },
    };
  });

  return {
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'idTag', label: idShortLabel },
      { key: 'sex', label: 'Sex' },
      { key: 'dob', label: 'DOB' },
      { key: 'ageDays', label: 'Age (Days)', align: 'right' },
      { key: 'weanStatus', label: 'Weaning Status' },
      { key: 'weight', label: 'Weight', align: 'right' },
      { key: 'housing', label: 'Housing' },
      { key: 'sire', label: 'Sire' },
      { key: 'dam', label: 'Dam' },
      { key: 'status', label: 'Status' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Total Non-Adults', value: String(rows.length) },
      { label: 'Males / Females', value: `${maleCount} / ${femaleCount}` },
      { label: 'Wean Window', value: `${weanCutoff} d` },
    ],
  };
}

/** The show columns of the male and female reports, in their fixed order. */
const showColumnsFor = (): ReportColumn[] => [
  { key: 'legs', label: 'Show Legs', align: 'right' },
  { key: 'showWins', label: 'Show Wins' },
  { key: 'showPoints', label: 'Points', align: 'right' },
  { key: 'gcProgress', label: 'GC Progress' },
];

export function maleReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, referenceDateIso, weightUnit, idShortLabel, offspringPlural, speciesAnimals, speciesBreedings, speciesCareLogs } = ctx;
  const { matchesFilter, showColumnsVisible } = helpers;
  const showColumns = showColumnsVisible;
  const males = speciesAnimals
    .filter(
      (a) =>
        a.sex === 'Male' &&
        a.status !== 'Sold' &&
        a.status !== 'Deceased' &&
        matchesFilter(a)
    )
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  let activeOwned = 0;
  let totalLegs = 0;
  let gcOrEligibleCount = 0;
  let totalShowPoints = 0;

  const rows: ReportRow[] = males.map((m) => {
    if (isAnimalActive(m) && normalizeOwnershipType(m.ownershipType, 'Owned') === 'Owned') {
      activeOwned += 1;
    }
    const showSummary = computeAnimalShowSummary(m, ctx.speciesShows, speciesCareLogs);
    totalLegs += showSummary.effectiveLegs;
    totalShowPoints += showSummary.totalPoints;
    if (showSummary.gcProgress.isGrandChampion || showSummary.gcProgress.isEligible) {
      gcOrEligibleCount += 1;
    }
    const siredBreedings = speciesBreedings.filter((b) => b.sireId === m.id);
    const siredOffspring = siredBreedings.reduce((sum, b) => sum + (b.liveCount || 0), 0);

    return {
      id: m.id,
      animalId: m.id,
      highlightTone:
        showSummary.gcProgress.isGrandChampion || showSummary.gcProgress.isEligible
          ? 'success'
          : 'normal',
      cells: {
        idTag: m.tattoo || 'Unmarked',
        name: m.name,
        stage: formatStageLabel(m, speciesProfile, referenceDateIso),
        ownership: normalizeOwnershipType(m.ownershipType, 'Owned'),
        breedVariety: [m.breed, m.variety].filter(Boolean).join(' · ') || '—',
        weight: formatWeight(m.weightGrams, weightUnit),
        breedings: siredBreedings.length,
        liveOffspring: siredOffspring,
        legs: formatLegCount(showSummary.effectiveLegs),
        showWins: showSummary.awardsSummaryText || '—',
        showPoints: showSummary.totalPoints > 0 ? showSummary.totalPoints : 0,
        gcProgress: showSummary.gcProgress.shortLabel,
        regNo: m.registrationNumber || '—',
        gcNo: formatGrandChampionNumber(m.grandChampionNumber) || '—',
        status: m.status,
      },
    };
  });

  return {
    columns: [
      { key: 'idTag', label: idShortLabel },
      { key: 'name', label: 'Name' },
      { key: 'stage', label: 'Stage' },
      { key: 'ownership', label: 'Ownership' },
      { key: 'breedVariety', label: 'Breed & Variety' },
      { key: 'weight', label: 'Weight', align: 'right' },
      { key: 'breedings', label: 'Breedings', align: 'right' },
      { key: 'liveOffspring', label: `Live ${offspringPlural}`, align: 'right' },
      ...(showColumns ? showColumnsFor() : []),
      { key: 'regNo', label: 'Reg #' },
      { key: 'gcNo', label: 'GC #' },
      { key: 'status', label: 'Status' },
    ],
    rows,
    summaryMetrics: [
      { label: `Total ${speciesProfile.name} Males`, value: String(rows.length) },
      { label: 'Active Owned Males', value: String(activeOwned) },
      ...(showColumns
        ? [
            { label: 'Combined Show Legs', value: formatLegCount(totalLegs) },
            {
              label: 'GC / Eligible Males',
              value: String(gcOrEligibleCount),
              tone: gcOrEligibleCount > 0 ? ('positive' as const) : ('neutral' as const),
            },
            ...(totalShowPoints > 0
              ? [
                  {
                    label: 'Total Show Points',
                    value: String(Math.round(totalShowPoints * 100) / 100),
                  },
                ]
              : []),
          ]
        : []),
    ],
  };
}

export function femaleReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, referenceDateIso, weightUnit, idShortLabel, birthLabel, offspringPlural, speciesAnimals, speciesBreedings, speciesCareLogs } = ctx;
  const { matchesFilter, showColumnsVisible } = helpers;
  const showColumns = showColumnsVisible;
  const females = speciesAnimals
    .filter(
      (a) =>
        a.sex === 'Female' &&
        a.status !== 'Sold' &&
        a.status !== 'Deceased' &&
        matchesFilter(a)
    )
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  let activeOwned = 0;
  let totalWeaned = 0;
  let totalLegs = 0;
  let gcOrEligibleCount = 0;

  const rows: ReportRow[] = females.map((f) => {
    if (isAnimalActive(f) && normalizeOwnershipType(f.ownershipType, 'Owned') === 'Owned') {
      activeOwned += 1;
    }
    const showSummary = computeAnimalShowSummary(f, ctx.speciesShows, speciesCareLogs);
    totalLegs += showSummary.effectiveLegs;
    if (showSummary.gcProgress.isGrandChampion || showSummary.gcProgress.isEligible) {
      gcOrEligibleCount += 1;
    }
    const damBreedings = speciesBreedings.filter((b) => b.damId === f.id);
    const birthCount = damBreedings.filter(
      (b) => b.status === 'Born' || b.status === 'Weaned'
    ).length;
    const liveOffspring = damBreedings.reduce((sum, b) => sum + (b.liveCount || 0), 0);
    const weanedOffspring = damBreedings.reduce((sum, b) => sum + (b.weanedCount || 0), 0);
    totalWeaned += weanedOffspring;

    return {
      id: f.id,
      animalId: f.id,
      highlightTone:
        showSummary.gcProgress.isGrandChampion || showSummary.gcProgress.isEligible
          ? 'success'
          : 'normal',
      cells: {
        idTag: f.tattoo || 'Unmarked',
        name: f.name,
        stage: formatStageLabel(f, speciesProfile, referenceDateIso),
        ownership: normalizeOwnershipType(f.ownershipType, 'Owned'),
        breedVariety: [f.breed, f.variety].filter(Boolean).join(' · ') || '—',
        weight: formatWeight(f.weightGrams, weightUnit),
        breedings: damBreedings.length,
        births: birthCount,
        liveOffspring,
        weaned: weanedOffspring,
        legs: formatLegCount(showSummary.effectiveLegs),
        showWins: showSummary.awardsSummaryText || '—',
        showPoints: showSummary.totalPoints > 0 ? showSummary.totalPoints : 0,
        gcProgress: showSummary.gcProgress.shortLabel,
        regNo: f.registrationNumber || '—',
        gcNo: formatGrandChampionNumber(f.grandChampionNumber) || '—',
        status: f.status,
      },
    };
  });

  return {
    columns: [
      { key: 'idTag', label: idShortLabel },
      { key: 'name', label: 'Name' },
      { key: 'stage', label: 'Stage' },
      { key: 'ownership', label: 'Ownership' },
      { key: 'breedVariety', label: 'Breed & Variety' },
      { key: 'weight', label: 'Weight', align: 'right' },
      { key: 'breedings', label: 'Breedings', align: 'right' },
      { key: 'births', label: `${birthLabel}s`, align: 'right' },
      { key: 'liveOffspring', label: `Live ${offspringPlural}`, align: 'right' },
      { key: 'weaned', label: 'Weaned', align: 'right' },
      ...(showColumns ? showColumnsFor() : []),
      { key: 'regNo', label: 'Reg #' },
      { key: 'gcNo', label: 'GC #' },
      { key: 'status', label: 'Status' },
    ],
    rows,
    summaryMetrics: [
      { label: `Total ${speciesProfile.name} Females`, value: String(rows.length) },
      { label: 'Active Owned Females', value: String(activeOwned) },
      { label: `Total ${offspringPlural} Weaned`, value: String(totalWeaned) },
      ...(showColumns
        ? [
            { label: 'Combined Show Legs', value: formatLegCount(totalLegs) },
            {
              label: 'GC / Eligible Females',
              value: String(gcOrEligibleCount),
              tone: gcOrEligibleCount > 0 ? ('positive' as const) : ('neutral' as const),
            },
          ]
        : []),
    ],
  };
}

export function cullReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, dateFromIso, dateToIso, referenceDateIso, weightUnit, idShortLabel, speciesAnimals } = ctx;
  const { matchesFilter } = helpers;
  const flagged = speciesAnimals
    .filter((a) => {
      const isCull =
        Boolean(a.culled) ||
        Boolean(a.cullDateIso?.trim()) ||
        Boolean(a.cullReason?.trim());
      if (!isCull || !matchesFilter(a)) return false;
      return isIsoWithinRange(
        a.cullDateIso || localDayIso(a.updatedAt),
        dateFromIso,
        dateToIso
      );
    })
    .sort((a, b) =>
      (b.cullDateIso || b.updatedAt).localeCompare(a.cullDateIso || a.updatedAt)
    );

  const pendingCount = flagged.filter((a) => isAnimalActive(a)).length;

  const rows: ReportRow[] = flagged.map((a) => {
    const stillActive = isAnimalActive(a);
    return {
      id: a.id,
      animalId: a.id,
      highlightTone: stillActive ? 'warning' : 'normal',
      cells: {
        cullDate: a.cullDateIso ? formatReadableDate(a.cullDateIso) : 'Unset',
        name: a.name,
        idTag: a.tattoo || 'Unmarked',
        sex: formatSexForSpecies(a.sex, speciesProfile),
        stage: formatStageLabel(a, speciesProfile, referenceDateIso),
        disposition: stillActive ? `Pending (${a.status})` : `Removed (${a.status})`,
        reason: a.cullReason || 'No reason noted',
        housing: a.cageLocation || 'Unassigned',
        weight: formatWeight(a.weightGrams, weightUnit),
      },
    };
  });

  return {
    columns: [
      { key: 'cullDate', label: 'Flag Date' },
      { key: 'name', label: 'Name' },
      { key: 'idTag', label: idShortLabel },
      { key: 'sex', label: 'Sex' },
      { key: 'stage', label: 'Stage' },
      { key: 'disposition', label: 'Disposition' },
      { key: 'reason', label: 'Cull Reason' },
      { key: 'housing', label: 'Housing' },
      { key: 'weight', label: 'Weight', align: 'right' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Total Flagged', value: String(rows.length) },
      {
        label: 'Still Active / Pending',
        value: String(pendingCount),
        tone: pendingCount > 0 ? 'warning' : 'neutral',
      },
    ],
  };
}

export function idMarkCrossrefReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, idShortLabel, speciesAnimals } = ctx;
  const { matchesFilter } = helpers;
  const sorted = speciesAnimals
    .filter((a) => matchesFilter(a))
    .sort((a, b) => {
      const tA = (a.tattoo || '').trim() || 'zzz';
      const tB = (b.tattoo || '').trim() || 'zzz';
      const tCmp = tA.localeCompare(tB);
      if (tCmp !== 0) return tCmp;
      return (a.name || '').localeCompare(b.name || '');
    });

  const regCount = sorted.filter((a) => Boolean(a.registrationNumber?.trim())).length;

  const rows: ReportRow[] = sorted.map((a) => ({
    id: a.id,
    animalId: a.id,
    cells: {
      primaryId: a.tattoo || 'Unmarked',
      regNo: a.registrationNumber || '—',
      gcNo: formatGrandChampionNumber(a.grandChampionNumber) || '—',
      name: a.name,
      sex: formatSexForSpecies(a.sex, speciesProfile),
      breedVariety: [a.breed, a.variety].filter(Boolean).join(' · ') || '—',
      dob: formatReadableDate(a.birthDateIso),
      ownership: normalizeOwnershipType(a.ownershipType, 'Owned'),
      status: a.status,
      housing: a.cageLocation || 'Unassigned',
    },
  }));

  return {
    columns: [
      { key: 'primaryId', label: idShortLabel },
      { key: 'regNo', label: 'Reg #' },
      { key: 'gcNo', label: 'GC #' },
      { key: 'name', label: 'Name' },
      { key: 'sex', label: 'Sex' },
      { key: 'breedVariety', label: 'Breed & Variety' },
      { key: 'dob', label: 'DOB' },
      { key: 'ownership', label: 'Ownership' },
      { key: 'status', label: 'Status' },
      { key: 'housing', label: 'Housing' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Cross-Referenced Records', value: String(rows.length) },
      { label: 'With Registration #', value: String(regCount) },
    ],
  };
}

export function myOwnedStockReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, referenceDateIso, weightUnit, currencyCode, idShortLabel, speciesAnimals } = ctx;
  const { spShows, matchesFilter } = helpers;
  const owned = speciesAnimals
    .filter(
      (a) =>
        normalizeOwnershipType(a.ownershipType, 'Owned') === 'Owned' &&
        a.status !== 'Sold' &&
        a.status !== 'Deceased' &&
        matchesFilter(a)
    )
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  let totalPurchaseCents = 0;

  const rows: ReportRow[] = owned.map((a) => {
    const costCents = a.purchaseCostCents || 0;
    totalPurchaseCents += costCents;
    return {
      id: a.id,
      animalId: a.id,
      cells: {
        idTag: a.tattoo || 'Unmarked',
        name: a.name,
        sex: formatSexForSpecies(a.sex, speciesProfile),
        stage: formatStageLabel(a, speciesProfile, referenceDateIso),
        breed: a.breed || '—',
        variety: a.variety || '—',
        dob: formatReadableDate(a.birthDateIso),
        weight: formatWeight(a.weightGrams, weightUnit),
        housing: a.cageLocation || 'Unassigned',
        purchaseCost: costCents > 0 ? formatCurrencyCents(costCents, currencyCode) : '—',
        regNo: a.registrationNumber || '—',
        status: a.status,
      },
    };
  });

  const showEligibleCount = spShows.length;
  const summaryMetrics: ReportSummaryMetric[] = [
    { label: `Owned ${speciesProfile.name}`, value: String(rows.length) },
    {
      label: 'Recorded Acquisition Cost',
      value: formatCurrencyCents(totalPurchaseCents, currencyCode),
    },
  ];
  if (showEligibleCount > 0) {
    summaryMetrics.push({ label: 'Shows Recorded', value: String(showEligibleCount) });
  }

  return {
    columns: [
      { key: 'idTag', label: idShortLabel },
      { key: 'name', label: 'Name' },
      { key: 'sex', label: 'Sex' },
      { key: 'stage', label: 'Stage' },
      { key: 'breed', label: 'Breed' },
      { key: 'variety', label: 'Variety' },
      { key: 'dob', label: 'DOB' },
      { key: 'weight', label: 'Weight', align: 'right' },
      { key: 'housing', label: 'Housing' },
      { key: 'purchaseCost', label: 'Acquisition Cost', align: 'right' },
      { key: 'regNo', label: 'Reg #' },
      { key: 'status', label: 'Status' },
    ],
    rows,
    summaryMetrics,
  };
}

export function outsideReferenceStockReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, idShortLabel, speciesAnimals, herdMap } = ctx;
  const { matchesFilter } = helpers;
  const outside = speciesAnimals
    .filter((a) => {
      const own = normalizeOwnershipType(a.ownershipType, 'Owned');
      return own !== 'Owned' && matchesFilter(a);
    })
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  const outsideCount = outside.filter(
    (a) => normalizeOwnershipType(a.ownershipType, 'Owned') === 'Outside'
  ).length;
  const refCount = outside.length - outsideCount;

  const coiEvaluator = createSpeciesCoiEvaluator(herdMap);
  const rows: ReportRow[] = outside.map((a) => {
    const own = normalizeOwnershipType(a.ownershipType, 'Owned');
    const coi = coiEvaluator.calculateAnimalCoi(a);
    return {
      id: a.id,
      animalId: a.id,
      cells: {
        ownership: own,
        idTag: a.tattoo || 'Unmarked',
        name: a.name,
        sex: formatSexForSpecies(a.sex, speciesProfile),
        breedVariety: [a.breed, a.variety].filter(Boolean).join(' · ') || '—',
        dob: formatReadableDate(a.birthDateIso),
        ownerName: a.ownerName || '—',
        breederName: a.breederName || '—',
        regNo: a.registrationNumber || '—',
        coi: `${coi.coiPercent.toFixed(2)}%`,
        status: a.status,
      },
    };
  });

  return {
    columns: [
      { key: 'ownership', label: 'Type' },
      { key: 'idTag', label: idShortLabel },
      { key: 'name', label: 'Name' },
      { key: 'sex', label: 'Sex' },
      { key: 'breedVariety', label: 'Breed & Variety' },
      { key: 'dob', label: 'DOB' },
      { key: 'ownerName', label: 'Owner' },
      { key: 'breederName', label: 'Breeder' },
      { key: 'regNo', label: 'Reg #' },
      { key: 'coi', label: 'COI %', align: 'right' },
      { key: 'status', label: 'Status' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Outside / Reference Total', value: String(rows.length) },
      { label: 'Outside Stock / Reference', value: `${outsideCount} / ${refCount}` },
    ],
  };
}
