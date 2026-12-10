/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds each set of species reports from the stored records.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Per-Species Report Generators (`src/domain/reportGenerators.ts`).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with ZERO browser DOM (`window`, `document`) dependencies.
 * Generates structured tables, summary metrics, UTF-8 CSVs, and printable `.HTM`
 * reports strictly scoped to species present in `snapshot.speciesProfiles`.
 */

import {
  analyzeAnimalCarrierLineage,
  analyzePairingCarrierRisksFromAnalyses,
  AnimalCarrierLineageAnalysis,
} from './carrierGenetics';
import {
  addDaysIso,
  Animal,
  WorkspaceSnapshot,
  WorkspaceSettings,
  BreedingRecord,
  CareLog,
  formatBreedingStatusForSpecies,
  formatCurrencyCents,
  formatReadableDate,
  formatSexForSpecies,
  formatWeight,
  getSpeciesIdentifierLabels,
  isAnimalActive,
  isAnimalNonAdult,
  isSameSpecies,
  normalizeCurrencyCode,
  normalizeOwnershipType,
  parseIsoUtcMs,
  pluralizeSpeciesLabel,
  resolveSpeciesWeightUnit,
  ShowEvent,
  SpeciesProfile,
  todayDateIso,
  WeightUnit,
} from './models';
import { evaluateLitterSurvivalAndMilestones } from './growthAnalytics';
import {
  buildSpeciesHerdMap,
  createSpeciesCoiEvaluator,
} from './pedigreeCalculator';
import {
  calculateDressOutPercent,
  computeAnimalProfitMargins,
  evaluateProcessingSummary,
  evaluateSpeciesEconomicsSummary,
  evaluateYouthProjectSummary,
  getLedgerCategoryLabel,
} from './economicsLedger';
import { buildReportCatalogForSpecies, ReportCatalogEntrySpec } from './reportCatalog';

import { computeAnimalShowSummary } from './showResults';
import { evaluateReservationFinancials, formatPreferredContactLabel } from './clientCrm';

import {
  REPORT_AUDIENCE_FILTERS,
  type GeneratedReport,
  type ReportAudienceFilter,
  type ReportColumn,
  type ReportGenerationOptions,
  type ReportRow,
  type ReportSummaryMetric,
} from './reportGenerators/reportTypes';

export { REPORT_AUDIENCE_FILTERS };
export type { ReportAudienceFilter };
import { birthCalendarMarksReport, birthCalendarUltrasoundsReport } from './reportGenerators/reports/birthCalendarReports';
import { rosterReport, labelReport, unmarkedReport } from './reportGenerators/reports/rosterReports';
import { maleIncomeReport, femaleIncomeReport, soldStockReport } from './reportGenerators/reports/incomeReports';
import { weightGainReport } from './reportGenerators/reports/weightReports';
import { breedingHistoryReport, litterSurvivalPerformanceReport, breedWithReport } from './reportGenerators/reports/breedingReports';
import { medicineReport, healthScoreReport, ultrasoundReport, deathReport } from './reportGenerators/reports/healthReports';
import { nonAdultReport, maleReport, femaleReport, cullReport, idMarkCrossrefReport, myOwnedStockReport, outsideReferenceStockReport } from './reportGenerators/reports/stockReports';
import { economicsReport, meatPeltYieldReport, youthProjectReport } from './reportGenerators/reports/economicsReports';
import { crmWaitlistReport, crmReservationsDepositsReport } from './reportGenerators/reports/crmReports';
import {
  buildMissingSpeciesReport,
  matchesAudienceFilter,
} from './reportGenerators/reportHelpers';
import type { ReportBody, ReportBodyHelpers, ReportContext } from './reportGenerators/reportContext';

/**
 * Whether the report keeps its show columns, from the caller's view of the `shows` module.
 *
 * The show columns belong to `shows`, so they leave with it. The domain cannot read the module
 * status itself — the store lives in `@app`, and domain never imports app — so the screen passes
 * `ReportGenerationOptions.showsModuleVisible`, read from `isAppRouteEnabled('shows')` at the time
 * it builds the report. A caller that says nothing keeps every column.
 *
 * @param showsModuleVisible The caller's answer; `undefined` means "keep the columns"
 */
export function isShowsModuleVisible(showsModuleVisible: boolean | undefined): boolean {
  return showsModuleVisible !== false;
}

/**
 * Generates a complete structured report for a single species present in `snapshot.speciesProfiles`.
 * Strictly refuses to leak or invent data for unadded species.
 */
export function generateSpeciesReport(
  snapshot: WorkspaceSnapshot,
  speciesName: string,
  reportId: string,
  options: ReportGenerationOptions = {}
): GeneratedReport {
  const filter: ReportAudienceFilter = options.filter || 'All';
  const referenceDateIso = (options.referenceDateIso || '').trim() || todayDateIso();
  const dateFromIso = (options.dateFromIso || '').trim();
  const dateToIso = (options.dateToIso || '').trim();
  const subjectAnimalId = (options.subjectAnimalId || '').trim();
  const currencyCode = normalizeCurrencyCode(snapshot.settings.currencyCode, 'USD');

  const speciesProfile = snapshot.speciesProfiles.find((sp) =>
    isSameSpecies(sp.name, speciesName)
  );
  if (!speciesProfile) {
    return buildMissingSpeciesReport(
      speciesName,
      reportId,
      filter,
      referenceDateIso,
      currencyCode,
      snapshot.settings.preferredUnit
    );
  }

  const catalog = buildReportCatalogForSpecies(speciesProfile);
  const spec: ReportCatalogEntrySpec = catalog.find((entry) => entry.id === reportId) || {
    id: reportId,
    title: `${speciesProfile.name} Report`,
    category: 'General',
    description: `Generated ${speciesProfile.name.toLowerCase()} report`,
    scopeLabel: `${speciesProfile.name} Only`,
    iconKey: 'roster',
  };

  const weightUnit = resolveSpeciesWeightUnit(speciesProfile, snapshot.settings);
  const idShortLabel = getSpeciesIdentifierLabels(speciesProfile.name).shortLabel;
  const birthLabel = (speciesProfile.birthEventLabel || 'Birth').trim() || 'Birth';
  const offspringPlural = pluralizeSpeciesLabel(speciesProfile.offspringLabel || 'Offspring');

  const speciesAnimals = snapshot.animals.filter((a) =>
    isSameSpecies(a.species, speciesProfile.name)
  );
  const animalById = new Map<string, Animal>();
  for (const animal of speciesAnimals) {
    animalById.set(animal.id, animal);
  }

  const speciesBreedings = snapshot.breedings.filter((b) =>
    isSameSpecies(b.species, speciesProfile.name)
  );

  // Scope careLogs strictly to this species (never leak logs tagged with another species)
  const speciesCareLogs = snapshot.careLogs.filter((l) => {
    const hasLogSpecies = Boolean((l.species || '').trim());
    if (hasLogSpecies) {
      return isSameSpecies(l.species, speciesProfile.name);
    }
    return animalById.has(l.animalId);
  });

  // The show columns belong to the `shows` module: with it hidden at generation time the report keeps
  // its other columns and drops every show number, so a hidden module leaves no column behind.
  const showColumnsVisible = isShowsModuleVisible(options.showsModuleVisible);
  const speciesShows = showColumnsVisible
    ? (snapshot.shows ?? []).filter((s) => isSameSpecies(s.species, speciesProfile.name))
    : [];

  const herdMap = buildSpeciesHerdMap(speciesAnimals, speciesProfile.name);

  const ctx: ReportContext = {
    snapshot,
    speciesProfile,
    spec,
    filter,
    dateFromIso,
    dateToIso,
    referenceDateIso,
    subjectAnimalId,
    weightUnit,
    currencyCode,
    idShortLabel,
    birthLabel,
    offspringPlural,
    speciesAnimals,
    animalById,
    speciesBreedings,
    speciesCareLogs,
    speciesShows,
    showColumnsVisible,
    herdMap,
  };

  const built = buildReportBody(ctx);

  return {
    reportId: spec.id,
    title: spec.title,
    category: spec.category,
    description: spec.description,
    speciesName: speciesProfile.name,
    speciesAdded: true,
    audienceFilter: filter,
    generatedAtDateIso: referenceDateIso,
    weightUnit,
    currencyCode,
    columns: built.columns,
    rows: built.rows,
    summaryMetrics: built.summaryMetrics,
    emptyMessage:
      built.emptyMessage ||
      `No ${speciesProfile.name.toLowerCase()} records matched this report${
        filter !== 'All' ? ` (${filter})` : ''
      }.`,
  };
}

function buildReportBody(ctx: ReportContext): ReportBody {
  const { speciesProfile, filter, referenceDateIso, animalById } = ctx;

  const spShows = ctx.snapshot.shows.filter((s) =>
    isSameSpecies(s.species, speciesProfile.name)
  );

  const matchesFilter = (animal: Animal | undefined): boolean =>
    matchesAudienceFilter(animal, filter, speciesProfile, referenceDateIso);

  const matchesBreedingFilter = (b: BreedingRecord): boolean => {
    if (filter === 'All') return true;
    const sire = b.sireId ? animalById.get(b.sireId) : undefined;
    const dam = b.damId ? animalById.get(b.damId) : undefined;
    if (filter === 'Male' || filter === 'Non-Adult Male') {
      return matchesAudienceFilter(sire, filter, speciesProfile, referenceDateIso);
    }
    return matchesAudienceFilter(dam, filter, speciesProfile, referenceDateIso);
  };

  const helpers: ReportBodyHelpers = {
    spShows,
    showColumnsVisible: ctx.showColumnsVisible,
    matchesFilter,
    matchesBreedingFilter,
  };

  switch (ctx.spec.id) {
    // 1. Birth Calendar (By ID)
    case 'birth-calendar-marks':
      return birthCalendarMarksReport(ctx, helpers);

    // 2. Birth Calendar (Ultrasounds)
    case 'birth-calendar-ultrasounds':
      return birthCalendarUltrasoundsReport(ctx, helpers);

    // 3. Roster Report
    case 'roster-report':
      return rosterReport(ctx, helpers);

    // 4. ID Tags & Housing Labels Report
    case 'label-report':
      return labelReport(ctx, helpers);

    // 5. Male Income Report
    case 'male-income-report':
      return maleIncomeReport(ctx, helpers);

    // 6. Female Income Report
    case 'female-income-report':
      return femaleIncomeReport(ctx, helpers);

    // 7. Unidentified / Missing ID Report
    case 'unmarked-report':
      return unmarkedReport(ctx, helpers);

    // 8. Weight Gain Report
    case 'weight-gain-report':
      return weightGainReport(ctx, helpers);

    // 9. Breeding History Report
    case 'breeding-history-report':
      return breedingHistoryReport(ctx, helpers);

    // 9b. Litter Survival & Parent Performance Report
    case 'litter-survival-performance-report':
      return litterSurvivalPerformanceReport(ctx, helpers);

    // 10. Medicine & Treatment Report
    case 'medicine-report':
      return medicineReport(ctx, helpers);

    // 11. Body Condition & Parasite Score Report
    case 'health-score-report':
      return healthScoreReport(ctx, helpers);

    // 12. Ultrasound & Pregnancy Scan Report
    case 'ultrasound-report':
      return ultrasoundReport(ctx, helpers);

    // 13. Mortality / Loss Report
    case 'death-report':
      return deathReport(ctx, helpers);

    // 14. Sold Stock Report
    case 'sold-stock-report':
      return soldStockReport(ctx, helpers);

    // 15. Non-Adults (Male & Female) Report
    case 'non-adult-report':
      return nonAdultReport(ctx, helpers);

    // 16. Male Report
    case 'male-report':
      return maleReport(ctx, helpers);

    // 17. Female Report
    case 'female-report':
      return femaleReport(ctx, helpers);

    // 18. Cull Decision Report
    case 'cull-report':
      return cullReport(ctx, helpers);

    // 19. ID Cross-Reference Report
    case 'id-mark-crossref-report':
      return idMarkCrossrefReport(ctx, helpers);

    // 20. Breed With Compatibility Report
    case 'breed-with-report':
      return breedWithReport(ctx, helpers);

    // 21. My Owned Stock Report
    case 'my-owned-stock-report':
      return myOwnedStockReport(ctx, helpers);

    // 22. Outside / Reference Stock Report
    case 'outside-reference-stock-report':
      return outsideReferenceStockReport(ctx, helpers);

    // 23. Workspace Economics & P&L Margin Report
    case 'economics-report':
      return economicsReport(ctx, helpers);

    // 24. Meat & Pelt Processing Yield Report
    case 'meat-pelt-yield-report':
      return meatPeltYieldReport(ctx, helpers);

    // 25. 4-H / FFA Youth Project Books Report
    case 'youth-project-report':
      return youthProjectReport(ctx, helpers);

    // 26. CRM Buyer Waitlist Queue Report
    case 'crm-waitlist-report':
      return crmWaitlistReport(ctx, helpers);

    // 27. CRM Reservations & Deposit Tracking Report
    case 'crm-reservations-deposits-report':
      return crmReservationsDepositsReport(ctx, helpers);
    default: {
      return {
        columns: [{ key: 'notice', label: 'Notice' }],
        rows: [],
        summaryMetrics: [{ label: 'Report ID', value: ctx.spec.id, tone: 'warning' }],
        emptyMessage: `Unknown report template "${ctx.spec.id}".`,
      };
    }
  }
}

export {
  buildPrintableReportHtml,
  buildReportFileName,
  exportReportToCsv,
} from './reportGenerators/exportFormats';
