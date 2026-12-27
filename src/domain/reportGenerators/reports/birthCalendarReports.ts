/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two birth-calendar reports: upcoming due dates by ID mark, and the ultrasound-scan schedule.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from `reportGenerators.ts` unchanged: the report body builders for this family, moved
 * with the same column keys, row order, rounding, labels, empty messages and summary metrics.
 * Each builder still takes the same `ReportContext` and `ReportBodyHelpers` and returns the same
 * `ReportBody`, so `buildReportBody`'s one-line-per-case dispatch is untouched.
 */
import { ReportRow } from '../reportTypes';
import { formatBreedingStatusForSpecies, formatReadableDate } from '../../models';

function formatKeeperBreedingStatus(
  status: Parameters<typeof formatBreedingStatusForSpecies>[0],
  sp?: Parameters<typeof formatBreedingStatusForSpecies>[1]
): string {
  if (status === 'Planned') return 'Planned pairing';
  if (status === 'Palpated Positive') return 'Pregnancy check confirmed';
  if (status === 'Missed') return 'Missed or slipped';
  return formatBreedingStatusForSpecies(status, sp);
}
import { diffDaysIso, isIsoWithinRange, formatAnimalRef } from '../reportHelpers';
import type { ReportBody, ReportBodyHelpers, ReportContext } from '../reportContext';

export function birthCalendarMarksReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, dateFromIso, dateToIso, referenceDateIso, idShortLabel, birthLabel, animalById, speciesBreedings } = ctx;
  const { matchesBreedingFilter } = helpers;
  const upcoming = speciesBreedings
    .filter((b) => {
      const isUpcoming =
        b.status === 'Planned' ||
        b.status === 'Bred' ||
        b.status === 'Palpated Positive' ||
        (b.ultrasoundResult === 'Positive' && b.status !== 'Born' && b.status !== 'Weaned' && b.status !== 'Missed');
      if (!isUpcoming) return false;
      const dueIso = b.ultrasoundProjectedDueIso || b.expectedDueDateIso;
      return (
        isIsoWithinRange(dueIso, dateFromIso, dateToIso) &&
        matchesBreedingFilter(b)
      );
    })
    .sort((a, b) => {
      const damA = animalById.get(a.damId);
      const damB = animalById.get(b.damId);
      const idCmp = (damA?.tattoo || '').localeCompare(damB?.tattoo || '');
      if (idCmp !== 0) return idCmp;
      return (a.expectedDueDateIso || '').localeCompare(b.expectedDueDateIso || '');
    });

  const rows: ReportRow[] = upcoming.map((b) => {
    const dam = animalById.get(b.damId);
    const sire = animalById.get(b.sireId);
    const projected = b.ultrasoundProjectedDueIso || b.expectedDueDateIso;
    const usSummary = b.ultrasoundResult
      ? `${b.ultrasoundResult}${b.ultrasoundFetalCount ? ` (${b.ultrasoundFetalCount})` : ''}`
      : '—';
    return {
      id: b.id,
      animalId: dam?.id,
      cells: {
        damIdTag: dam?.tattoo || 'Unmarked',
        damName: dam?.name || b.damName || 'Unknown',
        sireName: formatAnimalRef(sire, b.sireName),
        bredDate: formatReadableDate(b.bredDateIso),
        dueDate: formatReadableDate(projected),
        status: formatKeeperBreedingStatus(b.status, speciesProfile),
        ultrasound: usSummary,
        housing: dam?.cageLocation || 'Unassigned',
      },
    };
  });

  const dueSoonCount = upcoming.filter((b) => {
    const due = b.ultrasoundProjectedDueIso || b.expectedDueDateIso;
    const delta = diffDaysIso(referenceDateIso, due);
    return delta !== null && delta <= 7;
  }).length;

  return {
    columns: [
      { key: 'damIdTag', label: `Female ${idShortLabel}` },
      { key: 'damName', label: 'Female Name' },
      { key: 'sireName', label: 'Paired Male' },
      { key: 'bredDate', label: 'Bred Date' },
      { key: 'dueDate', label: `Projected ${birthLabel}` },
      { key: 'status', label: 'Status' },
      { key: 'ultrasound', label: 'Ultrasound' },
      { key: 'housing', label: 'Housing' },
    ],
    rows,
    summaryMetrics: [
      { label: `Scheduled ${birthLabel}s`, value: String(rows.length) },
      {
        label: 'Due Within 7 Days',
        value: String(dueSoonCount),
        tone: dueSoonCount > 0 ? 'warning' : 'neutral',
      },
    ],
  };
}

export function birthCalendarUltrasoundsReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { filter, dateFromIso, dateToIso, idShortLabel, birthLabel, offspringPlural, animalById, speciesBreedings } = ctx;
  const { matchesBreedingFilter } = helpers;
  const candidates = speciesBreedings
    .filter((b) => {
      const hasScan = Boolean(
        b.ultrasoundDateIso ||
          b.ultrasoundResult ||
          b.ultrasoundProjectedDueIso ||
          (b.ultrasoundFetalCount || 0) > 0
      );
      const isOpenPregnancy =
        b.status === 'Bred' || b.status === 'Palpated Positive' || b.status === 'Planned';
      if (!hasScan && !isOpenPregnancy) return false;
      if (b.ultrasoundResult === 'Negative' && !hasScan) return false;
      const projected = b.ultrasoundProjectedDueIso || b.expectedDueDateIso;
      return (
        isIsoWithinRange(projected, dateFromIso, dateToIso) &&
        matchesBreedingFilter(b)
      );
    })
    .sort((a, b) => {
      const dA = a.ultrasoundProjectedDueIso || a.expectedDueDateIso || '';
      const dB = b.ultrasoundProjectedDueIso || b.expectedDueDateIso || '';
      return dA.localeCompare(dB);
    });

  const rows: ReportRow[] = candidates.map((b) => {
    const dam = animalById.get(b.damId);
    const sire = animalById.get(b.sireId);
    const projected = b.ultrasoundProjectedDueIso || b.expectedDueDateIso;
    const confirmedPositive = b.ultrasoundResult === 'Positive';
    return {
      id: b.id,
      animalId: dam?.id,
      highlightTone:
        confirmedPositive
          ? 'success'
          : b.ultrasoundResult === 'Negative'
          ? 'warning'
          : 'normal',
      cells: {
        projectedDue: formatReadableDate(projected),
        calendarDue: formatReadableDate(b.expectedDueDateIso),
        damName: dam?.name || b.damName || 'Unknown',
        damTag: dam?.tattoo || 'Unmarked',
        sireName: sire?.name || b.sireName || 'Unknown',
        scanDate: b.ultrasoundDateIso ? formatReadableDate(b.ultrasoundDateIso) : 'Pending',
        scanResult: b.ultrasoundResult || 'Not scanned',
        estCount:
          b.ultrasoundFetalCount && b.ultrasoundFetalCount > 0
            ? String(b.ultrasoundFetalCount)
            : '—',
        notes: b.notes || '—',
      },
    };
  });

  const positiveCount = candidates.filter((b) => b.ultrasoundResult === 'Positive').length;
  const estOffspring = candidates.reduce((sum, b) => sum + (b.ultrasoundFetalCount || 0), 0);

  return {
    columns: [
      { key: 'projectedDue', label: `Projected ${birthLabel}` },
      { key: 'calendarDue', label: 'Calendar Due' },
      { key: 'damName', label: 'Female' },
      { key: 'damTag', label: idShortLabel },
      { key: 'sireName', label: 'Male' },
      { key: 'scanDate', label: 'Scan Date' },
      { key: 'scanResult', label: 'Scan Result' },
      { key: 'estCount', label: `Est. ${offspringPlural}`, align: 'right' },
      { key: 'notes', label: 'Notes' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Active Pregnancies / Scans', value: String(rows.length) },
      { label: 'Ultrasound Positive', value: String(positiveCount), tone: 'positive' },
      { label: `Est. Total ${offspringPlural}`, value: String(estOffspring) },
    ],
  };
}
