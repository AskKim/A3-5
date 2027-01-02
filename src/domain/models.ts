/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The core shapes of the data: animals, litters, housing, health, and everything else a workspace record holds.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Domain Models for The Free Pedigree Project (Package: Pedigree).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * This module has ZERO browser DOM (`window`, `document`) or framework dependencies.
 * It can be copied directly into a React Native / Expo project (`expo-sqlite`) without
 * modification. Every persisted entity carries a globally unique `id` (UUID v4) and an
 * ISO-8601 UTC `updatedAt` timestamp for deterministic multi-device file merging, plus
 * clean 1:1 compatibility with JSON, CSV, this app's own formal pedigree print (.HTM), and PDF
 * exports. That print is this app's document; there is no Evans Software exporter.
 */


import { PREDEFINED_SPECIES_PRESETS } from './models/speciesPresets';

export * from './models/primitives';
export * from './models/settingsAndSpecies';
export * from './models/herdRecords';
export * from './models/ledgerAndModules';
export * from './models/speciesPresets';
export * from './models/speciesAgeBounds';
export * from './models/helpers';
export type {
  BarnTemperatureAlertThresholds,
  BarnTemperatureLog,
  BarnTemperatureUnit,
} from './models/barnClimate';
export * from './barnSitterSheet';
export * from './fullBinderPack';

type ParentLabelSpecies = string | { name?: string; maleLabel?: string; femaleLabel?: string } | null | undefined;

interface SpeciesParentLabels {
  readonly sire: string;
  readonly dam: string;
  readonly father: string;
  readonly mother: string;
}

const GENERIC_PARENT_WORD = /sire|dam|father|mother|male|female/;
const normParentWord = (text: string | null | undefined) => (text || '').toLowerCase();
const parentLabel = (base: string, word: string, show: boolean) => {
  const w = normParentWord(word);
  return show && w && !GENERIC_PARENT_WORD.test(w) ? `${base} (${word})` : base;
};

/**
 * Returns the four parent labels for a species, with the species parenthetical only where it helps.
 * Accepts a species name or a species profile. Unknown or custom species get plain labels.
 *
 * Every parent-label decision lives here: built-in presets with a keeper word show it except Dog
 * (`'dog'` below, whose Male/Female words add nothing); the cavy aliases map to Guinea Pig;
 * custom or unknown species and words that repeat a parent role or say Male/Female stay plain.
 */
export function getSpeciesParentLabels(species: ParentLabelSpecies): SpeciesParentLabels {
  let raw = '';
  let male = '';
  let female = '';
  if (typeof species === 'string') raw = species;
  else if (species) {
    raw = species.name || '';
    male = species.maleLabel || '';
    female = species.femaleLabel || '';
  }
  const key = normParentWord(raw);
  const canonical = /cav|guinea pigs/.test(key) ? 'guinea pig' : key;
  const preset = PREDEFINED_SPECIES_PRESETS.find((p) => p.name.toLowerCase() === canonical);
  if (preset) {
    if (!male || key !== canonical) male = preset.maleLabel;
    if (!female || key !== canonical) female = preset.femaleLabel;
  }
  const show = !!preset && canonical !== 'dog';
  return {
    sire: parentLabel('Sire', male, show),
    dam: parentLabel('Dam', female, show),
    father: parentLabel('Father', male, show),
    mother: parentLabel('Mother', female, show),
  };
}
