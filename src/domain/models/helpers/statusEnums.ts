/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fixed status, category, priority, care-log and sanction lists used by forms, filters and exports.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/models/helpers.ts` (R10(a)); the barrel re-exports them.
 */

import type {
  AnimalStatus,
  BreedingStatus,
  CareLogType,
  TaskCategory,
  TaskPriority,
} from '../primitives';

export const ANIMAL_STATUSES: AnimalStatus[] = [
  'Kit',
  'Active',
  'Junior',
  'Retired',
  'Archived',
  'Sold',
  'Deceased',
];

/** All breeding statuses, in workflow order. */
export const BREEDING_STATUSES: BreedingStatus[] = [
  'Planned',
  'Bred',
  'Palpated Positive',
  'Born',
  'Weaned',
  'Missed',
];

/** Pre-birth breeding statuses that still count as an active gestation. */
export const ACTIVE_PREBIRTH_STATUSES: ReadonlySet<BreedingStatus> = new Set(
  BREEDING_STATUSES.slice(0, 3)
);

/** Active gestation statuses that include a live `Born` litter. */
export const ACTIVE_PREBIRTH_AND_BORN_STATUSES: ReadonlySet<BreedingStatus> = new Set(
  BREEDING_STATUSES.slice(0, 4)
);

/** All task categories. */
export const TASK_CATEGORIES: TaskCategory[] = [
  'Care',
  'Palpation',
  'Nestbox',
  'Birth Check',
  'Weaning',
  'Rebreed',
  'Health',
  'Show Prep',
  'Other',
];

/** Task priorities, highest first. */
export const TASK_PRIORITIES: TaskPriority[] = ['High', 'Normal', 'Low'];

/** All care log types. */
export const CARE_LOG_TYPES: CareLogType[] = [
  'Weight Check',
  'Show / Leg',
  'Palpation',
  'Ultrasound',
  'Health / Vet',
  'Health Score / BCS',
  'Grooming & Hoof',
  'Journal Note',
];

/** Sanctioning bodies offered on a show record. */
export const SHOW_SANCTIONS: string[] = [
  'ARBA',
  'ADGA / AGS',
  '4-H / FFA',
  'Specialty Club',
  'County / State Fair',
  'Other',
];
