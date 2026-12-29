/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Merges a restored cold-store bundle back into the live snapshot and rebuilds bundles on export.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure snapshot merge helpers for restored bundles and export re-packaging.
 */

import { sanitizeColdKey } from '../inputSanitization';
import { Animal, AnimalPhoto, CareLog, isSameSpecies, nowIsoUtc, PREDEFINED_SPECIES_PRESETS, WorkspaceSnapshot } from '../models';
import { UnpackedColdStoreBundle, ColdStoreIndexEntry, buildColdStoreBundle } from './coldStoreBundle';

export function mergeRestoredBundleIntoSnapshot(
  current: WorkspaceSnapshot,
  bundle: UnpackedColdStoreBundle,
  options: { restoreToActiveStatus?: boolean } = {}
): {
  nextSnapshot: WorkspaceSnapshot;
  restoredAnimalCount: number;
  restoredPhotoCount: number;
  restoredCareLogCount: number;
  /** Records kept because their id already exists outside this archive (live edits win). */
  skippedAnimalCount: number;
  skippedPhotoCount: number;
  skippedCareLogCount: number;
  skippedConflictCount: number;
  /** One sentence for the keeper naming the archive's photo rows that were refused, or an empty string. */
  refusedPhotoNote: string;
} {
  const ts = nowIsoUtc();
  const animalMap = new Map<string, Animal>(current.animals.map((a) => [a.id, a]));
  let restoredAnimalCount = 0;
  let skippedAnimalCount = 0;
  const restoredAnimalIds = new Set<string>();

  for (const rawAnimal of bundle.animals) {
    // Only the stripped stub this archive left behind may be replaced. A live animal that shares
    // the id is newer than the bundle, so restoring must never revert it silently.
    const existingAnimal = animalMap.get(rawAnimal.id);
    if (existingAnimal && existingAnimal.offloadedColdKey !== bundle.coldKey) {
      skippedAnimalCount += 1;
      continue;
    }
    const restored: Animal = {
      ...rawAnimal,
      status: options.restoreToActiveStatus ? 'Active' : rawAnimal.status,
      archived: options.restoreToActiveStatus ? false : rawAnimal.archived,
      offloadedColdKey: undefined,
      offloadedAtIso: undefined,
      updatedAt: ts,
    };
    // Ensure a missing species profile doesn't orphan the restored animal
    animalMap.set(restored.id, restored);
    restoredAnimalIds.add(restored.id);
    restoredAnimalCount++;
  }

  const photoMap = new Map<string, AnimalPhoto>(
    (current.animalPhotos ?? []).map((p) => [p.id, p])
  );
  let restoredPhotoCount = 0;
  let skippedPhotoCount = 0;
  for (const p of bundle.animalPhotos) {
    // Offloading removes a bundle's photos, so an id that still exists belongs to live data.
    if (photoMap.has(p.id)) {
      skippedPhotoCount += 1;
      continue;
    }
    photoMap.set(p.id, p);
    restoredPhotoCount++;
  }

  const logMap = new Map<string, CareLog>(current.careLogs.map((l) => [l.id, l]));
  let restoredCareLogCount = 0;
  let skippedCareLogCount = 0;
  for (const l of bundle.careLogs) {
    if (logMap.has(l.id)) {
      skippedCareLogCount += 1;
      continue;
    }
    logMap.set(l.id, l);
    restoredCareLogCount++;
  }

  // Reconcile speciesProfiles if an archived animal's species was previously deleted
  const nextSpecies = [...current.speciesProfiles];
  for (const a of bundle.animals) {
    if (!restoredAnimalIds.has(a.id)) continue;
    if (!nextSpecies.some((sp) => isSameSpecies(sp.name, a.species))) {
      const preset = PREDEFINED_SPECIES_PRESETS.find((p) => isSameSpecies(p.name, a.species));
      if (preset) {
        nextSpecies.push({
          ...preset,
          sortOrder: nextSpecies.length,
          createdAt: ts,
          updatedAt: ts,
        });
      }
    }
  }

  // The keeper is told which photo rows the archive named but could not supply. Silence here is how a
  // renamed note or a missing file used to disappear from a restore without a word.
  const refusedRows = bundle.refusedPhotos ?? [];
  const refusedPhotoNote = refusedRows.length
    ? ` ${refusedRows.length} photo file(s) named in ${refusedRows[0].fileName} were left out because they are missing or are not readable images (${refusedRows
        .slice(0, 3)
        .map((r) => r.archivePath)
        .join(', ')}${refusedRows.length > 3 ? ', and more' : ''}); every other record was restored.`
    : '';

  return {
    nextSnapshot: {
      ...current,
      speciesProfiles: nextSpecies,
      animals: Array.from(animalMap.values()),
      animalPhotos: Array.from(photoMap.values()),
      careLogs: Array.from(logMap.values()),
    },
    restoredAnimalCount,
    restoredPhotoCount,
    restoredCareLogCount,
    skippedAnimalCount,
    skippedPhotoCount,
    skippedCareLogCount,
    skippedConflictCount: skippedAnimalCount + skippedPhotoCount + skippedCareLogCount,
    refusedPhotoNote,
  };
}

/** One cold-store bundle rebuilt from offloaded records a backup file carried. */

export interface RebuiltColdStoreBundle {
  indexEntry: ColdStoreIndexEntry;
  zipBytes: Uint8Array;
}

/**
 * Rebuilds cold-store bundles for the offloaded animals a restored backup carries.
 *
 * A backup file holds each offloaded animal as a full record with its cold-store flag, its photos
 * and its care logs. Writing that record straight into the active workspace turned it into an
 * ordinary Archived animal and left the Offloaded animals store empty. This rebuilds one bundle per
 * original `offloadedColdKey`, keeping the original key and offload time, and returns the workspace
 * with those records back in the cold store and its photos and care logs removed from the herd.
 * Animals another animal's pedigree still points at stay behind as lightweight pedigree stubs, the
 * same way an offload leaves them.
 */
export function rebuildColdStoreBundlesFromRestoredSnapshot(
  snapshot: WorkspaceSnapshot
): { snapshot: WorkspaceSnapshot; bundles: RebuiltColdStoreBundle[]; animalCount: number } {
  const idsByKey = new Map<string, string[]>();
  for (const animal of snapshot.animals) {
    const key = sanitizeColdKey(animal.offloadedColdKey);
    if (!key) continue;
    const ids = idsByKey.get(key);
    if (ids) ids.push(animal.id);
    else idsByKey.set(key, [animal.id]);
  }
  if (idsByKey.size === 0) return { snapshot, bundles: [], animalCount: 0 };

  let current = snapshot;
  const bundles: RebuiltColdStoreBundle[] = [];
  let animalCount = 0;
  for (const [coldKey, ids] of idsByKey) {
    const first = snapshot.animals.find((a) => a.id === ids[0]);
    const createdAtIso = first?.offloadedAtIso || nowIsoUtc();
    const built = buildColdStoreBundle(current, ids, createdAtIso, { coldKey });
    current = built.nextActiveSnapshot;
    bundles.push({ indexEntry: built.indexEntry, zipBytes: built.zipBytes });
    animalCount += built.indexEntry.animalCount;
  }
  return { snapshot: current, bundles, animalCount };
}

interface ColdStoreExportMergeResult {
  snapshot: WorkspaceSnapshot;
  /** Cold-store animals written into the export (new records, or full records replacing a stub). */
  coldAnimalCount: number;
  coldPhotoCount: number;
  coldCareLogCount: number;
  /** Bundle animals whose id already holds a live, non-cold-store record; the live copy wins. */
  skippedLiveConflictCount: number;
}

/**
 * Adds the cold-store bundles to a workspace snapshot for an export.
 *
 * A complete backup must hold every record the app holds, including animals and photos that were
 * offloaded to the cold store. Each cold-store animal keeps its own id, its ARBA registration
 * number, its status and its cold-store flag (`offloadedColdKey` / `offloadedAtIso`), and its
 * photos and care logs travel beside it. The live snapshot is never mutated. A live animal that
 * already shares an id and is not a stub of this bundle is kept as it is, the same rule the
 * restore path uses.
 */
export function mergeColdStoreBundlesIntoExportSnapshot(
  snapshot: WorkspaceSnapshot,
  bundles: readonly UnpackedColdStoreBundle[]
): ColdStoreExportMergeResult {
  const animalMap = new Map<string, Animal>(snapshot.animals.map((a) => [a.id, a]));
  const photoMap = new Map<string, AnimalPhoto>((snapshot.animalPhotos ?? []).map((p) => [p.id, p]));
  const logMap = new Map<string, CareLog>(snapshot.careLogs.map((l) => [l.id, l]));
  let coldAnimalCount = 0;
  let coldPhotoCount = 0;
  let coldCareLogCount = 0;
  let skippedLiveConflictCount = 0;

  for (const bundle of bundles) {
    for (const animal of bundle.animals) {
      const existing = animalMap.get(animal.id);
      if (existing && existing.offloadedColdKey !== bundle.coldKey) {
        skippedLiveConflictCount += 1;
        continue;
      }
      animalMap.set(animal.id, {
        ...animal,
        offloadedColdKey: bundle.coldKey,
        offloadedAtIso: bundle.createdAtIso,
      });
      coldAnimalCount += 1;
    }
    for (const photo of bundle.animalPhotos) {
      if (photoMap.has(photo.id)) continue;
      photoMap.set(photo.id, photo);
      coldPhotoCount += 1;
    }
    for (const log of bundle.careLogs) {
      if (logMap.has(log.id)) continue;
      logMap.set(log.id, log);
      coldCareLogCount += 1;
    }
  }

  return {
    snapshot:
      coldAnimalCount === 0 && coldPhotoCount === 0 && coldCareLogCount === 0
        ? snapshot
        : {
            ...snapshot,
            animals: Array.from(animalMap.values()),
            animalPhotos: Array.from(photoMap.values()),
            careLogs: Array.from(logMap.values()),
          },
    coldAnimalCount,
    coldPhotoCount,
    coldCareLogCount,
    skippedLiveConflictCount,
  };
}

