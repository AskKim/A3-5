/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour test for the report body handler table: every report id routes to its named
 * handler and the handler's body is returned unchanged; an unknown id reaches the fallback.
 */

import { describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot, makeSettings, makeSpeciesProfile } from './testFixtures';

const marker = vi.hoisted(() => (name: string) => ({
  columns: [{ key: name, label: name }],
  rows: [],
  summaryMetrics: [],
}));

vi.mock('../reportGenerators/reports/birthCalendarReports', () => ({
  birthCalendarMarksReport: () => marker('birthCalendarMarksReport'),
  birthCalendarUltrasoundsReport: () => marker('birthCalendarUltrasoundsReport'),
}));
vi.mock('../reportGenerators/reports/rosterReports', () => ({
  rosterReport: () => marker('rosterReport'),
  labelReport: () => marker('labelReport'),
  unmarkedReport: () => marker('unmarkedReport'),
}));
vi.mock('../reportGenerators/reports/incomeReports', () => ({
  maleIncomeReport: () => marker('maleIncomeReport'),
  femaleIncomeReport: () => marker('femaleIncomeReport'),
  soldStockReport: () => marker('soldStockReport'),
}));
vi.mock('../reportGenerators/reports/weightReports', () => ({
  weightGainReport: () => marker('weightGainReport'),
}));
vi.mock('../reportGenerators/reports/breedingReports', () => ({
  breedingHistoryReport: () => marker('breedingHistoryReport'),
  litterSurvivalPerformanceReport: () => marker('litterSurvivalPerformanceReport'),
  breedWithReport: () => marker('breedWithReport'),
}));
vi.mock('../reportGenerators/reports/healthReports', () => ({
  medicineReport: () => marker('medicineReport'),
  healthScoreReport: () => marker('healthScoreReport'),
  ultrasoundReport: () => marker('ultrasoundReport'),
  deathReport: () => marker('deathReport'),
}));
vi.mock('../reportGenerators/reports/stockReports', () => ({
  nonAdultReport: () => marker('nonAdultReport'),
  maleReport: () => marker('maleReport'),
  femaleReport: () => marker('femaleReport'),
  cullReport: () => marker('cullReport'),
  idMarkCrossrefReport: () => marker('idMarkCrossrefReport'),
  myOwnedStockReport: () => marker('myOwnedStockReport'),
  outsideReferenceStockReport: () => marker('outsideReferenceStockReport'),
}));
vi.mock('../reportGenerators/reports/economicsReports', () => ({
  economicsReport: () => marker('economicsReport'),
  meatPeltYieldReport: () => marker('meatPeltYieldReport'),
  youthProjectReport: () => marker('youthProjectReport'),
}));
vi.mock('../reportGenerators/reports/crmReports', () => ({
  crmWaitlistReport: () => marker('crmWaitlistReport'),
  crmReservationsDepositsReport: () => marker('crmReservationsDepositsReport'),
}));

import { buildReportCatalogForSpecies } from '@askkim/pedigree-reports/reportCatalog';
import { generateSpeciesReport } from '../reportGenerators';

const handlerByReportId: Record<string, string> = {
  'birth-calendar-marks': 'birthCalendarMarksReport',
  'birth-calendar-ultrasounds': 'birthCalendarUltrasoundsReport',
  'roster-report': 'rosterReport',
  'label-report': 'labelReport',
  'male-income-report': 'maleIncomeReport',
  'female-income-report': 'femaleIncomeReport',
  'unmarked-report': 'unmarkedReport',
  'weight-gain-report': 'weightGainReport',
  'breeding-history-report': 'breedingHistoryReport',
  'litter-survival-performance-report': 'litterSurvivalPerformanceReport',
  'medicine-report': 'medicineReport',
  'health-score-report': 'healthScoreReport',
  'ultrasound-report': 'ultrasoundReport',
  'death-report': 'deathReport',
  'sold-stock-report': 'soldStockReport',
  'non-adult-report': 'nonAdultReport',
  'male-report': 'maleReport',
  'female-report': 'femaleReport',
  'cull-report': 'cullReport',
  'id-mark-crossref-report': 'idMarkCrossrefReport',
  'breed-with-report': 'breedWithReport',
  'my-owned-stock-report': 'myOwnedStockReport',
  'outside-reference-stock-report': 'outsideReferenceStockReport',
  'economics-report': 'economicsReport',
  'meat-pelt-yield-report': 'meatPeltYieldReport',
  'youth-project-report': 'youthProjectReport',
  'crm-waitlist-report': 'crmWaitlistReport',
  'crm-reservations-deposits-report': 'crmReservationsDepositsReport',
};

const rabbitProfile = makeSpeciesProfile('Rabbit');
const snapshot = makeEmptySnapshot({
  settings: makeSettings({ workspaceName: 'Dispatch Test' }),
  speciesProfiles: [rabbitProfile],
});

describe('reportGenerators dispatch table', () => {
  it('routes every report id to its handler and returns the switch result', () => {
    const catalog = buildReportCatalogForSpecies(rabbitProfile);
    expect(catalog).toHaveLength(28);
    for (const entry of catalog) {
      const expected = handlerByReportId[entry.id];
      expect(expected, entry.id).toBeDefined();
      const report = generateSpeciesReport(snapshot, 'Rabbit', entry.id, {
        referenceDateIso: '2026-10-31',
      });
      expect(report.columns[0]?.key, entry.id).toBe(expected);
    }
    const unknown = generateSpeciesReport(snapshot, 'Rabbit', 'not-a-report');
    expect(unknown.columns).toEqual([{ key: 'notice', label: 'Notice' }]);
    expect(unknown.summaryMetrics).toEqual([{ label: 'Report ID', value: 'not-a-report', tone: 'warning' }]);
    expect(unknown.emptyMessage).toBe('Unknown report template "not-a-report".');
  });
});
