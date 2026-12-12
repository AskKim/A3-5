/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The single path that installs a snapshot read from a file, shared by the JSON and archive imports.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared install path for a snapshot decoded from a file.
 *
 * The JSON backup import and the archive (.zip / .json) import both replace the live workspace with rows
 * read from disk, and both had grown their own copy of the same order: pre-replace safety snapshot,
 * purge the photo cache, flag duplicate/mismatch animals and surface the alert, strip backup
 * bookkeeping, replace the snapshot, reset sync state and recovery context, reload. The sources
 * differ only in how they decode bytes and in their toast copy, so the install order lives here once.
 *
 * Callers stay responsible for: serialising the import through `enqueueStoreMutation`, decoding their
 * own format (plus the photos-only archive special case), their success toasts and error reporting.
 */
import type { ImportConflictFlagResult } from '../../domain/animalConflicts';
import type { WorkspaceSnapshot } from '../../domain/models';
import { applyImportConflictAttentionFlags } from '../../domain/animalConflicts';
import { hasWorkspaceDataToProtect } from '../../domain/backupStatus';
import { stripRestoredBackupBookkeeping } from './restoreOrchestrator';

type BackupImportMode = 'merge' | 'replace';

/** Store capabilities the install path needs; built once per store render. */
export interface BackupImportPorts {
  snapshotRef: { current: WorkspaceSnapshot | null };
  saveSafetyRollingBackup: (snapshot: WorkspaceSnapshot, note?: string) => Promise<unknown>;
  clearPhotoCache: () => void;
  replaceSnapshot: (snapshot: WorkspaceSnapshot) => Promise<void>;
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
  clearWipedRecoveryContext: () => void;
  reloadFromAdapter: () => Promise<void>;
  setImportConflictAlert: (alert: {
    message: string;
    speciesNames: string[];
    conflictedCount: number;
  }) => void;
  logDiagnosticEvent: (params: {
    level: 'warn';
    category: 'storage';
    message: string;
  }) => void;
}

/** What the install landed, so the caller can word its own toast. */
interface ImportedSnapshotResult {
  /** The snapshot the adapter now holds. */
  snapshot: WorkspaceSnapshot;
  /** Warning surfaced about duplicate/mismatched animals, when the import produced one. */
  alertMessage?: string | null;
  /** Row counts folded in; only present for `mode: 'merge'`. */
  merged?: { animalsAdded: number; animalsUpdated: number; photosMerged: number };
}

/**
 * Installs `incoming` into the live workspace.
 *
 * `replace` is destructive: it takes a safety snapshot first, resets sync bookkeeping and the
 * wiped-recovery context. `merge` folds the file into the current snapshot and leaves both alone.
 * Returns `null` when the store has no snapshot loaded yet.
 */
export async function installImportedSnapshot(
  ports: BackupImportPorts,
  params: {
    mode: BackupImportMode;
    incoming: WorkspaceSnapshot;
    safetyNote: string;
    /** What the file held that could not be read as written, already worded for the keeper. */
    warnings?: readonly string[];
  }
): Promise<ImportedSnapshotResult | null> {
  const currentSnapshot = ports.snapshotRef.current;
  if (!currentSnapshot) return null;

  const surfaceConflictAlert = (flagRes: ImportConflictFlagResult, extraNote?: string | null) => {
    const message = [flagRes.alertMessage, extraNote].filter(Boolean).join(' ');
    if (!message) return;
    const speciesNames = Array.from(
      new Set(
        flagRes.animals
          .filter((animal) => flagRes.conflictedAnimalIds.includes(animal.id))
          .map((animal) => animal.species)
      )
    );
    ports.setImportConflictAlert({
      message,
      speciesNames,
      conflictedCount: flagRes.conflictedAnimalIds.length,
    });
    ports.logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message,
    });
  };

  const warningNote =
    params.warnings && params.warnings.length > 0 ? params.warnings.join(' ') : '';

  /**
   * A record for a species the barn does not list is invisible on every screen until a hub exists,
   * which is a record that landed half-way. Import creates the hub so the animal is reachable.
   */
  const withSpeciesHubs = async (snapshot: WorkspaceSnapshot): Promise<WorkspaceSnapshot> => {
    const { resolveSpeciesProfile } = await import('../../domain/models/helpers');
    const profiles = [...snapshot.speciesProfiles];
    const known = new Set(profiles.map((profile) => profile.name.trim().toLowerCase()));
    const ts = new Date().toISOString();
    let created = 0;
    for (const name of new Set(snapshot.animals.map((animal) => animal.species.trim()))) {
      if (!name || known.has(name.toLowerCase())) continue;
      profiles.push({
        ...resolveSpeciesProfile(name, profiles),
        sortOrder: profiles.length,
        createdAt: ts,
        updatedAt: ts,
      });
      known.add(name.toLowerCase());
      created++;
    }
    return created === 0 ? snapshot : { ...snapshot, speciesProfiles: profiles };
  };

  /**
   * One breed, one spelling. Merge mode is where two spellings meet, so an incoming "new zealand
   * RED" takes the spelling the keeper's own herd already uses instead of starting a second breed.
   */
  const withCanonicalBreeds = (
    snapshot: WorkspaceSnapshot,
    local: WorkspaceSnapshot
  ): WorkspaceSnapshot => {
    const canonical = new Map<string, Map<string, string>>();
    for (const animal of local.animals) {
      const breed = animal.breed?.trim();
      if (!breed) continue;
      const speciesKey = animal.species.trim().toLowerCase();
      if (!canonical.has(speciesKey)) canonical.set(speciesKey, new Map());
      const byBreed = canonical.get(speciesKey)!;
      const breedKey = breed.toLowerCase();
      if (!byBreed.has(breedKey)) byBreed.set(breedKey, breed);
    }
    if (canonical.size === 0) return snapshot;
    const animals = snapshot.animals.map((animal) => {
      const breed = animal.breed?.trim();
      if (!breed) return animal;
      const spelling = canonical.get(animal.species.trim().toLowerCase())?.get(breed.toLowerCase());
      return spelling && spelling !== animal.breed ? { ...animal, breed: spelling } : animal;
    });
    return { ...snapshot, animals };
  };
  const joinNotes = (...notes: Array<string | null | undefined>): string | null =>
    notes.filter(Boolean).join(' ') || null;
  const { partitionIdentifiableImportedAnimals, describeSkippedImportedAnimals } = await import(
    '../../domain/importedAnimalCompleteness'
  );

  if (params.mode === 'replace') {
    if (hasWorkspaceDataToProtect(currentSnapshot)) {
      await ports.saveSafetyRollingBackup(currentSnapshot, params.safetyNote);
    }
    ports.clearPhotoCache();
    // A record that names no animal cannot be restored as itself, so it is skipped with a sentence
    // rather than installed as an anonymous row the keeper can never match to a real animal.
    const { kept: identifiableReplace, skipped: skippedReplace } =
      partitionIdentifiableImportedAnimals(params.incoming.animals);
    const skippedNote = describeSkippedImportedAnimals(skippedReplace.length);
    const flagRes = applyImportConflictAttentionFlags(identifiableReplace);
    const nextSnapshot: WorkspaceSnapshot = await withSpeciesHubs({
      ...stripRestoredBackupBookkeeping(params.incoming),
      animals: flagRes.animals,
    });
    await ports.replaceSnapshot(nextSnapshot);
    await ports.clearLocalSyncAndBackupReminderState();
    ports.clearWipedRecoveryContext();
    await ports.reloadFromAdapter();
    const replaceNotes = joinNotes(flagRes.alertMessage, skippedNote, warningNote);
    surfaceConflictAlert(flagRes, joinNotes(skippedNote, warningNote));
    return { snapshot: nextSnapshot, alertMessage: replaceNotes };
  }

  const { mergeWorkspaceSnapshots } = await import('../../domain/syncAndExports');
  const { kept: identifiableAnimals, skipped } = partitionIdentifiableImportedAnimals(
    params.incoming.animals
  );
  const incomingForMerge: WorkspaceSnapshot =
    skipped.length === 0 ? params.incoming : { ...params.incoming, animals: identifiableAnimals };
  const merged = mergeWorkspaceSnapshots(currentSnapshot, incomingForMerge);
  const importedIds = new Set(identifiableAnimals.map((animal) => animal.id));
  const flagRes = applyImportConflictAttentionFlags(merged.snapshot.animals, importedIds);
  const nextSnapshot: WorkspaceSnapshot = await withSpeciesHubs(
    withCanonicalBreeds({ ...merged.snapshot, animals: flagRes.animals }, currentSnapshot)
  );
  await ports.replaceSnapshot(nextSnapshot);
  await ports.reloadFromAdapter();
  const skippedMessage = describeSkippedImportedAnimals(skipped.length);
  const notes = joinNotes(skippedMessage, warningNote);
  if (notes) {
    const message = joinNotes(flagRes.alertMessage, notes) ?? notes;
    ports.setImportConflictAlert({
      message,
      speciesNames: Array.from(
        new Set(
          flagRes.animals
            .filter((animal) => flagRes.conflictedAnimalIds.includes(animal.id))
            .map((animal) => animal.species)
        )
      ),
      conflictedCount: flagRes.conflictedAnimalIds.length + skipped.length,
    });
    ports.logDiagnosticEvent({ level: 'warn', category: 'storage', message });
  } else {
    surfaceConflictAlert(flagRes);
  }
  return {
    snapshot: nextSnapshot,
    alertMessage: joinNotes(flagRes.alertMessage, notes),
    merged: {
      animalsAdded: merged.animalsAdded,
      animalsUpdated: merged.animalsUpdated,
      photosMerged: merged.photosMerged,
    },
  };
}
