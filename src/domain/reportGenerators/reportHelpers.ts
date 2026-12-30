/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The small shared formatters and filters every report body uses.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved from `reportGenerators.ts` unchanged, one function per line group. `matchesAudienceFilter`
 * and `buildMissingSpeciesReport` are also used by the generator itself.
 */

import {
  Animal,
  calendarMonthsBetweenIso,
  diffCalendarDaysIso,
  formatWeight,
  isAnimalNonAdult,
  shiftIsoDateByMonths,
  SpeciesProfile,
  WeightUnit,
} from '../models';
import type { ReportAudienceFilter, GeneratedReport } from './reportTypes';
import { ouncesFromGrams, poundsFromGrams } from '@engine/primitives/weightUnits';

export function diffDaysIso(fromIso: string | undefined, toIso: string | undefined): number | null {
  const diff = diffCalendarDaysIso(fromIso?.trim() ?? '', toIso?.trim() ?? '');
  if (diff === null || diff < 0) return null;
  return diff;
}

export function formatAgeSummary(
  birthDateIso: string | undefined,
  endDateIso: string | undefined
): string {
  const birth = birthDateIso?.trim() ?? '';
  const end = endDateIso?.trim() ?? '';
  const days = diffCalendarDaysIso(birth, end);
  if (days === null || days < 0) return 'Unknown';
  if (days < 60) return `${days} d`;
  const wholeMonths = calendarMonthsBetweenIso(birth, end) ?? 0;
  const anchor = shiftIsoDateByMonths(birth, wholeMonths);
  const next = shiftIsoDateByMonths(birth, wholeMonths + 1);
  const span = diffCalendarDaysIso(anchor, next);
  const into = diffCalendarDaysIso(anchor, end);
  const fraction = span !== null && span > 0 && into !== null ? into / span : 0;
  const months = wholeMonths + fraction;
  if (days < 730) return `${months.toFixed(1)} mo (${days} d)`;
  return `${(months / 12).toFixed(1)} yr (${days} d)`;
}

export function isIsoWithinRange(
  dateIso: string | undefined,
  fromIso?: string,
  toIso?: string
): boolean {
  const f = (fromIso || '').trim();
  const t = (toIso || '').trim();
  if (!f && !t) return true;
  const target = (dateIso || '').trim();
  if (!target) return false;
  if (f && target < f) return false;
  if (t && target > t) return false;
  return true;
}

export function matchesAudienceFilter(
  animal: Animal | undefined,
  filter: ReportAudienceFilter,
  speciesProfile: SpeciesProfile,
  referenceDateIso: string
): boolean {
  if (filter === 'All') return true;
  if (!animal) return false;
  if (filter === 'Male') return animal.sex === 'Male';
  if (filter === 'Female') return animal.sex === 'Female';
  if (filter === 'Non-Adult Male') {
    return animal.sex === 'Male' && isAnimalNonAdult(animal, speciesProfile, referenceDateIso);
  }
  if (filter === 'Non-Adult Female') {
    return animal.sex === 'Female' && isAnimalNonAdult(animal, speciesProfile, referenceDateIso);
  }
  return true;
}

export function formatAnimalRef(animal: Animal | undefined, fallbackName = ''): string {
  if (!animal) return fallbackName || '—';
  const name = (animal.name || '').trim();
  const tattoo = (animal.tattoo || '').trim();
  if (name && tattoo) return `${name} (${tattoo})`;
  return name || tattoo || 'Unnamed';
}

export function formatStageLabel(
  animal: Animal,
  speciesProfile: SpeciesProfile,
  referenceDateIso: string
): 'Adult' | 'Non-Adult' {
  return isAnimalNonAdult(animal, speciesProfile, referenceDateIso) ? 'Non-Adult' : 'Adult';
}

export function formatWeightRatePerDay(gramsPerDay: number, unit: WeightUnit): string {
  if (!Number.isFinite(gramsPerDay)) return '—';
  const sign = gramsPerDay < 0 ? '-' : '';
  const abs = Math.abs(gramsPerDay);
  if (unit === 'grams') return `${sign}${abs.toFixed(1)} g/day`;
  if (unit === 'kg') return `${sign}${(abs / 1000).toFixed(3)} kg/day`;
  if (unit === 'lbs_oz' || unit === 'lbs_oz_hash') {
    return `${sign}${ouncesFromGrams(abs).toFixed(2)} oz/day (${sign}${abs.toFixed(1)} g/day)`;
  }
  return `${sign}${(poundsFromGrams(abs)).toFixed(3)} lb/day (${sign}${abs.toFixed(1)} g/day)`;
}

export function formatSignedWeightDelta(deltaGrams: number, unit: WeightUnit): string {
  if (!Number.isFinite(deltaGrams) || deltaGrams === 0) return '0';
  const prefix = deltaGrams > 0 ? '+' : '-';
  return `${prefix}${formatWeight(Math.abs(deltaGrams), unit)}`;
}

export function buildMissingSpeciesReport(
  speciesName: string,
  reportId: string,
  filter: ReportAudienceFilter,
  referenceDateIso: string,
  currencyCode: string,
  preferredUnit: WeightUnit
): GeneratedReport {
  return {
    reportId,
    title: 'Species Not Added',
    category: 'Unavailable',
    description: `${speciesName || 'Requested species'} has not been added to this workspace.`,
    speciesName,
    speciesAdded: false,
    audienceFilter: filter,
    generatedAtDateIso: referenceDateIso,
    weightUnit: preferredUnit,
    currencyCode,
    columns: [{ key: 'notice', label: 'Notice' }],
    rows: [],
    summaryMetrics: [
      { label: 'Species Status', value: 'Not in This Workspace', tone: 'warning' },
    ],
    emptyMessage: `${speciesName || 'This species'} has not been added to your workspace. Only configured species reports can be generated.`,
  };
}

