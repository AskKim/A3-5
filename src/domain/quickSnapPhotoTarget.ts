/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Picks the animal the quick Snap Animal Photo button suggests first.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper for WO-76: choose the default target animal for a quick-snapped photo.
 * Prefers the recently viewed animal when it is still active, else the first active animal,
 * else an empty string. Zero React/DOM imports.
 */
import { isAnimalActive } from './models/helpers/animalStatusQueries';
import type { Animal } from './models';

export function resolveDefaultPhotoTargetId(
  animals: ReadonlyArray<Pick<Animal, 'id' | 'archived' | 'status' | 'culled' | 'cullKind' | 'deletedAtIso'>>,
  recentAnimalId: string | null | undefined
): string {
  const live = animals.filter((animal) => !animal.deletedAtIso && isAnimalActive(animal));
  if (live.length === 0) return '';
  if (recentAnimalId) {
    const recent = live.find((animal) => animal.id === recentAnimalId);
    if (recent) return recent.id;
  }
  return live[0].id;
}
