/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Refusals and one warning for the add/edit rabbit form: a future birth date, a blank identity, and a duplicate tattoo that must be asked about, not blocked.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript guards for the animal editor. Each returns the one sentence the screen shows next to the field that is wrong, or null when the value is fine. Zero DOM dependencies, so the screen and its tests read the same strings.
 */

/**
 * Plain-words guards for the Add/Edit animal form.
 *
 * The form used to accept a birth date in the future without a word, and to refuse an empty save
 * with silence. These are pure so the words are testable without a browser: each one returns the
 * sentence to show next to the field, or `null` when the field is fine.
 */

import { YMD_DATE } from './primitives';

/** A rabbit cannot be born after today. Returns the sentence for the birth-date field. */
export function futureBirthDateMessage(birthDateIso: string, todayIso: string): string | null {
  if (!YMD_DATE.test(birthDateIso) || !YMD_DATE.test(todayIso)) return null;
  return birthDateIso > todayIso
    ? 'Birth date cannot be in the future. Pick today or an earlier date.'
    : null;
}

/** Refuses a death date before the animal's own birth date. */
export function deceasedBeforeBirthDateMessage(
  birthDateIso: string,
  deceasedDateIso: string
): string | null {
  if (!YMD_DATE.test(birthDateIso) || !YMD_DATE.test(deceasedDateIso)) return null;
  return deceasedDateIso < birthDateIso ? 'Death date is before birth.' : null;
}

/** Refuses an animal born before its chosen sire or dam. */
export function parentBirthOrderMessage(
  birthDateIso: string | undefined,
  animals: readonly { id: string; name: string; birthDateIso?: string }[],
  sireId: string | undefined,
  damId: string | undefined
): string | null {
  if (!birthDateIso || !YMD_DATE.test(birthDateIso)) return null;
  const roles: Array<['Sire' | 'Dam', string | undefined]> = [
    ['Sire', sireId],
    ['Dam', damId],
  ];
  const late = roles.flatMap(([role, id]) => {
    const parent = id ? animals.find((animal) => animal.id === id) : undefined;
    return parent?.birthDateIso && YMD_DATE.test(parent.birthDateIso) && parent.birthDateIso > birthDateIso
      ? [`${role}${parent.name.trim() ? ` ${parent.name.trim()}` : ''} (born ${parent.birthDateIso})`]
      : [];
  });
  if (late.length === 0) return null;
  return `Birth date ${birthDateIso} is before its ${late.join(' and ')}. Fix the birth date or choose another parent.`;
}

/**
 * Why an empty name cannot save. Only the name is a wall; when both identity fields are blank,
 * the sentence names the tattoo too and says plainly that it is optional, so a breeder sees both
 * fields at once without being told the tattoo is required.
 */
export function missingIdentityMessage(name: string, tattoo: string): string | null {
  const hasName = name.trim().length > 0;
  if (hasName) return null;
  return tattoo.trim().length > 0
    ? 'Enter a name for this animal before saving.'
    : 'Enter a name for this animal before saving. An ear tattoo is optional and can be added later.';
}

/** Plain-words refusal for a Grand Champion number when no show with a judge is recorded. */
export const GRAND_CHAMPION_NEEDS_SHOW_MESSAGE =
  'Record a show with a judge before adding a Grand Champion number.';

/** Plain-words refusal for GC Eligible legs when no show with a judge is recorded. */
export const GC_ELIGIBLE_NEEDS_SHOW_MESSAGE =
  'Record a show with a judge before claiming GC Eligible.';

/** Refuses a newly entered Grand Champion number without a recorded show that has a judge. */
export function grandChampionEntryMessage(
  grandChampionNumber: string,
  hasShowWithJudge: boolean
): string | null {
  if (grandChampionNumber.trim().length === 0 || hasShowWithJudge) return null;
  return GRAND_CHAMPION_NEEDS_SHOW_MESSAGE;
}

/** Refuses a newly claimed three-leg GC Eligible count without a recorded show that has a judge. */
export function showLegsEntryMessage(
  legsInput: string,
  hasShowWithJudge: boolean
): string | null {
  const legs = Number(legsInput);
  if (!Number.isFinite(legs) || legs < 3) return null;
  return hasShowWithJudge ? null : GC_ELIGIBLE_NEEDS_SHOW_MESSAGE;
}

/** The duplicate-tattoo warning: allowed, but the breeder confirms and sees whose number it is. */
export function duplicateTattooMessage(tattoo: string, peerName: string): string {
  const id = tattoo.trim();
  const peer = peerName.trim() || 'another animal';
  return `Tattoo ${id} is already used by ${peer}. Save anyway?`.replace(/\s+/g, ' ');
}
