/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour test for the report body handler table: every report id reaches its own builder and
 * returns the columns that builder returned, and an unknown id takes the old default path.
 */

import { describe, expect, it } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';
import { buildReportCatalogForSpecies } from '../reportCatalog';
import { generateSpeciesReport } from '../reportGenerators';

const EXPECTED_COLUMNS: Record<string, string> = {
  'birth-calendar-marks': 'damIdTag|damName|sireName|bredDate|dueDate|status|ultrasound|housing',
  'birth-calendar-ultrasounds': 'projectedDue|calendarDue|damName|damTag|sireName|scanDate|scanResult|estCount|notes',
  'roster-report': 'idTag|name|sex|stage|breed|variety|dob|weight|ownership|housing|regNo|status|flags',
  'label-report': 'housing|idTag|name|sex|breedVariety|dob|weight|sire|dam|regNo|gcNo',
  'male-income-report': 'idTag|name|stage|status|breedings|studEarned|directSales|totalIncome|feesPaid',
  'female-income-report': 'idTag|name|stage|litters|offspringSold|offspringRevenue|directRevenue|studPaid|netIncome',
  'unmarked-report': 'name|sex|stage|dob|housing|primaryId|regNo|missing|sire|dam',
  'weight-gain-report': 'idTag|name|stage|weighIns|startWeight|latestWeight|totalGain|days|adg',
  'breeding-history-report': 'bredDate|dam|sire|status|dueDate|actualBirth|live|stillborn|fostered|weaned|ultrasound|serviceFee|coi',
  'litter-survival-performance-report': 'parent|idTag|litters|liveBorn|stillborn|weaned|liveBirthPct|weanSurvivalPct|avg3w|avg6w|avg8w|litterAdg',
  'medicine-report': 'date|animal|idTag|treatment|medication|dosage|route|withdrawalDays|clearDate|withdrawalStatus|notes',
  'health-score-report': 'date|animal|idTag|sex|stage|bcs|famacha|fec|notes',
  'ultrasound-report': 'scanDate|animal|idTag|partner|source|result|estCount|projectedDue|notes',
  'death-report': 'deceasedDate|name|idTag|sex|stageAtDeath|ageAtDeath|dob|cause|sire|dam',
  'sold-stock-report': 'soldDate|name|idTag|sex|breedVariety|salePrice|purchaseCost|netMargin|buyer|weight',
  'non-adult-report': 'name|idTag|sex|dob|ageDays|weanStatus|weight|housing|sire|dam|status',
  'male-report': 'idTag|name|stage|ownership|breedVariety|weight|breedings|liveOffspring|legs|showWins|showPoints|gcProgress|regNo|gcNo|status',
  'female-report': 'idTag|name|stage|ownership|breedVariety|weight|breedings|births|liveOffspring|weaned|legs|showWins|showPoints|gcProgress|regNo|gcNo|status',
  'cull-report': 'cullDate|name|idTag|sex|stage|disposition|reason|housing|weight',
  'id-mark-crossref-report': 'primaryId|regNo|gcNo|name|sex|breedVariety|dob|ownership|status|housing',
  'breed-with-report': 'sire|sireId|dam|damId|coi|riskTier|carriers|breedMatch',
  'my-owned-stock-report': 'idTag|name|sex|stage|breed|variety|dob|weight|housing|purchaseCost|regNo|status',
  'outside-reference-stock-report': 'ownership|idTag|name|sex|breedVariety|dob|ownerName|breederName|regNo|coi|status',
  'economics-report': 'date|type|category|title|party|linkedAnimal|receipt|amount',
  'meat-pelt-yield-report': 'title|status|date|headCount|liveWeight|dressedWeight|dressOut|pelts|value|cost',
  'youth-project-report': 'org|year|title|member|club|animals|feedCost|income|expense|netReturn|status',
  'crm-waitlist-report': 'rank|buyer|status|intent|preferences|inquiryDate|followUp|budget|contact',
  'crm-reservations-deposits-report': 'agreement|buyer|item|status|reservedDate|totalPrice|depositReq|paid|balanceDue|pickupDate',
};

describe('report body handler table', () => {
  it('routes every catalog report id to its own builder and sends an unknown id to the default', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const speciesProfile = snapshot.speciesProfiles[0];
    const catalog = buildReportCatalogForSpecies(speciesProfile);
    expect(catalog.map((entry) => entry.id).sort()).toEqual(Object.keys(EXPECTED_COLUMNS).sort());

    for (const entry of catalog) {
      const report = generateSpeciesReport(snapshot, speciesProfile.name, entry.id, {
        referenceDateIso: '2026-10-31',
      });
      expect(report.reportId, entry.id).toBe(entry.id);
      expect(report.columns.map((column) => column.key).join('|'), entry.id).toBe(
        EXPECTED_COLUMNS[entry.id]
      );
    }

    const unknown = generateSpeciesReport(snapshot, speciesProfile.name, 'no-such-report', {
      referenceDateIso: '2026-10-31',
    });
    expect(unknown.columns).toEqual([{ key: 'notice', label: 'Notice' }]);
    expect(unknown.rows).toEqual([]);
    expect(unknown.summaryMetrics).toEqual([
      { label: 'Report ID', value: 'no-such-report', tone: 'warning' },
    ]);
    expect(unknown.emptyMessage).toBe('Unknown report template "no-such-report".');
  });
});
