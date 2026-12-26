/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The health reports: medicine and treatment withdrawals, body-condition and parasite scores, pregnancy scans and mortality.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from `reportGenerators.ts` unchanged: the report body builders for this family, moved
 * with the same column keys, row order, rounding, labels, empty messages and summary metrics.
 * Each builder still takes the same `ReportContext` and `ReportBodyHelpers` and returns the same
 * `ReportBody`, so `buildReportBody`'s one-line-per-case dispatch is untouched.
 */
import { ReportRow } from '../reportTypes';
import { addDaysIso, formatReadableDate, formatSexForSpecies, isAnimalNonAdult, localDayIso } from '../../models';
import { diffDaysIso, formatAgeSummary, isIsoWithinRange, formatAnimalRef, formatStageLabel } from '../reportHelpers';
import { formatReportBodyCondition, resolveBodyConditionScale } from '../../bodyConditionScale';
import type { ReportBody, ReportBodyHelpers, ReportContext } from '../reportContext';

export function medicineReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { filter, dateFromIso, dateToIso, referenceDateIso, idShortLabel, animalById, speciesCareLogs } = ctx;
  const { matchesFilter } = helpers;
  const treatments = speciesCareLogs
    .filter((l) => {
      const isMed =
        l.type === 'Health / Vet' ||
        Boolean(l.medicationName?.trim()) ||
        Boolean(l.dosage?.trim()) ||
        Boolean(l.administrationRoute?.trim()) ||
        (l.withdrawalDays || 0) > 0 ||
        Boolean(l.withdrawalClearDateIso?.trim());
      if (!isMed) return false;
      if (!isIsoWithinRange(l.dateIso, dateFromIso, dateToIso)) return false;
      const animal = animalById.get(l.animalId);
      return matchesFilter(animal);
    })
    .sort((a, b) => (b.dateIso || '').localeCompare(a.dateIso || ''));

  let activeHolds = 0;

  const rows: ReportRow[] = treatments.map((l) => {
    const animal = animalById.get(l.animalId);
    const wDays = l.withdrawalDays || 0;
    const clearIso =
      (l.withdrawalClearDateIso || '').trim() ||
      (wDays > 0 && l.dateIso ? addDaysIso(l.dateIso, wDays) : '');
    let wStatus = 'None';
    let tone: ReportRow['highlightTone'] = 'normal';
    if (clearIso) {
      if (clearIso > referenceDateIso) {
        wStatus = `Active Hold (until ${formatReadableDate(clearIso)})`;
        tone = 'warning';
        activeHolds += 1;
      } else {
        wStatus = 'Cleared';
        tone = 'success';
      }
    }
    return {
      id: l.id,
      animalId: animal?.id,
      highlightTone: tone,
      cells: {
        date: formatReadableDate(l.dateIso),
        animal: animal?.name || 'Unknown',
        idTag: animal?.tattoo || 'Unmarked',
        treatment: l.title || 'Health Entry',
        medication: l.medicationName || '—',
        dosage: l.dosage || '—',
        route: l.administrationRoute || '—',
        withdrawalDays: wDays > 0 ? `${wDays} d` : '0 d',
        clearDate: clearIso ? formatReadableDate(clearIso) : '—',
        withdrawalStatus: wStatus,
        notes: l.notes || '—',
      },
    };
  });

  return {
    columns: [
      { key: 'date', label: 'Date' },
      { key: 'animal', label: 'Animal' },
      { key: 'idTag', label: idShortLabel },
      { key: 'treatment', label: 'Treatment / Entry' },
      { key: 'medication', label: 'Medication' },
      { key: 'dosage', label: 'Dosage' },
      { key: 'route', label: 'Route' },
      { key: 'withdrawalDays', label: 'Withdrawal', align: 'right' },
      { key: 'clearDate', label: 'Clear Date' },
      { key: 'withdrawalStatus', label: 'Hold Status' },
      { key: 'notes', label: 'Notes' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Treatment Entries', value: String(rows.length) },
      {
        label: 'Active Withdrawal Holds',
        value: String(activeHolds),
        tone: activeHolds > 0 ? 'warning' : 'positive',
      },
    ],
  };
}

export function healthScoreReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, dateFromIso, dateToIso, referenceDateIso, idShortLabel, animalById, speciesCareLogs } = ctx;
  const { matchesFilter } = helpers;
  const scoreLogs = speciesCareLogs
    .filter((l) => {
      const isScore =
        l.type === 'Health Score / BCS' ||
        (l.bodyConditionScore || 0) > 0 ||
        (l.famachaScore || 0) > 0 ||
        (l.fecalEggCount || 0) > 0;
      if (!isScore) return false;
      if (!isIsoWithinRange(l.dateIso, dateFromIso, dateToIso)) return false;
      return matchesFilter(animalById.get(l.animalId));
    })
    .sort((a, b) => (b.dateIso || '').localeCompare(a.dateIso || ''));

  const bcsListOld: number[] = [];
  const bcsListNew: number[] = [];
  let elevatedFamachaCount = 0;

  const rows: ReportRow[] = scoreLogs.map((l) => {
    const animal = animalById.get(l.animalId);
    const bcs = l.bodyConditionScore && l.bodyConditionScore > 0 ? l.bodyConditionScore : 0;
    const bcsScale = resolveBodyConditionScale(l);
    const famacha = l.famachaScore && l.famachaScore > 0 ? l.famachaScore : 0;
    const fec = l.fecalEggCount && l.fecalEggCount > 0 ? l.fecalEggCount : 0;
    if (bcs > 0) {
      if (bcsScale === 5) bcsListOld.push(bcs);
      else bcsListNew.push(bcs);
    }
    if (famacha >= 4) elevatedFamachaCount += 1;

    return {
      id: l.id,
      animalId: animal?.id,
      highlightTone: famacha >= 4 ? 'danger' : famacha === 3 ? 'warning' : 'normal',
      cells: {
        date: formatReadableDate(l.dateIso),
        animal: animal?.name || 'Unknown',
        idTag: animal?.tattoo || 'Unmarked',
        sex: animal ? formatSexForSpecies(animal.sex, speciesProfile) : '—',
        stage: animal ? formatStageLabel(animal, speciesProfile, referenceDateIso) : '—',
        bcs: bcs > 0 ? formatReportBodyCondition(bcs, bcsScale) : '—',
        famacha: famacha > 0 ? `${famacha} / 5` : '—',
        fec: fec > 0 ? `${fec} EPG` : '—',
        notes: [l.title, l.notes].filter(Boolean).join(' — ') || '—',
      },
    };
  });

  const meanBcsFor = (list: number[], scale: 5 | 9): string | null => {
    if (list.length === 0) return null;
    const mean = (list.reduce((s, v) => s + v, 0) / list.length).toFixed(2);
    return `${mean}/${scale}`;
  };
  const meanBcsNew = meanBcsFor(bcsListNew, 9);
  const meanBcsOld = meanBcsFor(bcsListOld, 5);

  return {
    columns: [
      { key: 'date', label: 'Check Date' },
      { key: 'animal', label: 'Animal' },
      { key: 'idTag', label: idShortLabel },
      { key: 'sex', label: 'Sex' },
      { key: 'stage', label: 'Stage' },
      { key: 'bcs', label: 'BCS', align: 'right' },
      { key: 'famacha', label: 'FAMACHA / Eye', align: 'right' },
      { key: 'fec', label: 'FEC (EPG)', align: 'right' },
      { key: 'notes', label: 'Notes' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Score Checks', value: String(rows.length) },
      ...(meanBcsNew !== null ? [{ label: 'Average BCS (1–9)', value: meanBcsNew }] : []),
      ...(meanBcsOld !== null ? [{ label: 'Average BCS (1–5)', value: meanBcsOld }] : []),
      ...(meanBcsNew === null && meanBcsOld === null
        ? [{ label: 'Average BCS', value: 'N/A' }]
        : []),
      {
        label: 'FAMACHA ≥ 4 Alerts',
        value: String(elevatedFamachaCount),
        tone: elevatedFamachaCount > 0 ? 'danger' : 'positive',
      },
    ],
  };
}

export function ultrasoundReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { filter, dateFromIso, dateToIso, idShortLabel, birthLabel, offspringPlural, animalById, speciesBreedings, speciesCareLogs } = ctx;
  const { matchesFilter, matchesBreedingFilter } = helpers;
  interface ScanEntry {
    id: string;
    sortDate: string;
    animalId?: string;
    animalName: string;
    idTag: string;
    partner: string;
    source: 'Breeding' | 'Care Log';
    result: string;
    fetalCount: number;
    projectedDueIso: string;
    notes: string;
  }

  const combined: ScanEntry[] = [];

  for (const b of speciesBreedings) {
    const hasScan = Boolean(
      b.ultrasoundDateIso ||
        b.ultrasoundResult ||
        b.ultrasoundProjectedDueIso ||
        (b.ultrasoundFetalCount || 0) > 0
    );
    if (!hasScan) continue;
    const scanDate = b.ultrasoundDateIso || b.bredDateIso;
    if (!isIsoWithinRange(scanDate, dateFromIso, dateToIso)) continue;
    if (!matchesBreedingFilter(b)) continue;
    const dam = animalById.get(b.damId);
    const sire = animalById.get(b.sireId);
    combined.push({
      id: `br-${b.id}`,
      sortDate: scanDate,
      animalId: dam?.id,
      animalName: dam?.name || b.damName || 'Unknown',
      idTag: dam?.tattoo || 'Unmarked',
      partner: formatAnimalRef(sire, b.sireName),
      source: 'Breeding',
      result: b.ultrasoundResult || 'Recorded',
      fetalCount: b.ultrasoundFetalCount || 0,
      projectedDueIso: b.ultrasoundProjectedDueIso || b.expectedDueDateIso || '',
      notes: b.notes || '',
    });
  }

  for (const l of speciesCareLogs) {
    const hasUltrasound =
      l.type === 'Ultrasound' ||
      Boolean(l.ultrasoundResult) ||
      (l.ultrasoundFetalCount || 0) > 0;
    if (!hasUltrasound) continue;
    if (!isIsoWithinRange(l.dateIso, dateFromIso, dateToIso)) continue;
    const animal = animalById.get(l.animalId);
    if (!matchesFilter(animal)) continue;
    combined.push({
      id: `cl-${l.id}`,
      sortDate: l.dateIso,
      animalId: animal?.id,
      animalName: animal?.name || 'Unknown',
      idTag: animal?.tattoo || 'Unmarked',
      partner: '—',
      source: 'Care Log',
      result: l.ultrasoundResult || l.title || 'Recorded',
      fetalCount: l.ultrasoundFetalCount || 0,
      projectedDueIso: '',
      notes: l.notes || l.title || '',
    });
  }

  combined.sort((a, b) => (b.sortDate || '').localeCompare(a.sortDate || ''));

  const positiveCount = combined.filter((c) => c.result === 'Positive').length;
  const negativeCount = combined.filter((c) => c.result === 'Negative').length;

  const rows: ReportRow[] = combined.map((c) => ({
    id: c.id,
    animalId: c.animalId,
    highlightTone:
      c.result === 'Positive'
        ? 'success'
        : c.result === 'Negative'
        ? 'warning'
        : 'normal',
    cells: {
      scanDate: formatReadableDate(c.sortDate),
      animal: c.animalName,
      idTag: c.idTag,
      partner: c.partner,
      source: c.source,
      result: c.result,
      estCount: c.fetalCount > 0 ? String(c.fetalCount) : '—',
      projectedDue: c.projectedDueIso ? formatReadableDate(c.projectedDueIso) : '—',
      notes: c.notes || '—',
    },
  }));

  return {
    columns: [
      { key: 'scanDate', label: 'Scan Date' },
      { key: 'animal', label: 'Animal' },
      { key: 'idTag', label: idShortLabel },
      { key: 'partner', label: 'Paired Sire' },
      { key: 'source', label: 'Source' },
      { key: 'result', label: 'Scan Result' },
      { key: 'estCount', label: `Est. ${offspringPlural}`, align: 'right' },
      { key: 'projectedDue', label: `Projected ${birthLabel}` },
      { key: 'notes', label: 'Notes' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Total Scans', value: String(rows.length) },
      { label: 'Positive', value: String(positiveCount), tone: 'positive' },
      { label: 'Negative', value: String(negativeCount) },
    ],
  };
}

export function deathReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, dateFromIso, dateToIso, referenceDateIso, idShortLabel, speciesAnimals, animalById } = ctx;
  const { matchesFilter } = helpers;
  const deceased = speciesAnimals
    .filter((a) => {
      const isLoss =
        a.status === 'Deceased' ||
        Boolean(a.deceasedDateIso?.trim()) ||
        Boolean(a.deathCause?.trim());
      if (!isLoss || !matchesFilter(a)) return false;
      return isIsoWithinRange(
        a.deceasedDateIso || localDayIso(a.updatedAt),
        dateFromIso,
        dateToIso
      );
    })
    .sort((a, b) =>
      (b.deceasedDateIso || b.updatedAt).localeCompare(a.deceasedDateIso || a.updatedAt)
    );

  let adultLosses = 0;
  let nonAdultLosses = 0;
  const causeCounts = new Map<string, number>();

  const rows: ReportRow[] = deceased.map((a) => {
    const deathDate = (a.deceasedDateIso || '').trim();
    const evalRefDate = deathDate || referenceDateIso;
    const wasNonAdult = isAnimalNonAdult(a, speciesProfile, evalRefDate);
    if (wasNonAdult) nonAdultLosses += 1;
    else adultLosses += 1;

    const cause = (a.deathCause || '').trim() || 'Not recorded';
    causeCounts.set(cause, (causeCounts.get(cause) || 0) + 1);

    const ageDays = deathDate ? diffDaysIso(a.birthDateIso, deathDate) : null;

    return {
      id: a.id,
      animalId: a.id,
      highlightTone: 'danger',
      cells: {
        deceasedDate: deathDate ? formatReadableDate(deathDate) : 'Unset',
        name: a.name,
        idTag: a.tattoo || 'Unmarked',
        sex: formatSexForSpecies(a.sex, speciesProfile),
        stageAtDeath: wasNonAdult ? 'Non-Adult' : 'Adult',
        ageAtDeath: formatAgeSummary(ageDays),
        dob: formatReadableDate(a.birthDateIso),
        cause,
        sire: formatAnimalRef(animalById.get(a.sireId)),
        dam: formatAnimalRef(animalById.get(a.damId)),
      },
    };
  });

  const topCauseEntry = Array.from(causeCounts.entries()).sort((a, b) => b[1] - a[1])[0];

  return {
    columns: [
      { key: 'deceasedDate', label: 'Deceased Date' },
      { key: 'name', label: 'Name' },
      { key: 'idTag', label: idShortLabel },
      { key: 'sex', label: 'Sex' },
      { key: 'stageAtDeath', label: 'Stage at Loss' },
      { key: 'ageAtDeath', label: 'Age at Loss' },
      { key: 'dob', label: 'DOB' },
      { key: 'cause', label: 'Cause' },
      { key: 'sire', label: 'Sire' },
      { key: 'dam', label: 'Dam' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Total Losses', value: String(rows.length), tone: rows.length > 0 ? 'danger' : 'neutral' },
      { label: 'Adults / Non-Adults', value: `${adultLosses} / ${nonAdultLosses}` },
      { label: 'Top Recorded Cause', value: topCauseEntry ? `${topCauseEntry[0]} (${topCauseEntry[1]})` : 'N/A' },
    ],
  };
}
