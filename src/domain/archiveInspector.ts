/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Looks inside a backup file before you restore it, so you can see what is there without replacing your current data.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Pre-Restore Archive Inspector (`src/domain/archiveInspector.ts`).
 *
 * Dry-run parses backup `.ZIP`, `.JSON`, or decoded `.SQLITE` snapshots BEFORE committing
 * any database writes so breeders can verify exact species counts, photo byte sizes,
 * detected tattoo/sex conflicts, and replace-vs-merge impact first.
 */

import { analyzeWorkspaceAnimalConflicts } from './animalConflicts';
import { ParsedBackupArchive } from './backupArchive';
import { analyzeWorkspaceDataHealth } from './dataHealthCheck';
import { estimateDataUrlByteLength } from './imageOptimizationSpec';
import { partitionIdentifiableImportedAnimals } from './importedAnimalCompleteness';
import {
  WorkspaceSnapshot,
  CURRENT_BACKUP_SCHEMA_VERSION,
  isAnimalArchived,
  isSameSpecies,
} from './models';
import { computeCollectionSetImpact } from '@engine/primitives/genericSync';

interface ArchiveSpeciesSummaryItem {
  species: string;
  animalCount: number;
  photoCount: number;
  photoBytes: number;
}

interface RestoreDroppedAnimal {
  id: string;
  name: string;
  registrationNumber: string;
}

export interface PreRestoreArchiveInspection {
  fileName: string;
  sourceFormat: 'json' | 'zip' | 'sqlite';
  isPhotosOnly: boolean;
  encrypted: boolean;
  schemaVersion: number;
  workspaceName: string;
  updatedAtIso: string;
  animalCount: number;
  activeAnimalCount: number;
  archivedAnimalCount: number;
  /** Records the file marks as offloaded to the cold store; they restore there, not to Herd. */
  offloadedAnimalCount?: number;
  breedingCount: number;
  taskCount: number;
  cageCount: number;
  careLogCount: number;
  showCount: number;
  feedBatchCount: number;
  feedAllocationCount: number;
  ledgerEntryCount: number;
  processingLogCount: number;
  youthProjectBookCount: number;
  photoCount: number;
  photoBytes: number;
  speciesBreakdown: ArchiveSpeciesSummaryItem[];
  duplicateTattooCount: number;
  parentSexMismatchCount: number;
  healthIssueCount: number;
  /** One plain line per health check that found something, largest count first. Empty when nothing was found. */
  healthIssueLines?: string[];
  /** Dates saved before the animal or parent birth date, named for the keeper; the data stays. */
  preBirthDateWarnings: string[];
  /** Keeper-facing warnings carried by the file reader, shown before the confirm button. */
  fileWarnings?: string[];
  /** 'single-animal' when the file marks itself as an Animal Transfer File, else null. */
  transferShape?: 'single-animal' | null;
  replaceImpact: {
    currentAnimalCount: number;
    currentActiveAnimalCount: number;
    currentArchivedAnimalCount: number;
    currentPhotoCount: number;
    netAnimalDelta: number;
    currentAnimalsNotInIncoming: number;
    /** Local records not in the incoming file: breedings, tasks, photos, shows. */
    lost?: readonly [number, number, number, number];
    /** The local animals this replace will drop, in the order the workspace holds them. */
    droppedAnimals: RestoreDroppedAnimal[];
  } | null;
  mergeImpact: {
    newAnimalsToAdd: number;
    existingAnimalsMatched: number;
    /** Matched animals whose file copy wins the merge and replaces the copy here. */
    matchedAnimalsToReplace?: number;
    /** Matched animals whose copy here wins; the file copy is dropped. */
    matchedAnimalsKept?: number;
    newPhotosToAdd: number;
    existingPhotosMatched: number;
    /** File names of the incoming photos that already exist in the current workspace. */
    matchedPhotoNames?: string[];
  } | null;
}

function computePhotoPayloadBytes(
  photos: WorkspaceSnapshot['animalPhotos']
): number {
  let sum = 0;
  for (const p of photos ?? []) {
    sum +=
      p.storedBytes > 0
        ? p.storedBytes
        : p.dataUrl
        ? estimateDataUrlByteLength(p.dataUrl)
        : 0;
  }
  return sum;
}

export function inspectSnapshotBeforeRestorePure(
  incoming: WorkspaceSnapshot,
  current?: WorkspaceSnapshot | null,
  options?: {
    fileName?: string;
    sourceFormat?: 'json' | 'zip' | 'sqlite';
    schemaVersion?: number;
    encrypted?: boolean;
    defaultWorkspaceName?: string;
    transferShape?: 'single-animal' | null;
    fileWarnings?: string[];
  }
): PreRestoreArchiveInspection {
  const photos = incoming.animalPhotos ?? [];
  const photoBytes = computePhotoPayloadBytes(photos);
  // The count the keeper reads is animals that can actually land: duplicate
  // ids collapse to one record and a record with no name/tattoo is skipped.
  const identifiable = partitionIdentifiableImportedAnimals(incoming.animals);
  const uniqueInstallable = Array.from(
    new Map(identifiable.kept.map((a) => [a.id, a])).values()
  );
  const duplicateIdCount = identifiable.kept.length - uniqueInstallable.length;
  const honestyWarnings: string[] = [];
  if (duplicateIdCount > 0) {
    honestyWarnings.push(
      `${duplicateIdCount} duplicate animal record(s) in the file share an id with another record; only one copy of each can land.`
    );
  }
  if (identifiable.skipped.length > 0) {
    honestyWarnings.push(
      `${identifiable.skipped.length} animal record(s) in the file have no name or a tattoo and will be skipped.`
    );
  }

  const speciesMap = new Map<string, ArchiveSpeciesSummaryItem>();
  const touchSpecies = (rawName: string | undefined): ArchiveSpeciesSummaryItem => {
    const clean = (rawName || 'Unspecified').trim() || 'Unspecified';
    const key = clean.toLowerCase();
    const existing = speciesMap.get(key);
    if (existing) return existing;
    const item: ArchiveSpeciesSummaryItem = {
      species: clean,
      animalCount: 0,
      photoCount: 0,
      photoBytes: 0,
    };
    speciesMap.set(key, item);
    return item;
  };

  for (const sp of incoming.speciesProfiles) {
    touchSpecies(sp.name);
  }
  let archivedAnimalCount = 0;
  let offloadedAnimalCount = 0;
  for (const animal of uniqueInstallable) {
    const bucket = touchSpecies(animal.species);
    bucket.animalCount += 1;
    if (animal.offloadedColdKey) offloadedAnimalCount += 1;
    if (isAnimalArchived(animal)) archivedAnimalCount += 1;
  }
  for (const photo of photos) {
    const bucket = touchSpecies(photo.species);
    bucket.photoCount += 1;
    bucket.photoBytes +=
      photo.storedBytes > 0
        ? photo.storedBytes
        : photo.dataUrl
        ? estimateDataUrlByteLength(photo.dataUrl)
        : 0;
  }

  const speciesBreakdown = Array.from(speciesMap.values())
    .filter((item) => item.animalCount > 0 || item.photoCount > 0)
    .sort(
      (a, b) =>
        b.animalCount - a.animalCount ||
        b.photoCount - a.photoCount ||
        a.species.localeCompare(b.species)
    );

  const conflictMap = analyzeWorkspaceAnimalConflicts(incoming.animals);
  let duplicateTattooCount = 0;
  let parentSexMismatchCount = 0;
  for (const summary of conflictMap.values()) {
    if (!summary.hasActiveConflict) continue;
    if (summary.activeKinds.includes('duplicate_tattoo')) duplicateTattooCount += 1;
    if (summary.activeKinds.includes('parent_sex_mismatch')) parentSexMismatchCount += 1;
  }

  const healthReport = analyzeWorkspaceDataHealth(incoming);
  // Only the pre-birth date-order findings carry named examples.
  const preBirthDateWarnings = healthReport.issues.flatMap((issue) => issue.examples ?? []);

  let replaceImpact: PreRestoreArchiveInspection['replaceImpact'] = null;
  let mergeImpact: PreRestoreArchiveInspection['mergeImpact'] = null;

  if (current) {
    // The preview must promise what the importer will actually install: the merge path skips a
    // record with no name and no tattoo, so those ids are not "new animals to add".
    const installableIncomingAnimals = uniqueInstallable;
    const currentPhotos = current.animalPhotos ?? [];
    const animalImpact = computeCollectionSetImpact(
      installableIncomingAnimals.map((a) => a.id),
      current.animals.map((a) => a.id)
    );
    const photoImpact = computeCollectionSetImpact(
      photos.map((p) => p.id),
      currentPhotos.map((p) => p.id)
    );

    const incomingAnimalIds = new Set(installableIncomingAnimals.map((a) => a.id));
    const droppedAnimalIds = new Set<string>();
    const droppedAnimals: RestoreDroppedAnimal[] = [];
    for (const animal of current.animals) {
      if (incomingAnimalIds.has(animal.id) || droppedAnimalIds.has(animal.id)) continue;
      droppedAnimalIds.add(animal.id);
      droppedAnimals.push({
        id: animal.id,
        name:
          (animal.name || '').trim() ||
          (animal.tattoo || '').trim() ||
          'Unnamed animal',
        registrationNumber: (animal.registrationNumber || '').trim(),
      });
    }

    const currentArchivedAnimalCount = current.animals.filter((animal) =>
      isAnimalArchived(animal)
    ).length;
    const countLocalOnly = (cur: { id: string }[], inc: { id: string }[]) => {
      const ids = new Set(inc.map((r) => r.id));
      return cur.filter((r) => !ids.has(r.id)).length;
    };
    const lost = [
      countLocalOnly(current.breedings, incoming.breedings),
      countLocalOnly(current.tasks, incoming.tasks),
      photoImpact.currentOnlyCount,
      countLocalOnly(current.shows, incoming.shows),
    ] as const;
    replaceImpact = {
      currentAnimalCount: current.animals.length,
      currentActiveAnimalCount: current.animals.length - currentArchivedAnimalCount,
      currentArchivedAnimalCount,
      currentPhotoCount: currentPhotos.length,
      netAnimalDelta: uniqueInstallable.length - current.animals.length,
      currentAnimalsNotInIncoming: animalImpact.currentOnlyCount,
      ...(lost.some((n) => n > 0) ? { lost } : {}),
      droppedAnimals,
    };

    const currentPhotoIdSet = new Set(currentPhotos.map((p) => p.id));
    const matchedPhotoNames = photos
      .filter((p) => currentPhotoIdSet.has(p.id))
      .map((p) => p.originalFileName || p.id);

    const currentById = new Map(current.animals.map((a) => [a.id, a]));
    let matchedAnimalsToReplace = 0;
    let matchedAnimalsKept = 0;
    for (const inc of installableIncomingAnimals) {
      const cur = currentById.get(inc.id);
      if (!cur) continue;
      const revInc = typeof inc._rev === 'number' && Number.isFinite(inc._rev) ? inc._rev : 0;
      const revCur = typeof cur._rev === 'number' && Number.isFinite(cur._rev) ? cur._rev : 0;
      const fileWins =
        revInc !== revCur ? revInc > revCur : (inc.updatedAt || '') > (cur.updatedAt || '');
      if (fileWins) matchedAnimalsToReplace++;
      else matchedAnimalsKept++;
    }
    mergeImpact = {
      newAnimalsToAdd: animalImpact.newIncomingCount,
      existingAnimalsMatched: animalImpact.matchedExistingCount,
      matchedAnimalsToReplace,
      matchedAnimalsKept,
      newPhotosToAdd: photoImpact.newIncomingCount,
      existingPhotosMatched: photoImpact.matchedExistingCount,
      matchedPhotoNames,
    };
  }

  return {
    fileName: options?.fileName || 'backup',
    sourceFormat: options?.sourceFormat || 'json',
    isPhotosOnly: false,
    encrypted: Boolean(options?.encrypted),
    schemaVersion: options?.schemaVersion ?? CURRENT_BACKUP_SCHEMA_VERSION,
    workspaceName: incoming.settings.workspaceName || options?.defaultWorkspaceName || 'The Free Pedigree Project',
    updatedAtIso: incoming.settings.updatedAt || '',
    animalCount: uniqueInstallable.length,
    activeAnimalCount: Math.max(0, uniqueInstallable.length - archivedAnimalCount),
    archivedAnimalCount,
    offloadedAnimalCount,
    breedingCount: incoming.breedings.length,
    taskCount: incoming.tasks.length,
    cageCount: incoming.cages.length,
    careLogCount: incoming.careLogs.length,
    showCount: incoming.shows.length,
    feedBatchCount: (incoming.feedBatches ?? []).length,
    feedAllocationCount: (incoming.feedAllocations ?? []).length,
    ledgerEntryCount: (incoming.ledgerEntries ?? []).length,
    processingLogCount: (incoming.processingLogs ?? []).length,
    youthProjectBookCount: (incoming.youthProjectBooks ?? []).length,
    photoCount: photos.length,
    photoBytes,
    speciesBreakdown,
    duplicateTattooCount,
    parentSexMismatchCount,
    healthIssueCount: healthReport.totalIssueCount,
    healthIssueLines: healthReport.issues
      .filter((issue) => issue.count > 0)
      .sort((a, b) => b.count - a.count)
      .map((issue) => issue.title),
    preBirthDateWarnings,
    fileWarnings: [...(options?.fileWarnings ?? []), ...honestyWarnings],
    transferShape: options?.transferShape ?? null,
    replaceImpact,
    mergeImpact,
  };
}

export function inspectParsedArchiveBeforeRestorePure(
  parsed: ParsedBackupArchive,
  current?: WorkspaceSnapshot | null,
  options?: {
    fileName?: string;
    encrypted?: boolean;
    defaultWorkspaceName?: string;
    defaultPhotosOnlyName?: string;
    /** The schema the file itself declared, so the screen reports the file rather than this build. */
    schemaVersion?: number;
  }
): PreRestoreArchiveInspection {
  if (parsed.kind === 'full_snapshot') {
    return inspectSnapshotBeforeRestorePure(parsed.snapshot, current, {
      fileName: options?.fileName,
      sourceFormat: parsed.sourceFormat,
      encrypted: options?.encrypted,
      defaultWorkspaceName: options?.defaultWorkspaceName,
      schemaVersion: options?.schemaVersion ?? parsed.declaredSchemaVersion ?? undefined,
      transferShape: parsed.transferShape ?? null,
      fileWarnings: parsed.readWarnings ?? [],
    });
  }

  const photos = parsed.photos;
  const photoBytes = computePhotoPayloadBytes(photos);
  const speciesMap = new Map<string, ArchiveSpeciesSummaryItem>();
  for (const photo of photos) {
    const clean = (photo.species || 'Unspecified').trim() || 'Unspecified';
    const key = clean.toLowerCase();
    const bucket = speciesMap.get(key) || {
      species: clean,
      animalCount: 0,
      photoCount: 0,
      photoBytes: 0,
    };
    bucket.photoCount += 1;
    bucket.photoBytes +=
      photo.storedBytes > 0
        ? photo.storedBytes
        : photo.dataUrl
        ? estimateDataUrlByteLength(photo.dataUrl)
        : 0;
    speciesMap.set(key, bucket);
  }

  const photoImpact = computeCollectionSetImpact(
    photos.map((p) => p.id),
    (current?.animalPhotos ?? []).map((p) => p.id)
  );
  // Same matching rule as mergePhotosOnlyIntoSnapshot: exact id, else the
  // manifest's (species + tattoo), else (species + name). Preview must not
  // understate what the merge will land.
  const manifestByPhotoId = new Map((parsed.manifestEntries ?? []).map((m) => [m.id, m]));
  const matchAnimal = (photo: (typeof photos)[number]) => {
    if (!current) return undefined;
    const direct = current.animals.find((a) => a.id === photo.animalId);
    if (direct) return direct;
    const meta = manifestByPhotoId.get(photo.id);
    if (!meta) return undefined;
    const species = meta.species || photo.species;
    const tattoo = (meta.animalTattoo || '').trim().toLowerCase();
    const name = (meta.animalName || '').trim().toLowerCase();
    if (tattoo) {
      const byTattoo = current.animals.find(
        (a) => isSameSpecies(a.species, species) && a.tattoo.trim().toLowerCase() === tattoo
      );
      if (byTattoo) return byTattoo;
    }
    if (name) {
      return current.animals.find(
        (a) => isSameSpecies(a.species, species) && a.name.trim().toLowerCase() === name
      );
    }
    return undefined;
  };
  const matchedAnimalIds = new Set<string>();
  let unmatchedPhotos = 0;
  for (const photo of photos) {
    const matched = matchAnimal(photo);
    if (matched) matchedAnimalIds.add(matched.id);
    else unmatchedPhotos++;
  }
  const matchedByAnimal = matchedAnimalIds.size;
  const currentPhotoIds = new Set((current?.animalPhotos ?? []).map((p) => p.id));
  const landableNewPhotos = photos.filter(
    (photo) => !currentPhotoIds.has(photo.id) && Boolean(matchAnimal(photo))
  ).length;

  const currentPhotoIdSet = new Set((current?.animalPhotos ?? []).map((p) => p.id));
  const matchedPhotoNames = photos
    .filter((p) => currentPhotoIdSet.has(p.id))
    .map((p) => p.originalFileName || p.id);

  return {
    fileName: options?.fileName || 'photos.zip',
    sourceFormat: 'zip',
    isPhotosOnly: true,
    encrypted: Boolean(options?.encrypted),
    schemaVersion: options?.schemaVersion ?? CURRENT_BACKUP_SCHEMA_VERSION,
    workspaceName: current?.settings.workspaceName || options?.defaultPhotosOnlyName || 'Photos Folder Backup',
    updatedAtIso: '',
    animalCount: matchedByAnimal,
    activeAnimalCount: 0,
    archivedAnimalCount: 0,
    breedingCount: 0,
    taskCount: 0,
    cageCount: 0,
    careLogCount: 0,
    showCount: 0,
    feedBatchCount: 0,
    feedAllocationCount: 0,
    ledgerEntryCount: 0,
    processingLogCount: 0,
    youthProjectBookCount: 0,
    photoCount: photos.length,
    photoBytes,
    speciesBreakdown: Array.from(speciesMap.values()).sort(
      (a, b) => b.photoCount - a.photoCount || a.species.localeCompare(b.species)
    ),
    duplicateTattooCount: 0,
    parentSexMismatchCount: 0,
    healthIssueCount: 0,
    preBirthDateWarnings: [],
    fileWarnings: [
      ...(parsed.readWarnings ?? []),
      ...(unmatchedPhotos > 0
        ? [`${unmatchedPhotos} photo(s) in the file match no animal here and will be left out.`]
        : []),
    ],
    replaceImpact: null,
    mergeImpact: current
      ? {
          newAnimalsToAdd: 0,
          existingAnimalsMatched: matchedByAnimal,
          newPhotosToAdd: landableNewPhotos,
          existingPhotosMatched: photoImpact.matchedExistingCount,
          matchedPhotoNames,
        }
      : null,
  };
}
