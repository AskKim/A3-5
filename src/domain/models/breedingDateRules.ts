/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Dates that cannot be true on a breeding, and the one sentence a breeder needs
 * to fix each. A litter cannot arrive before the pairing that made it, a due date cannot land before
 * the day of breeding, and a due date cannot land before the litter it predicts. All are refused, not
 * warned, because none can happen at all. One check answers for every one of them, so the typed field,
 * the ultrasound estimate and the computed estimate can never disagree.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure, DOM-free, and shared by the litter outcome dialog (which shows the words next to the field),
 * the submit guard in `useBreedingBindings` (which refuses the save), and the breeding store (which
 * refuses to write a computed due date that the check rejects). Messages live here so the screen and
 * every guard can never drift apart.
 */

/** Shown under the actual birth date when it falls before the pairing's bred date. */
export const KINDLING_BEFORE_BREEDING_MESSAGE = 'Kindling cannot come before the breeding date.';

/** Shown under a due date that falls before its bred date. */
export const DUE_BEFORE_BRED_MESSAGE = 'Due date cannot come before the bred date.';

/** Shown under a due date that falls before a kindling already recorded on the same pairing. */
export const DUE_BEFORE_KINDLING_MESSAGE = 'Due date cannot come before the kindling.';

/** Shown when a due date exists but the pairing has no breeding date to measure it against. */
export const BREEDING_DATE_MISSING_MESSAGE = 'Add the breeding date before a due date can be shown.';

/** The three dates one pairing can disagree about. An empty string means "not known yet". */
export interface BreedingDateFacts {
  /** The due date under question: typed, projected, or computed. Empty means there is none. */
  dueIso?: string;
  /** The day the pairing was bred. */
  bredIso?: string;
  /** A kindling already recorded on the pairing, when there is one. */
  kindlingIso?: string;
}

/** True when both are `YYYY-MM-DD` and `earlier` falls on a calendar day before `later`. */
export function isIsoDateBefore(earlier: string, later: string): boolean {
  if (!earlier || !later) return false;
  const a = earlier.slice(0, 10);
  const b = later.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || !/^\d{4}-\d{2}-\d{2}$/.test(b)) return false;
  return a < b;
}

/**
 * The one shared check. Returns the reason the dates are impossible, or `null` when they are fine.
 * Order matters: the breeding date is the foundation, so a kindling before it is named first, then a
 * due date before it, then a due date before a kindling already on the record.
 */
export function breedingDateImpossibility({
  dueIso = '',
  bredIso = '',
  kindlingIso = '',
}: BreedingDateFacts): string | null {
  if (isIsoDateBefore(kindlingIso, bredIso)) return KINDLING_BEFORE_BREEDING_MESSAGE;
  if (!dueIso) return null;
  if (!bredIso) return BREEDING_DATE_MISSING_MESSAGE;
  if (isIsoDateBefore(dueIso, bredIso)) return DUE_BEFORE_BRED_MESSAGE;
  if (isIsoDateBefore(dueIso, kindlingIso)) return DUE_BEFORE_KINDLING_MESSAGE;
  return null;
}

/**
 * True when this due date may be shown and saved. Every writer asks this instead of comparing dates
 * itself, so a computed estimate that the check rejects is never displayed or stored.
 */
export function isDueDatePossible(facts: BreedingDateFacts): boolean {
  return breedingDateImpossibility(facts) === null;
}

/** The reason a due date is impossible, judged on the due-date rules alone (no kindling argument). */
export function dueDateImpossibility({
  dueIso = '',
  bredIso = '',
  kindlingIso = '',
}: BreedingDateFacts): string | null {
  if (!dueIso) return null;
  if (!bredIso) return BREEDING_DATE_MISSING_MESSAGE;
  const reason = breedingDateImpossibility({ dueIso, bredIso, kindlingIso });
  if (reason === DUE_BEFORE_BRED_MESSAGE || reason === DUE_BEFORE_KINDLING_MESSAGE) return reason;
  return reason === BREEDING_DATE_MISSING_MESSAGE ? reason : null;
}

/** The refusal sentence for a kindling, or `null` when the date is possible. */
export function kindlingBeforeBreedingError(bredIso: string, birthIso: string): string | null {
  const reason = breedingDateImpossibility({ bredIso, kindlingIso: birthIso });
  return reason === KINDLING_BEFORE_BREEDING_MESSAGE ? reason : null;
}

/** The refusal sentence for a due date measured against its breeding day, or `null` when possible. */
export function dueBeforeBredError(bredIso: string, dueIso: string): string | null {
  return dueDateImpossibility({ bredIso, dueIso });
}
