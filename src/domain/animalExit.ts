/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the record changes for one calm exit: sale, death, cull or rehome.
 * It archives the animal, clears the cage if asked, and adds one timestamped note line. It never
 * deletes the record and never changes the id or the parent links, so pedigrees stay intact.
 * PART 2 — FOR AI / DEVELOPERS: Pure helper (WO-78). No DOM/React imports. Rejects a blank or
 * impossible exit date instead of guessing; the optional sale price stays in the exit note and is
 * never posted to the economics ledger.
 */
import type { Animal, AnimalStatus, CullKind } from './models';
import { isValidCalendarIsoDate } from './animalTimeline';

export type AnimalExitReason = 'Sold' | 'Deceased' | 'Culled' | 'Rehomed';

export const ANIMAL_EXIT_REASONS: ReadonlyArray<{
  value: AnimalExitReason;
  label: string;
}> = [
  { value: 'Sold', label: 'Sold' },
  { value: 'Deceased', label: 'Deceased' },
  { value: 'Culled', label: 'Culled' },
  { value: 'Rehomed', label: 'Rehomed' },
];

export interface AnimalExitInput {
  animal: Animal;
  reason: AnimalExitReason;
  exitDateIso: string;
  clearCage: boolean;
  priceText?: string;
  note?: string;
  /** Clock stamp for the exit note; defaults to the current time. */
  nowIso?: string;
}

export interface AnimalExitPatch {
  status: AnimalStatus;
  archived: true;
  notes: string;
  cageLocation?: string;
  soldDateIso?: string;
  deceasedDateIso?: string;
  deathCause?: string;
  culled?: true;
  cullKind?: CullKind;
  cullDateIso?: string;
  cullReason?: string;
}

/** True when the reason is one of the four supported exits. */
export function isAnimalExitReason(value: unknown): value is AnimalExitReason {
  return ANIMAL_EXIT_REASONS.some((option) => option.value === value);
}

/** Builds the immutable field patch for one exit; throws on an invalid reason or exit date. */
export function buildAnimalExitPatch(input: AnimalExitInput): AnimalExitPatch {
  const { animal, reason, exitDateIso, clearCage } = input;
  if (!isAnimalExitReason(reason)) {
    throw new Error('Choose a valid exit reason.');
  }
  if (!isValidCalendarIsoDate(exitDateIso)) {
    throw new Error('Exit date must be a real calendar date in YYYY-MM-DD format.');
  }
  const price = (input.priceText ?? '').trim();
  const note = (input.note ?? '').trim();
  const stamp = input.nowIso ?? new Date().toISOString();
  const line = `[Exit ${stamp}] ${reason} on ${exitDateIso}${
    price ? ` · Price: ${price}` : ''
  }${note ? ` · Note: ${note}` : ''}`;
  const existingNotes = (animal.notes ?? '').trim();
  const patch: AnimalExitPatch = {
    status: 'Archived',
    archived: true,
    notes: existingNotes ? `${existingNotes}\n${line}` : line,
  };
  if (clearCage) {
    patch.cageLocation = '';
  }
  if (reason === 'Sold') {
    patch.status = 'Sold';
    patch.soldDateIso = exitDateIso;
  } else if (reason === 'Deceased') {
    patch.status = 'Deceased';
    patch.deceasedDateIso = exitDateIso;
    if (note && !(animal.deathCause ?? '').trim()) {
      patch.deathCause = note;
    }
  } else if (reason === 'Culled') {
    patch.culled = true;
    patch.cullKind = 'Hard';
    patch.cullDateIso = exitDateIso;
    if (note && !(animal.cullReason ?? '').trim()) {
      patch.cullReason = note;
    }
  }
  return patch;
}
