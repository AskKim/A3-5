/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sample/testing seed id checks, sample-managed ids, workspace placeholder name and edited-sample sentence helpers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/models/helpers.ts` (R10(a)); the barrel re-exports them.
 */

import type { Animal } from '../herdRecords';
import type { WorkspaceSnapshot } from '../ledgerAndModules';
import { isSameSpecies } from './displayText';

/**
 * Returns true if an entity ID belongs to built-in sample/testing seed data (`seed-...`).
 */
export function isSampleTestingId(id: string | undefined | null): boolean {
  return Boolean(id && id.startsWith('seed-'));
}

/**
 * True while a built-in sample animal is still exactly as seeded (not yet edited).
 *
 * Sample rows are seeded with `createdAt === updatedAt`; every owner write moves `updatedAt`.
 * This only detects that an edit happened (for counts and warnings) — it never ends the sample
 * claim: sample animals are always sample animals, edited or not.
 */
export function isSampleRecordAnimal(animal: {
  id: string;
  createdAt?: string;
  updatedAt?: string;
}): boolean {
  if (!isSampleTestingId(animal.id)) return false;
  const updated = (animal.updatedAt ?? '').trim();
  if (!updated) return true;
  return updated === (animal.createdAt ?? '').trim();
}

/**
 * Ids of sample-managed animals that sample cleanup removes and sample counts include: every
 * built-in sample animal — edited or not, because editing does not convert a sample animal into
 * the keeper's — plus every descendant of one, at any depth. No animal with a sample parent is
 * left unflagged, and editing a sample parent never unflags its descendants.
 */
export function collectSampleManagedAnimalIds(
  animals: readonly Pick<Animal, 'id' | 'sireId' | 'damId' | 'createdAt' | 'updatedAt'>[]
): Set<string> {
  const ids = new Set(animals.filter((a) => isSampleTestingId(a.id)).map((a) => a.id));
  let size = 0;
  while (ids.size !== size) {
    size = ids.size;
    for (const a of animals) {
      if (ids.has(a.sireId) || ids.has(a.damId)) ids.add(a.id);
    }
  }
  return ids;
}

/**
 * How many sample animals of `speciesName` the keeper has edited, so a removal prompt can warn
 * that edited sample animals are removed too: `createdAt` no longer equals `updatedAt`.
 */
/**
 * The literal name onboarding stores when the owner leaves the workspace name blank. It is a prompt,
 * not a name, so a document never prints it as one.
 */
const PLACEHOLDER_WORKSPACE_NAME = 'my workspace';

/** A trimmed person or workspace name, with the onboarding placeholder treated as unset. */
export function cleanWorkspacePersonName(value?: string | null): string {
  const trimmed = (value ?? '').trim();
  return trimmed.toLowerCase() === PLACEHOLDER_WORKSPACE_NAME ? '' : trimmed;
}

/** The one sentence removal prompts use for edited sample animals going with the sample set. */
export function editedSampleAnimalsSentence(count: number): string {
  return count > 0
    ? ` Including ${count} edited sample animal${count === 1 ? '' : 's'} — editing doesn't make a sample animal yours.`
    : '';
}

export function countEditedSampleAnimals(
  snapshot: WorkspaceSnapshot,
  speciesName?: string
): number {
  return snapshot.animals.filter(
    (a) =>
      (!speciesName || isSameSpecies(a.species, speciesName)) &&
      isSampleTestingId(a.id) &&
      !isSampleRecordAnimal(a)
  ).length;
}
