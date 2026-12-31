/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns one entered show animal into the big-text card used by Show-Table
 * Mode: ear number, class, variety, sex, weight, and the placement state (none, 1st, 2nd, BOB,
 * leg) with a word and a symbol so it reads without colour.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure domain helper (WO-106). No DOM and no React imports. Dates are plain `YYYY-MM-DD` strings
 * read as UTC calendar days. A missing or bad field stays blank; an ear number, weight or class is
 * never invented.
 */
import { formatWeight } from './models/helpers';
import type { WeightUnit } from './models/primitives';

export type ShowTablePlacementState = 'none' | '1st' | '2nd' | 'bob' | 'leg';

export interface ShowTableAnimalInput {
  /** Ear number (the animal record's tattoo). */
  earNumber?: string | null;
  variety?: string | null;
  sex?: string | null;
  weightGrams?: number | null;
  /** Plain YYYY-MM-DD birth date, used for the age at the show. */
  birthDateIso?: string | null;
}

export interface ShowTableResultInput {
  /** Free-text class placement, e.g. "1st Sr. Doe". */
  classPlacement?: string | null;
  awards?: readonly string[] | null;
  legsEarned?: number | null;
}

export interface ShowTableEntryInput {
  animal?: ShowTableAnimalInput | null;
  result?: ShowTableResultInput | null;
  /** Plain YYYY-MM-DD show date. */
  showDateIso?: string | null;
  /** Explicit show class, when it is stored apart from the placement text. */
  className?: string | null;
  /** Weight display unit. Defaults to pounds and ounces. */
  weightUnit?: WeightUnit;
}

export interface ShowTableCard {
  earNumber: string;
  className: string;
  variety: string;
  sex: string;
  weightText: string;
  placementState: ShowTablePlacementState;
  /** Plain word for the state, e.g. "1st place" or "No placement". */
  placementLabel: string;
  /** Symbol for the state, so it reads without colour. */
  placementSymbol: string;
  /** Whole days from birth to show date in UTC, or null when a date is missing or bad. */
  ageDays: number | null;
  /** True when the entry holds at least one animal field. */
  hasAnimal: boolean;
}

const DAY_MS = 86_400_000;

const PLACEMENT_TEXT: Record<ShowTablePlacementState, { label: string; symbol: string }> = {
  none: { label: 'No placement', symbol: '–' },
  '1st': { label: '1st place', symbol: '★1' },
  '2nd': { label: '2nd place', symbol: '★2' },
  bob: { label: 'Best of Breed (BOB)', symbol: '★BOB' },
  leg: { label: 'Leg earned', symbol: '✔ Leg' },
};

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Reads a plain YYYY-MM-DD date as UTC midnight milliseconds, or null when it is not a real day. */
export function parseShowTableUtcDay(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1000) return null;
  const ms = Date.UTC(year, month - 1, day);
  const date = new Date(ms);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

function emptyCard(): ShowTableCard {
  return {
    earNumber: '',
    className: '',
    variety: '',
    sex: '',
    weightText: '',
    placementState: 'none',
    placementLabel: PLACEMENT_TEXT.none.label,
    placementSymbol: PLACEMENT_TEXT.none.symbol,
    ageDays: null,
    hasAnimal: false,
  };
}

/**
 * Builds the big-text Show-Table card for one show entry.
 *
 * Placement precedence: BOB award, then 1st, then 2nd, then a leg, then none. An unrecognised
 * placement text never becomes a 1st or 2nd; it maps to `none`.
 */
export function buildShowTableCard(input?: ShowTableEntryInput | null): ShowTableCard {
  if (!input || typeof input !== 'object') return emptyCard();

  const animal = input.animal && typeof input.animal === 'object' ? input.animal : null;
  const result = input.result && typeof input.result === 'object' ? input.result : null;

  const earNumber = cleanText(animal?.earNumber);
  const variety = cleanText(animal?.variety);
  const sex = cleanText(animal?.sex);

  const rawWeight = animal?.weightGrams;
  const weightGrams = typeof rawWeight === 'number' && Number.isFinite(rawWeight) ? rawWeight : 0;
  const weightText = weightGrams > 0 ? formatWeight(weightGrams, input.weightUnit ?? 'lbs_oz') : '';

  const classPlacement = cleanText(result?.classPlacement);
  let placementState: ShowTablePlacementState = 'none';
  let parsedClass = '';
  const placementMatch = /^(1st|2nd)\b\.?\s*(.*)$/i.exec(classPlacement);
  if (placementMatch) {
    placementState = placementMatch[1].toLowerCase() === '1st' ? '1st' : '2nd';
    parsedClass = placementMatch[2].trim();
  }

  const awards = Array.isArray(result?.awards) ? result.awards : [];
  const hasBob = awards.some((code) => typeof code === 'string' && code.trim().toUpperCase() === 'BOB');
  const legsEarned =
    typeof result?.legsEarned === 'number' && Number.isFinite(result.legsEarned)
      ? result.legsEarned
      : 0;

  if (hasBob) {
    placementState = 'bob';
  } else if (placementState === 'none' && legsEarned > 0) {
    placementState = 'leg';
  }

  const explicitClass = cleanText(input.className);
  const className = explicitClass || parsedClass;

  let ageDays: number | null = null;
  const showMs = parseShowTableUtcDay(input.showDateIso);
  const birthMs = parseShowTableUtcDay(animal?.birthDateIso);
  if (showMs !== null && birthMs !== null && showMs >= birthMs) {
    ageDays = Math.round((showMs - birthMs) / DAY_MS);
  }

  const placementText = PLACEMENT_TEXT[placementState];
  return {
    earNumber,
    className,
    variety,
    sex,
    weightText,
    placementState,
    placementLabel: placementText.label,
    placementSymbol: placementText.symbol,
    ageDays,
    hasAnimal: Boolean(animal && (earNumber || variety || sex || weightText || cleanText(animal.birthDateIso))),
  };
}
