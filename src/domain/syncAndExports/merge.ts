/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Merges a backup or another device's snapshot into the local herd without losing edits.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Snapshot merge logic moved verbatim out of `src/domain/syncAndExports.ts` (R10(a)); the barrel
 * re-exports `mergeWorkspaceSnapshots` at the same path.
 */

import {
  SpeciesProfile,
  WorkspaceSnapshot,
  normalizeBreedScheduleOverrides,
  normalizeTargetWeightCurve,
} from '../models';
import { sanitizeSpeciesMemo } from '../speciesMemo';
import {
  compareMergeRecords,
  countOrphanPhotos,
  mergeAnimalPhotosWithBlobPreservation,
  mergeByIdAndTimestamp,
} from './shared';

/** Counts of rows added, updated and skipped by a snapshot merge. */
interface SyncMergeReport {
  snapshot: WorkspaceSnapshot;
  animalsAdded: number;
  animalsUpdated: number;
  /** Rows the file held that the local copy beat, so the merge can say it kept them. */
  animalsKeptNewer: number;
  /** Matched animals whose file copy won, so the summary can name the animal and field. */
  w: string[];
  /** Rows whose breed spelling was folded into the barn's own spelling. */
  breedsFolded: number;
  photosMerged: number;
  breedingsMerged: number;
  tasksMerged: number;
  /** Photos in the merged snapshot whose animal is not in the merged herd. */
  orphanPhotoCount: number;
}

/**
 * Merges an incoming `WorkspaceSnapshot` (from a shared cloud folder or peer device)
 * into the local snapshot using deterministic UUID + ISO-8601 `updatedAt` resolution.
 */
/**
 * Clamps every incoming `updatedAt`/`memoUpdatedAt` stamp to now. A future-dated stamp
 * (year 9999, a wrong device clock, a crafted file) would otherwise win this merge and
 * every later one, silently discarding every real local edit forever. Clamped to the
 * merge instant, the row can still win once, and the next real edit beats it.
 */
function clampFutureStamps(incoming: WorkspaceSnapshot): WorkspaceSnapshot {
  const nowIso = new Date().toISOString();
  const fix = (record: Record<string, unknown>) => {
    for (const key of ['updatedAt', 'memoUpdatedAt']) {
      if (typeof record[key] === 'string' && (record[key] as string) > nowIso) {
        record = { ...record, [key]: nowIso };
      }
    }
    return record;
  };
  return Object.fromEntries(
    Object.entries(incoming).map(([key, value]) => [
      key,
      Array.isArray(value)
        ? value.map((item) => (item && typeof item === 'object' ? fix(item) : item))
        : value && typeof value === 'object'
          ? fix(value as Record<string, unknown>)
          : value,
    ])
  ) as WorkspaceSnapshot;
}

export function mergeWorkspaceSnapshots(
  local: WorkspaceSnapshot,
  incomingRaw: WorkspaceSnapshot
): SyncMergeReport {
  const incoming = clampFutureStamps(incomingRaw);
  const settings =
    incoming.settings && compareMergeRecords(
      { ...incoming.settings, id: 'settings' },
      { ...local.settings, id: 'settings' }
    ) > 0
      ? incoming.settings
      : local.settings;

  // Merge species profiles by case-insensitive species name first, then ID,
  // while preserving whichever side has the newest memo pad edit.
  const speciesByName = new Map<string, SpeciesProfile>();
  for (const sp of local.speciesProfiles) {
    speciesByName.set(sp.name.trim().toLowerCase(), {
      ...sp,
      memoText: sanitizeSpeciesMemo(sp.memoText),
      memoUpdatedAt: typeof sp.memoUpdatedAt === 'string' ? sp.memoUpdatedAt : '',
      breedOverrides: normalizeBreedScheduleOverrides(sp.breedOverrides),
      targetWeightCurve: normalizeTargetWeightCurve(sp.targetWeightCurve),
    });
  }
  for (const incSp of incoming.speciesProfiles) {
    const key = incSp.name.trim().toLowerCase();
    const prev = speciesByName.get(key);
    const cleanIncText = sanitizeSpeciesMemo(incSp.memoText);
    const cleanIncMemoTs = typeof incSp.memoUpdatedAt === 'string' ? incSp.memoUpdatedAt : '';
    const cleanIncOverrides = normalizeBreedScheduleOverrides(incSp.breedOverrides);
    const cleanIncTargetCurve = normalizeTargetWeightCurve(incSp.targetWeightCurve);

    if (!prev) {
      speciesByName.set(key, {
        ...incSp,
        memoText: cleanIncText,
        memoUpdatedAt: cleanIncMemoTs,
        breedOverrides: cleanIncOverrides,
        targetWeightCurve: cleanIncTargetCurve,
      });
      continue;
    }

    const prevText = sanitizeSpeciesMemo(prev.memoText);
    const prevMemoTs = typeof prev.memoUpdatedAt === 'string' ? prev.memoUpdatedAt : '';
    const pickIncomingMemo =
      (cleanIncMemoTs && (!prevMemoTs || cleanIncMemoTs > prevMemoTs)) ||
      (cleanIncMemoTs === prevMemoTs && cleanIncText > prevText);

    const winnerMemo = pickIncomingMemo
      ? { memoText: cleanIncText, memoUpdatedAt: cleanIncMemoTs }
      : { memoText: prevText, memoUpdatedAt: prevMemoTs };

    // Same species, different ids: the smaller id wins on both devices, or each
    // side keeps its own and the profiles never converge.
    const convergedSpeciesId = prev.id < incSp.id ? prev.id : incSp.id;
    if (compareMergeRecords(incSp, prev) > 0) {
      speciesByName.set(key, {
        ...incSp,
        id: convergedSpeciesId,
        ...winnerMemo,
        breedOverrides: cleanIncOverrides,
        targetWeightCurve:
          cleanIncTargetCurve.length > 0
            ? cleanIncTargetCurve
            : normalizeTargetWeightCurve(prev.targetWeightCurve),
      });
    } else {
      speciesByName.set(key, {
        ...prev,
        id: convergedSpeciesId,
        ...winnerMemo,
        targetWeightCurve:
          normalizeTargetWeightCurve(prev.targetWeightCurve).length > 0
            ? normalizeTargetWeightCurve(prev.targetWeightCurve)
            : cleanIncTargetCurve,
      });
    }
  }

  // One breed spelled two ways ("New Zealand Red" and "new zealand RED") grew a second row in the
  // breed list, and nothing said why. A merge folds both sides to one canonical spelling (below);
  // a replace keeps the file's words, because the file is the whole workspace.
  const breedSpellings = new Map<string, string>();
  const breedVariants = new Map<string, Set<string>>();
  for (const a of [...local.animals, ...incoming.animals]) {
    const breed = a.breed.trim();
    if (!breed) continue;
    const key = `${a.species.trim().toLowerCase()}|${breed.toLowerCase()}`;
    const variants = breedVariants.get(key) ?? new Set<string>();
    variants.add(breed);
    breedVariants.set(key, variants);
    const current = breedSpellings.get(key);
    // Smallest spelling (code-unit order) on both devices: adopting the local
    // spelling made the result depend on merge direction forever.
    if (!current || breed < current) breedSpellings.set(key, breed);
  }
  // The toast says "N breed spelling(s) folded", so count spellings, not animals.
  const breedsFolded = [...breedVariants.values()].filter((v) => v.size > 1).length;
  const foldBreed = <T extends { species: string; breed: string }>(a: T): T => {
    const canonical = breedSpellings.get(`${a.species.trim().toLowerCase()}|${a.breed.trim().toLowerCase()}`);
    return canonical && canonical !== a.breed ? { ...a, breed: canonical } : a;
  };
  const localAnimals = local.animals.map(foldBreed);
  const incomingAnimals = incoming.animals.map(foldBreed);

  const w: string[] = [];
  const animalsRes = mergeByIdAndTimestamp(localAnimals, incomingAnimals, (inc) => {
    w.push(inc.id);
  });
  const animalPhotosRes = mergeAnimalPhotosWithBlobPreservation(
    local.animalPhotos ?? [],
    incoming.animalPhotos ?? []
  );
  const cagesRes = mergeByIdAndTimestamp(local.cages, incoming.cages);
  const breedingsRes = mergeByIdAndTimestamp(local.breedings, incoming.breedings);
  const tasksRes = mergeByIdAndTimestamp(local.tasks, incoming.tasks);
  const careLogsRes = mergeByIdAndTimestamp(local.careLogs, incoming.careLogs);
  const showsRes = mergeByIdAndTimestamp(local.shows, incoming.shows);
  const feedBatchesRes = mergeByIdAndTimestamp(
    local.feedBatches ?? [],
    incoming.feedBatches ?? []
  );
  const feedAllocationsRes = mergeByIdAndTimestamp(
    local.feedAllocations ?? [],
    incoming.feedAllocations ?? []
  );
  const ledgerEntriesRes = mergeByIdAndTimestamp(
    local.ledgerEntries ?? [],
    incoming.ledgerEntries ?? []
  );
  const processingLogsRes = mergeByIdAndTimestamp(
    local.processingLogs ?? [],
    incoming.processingLogs ?? []
  );
  const youthBooksRes = mergeByIdAndTimestamp(
    local.youthProjectBooks ?? [],
    incoming.youthProjectBooks ?? []
  );
  const clientContactsRes = mergeByIdAndTimestamp(
    local.clientContacts ?? [],
    incoming.clientContacts ?? []
  );
  const waitlistEntriesRes = mergeByIdAndTimestamp(
    local.waitlistEntries ?? [],
    incoming.waitlistEntries ?? []
  );
  const animalReservationsRes = mergeByIdAndTimestamp(
    local.animalReservations ?? [],
    incoming.animalReservations ?? []
  );
  const woolHarvestsRes = mergeByIdAndTimestamp(
    local.woolHarvests ?? [],
    incoming.woolHarvests ?? []
  );
  const mileageLogsRes = mergeByIdAndTimestamp(
    local.mileageLogs ?? [],
    incoming.mileageLogs ?? []
  );
  const journalEntriesRes = mergeByIdAndTimestamp(
    local.journalEntries ?? [],
    incoming.journalEntries ?? []
  );
  const judgeClubsRes = mergeByIdAndTimestamp(
    local.judgeClubs ?? [],
    incoming.judgeClubs ?? []
  );
  const judgeAssignmentsRes = mergeByIdAndTimestamp(
    local.judgeAssignments ?? [],
    incoming.judgeAssignments ?? []
  );
  const judgeExpensesRes = mergeByIdAndTimestamp(
    local.judgeExpenses ?? [],
    incoming.judgeExpenses ?? []
  );

  const sortedSpecies = Array.from(speciesByName.values())
    .sort((a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999) || a.name.localeCompare(b.name))
    .map((sp, idx) => ({ ...sp, sortOrder: idx }));

  return {
    snapshot: {
      settings,
      speciesProfiles: sortedSpecies,
      animals: animalsRes.merged,
      animalPhotos: animalPhotosRes.merged,
      cages: cagesRes.merged,
      breedings: breedingsRes.merged,
      tasks: tasksRes.merged,
      careLogs: careLogsRes.merged,
      shows: showsRes.merged,
      feedBatches: feedBatchesRes.merged,
      feedAllocations: feedAllocationsRes.merged,
      ledgerEntries: ledgerEntriesRes.merged,
      processingLogs: processingLogsRes.merged,
      youthProjectBooks: youthBooksRes.merged,
      clientContacts: clientContactsRes.merged,
      waitlistEntries: waitlistEntriesRes.merged,
      animalReservations: animalReservationsRes.merged,
      woolHarvests: woolHarvestsRes.merged,
      mileageLogs: mileageLogsRes.merged,
      journalEntries: journalEntriesRes.merged,
      judgeClubs: judgeClubsRes.merged,
      judgeAssignments: judgeAssignmentsRes.merged,
      judgeExpenses: judgeExpensesRes.merged,
    },
    animalsAdded: animalsRes.added,
    animalsUpdated: animalsRes.updated,
    animalsKeptNewer: animalsRes.kept,
    w,
    breedsFolded,
    photosMerged: animalPhotosRes.added + animalPhotosRes.updated,
    breedingsMerged: breedingsRes.added + breedingsRes.updated,
    tasksMerged: tasksRes.added + tasksRes.updated,
    orphanPhotoCount: countOrphanPhotos(animalsRes.merged, animalPhotosRes.merged),
  };
}
