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

/** Shown under the actual birth date when it falls before the pairing's bred date. */
export const KINDLING_BEFORE_BREEDING_MESSAGE = 'Kindling cannot come before the breeding date.';

/** Shown under a due date that falls before its bred date. */
export const DUE_BEFORE_BRED_MESSAGE = 'Due date cannot come before the bred date.';

/** Shown under a kindling date that falls after today. */
export const KINDLING_FUTURE_MESSAGE = 'Kindling cannot come after today.';

/** Shown under a weaning date that falls before the litter's kindling date. */
export const WEANING_BEFORE_KINDLING_MESSAGE = 'Weaning cannot come before the kindling date.';

/** True when both are `YYYY-MM-DD` and `earlier` falls on a calendar day before `later`. */
export function isIsoDateBefore(earlier: string, later: string): boolean {
  if (!earlier || !later) return false;
  const a = earlier.slice(0, 10);
  const b = later.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || !/^\d{4}-\d{2}-\d{2}$/.test(b)) return false;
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

/** One parent whose birth date the kindling date must not come before. */
export interface KindlingParentBirth {
  role: 'Dam' | 'Sire';
  name?: string;
  birthDateIso?: string;
}

/** The refusal sentence for a kindling dated before its dam or sire was born, or `null` when possible. */
export function kindlingBeforeParentBirthMessage(
  kindlingDateIso: string,
  parents: readonly KindlingParentBirth[]
): string | null {
  const late = parents.flatMap((parent) => {
    if (!isIsoDateBefore(kindlingDateIso, parent.birthDateIso || '')) return [];
    const name = parent.name?.trim() ? ` ${parent.name.trim()}` : '';
    return [`${parent.role}${name} (born ${parent.birthDateIso})`];
  });
  if (late.length === 0) return null;
  return `Kindling date ${kindlingDateIso} is before its ${late.join(' and ')}. Pick a later kindling date.`;
}
