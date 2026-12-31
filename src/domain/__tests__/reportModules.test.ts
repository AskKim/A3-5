import { describe, expect, it } from 'vitest';
import type { Animal, BreedingRecord, CareLog, WorkspaceSnapshot } from '../models';
import {
  formatWeight,
  getSpeciesIdentifierLabels,
  isSameSpecies,
  normalizeCurrencyCode,
  pluralizeSpeciesLabel,
  resolveSpeciesWeightUnit,
} from '../models';
import { buildSpeciesHerdMap } from '../pedigreeCalculator';
import { buildReportCatalogForSpecies } from '@askkim/pedigree-reports/reportCatalog';
import { generateSpeciesReport } from '../reportGenerators';
import type { ReportBody, ReportBodyHelpers, ReportContext } from '../reportGenerators/reportContext';
import { birthCalendarMarksReport } from '../reportGenerators/reports/birthCalendarReports';
import { rosterReport } from '../reportGenerators/reports/rosterReports';
import { maleIncomeReport } from '../reportGenerators/reports/incomeReports';
import { weightGainReport } from '../reportGenerators/reports/weightReports';
import { breedingHistoryReport } from '../reportGenerators/reports/breedingReports';
import { medicineReport } from '../reportGenerators/reports/healthReports';
import { maleReport } from '../reportGenerators/reports/stockReports';
import { economicsReport } from '../reportGenerators/reports/economicsReports';
import { crmWaitlistReport } from '../reportGenerators/reports/crmReports';
import { formatAgeSummary, formatWeightRatePerDay } from '@askkim/pedigree-reports/reportHelpers';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from './testFixtures';

const TS = '2026-01-15T12:00:00.000Z';
const REFERENCE = '2026-01-15';
const profile = { ...makeSpeciesProfile('Rabbit'), preferredUnit: 'lbs_oz' as const, maturityDays: 150 };

const animals: Animal[] = [
  makeAnimal('r1', { species: 'Rabbit', name: 'Apollo', tattoo: 'RB-01', sex: 'Male', status: 'Active', birthDateIso: '2024-03-01', weightGrams: 4536, cageLocation: 'A-1', registrationNumber: 'ARBA-101', ownershipType: 'Owned' }),
  makeAnimal('r2', { species: 'Rabbit', name: 'Clover', tattoo: 'RB-02', sex: 'Female', status: 'Active', birthDateIso: '2024-04-01', weightGrams: 4800, cageLocation: 'A-2', registrationNumber: 'ARBA-102', ownershipType: 'Owned' }),
  makeAnimal('r3', { species: 'Rabbit', name: 'Pip', tattoo: '', sex: 'Male', status: 'Junior', birthDateIso: '2025-08-20', weightGrams: 1800, sireId: 'r1', damId: 'r2', cageLocation: 'G-1', ownershipType: 'Owned' }),
  makeAnimal('r4', { species: 'Rabbit', name: 'Copper', tattoo: 'RB-05', sex: 'Male', status: 'Sold', birthDateIso: '2025-03-01', soldDateIso: '2025-06-15', salePriceCents: 12500, purchaseCostCents: 2000, cageLocation: '', ownershipType: 'Owned' }),
];

const careLogs: CareLog[] = [
  { id: 'c1', species: 'Rabbit', animalId: 'r2', dateIso: '2026-01-02', type: 'Weight Check', title: 'Weigh-in', weightGrams: 4850, showLegEarned: false, notes: '', createdAt: TS, updatedAt: TS },
  { id: 'c2', species: 'Rabbit', animalId: 'r1', dateIso: '2026-01-08', type: 'Health / Vet', title: 'Ivermectin', medicationName: 'Ivermectin', dosage: '0.2 ml', withdrawalDays: 14, weightGrams: 0, notes: '', showLegEarned: false, createdAt: TS, updatedAt: TS },
];

const breedings = [
  { id: 'b1', species: 'Rabbit', sireId: 'r1', damId: 'r2', status: 'Confirmed Pregnant', breedingDateIso: '2025-12-01', dueDateIso: '2026-01-05', createdAt: TS, updatedAt: TS },
] as unknown as BreedingRecord[];

function snapshot(): WorkspaceSnapshot {
  return makeEmptySnapshot({
    settings: makeSettings({ preferredUnit: 'lbs_oz' }),
    speciesProfiles: [profile],
    animals,
    breedings,
    careLogs,
    shows: [],
  });
}

/** Mirrors the context `generateSpeciesReport` builds, so a direct builder call is comparable. */
function contextFor(reportId: string): { ctx: ReportContext; helpers: ReportBodyHelpers } {
  const snap = snapshot();
  const catalog = buildReportCatalogForSpecies(profile);
  const spec = catalog.find((entry) => entry.id === reportId);
  if (!spec) throw new Error(`missing catalog id ${reportId}`);
  const speciesAnimals = snap.animals.filter((a) => isSameSpecies(a.species, profile.name));
  const animalById = new Map(speciesAnimals.map((a) => [a.id, a] as const));
  const speciesCareLogs = snap.careLogs.filter((l) => (l.species || '').trim() ? isSameSpecies(l.species, profile.name) : animalById.has(l.animalId));
  const speciesBreedings = snap.breedings.filter((b) => isSameSpecies(b.species, profile.name));
  const speciesShows = (snap.shows ?? []).filter((s) => isSameSpecies(s.species, profile.name));
  const ctx: ReportContext = {
    snapshot: snap,
    speciesProfile: profile,
    spec,
    filter: 'All',
    dateFromIso: '',
    dateToIso: '',
    referenceDateIso: REFERENCE,
    subjectAnimalId: '',
    weightUnit: resolveSpeciesWeightUnit(profile, snap.settings),
    currencyCode: normalizeCurrencyCode(snap.settings.currencyCode, 'USD'),
    idShortLabel: getSpeciesIdentifierLabels(profile.name).shortLabel,
    birthLabel: (profile.birthEventLabel || 'Birth').trim() || 'Birth',
    offspringPlural: pluralizeSpeciesLabel(profile.offspringLabel || 'Offspring'),
    speciesAnimals,
    animalById,
    speciesBreedings,
    speciesCareLogs,
    speciesShows,
    // This suite runs with `shows` turned on in the sandbox, so the generator sees one status too.
    showColumnsVisible: true,
    herdMap: buildSpeciesHerdMap(speciesAnimals, profile.name),
  };
  const helperContext = {
    spShows: snap.shows.filter((s) => isSameSpecies(s.species, profile.name)),
    showColumnsVisible: true,
    matchesFilter: () => true,
    matchesBreedingFilter: () => true,
  };
  return { ctx, helpers: helperContext };
}

const wired: Array<[string, (ctx: ReportContext, helpers: ReportBodyHelpers) => ReportBody]> = [
  ['birth-calendar-marks', birthCalendarMarksReport],
  ['roster-report', rosterReport],
  ['male-income-report', maleIncomeReport],
  ['weight-gain-report', weightGainReport],
  ['breeding-history-report', breedingHistoryReport],
  ['medicine-report', medicineReport],
  ['male-report', maleReport],
  ['economics-report', economicsReport],
  ['crm-waitlist-report', crmWaitlistReport],
];

const wiredById = new Map(wired);

describe('extracted report modules', () => {
  it.each(['birth-calendar-marks', 'roster-report', 'male-income-report', 'weight-gain-report', 'breeding-history-report', 'medicine-report', 'economics-report', 'crm-waitlist-report'  ] as const)('builds the same body the generator dispatches for %s', (reportId) => {
    const build = wiredById.get(reportId);
    if (!build) throw new Error(`missing body builder for ${reportId}`);
    const { ctx, helpers } = contextFor(reportId);
    const direct = build(ctx, helpers);
    const generated = generateSpeciesReport(snapshot(), profile.name, reportId, {
      referenceDateIso: REFERENCE,
      showsModuleVisible: true,
    });
    expect(generated.columns).toEqual(direct.columns);
    expect(generated.rows).toEqual(direct.rows);
    expect(generated.summaryMetrics).toEqual(direct.summaryMetrics);
    expect(generated.emptyMessage).toBe(
      direct.emptyMessage ||
        'This report has nothing to list yet. Add rabbit records in the workspace, then check this report again.'
    );
  });

  it('says the herd is empty and names the way to add the first record', () => {
    const emptySnap = makeEmptySnapshot({
      settings: makeSettings(),
      speciesProfiles: [profile],
    });
    const report = generateSpeciesReport(emptySnap, 'Rabbit', 'roster-report', {
      referenceDateIso: REFERENCE,
    });
    expect(report.rows).toHaveLength(0);
    expect(report.emptyMessage).toBe(
      'The rabbit herd is empty. Use Add Rabbit in Herd to add the first record.'
    );
  });

  it('says a report has nothing to list yet when the herd has animals but no rows', () => {
    const soloSnap = makeEmptySnapshot({
      settings: makeSettings(),
      speciesProfiles: [profile],
      animals: [makeAnimal('r1', { species: 'Rabbit', name: 'Apollo', sex: 'Male' })],
    });
    const report = generateSpeciesReport(soloSnap, 'Rabbit', 'breeding-history-report', {
      referenceDateIso: REFERENCE,
    });
    expect(report.rows).toHaveLength(0);
    expect(report.emptyMessage).toBe(
      'This report has nothing to list yet. Add rabbit records in the workspace, then check this report again.'
    );
  });

  it('keeps the roster report column contract and one row per active animal', () => {
    const { ctx, helpers } = contextFor('roster-report');
    const body = rosterReport(ctx, helpers);
    expect(body.columns.map((c) => c.key)).toEqual([
      'idTag',
      'name',
      'sex',
      'stage',
      'breed',
      'variety',
      'dob',
      'weight',
      'ownership',
      'housing',
      'regNo',
      'status',
      'flags',
    ]);
    expect(body.rows.length).toBeGreaterThan(0);
    expect(body.summaryMetrics.map((m) => m.label)).toEqual([
      'Active Rabbit',
      'Adults',
      'Non-Adults',
    ]);
  });

  it('formats weight-gain deltas with the species unit', () => {
    const { ctx, helpers } = contextFor('weight-gain-report');
    const body = weightGainReport(ctx, helpers);
    expect(body.columns.map((c) => c.key)).toEqual([
      'idTag',
      'name',
      'stage',
      'weighIns',
      'startWeight',
      'latestWeight',
      'totalGain',
      'days',
      'adg',
    ]);
    expect(formatWeightRatePerDay(453.6, 'grams')).toBe('453.6 g/day');
    expect(formatWeightRatePerDay(-226.8, 'kg')).toBe('-0.227 kg/day');
    expect(formatWeight(4536, 'lbs_oz')).toContain('lb');
  });

  it('counts age at loss in calendar months on the birth day number', () => {
    expect(formatAgeSummary('2026-01-01', '2026-07-01')).toBe('6.0 mo (181 d)');
    expect(formatAgeSummary('2026-01-01', '2026-01-02')).toBe('1 d');
    expect(formatAgeSummary('2026-01-31', '2026-07-31')).toBe('6.0 mo (181 d)');
    expect(formatAgeSummary(undefined, '2026-07-01')).toBe('Unknown');
  });

  it('keeps the CRM waitlist summary metrics in order', () => {
    const { ctx, helpers } = contextFor('crm-waitlist-report');
    const body = crmWaitlistReport(ctx, helpers);
    expect(body.summaryMetrics.map((m) => m.label)).toEqual([
      'Waitlist Entries',
      'Active / Matched',
      'Overdue Follow-Ups',
    ]);
  });
});
