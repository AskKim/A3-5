/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: How old each species can plausibly get, and the plain warning when a birth date would make an animal older than that.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One generous per-species maximum plausible age table. Bounds sit above the oldest documented
 * animal for the species, so real long-lived animals pass; only impossible ages warn. Sources are
 * recorded in docs/agent/state/species-age-bounds-1-2026-12-19.md.
 */

/** Local calendar day as YYYY-MM-DD; kept local so this module adds no import edge. */
function localTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Species keys are lowercase letters only: 'Guinea Pig' -> 'guineapig', 'Swine / Pig' -> 'swinepig'. */
export const SPECIES_AGE_BOUNDS: Readonly<Record<string, number>> = {
  rabbit: 19,
  goat: 25,
  sheep: 30,
  cattle: 50,
  swinepig: 25,
  pig: 25,
  guineapig: 16,
  chinchilla: 25,
  ferret: 15,
  alpaca: 30,
  llama: 35,
  dog: 35,
  horse: 65,
  pony: 65,
  donkey: 55,
  chicken: 25,
  poultry: 25,
  duck: 50,
  goose: 55,
  turkey: 20,
  quail: 20,
  yak: 32,
  bison: 40,
  waterbuffalo: 45,
  deer: 30,
  elk: 40,
  camel: 45,
  cat: 40,
  hedgehog: 20,
  emu: 25,
};

/** The generous maximum plausible age in years, or null when no bound is recorded. */
export function speciesMaxAgeYears(speciesName: string): number | null {
  return SPECIES_AGE_BOUNDS[speciesName.toLowerCase().replace(/[^a-z]/g, '')] ?? null;
}

/**
 * Non-blocking warning when a birth date implies a negative age or an age older than the species
 * bound. Returns null for a plausible age, a missing/invalid date, or an unlisted species.
 */
export function speciesAgeWarning(
  birthDateIso: string,
  speciesName: string,
  status?: string,
  todayIso: string = localTodayIso()
): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDateIso) || !/^\d{4}-\d{2}-\d{2}$/.test(todayIso)) {
    return null;
  }
  const born = Date.parse(`${birthDateIso}T00:00:00Z`);
  const today = Date.parse(`${todayIso}T00:00:00Z`);
  const active = status === 'Active' ? ' It is marked Active.' : '';
  if (born > today) {
    return `This birth date is in the future and implies a negative age. Check the birth date or the species.${active}`;
  }
  const max = speciesMaxAgeYears(speciesName);
  if (max === null) return null;
  const cutoff = new Date(today);
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - max);
  return born < cutoff.getTime()
    ? `This animal would be older than the species maximum age for ${speciesName} (${max} years). Check the birth date or the species.${active}`
    : null;
}
