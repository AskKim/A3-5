/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pure helpers to clear sample, non-sample, or all records for one species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from `src/domain/sampleData.ts` (pure TypeScript, zero browser DOM dependencies).
 */

import {
  collectSampleManagedAnimalIds,
  isSameSpecies,
  isSampleRecordAnimal,
  isSampleSpeciesMemo,
  isSampleTestingId,
  nowIsoUtc,
  type Animal,
  type WorkspaceSnapshot,
} from './models';

type PurgeMode = 'seed' | 'real' | 'all';
type Counter = { n: number };

/** Filters rows out, counting each drop in `counter`. */
function counted<T>(
  rows: readonly T[] | undefined,
  remove: (row: T) => boolean,
  counter: Counter
): T[] {
  return (rows ?? []).filter((row) => {
    const drop = remove(row);
    if (drop) counter.n++;
    return !drop;
  });
}

/** Drops one species' seed rows, real rows, or all rows from a collection, counting the drops. */
function dropSpeciesRows<T extends { id: string; species: string }>(
  rows: readonly T[] | undefined,
  speciesName: string,
  mode: PurgeMode,
  counter: Counter,
  onDrop?: (row: T) => void
): T[] {
  return counted(
    rows,
    (row) => {
      const drop =
        isSameSpecies(row.species, speciesName) &&
        (mode === 'all' || isSampleTestingId(row.id) === (mode === 'seed'));
      if (drop) onDrop?.(row);
      return drop;
    },
    counter
  );
}

/** Collections every purge drops by the same species/seed rule, with nothing attached to keep. */
const DROP_KEYS = [
  'cages',
  'ledgerEntries',
  'processingLogs',
  'youthProjectBooks',
  'clientContacts',
  'waitlistEntries',
  'animalReservations',
  'mileageLogs',
  'journalEntries',
  'judgeClubs',
  'judgeAssignments',
  'judgeExpenses',
] as const;

function droppedCollections(
  snapshot: WorkspaceSnapshot,
  speciesName: string,
  mode: PurgeMode,
  counter: Counter
): Pick<WorkspaceSnapshot, (typeof DROP_KEYS)[number]> {
  return Object.fromEntries(
    DROP_KEYS.map((key) => [
      key,
      dropSpeciesRows(
        snapshot[key] as readonly { id: string; species: string }[] | undefined,
        speciesName,
        mode,
        counter
      ),
    ])
  ) as Pick<WorkspaceSnapshot, (typeof DROP_KEYS)[number]>;
}

/** Kept animals pointing at a removed parent lose that link; returns them and the link count. */
function unlinkRemovedParents(
  animals: Animal[],
  removedAnimalIds: ReadonlySet<string>,
  ts: string,
  onlySpecies?: string
): [Animal[], number] {
  let cleared = 0;
  const next = animals.map((a) => {
    if (onlySpecies && !isSameSpecies(a.species, onlySpecies)) return a;
    const clearSire = Boolean(a.sireId && removedAnimalIds.has(a.sireId));
    const clearDam = Boolean(a.damId && removedAnimalIds.has(a.damId));
    if (!clearSire && !clearDam) return a;
    cleared += Number(clearSire) + Number(clearDam);
    return { ...a, sireId: clearSire ? '' : a.sireId, damId: clearDam ? '' : a.damId, updatedAt: ts };
  });
  return [next, cleared];
}

/** Shows after a purge: the species' dropped rows go, kept shows lose removed entered animals. */
function nextShowsAfterPurge(
  snapshot: WorkspaceSnapshot,
  speciesName: string,
  mode: PurgeMode,
  removedAnimalIds: ReadonlySet<string>,
  counter: Counter,
  ts: string
) {
  const kept = dropSpeciesRows(snapshot.shows, speciesName, mode, counter);
  if (mode === 'all') return kept;
  return kept.map((s) => {
    if (!isSameSpecies(s.species, speciesName)) return s;
    const enteredAnimalIds = s.enteredAnimalIds.filter((id) => !removedAnimalIds.has(id));
    return enteredAnimalIds.length === s.enteredAnimalIds.length
      ? s
      : { ...s, enteredAnimalIds, updatedAt: ts };
  });
}

/**
 * Seed rows of the species drop; keeper rows attached to a removed sample row or parent are kept
 * with that link cleared by `transform`, and counted as kept-attached instead of deleted.
 */
function keptAttached<T extends { id: string; species: string }>(
  rows: readonly T[] | undefined,
  speciesName: string,
  attached: (row: T) => boolean,
  transform: (row: T) => T,
  counter: Counter,
  kept: Counter
): T[] {
  return (rows ?? []).flatMap((row) => {
    if (isSameSpecies(row.species, speciesName) && isSampleTestingId(row.id)) {
      counter.n++;
      return [];
    }
    if (!attached(row)) return [row];
    kept.n++;
    return [transform(row)];
  });
}

/**
 * Removes the sample rows of every species an import just brought in, and words the one sentence
 * the import toast adds. It lives here, beside the purge, so the app's entry chunk carries the call
 * and not the loop.
 */
export function purgeImportedSpeciesSamplesPure(
  snapshot: WorkspaceSnapshot,
  speciesNames: readonly string[],
  importedAnimalIds: readonly string[] = [],
  keepSampleAnimalIds: readonly string[] = []
): { snapshot: WorkspaceSnapshot; note: string } {
  const parts: string[] = [];
  let next = snapshot;
  // The import purge removes the app's own starter rows and nothing else. An imported animal a
  // sample parent made sample-managed, and a real kid of a sample parent already in the barn,
  // are both excluded: they are never deleted in the import write, and never called starter
  // data. If the sample parent goes and the link is cleared they become the keeper's; if a
  // sample parent stays (another species, or the keeper chose to keep the link) they stay
  // flagged sample data. Either way the note says so. Sample parents the keeper chose to keep
  // (`keepSampleAnimalIds`) are excluded too, so that choice is not undone by the purge.
  const importedIds = new Set(importedAnimalIds);
  const managedBefore = collectSampleManagedAnimalIds(snapshot.animals);
  const importedManaged = [...importedIds].filter((id) => managedBefore.has(id));
  const realManaged = snapshot.animals.filter(
    (a) => !isSampleTestingId(a.id) && managedBefore.has(a.id)
  );
  const barnDescendants = realManaged.filter(
    (a) =>
      !importedIds.has(a.id) &&
      speciesNames.some((name) => isSameSpecies(a.species, name))
  );
  const excludeAnimalIds = new Set([
    ...importedIds,
    ...keepSampleAnimalIds,
    ...realManaged.map((a) => a.id),
  ]);
  for (const speciesName of speciesNames) {
    const result = purgeSpeciesTestingDataPure(next, speciesName, { excludeAnimalIds });
    if (result.removedTotalRecords === 0) continue;
    next = result.nextSnapshot;
    const n = result.removedTotalRecords;
    parts.push(`${n} of the app's own starter ${speciesName} record${n === 1 ? '' : 's'}`);
  }
  let note =
    parts.length > 0
      ? ` Removed ${parts.join(', ')} (sample data the app added, not your records).`
      : '';
  const managedAfter = collectSampleManagedAnimalIds(next.animals);
  const keptNote = (ids: string[], label: (count: number) => string) => {
    const still = ids.filter((id) => managedAfter.has(id)).length;
    const cleared = ids.length - still;
    if (cleared) {
      note += ` ${label(cleared)}: sample parent link cleared, ${cleared === 1 ? 'stays' : 'stay'} yours.`;
    }
    if (still) {
      note += ` ${label(still)} ${still === 1 ? 'has' : 'have'} a sample parent — sample data too.`;
    }
  };
  keptNote(importedManaged, (c) => `${c} imported animal${c === 1 ? '' : 's'}`);
  keptNote(
    barnDescendants.map((a) => a.id),
    (c) => `${c} animal${c === 1 ? '' : 's'} already here`
  );
  return { snapshot: next, note };
}

/**
 * Removes sample rows for every named species in one pass. Only `seed-` animals are removed;
 * keeper animals that point at a removed sample parent stay with that link cleared, so the
 * result does not depend on species order.
 */
export function purgeAllSampleDataPure(
  snapshot: WorkspaceSnapshot,
  speciesNames: readonly string[]
): {
  nextSnapshot: WorkspaceSnapshot;
  removedAnimals: number;
  removedTotalRecords: number;
  removedAnimalIds: Set<string>;
  clearedParentLinks: number;
  keptAttachedRecords: number;
  removedEditedAnimals: number;
  removedSpecies: string[];
} {
  let nextSnapshot = snapshot;
  const removedAnimalIds = new Set<string>();
  const removedSpecies: string[] = [];
  const totals = {
    removedAnimals: 0,
    removedTotalRecords: 0,
    clearedParentLinks: 0,
    keptAttachedRecords: 0,
    removedEditedAnimals: 0,
  };
  for (const speciesName of speciesNames) {
    const result = purgeSpeciesTestingDataPure(nextSnapshot, speciesName);
    if (result.removedTotalRecords === 0) continue;
    nextSnapshot = result.nextSnapshot;
    removedSpecies.push(speciesName);
    for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += result[key];
    for (const id of result.removedAnimalIds) removedAnimalIds.add(id);
  }
  return { nextSnapshot, ...totals, removedAnimalIds, removedSpecies };
}

/**
 * Pure helper: deletes ONLY seeded testing data (`seed-...`) inside `speciesName`,
 * keeping real/imported records in `speciesName` and leaving every other species untouched.
 *
 * A keeper animal whose sire or dam is a removed sample animal stays, with the parent link cleared.
 * A keeper breeding between removed sample parents keeps the pairing and stored parent names, with
 * the removed parent ids cleared. A seeded sample Memo Pad note is cleared, while a keeper-edited
 * memo stays.
 *
 * A record the keeper wrote on a sample animal — a chore, a care log, a photo, a feed allocation or
 * a wool harvest — is the keeper's work, not sample data. It is kept, its link to the removed sample
 * row is cleared, and the sample animal's name is kept in the row's own name or note field. Deleting
 * it would be data loss.
 */
export function purgeSpeciesTestingDataPure(
  snapshot: WorkspaceSnapshot,
  speciesName: string,
  options: {
    /** Animals never removed by this purge (just-imported rows or sample parents kept by the keeper). */
    excludeAnimalIds?: ReadonlySet<string>;
  } = {}
): {
  nextSnapshot: WorkspaceSnapshot;
  removedAnimals: number;
  removedTotalRecords: number;
  removedAnimalIds: Set<string>;
  /** Sample-parent links cleared on real animals, reported by the sample-data notice. */
  clearedParentLinks: number;
  /**
   * Rows the keeper owns that were attached to a removed sample animal, breeding or feed batch: a
   * chore, a care log, a photo, a feed allocation, a wool harvest, or a breeding whose sample parent
   * was removed. They are kept with the link cleared, so the notice says how many were kept rather
   * than claiming nothing of theirs changed.
   */
  keptAttachedRecords: number;
  /**
   * Edited sample animals among the removed: editing does not convert a sample animal, so they
   * go with the sample set and the notice says how many, instead of silently deleting edits.
   */
  removedEditedAnimals: number;
} {
  const ts = nowIsoUtc();
  const removedAnimalIds = new Set<string>();
  const removedAnimalNames = new Map<string, string>();
  const removedBreedingIds = new Set<string>();
  const counter = { n: 0 };
  const kept = { n: 0 };
  let removedEditedAnimals = 0;
  /** Real animals whose sample sire or dam link was cleared, so the wipe leaves no broken record. */
  let clearedParentLinks = 0; // set from unlinkRemovedParents below

  for (const a of snapshot.animals) {
    if (!isSameSpecies(a.species, speciesName)) continue;
    if (options.excludeAnimalIds?.has(a.id)) continue;
    // Only built-in sample animals are removed. A keeper animal with a sample parent stays; the
    // parent-link pass below clears that link so the animal becomes the keeper's own record.
    // Sample animals are always sample animals: an edited seed row is removed too, and counted
    // so the notice can say edits went with it.
    if (!isSampleTestingId(a.id)) continue;
    if (isSampleTestingId(a.id) && !isSampleRecordAnimal(a)) removedEditedAnimals++;
    removedAnimalIds.add(a.id);
    removedAnimalNames.set(a.id, (a.name || '').trim());
  }
  for (const b of snapshot.breedings) {
    if (isSameSpecies(b.species, speciesName) && isSampleTestingId(b.id)) {
      removedBreedingIds.add(b.id);
    }
  }

  // No entanglement: any kept animal that points at a removed sample parent loses that link,
  // whatever its species, so the purge never leaves a dangling sire or dam behind.
  const [nextAnimals, clearedLinks] = unlinkRemovedParents(
    counted(snapshot.animals, (a) => removedAnimalIds.has(a.id), counter),
    removedAnimalIds,
    ts
  );
  clearedParentLinks += clearedLinks;

  // The keeper's own photo of a sample animal: kept as an orphan, caption and bytes intact.
  const nextPhotos = keptAttached(
    snapshot.animalPhotos,
    speciesName,
    (p) => removedAnimalIds.has(p.animalId),
    (p) => ({ ...p, animalId: '', updatedAt: ts }),
    counter,
    kept
  );

  // A keeper breeding between sample parents keeps the pairing and stored names; removed parent
  // ids are cleared so Data Health never sees a dangling sire or dam.
  const nextBreedings = keptAttached(
    snapshot.breedings,
    speciesName,
    (b) => removedAnimalIds.has(b.sireId) || removedAnimalIds.has(b.damId),
    (b) => ({
      ...b,
      sireId: removedAnimalIds.has(b.sireId) ? '' : b.sireId,
      damId: removedAnimalIds.has(b.damId) ? '' : b.damId,
      updatedAt: ts,
    }),
    counter,
    kept
  );

  // The keeper's own chore on a sample animal: kept, unlinked, with the animal's name kept.
  const nextTasks = keptAttached(
    snapshot.tasks,
    speciesName,
    (t) => removedAnimalIds.has(t.linkedAnimalId) || removedBreedingIds.has(t.linkedBreedingId),
    (t) => ({
      ...t,
      linkedAnimalId: '',
      linkedBreedingId: '',
      linkedAnimalName:
        (t.linkedAnimalName || '').trim() ||
        removedAnimalNames.get(t.linkedAnimalId) ||
        'Deleted sample animal',
      updatedAt: ts,
    }),
    counter,
    kept
  );

  // The keeper's own record on a sample animal: kept, unlinked, with the name in the note.
  const nextCareLogs = keptAttached(
    snapshot.careLogs,
    speciesName,
    (l) => removedAnimalIds.has(l.animalId),
    (l) => {
      const note = `Sample animal: ${removedAnimalNames.get(l.animalId) || 'Deleted sample animal'} (removed)`;
      return { ...l, animalId: '', notes: l.notes ? `${l.notes}
${note}` : note, updatedAt: ts };
    },
    counter,
    kept
  );

  const nextShows = nextShowsAfterPurge(snapshot, speciesName, 'seed', removedAnimalIds, counter, ts);

  const removedFeedBatchIds = new Set<string>();
  const nextFeedBatches = dropSpeciesRows(snapshot.feedBatches, speciesName, 'seed', counter, (f) =>
    removedFeedBatchIds.add(f.id)
  );

  // The keeper's own allocation of a sample feed lot: kept, unlinked; the ledger says "Removed batch".
  const nextFeedAllocations = keptAttached(
    snapshot.feedAllocations,
    speciesName,
    (fa) => removedFeedBatchIds.has(fa.feedBatchId),
    (fa) => ({ ...fa, feedBatchId: '', updatedAt: ts }),
    counter,
    kept
  );

  // The keeper's own record on a sample animal: kept, unlinked, with the name in the note.
  const nextWoolHarvests = keptAttached(
    snapshot.woolHarvests,
    speciesName,
    (wh) => removedAnimalIds.has(wh.animalId),
    (wh) => {
      const note = `Sample animal: ${removedAnimalNames.get(wh.animalId) || 'Deleted sample animal'} (removed)`;
      return { ...wh, animalId: '', notes: wh.notes ? `${wh.notes}
${note}` : note, updatedAt: ts };
    },
    counter,
    kept
  );

  return {
    nextSnapshot: {
      ...snapshot,
      animals: nextAnimals,
      animalPhotos: nextPhotos,
      speciesProfiles:
        counter.n > 0
          ? snapshot.speciesProfiles.map((sp) =>
              isSameSpecies(sp.name, speciesName) && isSampleSpeciesMemo(sp.name, sp.memoText)
                ? { ...sp, memoText: '', memoUpdatedAt: '' }
                : sp
            )
          : snapshot.speciesProfiles,
      ...droppedCollections(snapshot, speciesName, 'seed', counter),
      breedings: nextBreedings,
      tasks: nextTasks,
      careLogs: nextCareLogs,
      shows: nextShows,
      feedBatches: nextFeedBatches,
      feedAllocations: nextFeedAllocations,
      woolHarvests: nextWoolHarvests,
    },
    removedAnimals: removedAnimalIds.size,
    removedTotalRecords: counter.n,
    removedAnimalIds,
    clearedParentLinks,
    keptAttachedRecords: kept.n,
    removedEditedAnimals,
  };
}

/**
 * Pure helper: deletes ONLY non-testing (user-entered / imported) records inside `speciesName`,
 * preserving any seeded testing records (`seed-...`), the `SpeciesProfile`, and all other species.
 */
export function purgeSpeciesNonTestingDataPure(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): {
  nextSnapshot: WorkspaceSnapshot;
  removedAnimals: number;
  removedTotalRecords: number;
  removedAnimalIds: Set<string>;
} {
  const ts = nowIsoUtc();
  const removedAnimalIds = new Set<string>();
  const removedBreedingIds = new Set<string>();
  const counter = { n: 0 };

  const sampleManagedIds = collectSampleManagedAnimalIds(snapshot.animals);
  for (const a of snapshot.animals) {
    if (
      isSameSpecies(a.species, speciesName) &&
      !isSampleTestingId(a.id) &&
      !sampleManagedIds.has(a.id)
    ) {
      removedAnimalIds.add(a.id);
    }
  }
  for (const b of snapshot.breedings) {
    if (isSameSpecies(b.species, speciesName) && !isSampleTestingId(b.id)) {
      removedBreedingIds.add(b.id);
    }
  }

  const [nextAnimals] = unlinkRemovedParents(
    counted(snapshot.animals, (a) => removedAnimalIds.has(a.id), counter),
    removedAnimalIds,
    ts,
    speciesName
  );

  const nextPhotos = counted(
    snapshot.animalPhotos,
    (p) =>
      isSameSpecies(p.species, speciesName) &&
      (!isSampleTestingId(p.id) || removedAnimalIds.has(p.animalId)),
    counter
  );

  const nextBreedings = counted(snapshot.breedings, (b) => removedBreedingIds.has(b.id), counter);

  const nextTasks = counted(
    snapshot.tasks,
    (t) =>
      isSameSpecies(t.species, speciesName) &&
      (!isSampleTestingId(t.id) ||
        removedAnimalIds.has(t.linkedAnimalId) ||
        removedBreedingIds.has(t.linkedBreedingId)),
    counter
  );

  const nextCareLogs = counted(
    snapshot.careLogs,
    (l) =>
      isSameSpecies(l.species, speciesName) &&
      (!isSampleTestingId(l.id) || removedAnimalIds.has(l.animalId)),
    counter
  );

  const nextShows = nextShowsAfterPurge(snapshot, speciesName, 'real', removedAnimalIds, counter, ts);

  const removedFeedBatchIds = new Set<string>();
  const nextFeedBatches = dropSpeciesRows(snapshot.feedBatches, speciesName, 'real', counter, (f) =>
    removedFeedBatchIds.add(f.id)
  );

  const nextFeedAllocations = counted(
    snapshot.feedAllocations,
    (fa) =>
      isSameSpecies(fa.species, speciesName) &&
      (!isSampleTestingId(fa.id) || removedFeedBatchIds.has(fa.feedBatchId)),
    counter
  );

  const nextWoolHarvests = counted(
    snapshot.woolHarvests,
    (wh) =>
      (isSameSpecies(wh.species, speciesName) && !isSampleTestingId(wh.id)) ||
      removedAnimalIds.has(wh.animalId),
    counter
  );

  return {
    nextSnapshot: {
      ...snapshot,
      animals: nextAnimals,
      animalPhotos: nextPhotos,
      ...droppedCollections(snapshot, speciesName, 'real', counter),
      breedings: nextBreedings,
      tasks: nextTasks,
      careLogs: nextCareLogs,
      shows: nextShows,
      feedBatches: nextFeedBatches,
      feedAllocations: nextFeedAllocations,
      woolHarvests: nextWoolHarvests,
    },
    removedAnimals: removedAnimalIds.size,
    removedTotalRecords: counter.n,
    removedAnimalIds,
  };
}

/**
 * Pure helper: deletes ALL records (animals, photos, cages, breedings, chores, care logs, shows)
 * belonging to `speciesName` while preserving the `SpeciesProfile` schedule and all other species.
 */
export function purgeAllSpeciesRecordsPure(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): {
  nextSnapshot: WorkspaceSnapshot;
  removedAnimals: number;
  removedTotalRecords: number;
  removedAnimalIds: Set<string>;
} {
  const removedAnimalIds = new Set<string>();
  const counter = { n: 0 };

  const nextAnimals = dropSpeciesRows(snapshot.animals, speciesName, 'all', counter, (a) =>
    removedAnimalIds.add(a.id)
  );

  const nextPhotos = counted(
    snapshot.animalPhotos,
    (p) => isSameSpecies(p.species, speciesName) || removedAnimalIds.has(p.animalId),
    counter
  );

  const nextBreedings = dropSpeciesRows(snapshot.breedings, speciesName, 'all', counter);

  const nextTasks = dropSpeciesRows(snapshot.tasks, speciesName, 'all', counter);

  const nextCareLogs = counted(
    snapshot.careLogs,
    (l) => isSameSpecies(l.species, speciesName) || removedAnimalIds.has(l.animalId),
    counter
  );

  const nextShows = dropSpeciesRows(snapshot.shows, speciesName, 'all', counter);

  const nextFeedBatches = dropSpeciesRows(snapshot.feedBatches, speciesName, 'all', counter);

  const nextFeedAllocations = dropSpeciesRows(snapshot.feedAllocations, speciesName, 'all', counter);

  const nextWoolHarvests = counted(
    snapshot.woolHarvests,
    (wh) => isSameSpecies(wh.species, speciesName) || removedAnimalIds.has(wh.animalId),
    counter
  );

  return {
    nextSnapshot: {
      ...snapshot,
      animals: nextAnimals,
      animalPhotos: nextPhotos,
      ...droppedCollections(snapshot, speciesName, 'all', counter),
      breedings: nextBreedings,
      tasks: nextTasks,
      careLogs: nextCareLogs,
      shows: nextShows,
      feedBatches: nextFeedBatches,
      feedAllocations: nextFeedAllocations,
      woolHarvests: nextWoolHarvests,
    },
    removedAnimals: removedAnimalIds.size,
    removedTotalRecords: counter.n,
    removedAnimalIds,
  };
}
