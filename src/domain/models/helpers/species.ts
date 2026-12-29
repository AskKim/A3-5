/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Species profile resolution and age-based status helpers (Kit/Junior and non-adult checks).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/models/helpers.ts` (R10(a)); the barrel re-exports them.
 */

import { SLUG_NON_ALNUM_PATTERN } from '../../inputSanitization';
import type { SpeciesProfile } from '../settingsAndSpecies';
import type { Animal } from '../herdRecords';
import { PREDEFINED_SPECIES_PRESETS } from '../speciesPresets';
import { nowIsoUtc } from './clockAndIds';
import { calendarMonthsBetweenIso, todayDateIso } from './dates';
import { isSameSpecies } from './displayText';

export function resolveSpeciesProfile(
  speciesName: string,
  configured: SpeciesProfile[]
): SpeciesProfile {
  const clean = (speciesName || 'Rabbit').trim() || 'Rabbit';
  const found = configured.find((sp) => isSameSpecies(sp.name, clean));
  if (found) return found;

  const preset = PREDEFINED_SPECIES_PRESETS.find((p) => isSameSpecies(p.name, clean));
  const ts = nowIsoUtc();
  if (preset) {
    return { ...preset, createdAt: ts, updatedAt: ts };
  }

  return {
    id: `species-${clean.toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-')}`,
    name: clean,
    gestationDays: 30,
    rebreedDaysAfterBirth: 30,
    weanDaysAfterBirth: 42,
    birthEventLabel: 'Birth',
    maleLabel: 'Male',
    femaleLabel: 'Female',
    offspringLabel: 'Offspring',
    recordStillbornOffspring: false,
    exampleBreeds: [],
    milestones: [
      {
        label: 'Prepare Birthing Area',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 3,
        category: 'Nestbox',
        priority: 'High',
      },
    ],
    createdAt: ts,
    updatedAt: ts,
  };
}

/**
 * Returns `true` when an animal record is flagged as needing follow-up attention
 * (for example, quick-added as an outside or unlisted parent during breeding).
 */
export function doesAnimalNeedAttention(animal: Animal | null | undefined): boolean {
  return Boolean(animal?.needsAttention);
}

/**
 * The age at which a newborn stops being a Kit and becomes a Junior, in months.
 *
 * ARBA show classes set the line by age: a rabbit is a Junior under 6 months (6–8 months is
 * Intermediate, 8 months and over is Senior), and a cavy is a Junior from birth to 4 months.
 * Source: ARBA show rules and the ARBA glossary of rabbit and cavy terms (arba.net), read
 * 2026-12-12. A breed or variety can move an animal up on weight, so a profile may set its own
 * figure; the default is 6 months for a rabbit and 4 for a cavy.
 */
export function juniorAgeMonthsForSpecies(
  profile?: Pick<SpeciesProfile, 'name' | 'juniorAgeMonths'> | null
): number {
  if (profile?.juniorAgeMonths && profile.juniorAgeMonths > 0) return profile.juniorAgeMonths;
  return /cavy|guinea/i.test(profile?.name ?? '') ? 4 : 6;
}

/** Promotes every `Kit` past its species' junior age to `Junior`, and writes why on the record. */
export function promoteAgedKits(
  animals: Animal[],
  profiles: SpeciesProfile[],
  referenceDateIso: string = todayDateIso()
): { animals: Animal[]; promoted: string[] } {
  const byName = new Map(profiles.map((p) => [p.name.trim().toLowerCase(), p]));
  const promoted: string[] = [];
  const next = animals.map((animal) => {
    if (animal.status !== 'Kit') return animal;
    const profile = byName.get((animal.species || '').trim().toLowerCase());
    if (!profile || resolveAgeStatus(animal.birthDateIso, profile, referenceDateIso) !== 'Junior') {
      return animal;
    }
    promoted.push(animal.name);
    const line = `[${referenceDateIso}] Became Junior automatically (past the ${juniorAgeMonthsForSpecies(profile)}-month junior age).`;
    const notes = (animal.notes || '').trim();
    return { ...animal, status: 'Junior' as const, notes: notes ? `${notes}\n${line}` : line };
  });
  return { animals: promoted.length > 0 ? next : animals, promoted };
}

/**
 * The status a newborn carries today: `Kit` until it reaches the species' junior age, then
 * `Junior`. Returns null when the birth date is missing or not a date.
 */
export function resolveAgeStatus(
  birthDateIso: string | undefined,
  profile?: Pick<SpeciesProfile, 'name' | 'juniorAgeMonths'> | null,
  referenceDateIso: string = todayDateIso()
): 'Kit' | 'Junior' | null {
  if (!birthDateIso) return null;
  const birthMs = Date.parse(`${birthDateIso}T00:00:00Z`);
  const refMs = Date.parse(`${referenceDateIso}T00:00:00Z`);
  if (!Number.isFinite(birthMs) || !Number.isFinite(refMs) || refMs < birthMs) return null;
  const months = calendarMonthsBetweenIso(birthDateIso, referenceDateIso);
  if (months === null) return null;
  return months < juniorAgeMonthsForSpecies(profile) ? 'Kit' : 'Junior';
}

/**
 * Classifies whether an animal is a non-adult (juvenile/pre-maturity) based on `status === 'Junior'`
 * or age against `speciesProfile.maturityDays` (falling back to `weanDaysAfterBirth * 2`).
 */
export function isAnimalNonAdult(
  animal: Pick<Animal, 'status' | 'birthDateIso'>,
  speciesProfile?: Pick<SpeciesProfile, 'maturityDays' | 'weanDaysAfterBirth'>,
  referenceDateIso: string = todayDateIso()
): boolean {
  if (animal.status === 'Junior' || animal.status === 'Kit') return true;
  if (!animal.birthDateIso || !referenceDateIso) return false;
  const birthMs = Date.parse(`${animal.birthDateIso}T00:00:00Z`);
  const refMs = Date.parse(`${referenceDateIso}T00:00:00Z`);
  if (!Number.isFinite(birthMs) || !Number.isFinite(refMs) || refMs < birthMs) return false;
  const ageDays = Math.floor((refMs - birthMs) / 86_400_000);
  const cutoff =
    speciesProfile?.maturityDays && speciesProfile.maturityDays > 0
      ? speciesProfile.maturityDays
      : Math.max(28, (speciesProfile?.weanDaysAfterBirth || 42) * 2);
  return ageDays < cutoff;
}
