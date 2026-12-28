/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Counts every place an animal is used before it is deleted, and builds the small
 * stub that is left behind so the pedigrees of the animals that stay still read correctly.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect DEF-DEL-INUSE. `countAnimalUsage` is the one honest count behind the delete screen: it reads
 * the stored records and never estimates. It lives here, outside the store, so the counting code never
 * enters the boot bundle: only the screens that delete need it. The stub itself is built by
 * `buildAnimalStub` in `useAnimalsCrud.ts`, because the store must write it.
 *
 * What "contains it" means, stated once so the numbers can be checked:
 *   - `breedingRecords`  — rows where it is the sire or the dam.
 *   - `litters`          — those rows where it is the dam and a litter was recorded.
 *   - `activePedigrees`  — live animals whose tree holds it above them.
 *   - `archivedPedigrees`— archived animals whose tree holds it above them. There is no separately
 *                          stored "archived pedigree record"; the archived animal's pedigree is the
 *                          record (the work order's open question, answered here).
 *   - `showRecords`      — show results carrying its id; `legs` — care-log legs plus show legs.
 *   - `careRecords`, `photos`.
 *   - `ledgerEntries` — money entries that name this animal (`linkedAnimalId`). The ledger can link an
 *     entry to one animal from the Economics screen, so this is a real count and not a guess; a herd
 *     with no linked entries shows no row at all rather than a false zero.
 *   - `openTasks` — incomplete chores linked to the animal. They stay in Tasks, marked Sold or
 *     Archived, so the count tells the keeper what stays behind instead of hiding them.
 */

import type { Animal, WorkspaceSnapshot } from './models';
import { isAnimalArchived, isSameSpecies, selectOpenTasks } from './models';

/** Every place one animal is used, as an exact count per row. */
export interface AnimalUsage {
  breedingRecords: number;
  litters: number;
  activePedigrees: number;
  archivedPedigrees: number;
  showRecords: number;
  legs: number;
  careRecords: number;
  photos: number;
  ledgerEntries: number;
  openTasks: number;
}

/** What a dialog shows before it has a real count: all zero, never shown to a keeper. */
export const EMPTY_ANIMAL_USAGE: AnimalUsage = {
  breedingRecords: 0,
  litters: 0,
  activePedigrees: 0,
  archivedPedigrees: 0,
  showRecords: 0,
  legs: 0,
  careRecords: 0,
  photos: 0,
  ledgerEntries: 0,
  openTasks: 0,
};

/** Every animal below this one in a pedigree, at any depth, each counted once. */
function descendantIds(animals: readonly Animal[], animalId: string): string[] {
  const childrenByParent = new Map<string, string[]>();
  for (const a of animals) {
    for (const parent of [a.sireId, a.damId]) {
      if (!parent) continue;
      const siblings = childrenByParent.get(parent);
      if (siblings) siblings.push(a.id);
      else childrenByParent.set(parent, [a.id]);
    }
  }
  const found = new Set<string>();
  const queue = [...(childrenByParent.get(animalId) ?? [])];
  while (queue.length > 0) {
    const id = queue.shift() as string;
    if (id === animalId || found.has(id)) continue;
    found.add(id);
    queue.push(...(childrenByParent.get(id) ?? []));
  }
  return [...found];
}

/** The exact count of every place `animalId` is used. Read from records, never estimated. */
export function countAnimalUsage(
  snapshot: WorkspaceSnapshot,
  animalId: string
): AnimalUsage {
  const byId = new Map(snapshot.animals.map((a) => [a.id, a]));
  const subjectSpecies = byId.get(animalId)?.species;
  const inSpecies = (species: string | undefined): boolean =>
    !subjectSpecies || !species || isSameSpecies(species, subjectSpecies);
  const breedings = (snapshot.breedings ?? []).filter(
    (b) => inSpecies(b.species) && (b.sireId === animalId || b.damId === animalId)
  );
  const subjects = descendantIds(
    snapshot.animals.filter((a) => a.id === animalId || inSpecies(a.species)),
    animalId
  )
    .map((id) => byId.get(id))
    .filter((a): a is Animal => Boolean(a));
  const careLogs = (snapshot.careLogs ?? []).filter(
    (log) => inSpecies(log.species) && log.animalId === animalId
  );
  const showResults = (snapshot.shows ?? [])
    .filter((show) => inSpecies(show.species))
    .flatMap((show) => (show.results ?? []).filter((result) => result.animalId === animalId));
  // The stored total wins over the records when it is higher, so the screen cannot print fewer legs
  // than the animal's own Show legs won field.
  const legsFromRecords =
    careLogs.filter((log) => log.showLegEarned).length +
    showResults.reduce(
      (total, result) =>
        total + (Number.isFinite(result.legsEarned) ? Math.max(0, result.legsEarned as number) : 0),
      0
    );

  return {
    breedingRecords: breedings.length,
    litters: breedings.filter((b) => b.damId === animalId && (b.actualBirthDateIso || b.liveCount > 0))
      .length,
    activePedigrees: subjects.filter((a) => !isAnimalArchived(a)).length,
    archivedPedigrees: subjects.filter((a) => isAnimalArchived(a)).length,
    showRecords: showResults.length,
    legs: Math.max(
      Number.isFinite(byId.get(animalId)?.legsCount)
        ? Math.max(0, byId.get(animalId)?.legsCount as number)
        : 0,
      legsFromRecords
    ),
    careRecords: careLogs.length,
    photos: (snapshot.animalPhotos ?? []).filter(
      (photo) => inSpecies(photo.species) && photo.animalId === animalId
    ).length,
    ledgerEntries: (snapshot.ledgerEntries ?? []).filter(
      (e) => inSpecies(e.species) && e.linkedAnimalId === animalId
    ).length,
    openTasks: selectOpenTasks(snapshot.tasks ?? []).filter(
      (t) => inSpecies(t.species) && t.linkedAnimalId === animalId
    ).length,
  };
}
