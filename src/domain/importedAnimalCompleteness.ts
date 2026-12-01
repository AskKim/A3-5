/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A record arriving from a file has to say *who* the animal is before it can
 * join the herd. A bare `{ id, species }` used to install and then show up as "Unnamed", which no
 * breeder could ever match to a real animal.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Completeness gate for imported animals (`src/domain/importedAnimalCompleteness.ts`).
 *
 * An animal needs a name or a tattoo to be identifiably *that* animal. Sex, birth date, breed and
 * the rest are allowed to be blank — a draft record with a name is still a record the breeder can
 * open and fix — but a record with no name and no tattoo is anonymous, and installing it only
 * inflates the herd and the report counts. Pure TS with no DOM and no storage, so the same rule
 * runs in the importer, the archive inspector and the exported tests.
 */

/** The identity fields an imported record must carry at least one of. */
export const IMPORTED_ANIMAL_IDENTITY_FIELDS = ['name', 'tattoo'] as const;

export interface ImportedAnimalIdentity {
  name?: string | null;
  tattoo?: string | null;
}

/**
 * True when the record names its animal. A tattoo or ear tag is an identity a breeder uses on a
 * paper form, so either one is enough; whitespace alone is not.
 */
export function isIdentifiableImportedAnimal(animal: ImportedAnimalIdentity): boolean {
  const name = (animal.name ?? '').trim();
  const tattoo = (animal.tattoo ?? '').trim();
  return name.length > 0 || tattoo.length > 0;
}

/** Splits incoming records into the ones that may be installed and the ones to report back. */
export function partitionIdentifiableImportedAnimals<T extends ImportedAnimalIdentity>(
  animals: readonly T[]
): { kept: T[]; skipped: T[] } {
  const kept: T[] = [];
  const skipped: T[] = [];
  for (const animal of animals) {
    if (isIdentifiableImportedAnimal(animal)) kept.push(animal);
    else skipped.push(animal);
  }
  return { kept, skipped };
}

/** The one sentence both the importer and its toast use, so the count is never worded twice. */
export function describeSkippedImportedAnimals(count: number): string | null {
  if (count <= 0) return null;
  const noun = count === 1 ? 'record' : 'records';
  return `${count} imported ${noun} skipped: each needs a name or a tattoo before it can join the herd.`;
}
