/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two dates that cannot be true, and the one sentence a breeder needs to fix each.
 * A litter cannot arrive before the pairing that made it, and a due date cannot land before the day of
 * breeding. Both are refused, not warned, because neither can happen at all.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure, DOM-free, and shared by the litter outcome dialog (which shows the words next to the field) and
 * the submit guard in `useBreedingBindings` (which refuses the save). Messages live here so the screen
 * and the guard can never drift apart.
 */

import { YMD_DATE } from './primitives';

/** Shown under the actual birth date when it falls before the pairing's bred date. */
export const KINDLING_BEFORE_BREEDING_MESSAGE = 'Kindling cannot come before the breeding date. Pick a later date.';

/** Shown under a due date that falls before its bred date. */
export const DUE_BEFORE_BRED_MESSAGE = 'Due date cannot come before the bred date. Pick a later date.';

/** Shown under a kindling date that falls after today. */
export const KINDLING_FUTURE_MESSAGE = 'Kindling cannot come after today. Pick today or earlier.';

/** Shown under a weaning date that falls before the litter's kindling date. */
const WEANING_BEFORE_KINDLING_MESSAGE = 'Weaning cannot come before the kindling date. Pick a later date.';

/** True when both are `YYYY-MM-DD` and `earlier` falls on a calendar day before `later`. */
function isRealYmd(iso: string): boolean {
  if (!YMD_DATE.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function isIsoDateBefore(earlier: string, later: string): boolean {
  if (!earlier || !later) return false;
  const a = earlier.slice(0, 10);
  const b = later.slice(0, 10);
  // Impossible dates (2026-02-31) are not comparable dates.
  if (!isRealYmd(a) || !isRealYmd(b)) return false;
  return a < b;
}

/** The refusal sentence for a kindling, or `null` when the date is possible. */
export function kindlingBeforeBreedingError(bredIso: string, birthIso: string): string | null {
  return isIsoDateBefore(birthIso, bredIso) ? KINDLING_BEFORE_BREEDING_MESSAGE : null;
}

/** The refusal sentence for a due date, or `null` when the date is possible. */
export function dueBeforeBredError(bredIso: string, dueIso: string): string | null {
  return isIsoDateBefore(dueIso, bredIso) ? DUE_BEFORE_BRED_MESSAGE : null;
}

/** The refusal sentence for a kindling dated after today, or `null` when it is possible. */
export function kindlingAfterTodayError(birthIso: string, todayIso: string): string | null {
  return isIsoDateBefore(todayIso, birthIso) ? KINDLING_FUTURE_MESSAGE : null;
}

/** The refusal sentence for a weaning dated before the kindling, or `null` when it is possible. */
export function weaningBeforeKindlingError(birthIso: string, weanedIso: string): string | null {
  return isIsoDateBefore(weanedIso, birthIso) ? WEANING_BEFORE_KINDLING_MESSAGE : null;
}
