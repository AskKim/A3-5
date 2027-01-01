/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Display and label helpers: sex and breeding labels, breed/variety text, species names, name prefixes, identifier labels and date display.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/models/helpers.ts` (R10(a)); the barrel re-exports them.
 */

import { YMD_DATE, type BiologicalSex, type BreedingStatus } from '../primitives';
import type { Animal } from '../herdRecords';
import type { SpeciesProfile } from '../settingsAndSpecies';
import { parseIsoUtcMs } from './dates';
import { formatLocalDate, formatReadableDateUtc } from '../../localeFormatter';

/** Formats an ancestor for a printed pedigree sheet label. */
export function formatAncestorLabel(animal: Animal | null | undefined, roleFallback: string): string {
  if (!animal) return `${roleFallback} (Unknown)`;
  return animal.tattoo ? `${animal.name} (${animal.tattoo})` : animal.name;
}

/**
 * Normalizes species-specific sex strings (`Buck`, `Doe`, `Ram`, `Ewe`, `Boar`, `Sow`,
 * `Bull`, `Cow`, `Hob`, `Jill`, `Macho`, `Hembra`) into canonical `BiologicalSex`.
 */
export function normalizeBiologicalSex(rawSex: string): BiologicalSex {
  const s = (rawSex || '').trim().toLowerCase();
  if (
    [
      'male',
      'm',
      'buck',
      'ram',
      'boar',
      'bull',
      'hob',
      'macho',
      'sire',
      'stallion',
      'tom',
      'stud',
    ].includes(s)
  ) {
    return 'Male';
  }
  if (
    [
      'female',
      'f',
      'doe',
      'ewe',
      'sow',
      'cow',
      'jill',
      'hembra',
      'dam',
      'mare',
      'queen',
      'bitch',
    ].includes(s)
  ) {
    return 'Female';
  }
  return 'Unknown';
}

/**
 * Joins a breed and variety with one dash so they never read as a single breed (for example
 * `Californian — Red`). When either side is empty the separator is dropped, so a blank breed and
 * variety print nothing and a blank breed never leaves a stray dot in a Herd row.
 */
export function formatBreedVariety(
  breed?: string | null,
  variety?: string | null
): string {
  const cleanBreed = (breed ?? '').trim();
  const cleanVariety = (variety ?? '').trim();
  if (cleanBreed && cleanVariety) return `${cleanBreed} — ${cleanVariety}`;
  return cleanBreed || cleanVariety;
}

/**
 * Returns the species-appropriate sex label (`Buck` / `Doe`, `Ram` / `Ewe`, etc.).
 */
export function formatSexForSpecies(sex: BiologicalSex, speciesProfile?: SpeciesProfile): string {
  if (sex === 'Male') return speciesProfile?.maleLabel || 'Male';
  if (sex === 'Female') return speciesProfile?.femaleLabel || 'Female';
  return 'Unknown';
}

/**
 * Returns a species-appropriate breeding status label (e.g., `"Kindled"` for Rabbit, `"Kidded"` for Goat).
 */
export function formatBreedingStatusForSpecies(
  status: BreedingStatus,
  speciesProfile?: SpeciesProfile
): string {
  if (status !== 'Born') return status;
  const event = (speciesProfile?.birthEventLabel || 'Birth').toLowerCase();
  if (event === 'kindling') return 'Kindled';
  if (event === 'kidding') return 'Kidded';
  if (event === 'lambing') return 'Lambed';
  if (event === 'farrowing') return 'Farrowed';
  if (event === 'calving') return 'Calved';
  if (event === 'unpacking') return 'Unpacked';
  if (event === 'whelping') return 'Whelped';
  if (event === 'queening') return 'Queened';
  return 'Born';
}

/**
 * Case-insensitive species equality check used across all screens to guarantee strict species isolation.
 */
export function isSameSpecies(a: string | undefined, b: string | undefined): boolean {
  return (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
}

/**
 * Pluralizes singular offspring/species labels cleanly (e.g., Puppy -> Puppies, Kit -> Kits, Calf -> Calves).
 */
export function pluralizeSpeciesLabel(label: string): string {
  const clean = (label || 'Baby').trim();
  if (!clean) return 'Babies';
  const lower = clean.toLowerCase();
  if (lower.endsWith('s') || lower.endsWith('x') || lower.endsWith('ch') || lower.endsWith('sh')) {
    return `${clean}es`;
  }
  if (lower.endsWith('calf')) {
    return `${clean.slice(0, -1)}ves`;
  }
  if (lower.endsWith('y') && !/[aeiou]y$/i.test(clean)) {
    return `${clean.slice(0, -1)}ies`;
  }
  return `${clean}s`;
}

/**
 * Prepends an optional species default prefix to a new animal name unless it already starts with it.
 * Honors delimiter-terminated prefixes such as `OR-` or `CC:` without inserting an unwanted space.
 */
export function applyAnimalNamePrefix(name: string, prefix?: string): string {
  const cleanName = (name || '').trim();
  const cleanPrefix = (prefix || '').trim();
  if (!cleanPrefix || !cleanName) return cleanName;
  if (cleanName.toLowerCase().startsWith(cleanPrefix.toLowerCase())) {
    return cleanName;
  }
  const endsWithPunct = /[-_:/#']$/.test(cleanPrefix);
  return endsWithPunct ? `${cleanPrefix}${cleanName}` : `${cleanPrefix} ${cleanName}`;
}

/**
 * Strips an optional species default prefix from an animal name for external calendar display.
 * Falls back to the original trimmed name if stripping would leave an empty string.
 */
export function stripAnimalNamePrefix(name: string, prefix?: string): string {
  const cleanName = (name || '').trim();
  const cleanPrefix = (prefix || '').trim();
  if (!cleanPrefix || !cleanName) return cleanName;
  if (!cleanName.toLowerCase().startsWith(cleanPrefix.toLowerCase())) {
    return cleanName;
  }
  const stripped = cleanName
    .slice(cleanPrefix.length)
    .replace(/^[\s\-_:/#']+/, '')
    .trim();
  return stripped || cleanName;
}

/**
 * Returns species-appropriate UI labels and placeholders for the `tattoo` identifier field
 * without altering the underlying `animal.tattoo` schema key.
 */
export function getSpeciesIdentifierLabels(speciesName?: string): {
  fieldLabel: string;
  shortLabel: string;
  placeholder: string;
} {
  const key = (speciesName || '').trim().toLowerCase();
  if (key === 'dog' || key === 'cat') {
    return {
      fieldLabel: 'ID',
      shortLabel: 'ID',
      placeholder: 'Microchip, tattoo, or collar tag',
    };
  }
  if (
    key === 'cattle' ||
    key === 'goat' ||
    key === 'sheep' ||
    key === 'swine / pig' ||
    key === 'alpaca'
  ) {
    return {
      fieldLabel: 'ID',
      shortLabel: 'ID',
      placeholder: 'Ear tag, tattoo, or notch',
    };
  }
  if (key === 'rabbit') {
    return {
      fieldLabel: 'Ear Number',
      shortLabel: 'Ear Number',
      placeholder: 'Ear Number, e.g. NZR-301',
    };
  }
  return {
    fieldLabel: 'ID',
    shortLabel: 'ID',
    placeholder: 'Tag, tattoo, microchip, or other ID',
  };
}

/**
 * Formats an ISO `YYYY-MM-DD` date into a readable label (`Nov 14, 2026`).
 */
export function formatReadableDate(dateIso: string): string {
  if (!dateIso) return 'Unset';
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateIso;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  if (
    dt.getUTCFullYear() !== parts[0] ||
    dt.getUTCMonth() !== parts[1] - 1 ||
    dt.getUTCDate() !== parts[2]
  ) {
    return dateIso;
  }
  return formatReadableDateUtc(dt);
}

/**
 * Formats a stored ISO value for display without moving a calendar date across midnight.
 *
 * A strict `YYYY-MM-DD` is a calendar date, not an instant: it is rendered with `timeZone: 'UTC'`,
 * so `2026-02-03` reads as Feb 3 in every timezone instead of sliding to Feb 2 west of UTC. A
 * fuller ISO timestamp is a real instant and still renders in the device's zone. Empty or
 * unparseable values render as `''`.
 */
export function formatIsoDateForDisplay(
  value: string | null | undefined,
  timeZone?: string
): string {
  const calendarMs = parseIsoUtcMs(value ?? undefined);
  if (calendarMs !== null) {
    return formatLocalDate(new Date(calendarMs), undefined, 'UTC');
  }
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return '';
  // A date-shaped value that failed the calendar check (e.g. `2026-02-30`) must not fall through
  // to `Date.parse`, which would roll it forward into March.
  if (YMD_DATE.test(trimmed)) return '';
  const instantMs = Date.parse(trimmed);
  return Number.isFinite(instantMs) ? formatLocalDate(new Date(instantMs), undefined, timeZone) : '';
}

/** Wording shown when a withdrawal has no clear date, so a hold never reads as blank or cleared. */
export const MISSING_CLEAR_DATE_HOLD = 'Missing clear date — HOLD';

/**
 * Formats a withdrawal hold label from the medication clear date.
 * A blank or missing clear date returns "Missing clear date — HOLD".
 */
export function formatWithdrawalHoldLabel(clearDateIso?: string | null): string {
  const trimmed = clearDateIso?.trim();
  if (!trimmed) return MISSING_CLEAR_DATE_HOLD;
  return `Hold until ${formatReadableDate(trimmed)}`;
}
