/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Date difference and season helpers for growth charts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Signed and non-negative day diffs and meteorological season resolution.
 */

import {
  diffCalendarDaysIso,
  SeasonBucket,
  YMD_DATE,
} from './shared';

/**
 * Computes exact signed UTC calendar day difference (`toIso - fromIso`), or `null` if invalid.
 */
export function diffCalendarDaysSigned(
  fromIso: string | undefined,
  toIso: string | undefined
): number | null {
  return diffCalendarDaysIso(fromIso?.trim() ?? '', toIso?.trim() ?? '');
}

/**
 * Computes non-negative calendar day difference (`toIso - fromIso`), returning `null` if `toIso < fromIso`.
 */
export function diffCalendarDaysNonNeg(
  fromIso: string | undefined,
  toIso: string | undefined
): number | null {
  const diff = diffCalendarDaysSigned(fromIso, toIso);
  if (diff === null || diff < 0) return null;
  return diff;
}

/**
 * Classifies a `YYYY-MM-DD` date into a chronological meteorological season bucket.
 */
export function resolveMeteorologicalSeason(dateIso: string | undefined): SeasonBucket | null {
  if (!dateIso || !YMD_DATE.test(dateIso.trim())) return null;
  const parts = dateIso.trim().split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return null;
  }

  let seasonName: SeasonBucket['seasonName'];
  let intraYearRank: number;
  if (month >= 3 && month <= 5) {
    seasonName = 'Spring';
    intraYearRank = 1;
  } else if (month >= 6 && month <= 8) {
    seasonName = 'Summer';
    intraYearRank = 2;
  } else if (month >= 9 && month <= 11) {
    seasonName = 'Fall';
    intraYearRank = 3;
  } else {
    seasonName = 'Winter';
    intraYearRank = month === 12 ? 4 : 0;
  }

  return {
    seasonKey: `${seasonName} ${year}`,
    seasonName,
    year,
    sortOrder: year * 10 + intraYearRank,
  };
}