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
  Animal,
  WorkspaceSnapshot,
  BreedingRecord,
  getSpeciesIdentifierLabels,
  isSameSpecies,
  normalizeCurrencyCode,
  pluralizeSpeciesLabel,
  resolveSpeciesWeightUnit,
  todayDateIso,
} from './models';

import {
  buildSpeciesHerdMap,
} from './pedigreeCalculator';

import { buildReportCatalogForSpecies, ReportCatalogEntrySpec } from './reportCatalog';

import {
  REPORT_AUDIENCE_FILTERS,
  type GeneratedReport,
  type ReportAudienceFilter,
  type ReportGenerationOptions,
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
function isShowsModuleVisible(showsModuleVisible: boolean | undefined): boolean {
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
    scopeNote: built.scopeNote,
    generatedAtDateIso: referenceDateIso,
    weightUnit,
    currencyCode,
    columns: built.columns,
    rows: built.rows,
    summaryMetrics: built.summaryMetrics,
    emptyMessage:
      built.emptyMessage ||
      (speciesAnimals.length === 0
        ? `The ${speciesProfile.name.toLowerCase()} herd is empty. Use Add ${speciesProfile.name} in Herd to add the first record.`
        : `This report has nothing to list yet${
            filter !== 'All' ? ` for ${filter}` : ''
          }. Add ${speciesProfile.name.toLowerCase()} records in the workspace, then check this report again.`),
  };
}

type ReportBodyHandler = (ctx: ReportContext, helpers: ReportBodyHelpers) => ReportBody;

function buildUnknownReportBody(ctx: ReportContext): ReportBody {
  return {
    columns: [{ key: 'notice', label: 'Notice' }],
    rows: [],
    summaryMetrics: [{ label: 'Report ID', value: ctx.spec.id, tone: 'warning' }],
    emptyMessage: `Unknown report template "${ctx.spec.id}".`,
  };
}

const reportBodyHandlers: Record<string, ReportBodyHandler> = {
  // 1. Birth Calendar (By ID)
  'birth-calendar-marks': birthCalendarMarksReport,
  // 2. Birth Calendar (Ultrasounds)
  'birth-calendar-ultrasounds': birthCalendarUltrasoundsReport,
  // 3. Roster Report
  'roster-report': rosterReport,
  // 4. ID Tags & Housing Labels Report
  'label-report': labelReport,
  // 5. Male Income Report
  'male-income-report': maleIncomeReport,
  // 6. Female Income Report
  'female-income-report': femaleIncomeReport,
  // 7. Unidentified / Missing ID Report
  'unmarked-report': unmarkedReport,
  // 8. Weight Gain Report
  'weight-gain-report': weightGainReport,
  // 9. Breeding History Report
  'breeding-history-report': breedingHistoryReport,
  // 9b. Litter Survival & Parent Performance Report
  'litter-survival-performance-report': litterSurvivalPerformanceReport,
  // 10. Medicine & Treatment Report
  'medicine-report': medicineReport,
  // 11. Body Condition & Parasite Score Report
  'health-score-report': healthScoreReport,
  // 12. Ultrasound & Pregnancy Scan Report
  'ultrasound-report': ultrasoundReport,
  // 13. Mortality / Loss Report
  'death-report': deathReport,
  // 14. Sold Stock Report
  'sold-stock-report': soldStockReport,
  // 15. Non-Adults (Male & Female) Report
  'non-adult-report': nonAdultReport,
  // 16. Male Report
  'male-report': maleReport,
  // 17. Female Report
  'female-report': femaleReport,
  // 18. Cull Decision Report
  'cull-report': cullReport,
  // 19. ID Cross-Reference Report
  'id-mark-crossref-report': idMarkCrossrefReport,
  // 20. Breed With Compatibility Report
  'breed-with-report': breedWithReport,
  // 21. My Owned Stock Report
  'my-owned-stock-report': myOwnedStockReport,
  // 22. Outside / Reference Stock Report
  'outside-reference-stock-report': outsideReferenceStockReport,
  // 23. Workspace Economics & P&L Margin Report
  'economics-report': economicsReport,
  // 24. Meat & Pelt Processing Yield Report
  'meat-pelt-yield-report': meatPeltYieldReport,
  // 25. 4-H / FFA Youth Project Books Report
  'youth-project-report': youthProjectReport,
  // 26. CRM Buyer Waitlist Queue Report
  'crm-waitlist-report': crmWaitlistReport,
  // 27. CRM Reservations & Deposit Tracking Report
  'crm-reservations-deposits-report': crmReservationsDepositsReport,
};

function reportBodyHandler(reportId: string): ReportBodyHandler {
  return reportBodyHandlers[reportId] ?? buildUnknownReportBody;
}

function buildReportBody(ctx: ReportContext): ReportBody {
  const { speciesProfile, filter, referenceDateIso, animalById } = ctx;

  const spShows = ctx.speciesShows;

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

  return reportBodyHandler(ctx.spec.id)(ctx, helpers);
}

export {
  buildPrintableReportHtml,
  buildReportFileName,
  exportReportToCsv,
} from './reportGenerators/exportFormats';
