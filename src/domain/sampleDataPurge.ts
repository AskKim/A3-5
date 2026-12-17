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
  isSampleTestingId,
  nowIsoUtc,
  type WorkspaceSnapshot,
} from './models';

/**
 * Removes the sample rows of every species an import just brought in, and words the one sentence
 * the import toast adds. It lives here, beside the purge, so the app's entry chunk carries the call
 * and not the loop.
 */
export function purgeImportedSpeciesSamplesPure(
  snapshot: WorkspaceSnapshot,
  speciesNames: readonly string[]
): { snapshot: WorkspaceSnapshot; note: string } {
  const parts: string[] = [];
  let next = snapshot;
  for (const speciesName of speciesNames) {
    const result = purgeSpeciesTestingDataPure(next, speciesName);
    if (result.removedTotalRecords === 0) continue;
    next = result.nextSnapshot;
    const n = result.removedTotalRecords;
    parts.push(`${n} of the app's own starter ${speciesName} record${n === 1 ? '' : 's'}`);
  }
  return {
    snapshot: next,
    note:
      parts.length > 0
        ? ` Removed ${parts.join(', ')} (sample data the app added, not your records).`
        : '',
  };
}

/**
 * Pure helper: deletes ONLY seeded testing data (`seed-...`) inside `speciesName`,
 * keeping real/imported records in `speciesName` and leaving every other species untouched.
 *
 * A record the keeper wrote on a sample animal — a chore, a care log, a photo, a feed allocation or
 * a wool harvest — is the keeper's work, not sample data. It is kept, its link to the removed sample
 * row is cleared, and the sample animal's name is kept in the row's own name or note field. Deleting
 * it would be data loss.
 */
export function purgeSpeciesTestingDataPure(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): {
  nextSnapshot: WorkspaceSnapshot;
  removedAnimals: number;
  removedTotalRecords: number;
  removedAnimalIds: Set<string>;
  /** Sample-parent links cleared on real animals, reported by the sample-data notice. */
  clearedParentLinks: number;
  /**
   * Rows the keeper owns that were attached to a removed sample animal, breeding or feed batch: a
   * chore, a care log, a photo, a feed allocation or a wool harvest. They are kept with the link
   * cleared, so the notice says how many were kept rather than claiming nothing of theirs changed.
   */
  keptAttachedRecords: number;
  /**
   * Sample animals the keeper has saved. They are the keeper's own record now, so the purge keeps
   * them and the notice says how many, instead of deleting work the keeper did.
   */
  keptEditedAnimals: number;
} {
  const ts = nowIsoUtc();
  const sampleManagedIds = collectSampleManagedAnimalIds(snapshot.animals);
  const removedAnimalIds = new Set<string>();
  const removedAnimalNames = new Map<string, string>();
  const removedBreedingIds = new Set<string>();
  let removedTotalRecords = 0;
  let keptAttachedRecords = 0;
  let keptEditedAnimals = 0;
  /** Real animals whose sample sire or dam link was cleared, so the wipe leaves no broken record. */
  let clearedParentLinks = 0;

  for (const a of snapshot.animals) {
    if (!isSameSpecies(a.species, speciesName)) continue;
    if (isSampleTestingId(a.id)) {
      // An animal the keeper has saved is theirs: the first save moved `updatedAt` past `createdAt`,
      // which is the same rule the Sample chip reads. It stays, and the notice counts it as kept.
      if (!isSampleRecordAnimal(a)) {
        keptEditedAnimals++;
        continue;
      }
    } else if (!sampleManagedIds.has(a.id)) {
      continue;
    }
    removedAnimalIds.add(a.id);
    removedAnimalNames.set(a.id, (a.name || '').trim());
  }
  for (const b of snapshot.breedings) {
    if (isSameSpecies(b.species, speciesName) && isSampleTestingId(b.id)) {
      removedBreedingIds.add(b.id);
    }
  }

  const nextAnimals = snapshot.animals
    .filter((a) => {
      if (removedAnimalIds.has(a.id)) {
        removedTotalRecords++;
        return false;
      }
      return true;
    })
    .map((a) => {
      // No entanglement: any kept animal that points at a removed sample parent loses that link,
      // whatever its species, so the purge never leaves a dangling sire or dam behind.
      const clearSire = a.sireId && removedAnimalIds.has(a.sireId);
      const clearDam = a.damId && removedAnimalIds.has(a.damId);
      if (!clearSire && !clearDam) return a;
      if (clearSire) clearedParentLinks++;
      if (clearDam) clearedParentLinks++;
      return {
        ...a,
        sireId: clearSire ? '' : a.sireId,
        damId: clearDam ? '' : a.damId,
        updatedAt: ts,
      };
    });

  const nextPhotos = (snapshot.animalPhotos ?? []).flatMap((p) => {
    if (isSameSpecies(p.species, speciesName) && isSampleTestingId(p.id)) {
      removedTotalRecords++;
      return [];
    }
    if (!removedAnimalIds.has(p.animalId)) return [p];
    // The keeper's own photo of a sample animal: kept as an orphan, caption and bytes intact.
    keptAttachedRecords++;
    return [{ ...p, animalId: '', updatedAt: ts }];
  });

  const nextCages = snapshot.cages.filter((c) => {
    const remove = isSameSpecies(c.species, speciesName) && isSampleTestingId(c.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextBreedings = snapshot.breedings.filter((b) => {
    if (removedBreedingIds.has(b.id)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextTasks = snapshot.tasks.flatMap((t) => {
    if (isSameSpecies(t.species, speciesName) && isSampleTestingId(t.id)) {
      removedTotalRecords++;
      return [];
    }
    const animalGone = removedAnimalIds.has(t.linkedAnimalId);
    const breedingGone = removedBreedingIds.has(t.linkedBreedingId);
    if (!animalGone && !breedingGone) return [t];
    // The keeper's own chore on a sample animal: kept, unlinked, with the animal's name kept.
    keptAttachedRecords++;
    const keptName =
      (t.linkedAnimalName || '').trim() ||
      (animalGone ? removedAnimalNames.get(t.linkedAnimalId) ?? '' : '') ||
      'Deleted sample animal';
    return [
      { ...t, linkedAnimalId: '', linkedBreedingId: '', linkedAnimalName: keptName, updatedAt: ts },
    ];
  });

  const nextCareLogs = snapshot.careLogs.flatMap((l) => {
    if (isSameSpecies(l.species, speciesName) && isSampleTestingId(l.id)) {
      removedTotalRecords++;
      return [];
    }
    if (!removedAnimalIds.has(l.animalId)) return [l];
    // The keeper's own care log on a sample animal: kept, unlinked, with the name in the note.
    keptAttachedRecords++;
    const note = `Sample animal: ${removedAnimalNames.get(l.animalId) || 'Deleted sample animal'} (removed)`;
    return [{ ...l, animalId: '', notes: l.notes ? `${l.notes}\n${note}` : note, updatedAt: ts }];
  });

  const nextShows = snapshot.shows
    .filter((s) => {
      const remove = isSameSpecies(s.species, speciesName) && isSampleTestingId(s.id);
      if (remove) removedTotalRecords++;
      return !remove;
    })
    .map((s) => {
      if (!isSameSpecies(s.species, speciesName)) return s;
      const filteredIds = s.enteredAnimalIds.filter((id) => !removedAnimalIds.has(id));
      if (filteredIds.length === s.enteredAnimalIds.length) return s;
      return { ...s, enteredAnimalIds: filteredIds, updatedAt: ts };
    });

  const removedFeedBatchIds = new Set<string>();
  const nextFeedBatches = (snapshot.feedBatches ?? []).filter((f) => {
    const remove = isSameSpecies(f.species, speciesName) && isSampleTestingId(f.id);
    if (remove) {
      removedFeedBatchIds.add(f.id);
      removedTotalRecords++;
    }
    return !remove;
  });

  const nextFeedAllocations = (snapshot.feedAllocations ?? []).flatMap((fa) => {
    if (isSameSpecies(fa.species, speciesName) && isSampleTestingId(fa.id)) {
      removedTotalRecords++;
      return [];
    }
    if (!removedFeedBatchIds.has(fa.feedBatchId)) return [fa];
    // The keeper's own allocation of a sample feed lot: kept, unlinked; the ledger says "Removed batch".
    keptAttachedRecords++;
    return [{ ...fa, feedBatchId: '', updatedAt: ts }];
  });

  const nextLedgerEntries = (snapshot.ledgerEntries ?? []).filter((le) => {
    const remove = isSameSpecies(le.species, speciesName) && isSampleTestingId(le.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextProcessingLogs = (snapshot.processingLogs ?? []).filter((pl) => {
    const remove = isSameSpecies(pl.species, speciesName) && isSampleTestingId(pl.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextYouthProjectBooks = (snapshot.youthProjectBooks ?? []).filter((yp) => {
    const remove = isSameSpecies(yp.species, speciesName) && isSampleTestingId(yp.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextClientContacts = (snapshot.clientContacts ?? []).filter((cc) => {
    const remove = isSameSpecies(cc.species, speciesName) && isSampleTestingId(cc.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextWaitlistEntries = (snapshot.waitlistEntries ?? []).filter((wl) => {
    const remove = isSameSpecies(wl.species, speciesName) && isSampleTestingId(wl.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextAnimalReservations = (snapshot.animalReservations ?? []).filter((ar) => {
    const remove = isSameSpecies(ar.species, speciesName) && isSampleTestingId(ar.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextWoolHarvests = (snapshot.woolHarvests ?? []).flatMap((wh) => {
    if (isSameSpecies(wh.species, speciesName) && isSampleTestingId(wh.id)) {
      removedTotalRecords++;
      return [];
    }
    if (!removedAnimalIds.has(wh.animalId)) return [wh];
    // The keeper's own fleece record on a sample animal: kept, unlinked, with the name in the note.
    keptAttachedRecords++;
    const note = `Sample animal: ${removedAnimalNames.get(wh.animalId) || 'Deleted sample animal'} (removed)`;
    return [{ ...wh, animalId: '', notes: wh.notes ? `${wh.notes}\n${note}` : note, updatedAt: ts }];
  });

  const nextMileageLogs = (snapshot.mileageLogs ?? []).filter((ml) => {
    const remove = isSameSpecies(ml.species, speciesName) && isSampleTestingId(ml.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextJournalEntries = (snapshot.journalEntries ?? []).filter((je) => {
    const remove = isSameSpecies(je.species, speciesName) && isSampleTestingId(je.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextJudgeClubs = (snapshot.judgeClubs ?? []).filter((jc) => {
    const remove = isSameSpecies(jc.species, speciesName) && isSampleTestingId(jc.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextJudgeAssignments = (snapshot.judgeAssignments ?? []).filter((ja) => {
    const remove = isSameSpecies(ja.species, speciesName) && isSampleTestingId(ja.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextJudgeExpenses = (snapshot.judgeExpenses ?? []).filter((jx) => {
    const remove = isSameSpecies(jx.species, speciesName) && isSampleTestingId(jx.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  return {
    nextSnapshot: {
      ...snapshot,
      animals: nextAnimals,
      animalPhotos: nextPhotos,
      cages: nextCages,
      breedings: nextBreedings,
      tasks: nextTasks,
      careLogs: nextCareLogs,
      shows: nextShows,
      feedBatches: nextFeedBatches,
      feedAllocations: nextFeedAllocations,
      ledgerEntries: nextLedgerEntries,
      processingLogs: nextProcessingLogs,
      youthProjectBooks: nextYouthProjectBooks,
      clientContacts: nextClientContacts,
      waitlistEntries: nextWaitlistEntries,
      animalReservations: nextAnimalReservations,
      woolHarvests: nextWoolHarvests,
      mileageLogs: nextMileageLogs,
      journalEntries: nextJournalEntries,
      judgeClubs: nextJudgeClubs,
      judgeAssignments: nextJudgeAssignments,
      judgeExpenses: nextJudgeExpenses,
    },
    removedAnimals: removedAnimalIds.size,
    removedTotalRecords,
    removedAnimalIds,
    clearedParentLinks,
    keptAttachedRecords,
    keptEditedAnimals,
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
  let removedTotalRecords = 0;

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

  const nextAnimals = snapshot.animals
    .filter((a) => {
      if (removedAnimalIds.has(a.id)) {
        removedTotalRecords++;
        return false;
      }
      return true;
    })
    .map((a) => {
      if (!isSameSpecies(a.species, speciesName)) return a;
      const clearSire = a.sireId && removedAnimalIds.has(a.sireId);
      const clearDam = a.damId && removedAnimalIds.has(a.damId);
      if (!clearSire && !clearDam) return a;
      return {
        ...a,
        sireId: clearSire ? '' : a.sireId,
        damId: clearDam ? '' : a.damId,
        updatedAt: ts,
      };
    });

  const nextPhotos = (snapshot.animalPhotos ?? []).filter((p) => {
    const remove =
      isSameSpecies(p.species, speciesName) &&
      (!isSampleTestingId(p.id) || removedAnimalIds.has(p.animalId));
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextCages = snapshot.cages.filter((c) => {
    const remove = isSameSpecies(c.species, speciesName) && !isSampleTestingId(c.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextBreedings = snapshot.breedings.filter((b) => {
    if (removedBreedingIds.has(b.id)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextTasks = snapshot.tasks.filter((t) => {
    const remove =
      isSameSpecies(t.species, speciesName) &&
      (!isSampleTestingId(t.id) ||
        removedAnimalIds.has(t.linkedAnimalId) ||
        removedBreedingIds.has(t.linkedBreedingId));
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextCareLogs = snapshot.careLogs.filter((l) => {
    const remove =
      isSameSpecies(l.species, speciesName) &&
      (!isSampleTestingId(l.id) || removedAnimalIds.has(l.animalId));
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextShows = snapshot.shows
    .filter((s) => {
      const remove = isSameSpecies(s.species, speciesName) && !isSampleTestingId(s.id);
      if (remove) removedTotalRecords++;
      return !remove;
    })
    .map((s) => {
      if (!isSameSpecies(s.species, speciesName)) return s;
      const filteredIds = s.enteredAnimalIds.filter((id) => !removedAnimalIds.has(id));
      if (filteredIds.length === s.enteredAnimalIds.length) return s;
      return { ...s, enteredAnimalIds: filteredIds, updatedAt: ts };
    });

  const removedFeedBatchIds = new Set<string>();
  const nextFeedBatches = (snapshot.feedBatches ?? []).filter((f) => {
    const remove = isSameSpecies(f.species, speciesName) && !isSampleTestingId(f.id);
    if (remove) {
      removedFeedBatchIds.add(f.id);
      removedTotalRecords++;
    }
    return !remove;
  });

  const nextFeedAllocations = (snapshot.feedAllocations ?? []).filter((fa) => {
    const remove =
      isSameSpecies(fa.species, speciesName) &&
      (!isSampleTestingId(fa.id) || removedFeedBatchIds.has(fa.feedBatchId));
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextLedgerEntries = (snapshot.ledgerEntries ?? []).filter((le) => {
    const remove = isSameSpecies(le.species, speciesName) && !isSampleTestingId(le.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextProcessingLogs = (snapshot.processingLogs ?? []).filter((pl) => {
    const remove = isSameSpecies(pl.species, speciesName) && !isSampleTestingId(pl.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextYouthProjectBooks = (snapshot.youthProjectBooks ?? []).filter((yp) => {
    const remove = isSameSpecies(yp.species, speciesName) && !isSampleTestingId(yp.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextClientContacts = (snapshot.clientContacts ?? []).filter((cc) => {
    const remove = isSameSpecies(cc.species, speciesName) && !isSampleTestingId(cc.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextWaitlistEntries = (snapshot.waitlistEntries ?? []).filter((wl) => {
    const remove = isSameSpecies(wl.species, speciesName) && !isSampleTestingId(wl.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextAnimalReservations = (snapshot.animalReservations ?? []).filter((ar) => {
    const remove = isSameSpecies(ar.species, speciesName) && !isSampleTestingId(ar.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextWoolHarvests = (snapshot.woolHarvests ?? []).filter((wh) => {
    const remove =
      (isSameSpecies(wh.species, speciesName) && !isSampleTestingId(wh.id)) ||
      removedAnimalIds.has(wh.animalId);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextMileageLogs = (snapshot.mileageLogs ?? []).filter((ml) => {
    const remove = isSameSpecies(ml.species, speciesName) && !isSampleTestingId(ml.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextJournalEntries = (snapshot.journalEntries ?? []).filter((je) => {
    const remove = isSameSpecies(je.species, speciesName) && !isSampleTestingId(je.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextJudgeClubs = (snapshot.judgeClubs ?? []).filter((jc) => {
    const remove = isSameSpecies(jc.species, speciesName) && !isSampleTestingId(jc.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextJudgeAssignments = (snapshot.judgeAssignments ?? []).filter((ja) => {
    const remove = isSameSpecies(ja.species, speciesName) && !isSampleTestingId(ja.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  const nextJudgeExpenses = (snapshot.judgeExpenses ?? []).filter((jx) => {
    const remove = isSameSpecies(jx.species, speciesName) && !isSampleTestingId(jx.id);
    if (remove) removedTotalRecords++;
    return !remove;
  });

  return {
    nextSnapshot: {
      ...snapshot,
      animals: nextAnimals,
      animalPhotos: nextPhotos,
      cages: nextCages,
      breedings: nextBreedings,
      tasks: nextTasks,
      careLogs: nextCareLogs,
      shows: nextShows,
      feedBatches: nextFeedBatches,
      feedAllocations: nextFeedAllocations,
      ledgerEntries: nextLedgerEntries,
      processingLogs: nextProcessingLogs,
      youthProjectBooks: nextYouthProjectBooks,
      clientContacts: nextClientContacts,
      waitlistEntries: nextWaitlistEntries,
      animalReservations: nextAnimalReservations,
      woolHarvests: nextWoolHarvests,
      mileageLogs: nextMileageLogs,
      journalEntries: nextJournalEntries,
      judgeClubs: nextJudgeClubs,
      judgeAssignments: nextJudgeAssignments,
      judgeExpenses: nextJudgeExpenses,
    },
    removedAnimals: removedAnimalIds.size,
    removedTotalRecords,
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
  let removedTotalRecords = 0;

  const nextAnimals = snapshot.animals.filter((a) => {
    if (isSameSpecies(a.species, speciesName)) {
      removedAnimalIds.add(a.id);
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextPhotos = (snapshot.animalPhotos ?? []).filter((p) => {
    if (isSameSpecies(p.species, speciesName) || removedAnimalIds.has(p.animalId)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextCages = snapshot.cages.filter((c) => {
    if (isSameSpecies(c.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextBreedings = snapshot.breedings.filter((b) => {
    if (isSameSpecies(b.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextTasks = snapshot.tasks.filter((t) => {
    if (isSameSpecies(t.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextCareLogs = snapshot.careLogs.filter((l) => {
    if (isSameSpecies(l.species, speciesName) || removedAnimalIds.has(l.animalId)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextShows = snapshot.shows.filter((s) => {
    if (isSameSpecies(s.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextFeedBatches = (snapshot.feedBatches ?? []).filter((f) => {
    if (isSameSpecies(f.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextFeedAllocations = (snapshot.feedAllocations ?? []).filter((fa) => {
    if (isSameSpecies(fa.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextLedgerEntries = (snapshot.ledgerEntries ?? []).filter((le) => {
    if (isSameSpecies(le.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextProcessingLogs = (snapshot.processingLogs ?? []).filter((pl) => {
    if (isSameSpecies(pl.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextYouthProjectBooks = (snapshot.youthProjectBooks ?? []).filter((yp) => {
    if (isSameSpecies(yp.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextClientContacts = (snapshot.clientContacts ?? []).filter((cc) => {
    if (isSameSpecies(cc.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextWaitlistEntries = (snapshot.waitlistEntries ?? []).filter((wl) => {
    if (isSameSpecies(wl.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextAnimalReservations = (snapshot.animalReservations ?? []).filter((ar) => {
    if (isSameSpecies(ar.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextWoolHarvests = (snapshot.woolHarvests ?? []).filter((wh) => {
    if (isSameSpecies(wh.species, speciesName) || removedAnimalIds.has(wh.animalId)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextMileageLogs = (snapshot.mileageLogs ?? []).filter((ml) => {
    if (isSameSpecies(ml.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextJournalEntries = (snapshot.journalEntries ?? []).filter((je) => {
    if (isSameSpecies(je.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextJudgeClubs = (snapshot.judgeClubs ?? []).filter((jc) => {
    if (isSameSpecies(jc.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextJudgeAssignments = (snapshot.judgeAssignments ?? []).filter((ja) => {
    if (isSameSpecies(ja.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  const nextJudgeExpenses = (snapshot.judgeExpenses ?? []).filter((jx) => {
    if (isSameSpecies(jx.species, speciesName)) {
      removedTotalRecords++;
      return false;
    }
    return true;
  });

  return {
    nextSnapshot: {
      ...snapshot,
      animals: nextAnimals,
      animalPhotos: nextPhotos,
      cages: nextCages,
      breedings: nextBreedings,
      tasks: nextTasks,
      careLogs: nextCareLogs,
      shows: nextShows,
      feedBatches: nextFeedBatches,
      feedAllocations: nextFeedAllocations,
      ledgerEntries: nextLedgerEntries,
      processingLogs: nextProcessingLogs,
      youthProjectBooks: nextYouthProjectBooks,
      clientContacts: nextClientContacts,
      waitlistEntries: nextWaitlistEntries,
      animalReservations: nextAnimalReservations,
      woolHarvests: nextWoolHarvests,
      mileageLogs: nextMileageLogs,
      journalEntries: nextJournalEntries,
      judgeClubs: nextJudgeClubs,
      judgeAssignments: nextJudgeAssignments,
      judgeExpenses: nextJudgeExpenses,
    },
    removedAnimals: removedAnimalIds.size,
    removedTotalRecords,
    removedAnimalIds,
  };
}

/**
 * Snapshot for a backup that excludes sample data. Removes sample animals (including any animal
 * with a sample parent) and the sample rows across every collection, keeping the keeper's own
 * records and species profiles.
 */
export function stripSampleDataFromSnapshot(snapshot: WorkspaceSnapshot): WorkspaceSnapshot {
  const speciesNames = new Set<string>();
  const push = (name: string | undefined) => {
    const trimmed = (name || '').trim();
    if (trimmed) speciesNames.add(trimmed);
  };
  for (const profile of snapshot.speciesProfiles) push(profile.name);
  for (const animal of snapshot.animals) push(animal.species);
  const collections: ReadonlyArray<readonly { species?: string }[]> = [
    snapshot.breedings,
    snapshot.cages,
    snapshot.tasks,
    snapshot.careLogs,
    snapshot.shows,
    snapshot.feedBatches ?? [],
    snapshot.feedAllocations ?? [],
    snapshot.ledgerEntries ?? [],
    snapshot.processingLogs ?? [],
    snapshot.youthProjectBooks ?? [],
    snapshot.clientContacts ?? [],
    snapshot.waitlistEntries ?? [],
    snapshot.animalReservations ?? [],
    snapshot.woolHarvests ?? [],
    snapshot.mileageLogs ?? [],
    snapshot.journalEntries ?? [],
    snapshot.judgeClubs ?? [],
    snapshot.judgeAssignments ?? [],
    snapshot.judgeExpenses ?? [],
  ];
  for (const rows of collections) for (const row of rows) push(row.species);
  let next = snapshot;
  for (const speciesName of speciesNames) {
    const result = purgeSpeciesTestingDataPure(next, speciesName);
    if (result.removedTotalRecords > 0 || result.clearedParentLinks > 0) {
      next = result.nextSnapshot;
    }
  }
  return next;
}
