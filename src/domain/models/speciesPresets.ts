/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Predefined livestock species presets and starter care milestone templates.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript predefined species preset table (zero DOM dependencies).
 */

import type { SpeciesProfile } from './settingsAndSpecies';
import {
  type ISpeciesPackPlugin,
  getSpeciesPack,
  listSpeciesPacks,
  registerSpeciesPack,
  unregisterSpeciesPack,
} from './speciesPack.interface';


/**
 * Predefined starter livestock species with authentic gestation, weaning, rebreeding,
 * sex/birth terminology, and cascading Master Task List care templates.
 */
export const PREDEFINED_SPECIES_PRESETS: Omit<SpeciesProfile, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'species-rabbit',
    name: 'Rabbit',
    gestationDays: 31,
    juniorAgeMonths: 6,
    rebreedDaysAfterBirth: 28,
    weanDaysAfterBirth: 42,
    birthEventLabel: 'Kindling',
    maleLabel: 'Buck',
    femaleLabel: 'Doe',
    offspringLabel: 'Kit',
    recordStillbornOffspring: false,
    exampleBreeds: [
      'New Zealand Red',
      'New Zealand White',
      'Californian',
      'Rex',
      'Holland Lop',
      'Flemish Giant',
    ],
    milestones: [
      {
        label: 'Palpation Check',
        relativeTo: 'AFTER_BRED',
        daysOffset: 14,
        category: 'Palpation',
        priority: 'High',
      },
      {
        label: 'Place Nestbox',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 3,
        category: 'Nestbox',
        priority: 'High',
      },
      {
        label: 'Expected Kindling Check & Kit Count',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 0,
        category: 'Birth Check',
        priority: 'High',
      },
      {
        label: 'Remove & Clean Nestbox',
        relativeTo: 'AFTER_BIRTH',
        daysOffset: 21,
        category: 'Nestbox',
        priority: 'Normal',
      },
    ],
  },
  {
    id: 'species-goat',
    name: 'Goat',
    gestationDays: 150,
    rebreedDaysAfterBirth: 120,
    weanDaysAfterBirth: 60,
    birthEventLabel: 'Kidding',
    maleLabel: 'Buck',
    femaleLabel: 'Doe',
    offspringLabel: 'Kid',
    exampleBreeds: ['Nigerian Dwarf', 'Nubian', 'Boer', 'Alpine', 'LaMancha'],
    milestones: [
      {
        label: 'Pregnancy / Blood or Ultrasound Check',
        relativeTo: 'AFTER_BRED',
        daysOffset: 35,
        category: 'Palpation',
        priority: 'Normal',
      },
      {
        label: 'CDT & BoSe Pre-Kidding Booster',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 28,
        category: 'Health',
        priority: 'High',
      },
      {
        label: 'Prep Kidding Stall & Kit',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 7,
        category: 'Nestbox',
        priority: 'High',
      },
    ],
  },
  {
    id: 'species-sheep',
    name: 'Sheep',
    gestationDays: 147,
    rebreedDaysAfterBirth: 150,
    weanDaysAfterBirth: 60,
    birthEventLabel: 'Lambing',
    maleLabel: 'Ram',
    femaleLabel: 'Ewe',
    offspringLabel: 'Lamb',
    exampleBreeds: ['Katahdin', 'Dorper', 'Suffolk', 'Babydoll Southdown', 'Hampshire'],
    milestones: [
      {
        label: 'Scanning / Pregnancy Confirmation',
        relativeTo: 'AFTER_BRED',
        daysOffset: 45,
        category: 'Palpation',
        priority: 'Normal',
      },
      {
        label: 'Crutching, Vaccination & Hoof Trim',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 14,
        category: 'Health',
        priority: 'Normal',
      },
      {
        label: 'Prepare Lambing Jug',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 5,
        category: 'Nestbox',
        priority: 'High',
      },
    ],
  },
  {
    id: 'species-swine',
    name: 'Swine / Pig',
    gestationDays: 114,
    rebreedDaysAfterBirth: 35,
    weanDaysAfterBirth: 28,
    birthEventLabel: 'Farrowing',
    maleLabel: 'Boar',
    femaleLabel: 'Sow',
    offspringLabel: 'Piglet',
    exampleBreeds: ['Berkshire', 'Kunekune', 'Duroc', 'Hampshire', 'Mangalica'],
    milestones: [
      {
        label: '21-Day Heat Return / Pregnancy Check',
        relativeTo: 'AFTER_BRED',
        daysOffset: 21,
        category: 'Palpation',
        priority: 'Normal',
      },
      {
        label: 'Move to Farrowing Pen',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 5,
        category: 'Nestbox',
        priority: 'High',
      },
      {
        label: 'Piglet Iron & Navel Check',
        relativeTo: 'AFTER_BIRTH',
        daysOffset: 3,
        category: 'Health',
        priority: 'High',
      },
    ],
  },
  {
    id: 'species-cattle',
    name: 'Cattle',
    gestationDays: 283,
    rebreedDaysAfterBirth: 60,
    weanDaysAfterBirth: 205,
    birthEventLabel: 'Calving',
    maleLabel: 'Bull',
    femaleLabel: 'Cow',
    offspringLabel: 'Calf',
    exampleBreeds: ['Dexter', 'Highland', 'Jersey', 'Angus', 'Hereford'],
    milestones: [
      {
        label: 'Pregnancy Palpation / Ultrasound',
        relativeTo: 'AFTER_BRED',
        daysOffset: 40,
        category: 'Palpation',
        priority: 'Normal',
      },
      {
        label: 'Dry-Off & Close-Up Mineral Check',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 60,
        category: 'Care',
        priority: 'Normal',
      },
      {
        label: 'Move to Calving Paddock',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 14,
        category: 'Nestbox',
        priority: 'High',
      },
    ],
  },
  {
    id: 'species-guinea-pig',
    name: 'Guinea Pig',
    gestationDays: 68,
    juniorAgeMonths: 4,
    rebreedDaysAfterBirth: 45,
    weanDaysAfterBirth: 21,
    birthEventLabel: 'Birth',
    maleLabel: 'Boar',
    femaleLabel: 'Sow',
    offspringLabel: 'Pup',
    exampleBreeds: ['Abyssinian', 'American', 'Peruvian', 'Teddy', 'Silkie'],
    milestones: [
      {
        label: 'Gentle Weight & Belly Check',
        relativeTo: 'AFTER_BRED',
        daysOffset: 28,
        category: 'Palpation',
        priority: 'Normal',
      },
      {
        label: 'Separate Boar & Add Deep Bedding',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 4,
        category: 'Nestbox',
        priority: 'High',
      },
    ],
  },
  {
    id: 'species-chinchilla',
    name: 'Chinchilla',
    gestationDays: 111,
    rebreedDaysAfterBirth: 60,
    weanDaysAfterBirth: 56,
    birthEventLabel: 'Birth',
    maleLabel: 'Buck',
    femaleLabel: 'Doe',
    offspringLabel: 'Kit',
    // `Standard Chinchilla` is the name the shipped sample herd uses; it leads the list so the
    // suggestion matches what a keeper sees when the sample data is loaded (soft choice, 2026-12-11).
    exampleBreeds: [
      'Standard Chinchilla',
      'Standard Gray',
      'Violet',
      'Beige',
      'Black Velvet',
      'White Mosaic',
    ],
    milestones: [
      {
        label: 'Weight Gain Check',
        relativeTo: 'AFTER_BRED',
        daysOffset: 45,
        category: 'Palpation',
        priority: 'Normal',
      },
      {
        label: 'Install Kit-Safe Cage Mesh & Remove Ledges',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 5,
        category: 'Nestbox',
        priority: 'High',
      },
    ],
  },
  {
    id: 'species-ferret',
    name: 'Ferret',
    gestationDays: 42,
    rebreedDaysAfterBirth: 60,
    weanDaysAfterBirth: 49,
    birthEventLabel: 'Whelping',
    maleLabel: 'Hob',
    femaleLabel: 'Jill',
    offspringLabel: 'Kit',
    // `Domestic Ferret` is the name the shipped sample herd uses, kept as a breed beside its colour
    // varieties (soft choice, 2026-12-11).
    exampleBreeds: ['Domestic Ferret', 'Sable', 'Cinnamon', 'Silver', 'Blaze', 'Albino'],
    milestones: [
      {
        label: 'Abdominal Palpation Check',
        relativeTo: 'AFTER_BRED',
        daysOffset: 16,
        category: 'Palpation',
        priority: 'Normal',
      },
      {
        label: 'Prepare Quiet Whelping Box',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 5,
        category: 'Nestbox',
        priority: 'High',
      },
    ],
  },
  {
    id: 'species-alpaca',
    name: 'Alpaca',
    gestationDays: 345,
    rebreedDaysAfterBirth: 21,
    weanDaysAfterBirth: 180,
    birthEventLabel: 'Unpacking',
    maleLabel: 'Macho',
    femaleLabel: 'Hembra',
    offspringLabel: 'Cria',
    exampleBreeds: ['Huacaya', 'Suri'],
    milestones: [
      {
        label: 'Spit-Off & Ultrasound Confirmation',
        relativeTo: 'AFTER_BRED',
        daysOffset: 45,
        category: 'Palpation',
        priority: 'Normal',
      },
      {
        label: 'Prep Birthing Pasture & Cria Coat Kit',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 14,
        category: 'Nestbox',
        priority: 'High',
      },
    ],
  },
  {
    id: 'species-dog',
    name: 'Dog',
    gestationDays: 63,
    rebreedDaysAfterBirth: 180,
    weanDaysAfterBirth: 56,
    birthEventLabel: 'Whelping',
    maleLabel: 'Male',
    femaleLabel: 'Female',
    offspringLabel: 'Puppy',
    exampleBreeds: [
      'Golden Retriever',
      'Labrador Retriever',
      'German Shepherd',
      'Australian Shepherd',
      'Poodle',
      'Border Collie',
    ],
    milestones: [
      {
        label: 'Ultrasound / Pregnancy Confirmation',
        relativeTo: 'AFTER_BRED',
        daysOffset: 28,
        category: 'Palpation',
        priority: 'Normal',
      },
      {
        label: 'X-Ray Puppy Count Check',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 7,
        category: 'Health',
        priority: 'Normal',
      },
      {
        label: 'Prep Whelping Box & Supplies',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 5,
        category: 'Nestbox',
        priority: 'High',
      },
      {
        label: 'Early Weight & Deworming Check',
        relativeTo: 'AFTER_BIRTH',
        daysOffset: 14,
        category: 'Health',
        priority: 'Normal',
      },
    ],
  },
  {
    id: 'species-cat',
    name: 'Cat',
    gestationDays: 65,
    rebreedDaysAfterBirth: 120,
    weanDaysAfterBirth: 56,
    birthEventLabel: 'Queening',
    maleLabel: 'Tom',
    femaleLabel: 'Queen',
    offspringLabel: 'Kitten',
    exampleBreeds: [
      'Maine Coon',
      'Ragdoll',
      'British Shorthair',
      'Siamese',
      'Bengal',
      'Sphynx',
    ],
    milestones: [
      {
        label: 'Pinking Up & Palpation Check',
        relativeTo: 'AFTER_BRED',
        daysOffset: 21,
        category: 'Palpation',
        priority: 'Normal',
      },
      {
        label: 'Prep Queening Box & Heating Pad',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 5,
        category: 'Nestbox',
        priority: 'High',
      },
      {
        label: 'Kitten Birth Weight & Latch Check',
        relativeTo: 'AFTER_BIRTH',
        daysOffset: 1,
        category: 'Birth Check',
        priority: 'High',
      },
      {
        label: 'First FVRCP Vaccine & Deworming Window',
        relativeTo: 'AFTER_BIRTH',
        daysOffset: 42,
        category: 'Health',
        priority: 'Normal',
      },
    ],
  },
];

/** Trimmed, lower-cased preset species names, shared by custom-species and setup checks. */
export const PREDEFINED_SPECIES_LOWER = new Set(
  PREDEFINED_SPECIES_PRESETS.map((preset) => preset.name.trim().toLowerCase())
);

for (const preset of PREDEFINED_SPECIES_PRESETS) {
  const isFiberSpecies = preset.id === 'species-sheep' || preset.id === 'species-alpaca';
  registerSpeciesPack({
    id: preset.id,
    preset,
    optionalModuleIds: isFiberSpecies ? ['wool'] : [],
    getVarietyPresets: () => [],
  });
}

export {
  type ISpeciesPackPlugin,
  getSpeciesPack,
  listSpeciesPacks,
  registerSpeciesPack,
  unregisterSpeciesPack,
};
