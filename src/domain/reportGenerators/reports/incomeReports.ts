/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The income reports: male and female earnings breakdowns and the sold-stock ledger.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from `reportGenerators.ts` unchanged: the report body builders for this family, moved
 * with the same column keys, row order, rounding, labels, empty messages and summary metrics.
 * Each builder still takes the same `ReportContext` and `ReportBodyHelpers` and returns the same
 * `ReportBody`, so `buildReportBody`'s one-line-per-case dispatch is untouched.
 */
import { ReportRow } from '@askkim/pedigree-reports/reportTypes';
import { formatCurrencyCents, formatReadableDate, formatSexForSpecies, formatWeight, isAnimalActive, localDayIso } from '../../models';
import { isIsoWithinRange, formatStageLabel } from '@askkim/pedigree-reports/reportHelpers';
import type { ReportBody, ReportBodyHelpers, ReportContext } from '../reportContext';

export function maleIncomeReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, dateFromIso, dateToIso, referenceDateIso, currencyCode, idShortLabel, speciesAnimals, speciesBreedings } = ctx;
  const { matchesFilter } = helpers;
  const males = speciesAnimals.filter(
    (a) => a.sex === 'Male' && matchesFilter(a)
  );

  let grandStudEarnedCents = 0;
  let grandDirectSalesCents = 0;
  let grandFeesPaidCents = 0;

  const enriched = males
    .map((male) => {
      const siredBreedings = speciesBreedings.filter((b) => {
        if (b.sireId !== male.id) return false;
        return isIsoWithinRange(
          b.actualBirthDateIso || b.bredDateIso,
          dateFromIso,
          dateToIso
        );
      });

      const studEarnedCents = siredBreedings.reduce((sum, b) => {
        const fee = b.serviceFeeCents || 0;
        if (fee <= 0) return sum;
        return b.serviceFeeDirection === 'paid' ? sum : sum + fee;
      }, 0);

      const studPaidCents = siredBreedings.reduce((sum, b) => {
        const fee = b.serviceFeeCents || 0;
        if (fee <= 0) return sum;
        return b.serviceFeeDirection === 'paid' ? sum + fee : sum;
      }, 0);

      const directSaleMatch =
        (male.status === 'Sold' || (male.salePriceCents || 0) > 0) &&
        isIsoWithinRange(male.soldDateIso || localDayIso(male.updatedAt), dateFromIso, dateToIso);
      const directSaleCents = directSaleMatch ? male.salePriceCents || 0 : 0;

      const totalGrossCents = studEarnedCents + directSaleCents;
      return {
        male,
        siredCount: siredBreedings.length,
        studEarnedCents,
        studPaidCents,
        directSaleCents,
        totalGrossCents,
      };
    })
    .filter(
      (item) =>
        item.totalGrossCents > 0 ||
        item.studPaidCents > 0 ||
        item.siredCount > 0 ||
        isAnimalActive(item.male)
    )
    .sort((a, b) => b.totalGrossCents - a.totalGrossCents || a.male.name.localeCompare(b.male.name));

  const rows: ReportRow[] = enriched.map((item) => {
    grandStudEarnedCents += item.studEarnedCents;
    grandDirectSalesCents += item.directSaleCents;
    grandFeesPaidCents += item.studPaidCents;
    return {
      id: item.male.id,
      animalId: item.male.id,
      highlightTone: item.totalGrossCents > 0 ? 'success' : 'normal',
      cells: {
        idTag: item.male.tattoo || 'Unmarked',
        name: item.male.name,
        stage: formatStageLabel(item.male, speciesProfile, referenceDateIso),
        status: item.male.status,
        breedings: item.siredCount,
        studEarned: formatCurrencyCents(item.studEarnedCents, currencyCode),
        directSales: formatCurrencyCents(item.directSaleCents, currencyCode),
        totalIncome: formatCurrencyCents(item.totalGrossCents, currencyCode),
        feesPaid: formatCurrencyCents(item.studPaidCents, currencyCode),
      },
    };
  });

  const combinedCents = grandStudEarnedCents + grandDirectSalesCents;

  return {
    columns: [
      { key: 'idTag', label: idShortLabel },
      { key: 'name', label: 'Male Name' },
      { key: 'stage', label: 'Stage' },
      { key: 'status', label: 'Status' },
      { key: 'breedings', label: 'Breedings Sired', align: 'right' },
      { key: 'studEarned', label: 'Stud Fees Earned', align: 'right' },
      { key: 'directSales', label: 'Direct Sales', align: 'right' },
      { key: 'totalIncome', label: 'Total Income', align: 'right' },
      { key: 'feesPaid', label: 'Fees Paid', align: 'right' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Total Male Income', value: formatCurrencyCents(combinedCents, currencyCode), tone: combinedCents > 0 ? 'positive' : 'neutral' },
      { label: 'Stud Fees Earned', value: formatCurrencyCents(grandStudEarnedCents, currencyCode) },
      { label: 'Direct Male Sales', value: formatCurrencyCents(grandDirectSalesCents, currencyCode) },
      { label: 'Stud Fees Paid Out', value: formatCurrencyCents(grandFeesPaidCents, currencyCode) },
    ],
  };
}

export function femaleIncomeReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, dateFromIso, dateToIso, referenceDateIso, currencyCode, idShortLabel, birthLabel, offspringPlural, speciesAnimals, speciesBreedings } = ctx;
  const { matchesFilter } = helpers;
  const females = speciesAnimals.filter(
    (a) => a.sex === 'Female' && matchesFilter(a)
  );

  let grandOffspringSalesCents = 0;
  let grandDirectSalesCents = 0;
  let grandStudPaidCents = 0;

  const enriched = females
    .map((female) => {
      const offspringSold = speciesAnimals.filter((child) => {
        if (child.damId !== female.id) return false;
        if (child.status !== 'Sold' && (child.salePriceCents || 0) <= 0) return false;
        return isIsoWithinRange(
          child.soldDateIso || localDayIso(child.updatedAt),
          dateFromIso,
          dateToIso
        );
      });
      const offspringSalesCents = offspringSold.reduce(
        (sum, child) => sum + (child.salePriceCents || 0),
        0
      );

      const directSaleMatch =
        (female.status === 'Sold' || (female.salePriceCents || 0) > 0) &&
        isIsoWithinRange(female.soldDateIso || localDayIso(female.updatedAt), dateFromIso, dateToIso);
      const directSaleCents = directSaleMatch ? female.salePriceCents || 0 : 0;

      const damBreedings = speciesBreedings.filter((b) => {
        if (b.damId !== female.id) return false;
        return isIsoWithinRange(
          b.actualBirthDateIso || b.bredDateIso,
          dateFromIso,
          dateToIso
        );
      });
      const studPaidCents = damBreedings.reduce((sum, b) => {
        const fee = b.serviceFeeCents || 0;
        return fee > 0 && b.serviceFeeDirection === 'paid' ? sum + fee : sum;
      }, 0);
      const netCents = offspringSalesCents + directSaleCents - studPaidCents;

      return {
        female,
        litters: damBreedings.filter((b) => b.status === 'Born' || b.status === 'Weaned').length,
        offspringSoldCount: offspringSold.length,
        offspringSalesCents,
        directSaleCents,
        totalGrossCents: offspringSalesCents + directSaleCents,
        studPaidCents,
        netCents,
      };
    })
    .filter(
      (item) =>
        item.totalGrossCents > 0 ||
        item.studPaidCents > 0 ||
        item.offspringSoldCount > 0 ||
        item.litters > 0 ||
        isAnimalActive(item.female)
    )
    .sort((a, b) => b.totalGrossCents - a.totalGrossCents || a.female.name.localeCompare(b.female.name));

  const rows: ReportRow[] = enriched.map((item) => {
    grandOffspringSalesCents += item.offspringSalesCents;
    grandDirectSalesCents += item.directSaleCents;
    grandStudPaidCents += item.studPaidCents;
    return {
      id: item.female.id,
      animalId: item.female.id,
      highlightTone: item.totalGrossCents > 0 ? 'success' : 'normal',
      cells: {
        idTag: item.female.tattoo || 'Unmarked',
        name: item.female.name,
        stage: formatStageLabel(item.female, speciesProfile, referenceDateIso),
        litters: item.litters,
        offspringSold: item.offspringSoldCount,
        offspringRevenue: formatCurrencyCents(item.offspringSalesCents, currencyCode),
        directRevenue: formatCurrencyCents(item.directSaleCents, currencyCode),
        studPaid: formatCurrencyCents(item.studPaidCents, currencyCode),
        netIncome: formatCurrencyCents(item.netCents, currencyCode),
      },
    };
  });

  const grossTotal = grandOffspringSalesCents + grandDirectSalesCents;
  const netTotal = grossTotal - grandStudPaidCents;

  return {
    columns: [
      { key: 'idTag', label: idShortLabel },
      { key: 'name', label: 'Female Name' },
      { key: 'stage', label: 'Stage' },
      { key: 'litters', label: `${birthLabel}s`, align: 'right' },
      { key: 'offspringSold', label: `${offspringPlural} Sold`, align: 'right' },
      { key: 'offspringRevenue', label: `${offspringPlural} Sales`, align: 'right' },
      { key: 'directRevenue', label: 'Direct Sale', align: 'right' },
      { key: 'studPaid', label: 'Stud Fees Paid', align: 'right' },
      { key: 'netIncome', label: 'Net Income', align: 'right' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Gross Female Income', value: formatCurrencyCents(grossTotal, currencyCode), tone: grossTotal > 0 ? 'positive' : 'neutral' },
      { label: `${offspringPlural} Sales`, value: formatCurrencyCents(grandOffspringSalesCents, currencyCode) },
      { label: 'Stud Fees Paid', value: formatCurrencyCents(grandStudPaidCents, currencyCode) },
      { label: 'Net Revenue', value: formatCurrencyCents(netTotal, currencyCode) },
    ],
  };
}

export function soldStockReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, dateFromIso, dateToIso, weightUnit, currencyCode, idShortLabel, speciesAnimals } = ctx;
  const { matchesFilter } = helpers;
  const sold = speciesAnimals
    .filter((a) => {
      const isSold =
        a.status === 'Sold' ||
        Boolean(a.soldDateIso?.trim()) ||
        (a.salePriceCents || 0) > 0 ||
        Boolean(a.buyerName?.trim());
      if (!isSold || !matchesFilter(a)) return false;
      return isIsoWithinRange(
        a.soldDateIso || localDayIso(a.updatedAt),
        dateFromIso,
        dateToIso
      );
    })
    .sort((a, b) =>
      (b.soldDateIso || b.updatedAt).localeCompare(a.soldDateIso || a.updatedAt)
    );

  let grossCents = 0;
  let pricedCount = 0;

  const rows: ReportRow[] = sold.map((a) => {
    const saleCents = a.salePriceCents || 0;
    const costCents = a.purchaseCostCents || 0;
    if (saleCents > 0) {
      grossCents += saleCents;
      pricedCount += 1;
    }
    const netCents = saleCents - costCents;
    return {
      id: a.id,
      animalId: a.id,
      highlightTone: saleCents > 0 ? 'success' : 'normal',
      cells: {
        soldDate: a.soldDateIso ? formatReadableDate(a.soldDateIso) : 'Unset',
        name: a.name,
        idTag: a.tattoo || 'Unmarked',
        sex: formatSexForSpecies(a.sex, speciesProfile),
        breedVariety: [a.breed, a.variety].filter(Boolean).join(' · ') || '—',
        salePrice: saleCents > 0 ? formatCurrencyCents(saleCents, currencyCode) : '—',
        purchaseCost: costCents > 0 ? formatCurrencyCents(costCents, currencyCode) : '—',
        netMargin:
          saleCents > 0 || costCents > 0
            ? formatCurrencyCents(netCents, currencyCode)
            : '—',
        buyer: a.buyerName || '—',
        weight: formatWeight(a.weightGrams, weightUnit),
      },
    };
  });

  const avgPriceCents = pricedCount > 0 ? Math.round(grossCents / pricedCount) : 0;

  return {
    columns: [
      { key: 'soldDate', label: 'Sold Date' },
      { key: 'name', label: 'Name' },
      { key: 'idTag', label: idShortLabel },
      { key: 'sex', label: 'Sex' },
      { key: 'breedVariety', label: 'Breed & Variety' },
      { key: 'salePrice', label: 'Sale Price', align: 'right' },
      { key: 'purchaseCost', label: 'Acquisition Cost', align: 'right' },
      { key: 'netMargin', label: 'Net Margin', align: 'right' },
      { key: 'buyer', label: 'Buyer' },
      { key: 'weight', label: 'Weight', align: 'right' },
    ],
    rows,
    summaryMetrics: [
      { label: `${speciesProfile.name} Sold`, value: String(rows.length) },
      { label: 'Total Gross Sales', value: formatCurrencyCents(grossCents, currencyCode), tone: grossCents > 0 ? 'positive' : 'neutral' },
      { label: 'Average Sale Price', value: pricedCount > 0 ? formatCurrencyCents(avgPriceCents, currencyCode) : 'N/A' },
    ],
  };
}
