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
import { resolveSpeciesProfile } from '../../domain/models/helpers';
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
  } | null) => void;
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
  /** The one sentence a merge toast adds when the local copy won, already worded. */
  keptNote?: string;
  /** Row counts folded in; only present for `mode: 'merge'`. */
  merged?: {
    animalsAdded: number;
    animalsUpdated: number;
    animalsKeptNewer: number;
    photosMerged: number;
  };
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

  // A new file must never inherit the previous file's sentence: the card describes one import, and
  // the keeper reads it as the warning about the file they just chose.
  ports.setImportConflictAlert(null);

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
  const withSpeciesHubs = (snapshot: WorkspaceSnapshot): WorkspaceSnapshot => {
    const profiles = snapshot.speciesProfiles;
    const names = new Set(profiles.map((sp) => sp.name.trim().toLowerCase()));
    const ts = new Date().toISOString();
    const hubs = [...new Set(snapshot.animals.map((a) => a.species.trim()))]
      .filter((name) => name && !names.has(name.toLowerCase()))
      .map((name, index) => ({
        ...resolveSpeciesProfile(name, profiles),
        sortOrder: profiles.length + index,
        createdAt: ts,
        updatedAt: ts,
      }));
    return hubs.length ? { ...snapshot, speciesProfiles: [...profiles, ...hubs] } : snapshot;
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
    const nextSnapshot: WorkspaceSnapshot = withSpeciesHubs({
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
  const nextSnapshot: WorkspaceSnapshot = withSpeciesHubs({ ...merged.snapshot, animals: flagRes.animals });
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
    keptNote: merged.animalsKeptNewer
      ? `, ${merged.animalsKeptNewer} kept your newer copy`
      : '',
    merged: {
      animalsAdded: merged.animalsAdded,
      animalsUpdated: merged.animalsUpdated,
      animalsKeptNewer: merged.animalsKeptNewer,
      photosMerged: merged.photosMerged,
    },
  };
}
