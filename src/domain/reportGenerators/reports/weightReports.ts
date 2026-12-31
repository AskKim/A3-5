/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The weight-gain report: growth rate per animal against its own weigh-ins.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from `reportGenerators.ts` unchanged: the report body builders for this family, moved
 * with the same column keys, row order, rounding, labels, empty messages and summary metrics.
 * Each builder still takes the same `ReportContext` and `ReportBodyHelpers` and returns the same
 * `ReportBody`, so `buildReportBody`'s one-line-per-case dispatch is untouched.
 */
import { ReportRow } from '@askkim/pedigree-reports/reportTypes';
import { Animal, CareLog, formatReadableDate, formatWeight, isAnimalActive, localDayIso } from '../../models';
import { diffDaysIso, isIsoWithinRange, formatStageLabel, formatWeightRatePerDay, formatSignedWeightDelta } from '@askkim/pedigree-reports/reportHelpers';
import type { ReportBody, ReportBodyHelpers, ReportContext } from '../reportContext';

export function weightGainReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, dateFromIso, dateToIso, referenceDateIso, weightUnit, idShortLabel, speciesAnimals, speciesCareLogs } = ctx;
  const { matchesFilter } = helpers;
  const logsByAnimal = new Map<string, CareLog[]>();
  for (const l of speciesCareLogs) {
    if ((l.type !== 'Weight Check' && !(l.weightGrams > 0)) || l.weightGrams <= 0) continue;
    if (!isIsoWithinRange(l.dateIso, dateFromIso, dateToIso)) continue;
    const arr = logsByAnimal.get(l.animalId) || [];
    arr.push(l);
    logsByAnimal.set(l.animalId, arr);
  }

  const items: Array<{
    animal: Animal;
    weighIns: number;
    startGrams: number;
    startDate: string;
    latestGrams: number;
    latestDate: string;
    gainGrams: number;
    daysElapsed: number | null;
    adgGramsPerDay: number | null;
  }> = [];

  for (const a of speciesAnimals) {
    if (!matchesFilter(a)) continue;
    const logs = (logsByAnimal.get(a.id) || []).sort((x, y) =>
      (x.dateIso || '').localeCompare(y.dateIso || '')
    );
    if (logs.length === 0 && a.weightGrams <= 0) continue;
    if (logs.length === 0 && !isAnimalActive(a)) continue;

    const startGrams = logs.length > 0 ? logs[0].weightGrams : a.weightGrams;
    const startDate = logs.length > 0 ? logs[0].dateIso : a.birthDateIso;
    const latestGrams = logs.length > 0 ? logs[logs.length - 1].weightGrams : a.weightGrams;
    const latestDate =
      logs.length > 0 ? logs[logs.length - 1].dateIso : localDayIso(a.updatedAt);
    const gainGrams = logs.length >= 2 ? latestGrams - startGrams : 0;
    const daysElapsed = logs.length >= 2 ? diffDaysIso(startDate, latestDate) : null;
    const adgGramsPerDay =
      daysElapsed && daysElapsed > 0 ? gainGrams / daysElapsed : null;

    items.push({
      animal: a,
      weighIns: logs.length,
      startGrams,
      startDate,
      latestGrams,
      latestDate,
      gainGrams,
      daysElapsed,
      adgGramsPerDay,
    });
  }

  items.sort((x, y) => {
    const adgX = x.adgGramsPerDay ?? -Infinity;
    const adgY = y.adgGramsPerDay ?? -Infinity;
    if (adgY !== adgX) return adgY - adgX;
    return y.latestGrams - x.latestGrams;
  });

  const adgValues = items
    .map((i) => i.adgGramsPerDay)
    .filter((v): v is number => v !== null);
  const avgAdg =
    adgValues.length > 0
      ? adgValues.reduce((s, v) => s + v, 0) / adgValues.length
      : null;

  const rows: ReportRow[] = items.map((item) => ({
    id: item.animal.id,
    animalId: item.animal.id,
    highlightTone:
      item.gainGrams < 0 ? 'warning' : item.gainGrams > 0 ? 'success' : 'normal',
    cells: {
      idTag: item.animal.tattoo || 'Unmarked',
      name: item.animal.name,
      stage: formatStageLabel(item.animal, speciesProfile, referenceDateIso),
      weighIns: item.weighIns,
      startWeight: `${formatWeight(item.startGrams, weightUnit)}${
        item.startDate ? ` (${formatReadableDate(item.startDate)})` : ''
      }`,
      latestWeight: `${formatWeight(item.latestGrams, weightUnit)}${
        item.latestDate ? ` (${formatReadableDate(item.latestDate)})` : ''
      }`,
      totalGain:
        item.weighIns >= 2 ? formatSignedWeightDelta(item.gainGrams, weightUnit) : '1 weigh-in',
      days: item.daysElapsed !== null ? String(item.daysElapsed) : '—',
      adg:
        item.adgGramsPerDay !== null
          ? formatWeightRatePerDay(item.adgGramsPerDay, weightUnit)
          : '—',
    },
  }));

  return {
    columns: [
      { key: 'idTag', label: idShortLabel },
      { key: 'name', label: 'Name' },
      { key: 'stage', label: 'Stage' },
      { key: 'weighIns', label: 'Weigh-Ins', align: 'right' },
      { key: 'startWeight', label: 'Start Weight' },
      { key: 'latestWeight', label: 'Latest Weight' },
      { key: 'totalGain', label: 'Total Gain', align: 'right' },
      { key: 'days', label: 'Days', align: 'right' },
      { key: 'adg', label: 'Avg Daily Gain', align: 'right' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Tracked Animals', value: String(rows.length) },
      { label: 'Multi-Point Series', value: String(adgValues.length) },
      {
        label: 'Mean ADG',
        value: avgAdg !== null ? formatWeightRatePerDay(avgAdg, weightUnit) : 'N/A',
      },
    ],
  };
}
