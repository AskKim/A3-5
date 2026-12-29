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
 * Callers stay responsible for: serializing the import through `enqueueStoreMutation`, decoding their
 * own format (plus the photos-only archive special case), their success toasts and error reporting.
 */
import type { ImportConflictFlagResult } from '../../domain/animalConflicts';
import type { ImportSummaryLine } from '../../domain/importedAnimalCompleteness';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  applyImportConflictAttentionFlags,
  describeImportConflictCard,
} from '../../domain/animalConflicts';
import {
  buildRestoreMeta,
  hasWorkspaceDataToProtect,
  stripRestoredBackupBookkeeping,
  countOrphanAnimalPhotos,
  describeOrphanPhotoNote,
} from '../../domain/backupStatus';
import { resolveSpeciesProfile } from '../../domain/models/helpers';
import { loadSyncAndExports } from './slicePorts';
import { loadPendingKeeperAction } from './pendingKeeperActionLazy';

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
  /** The sentences a merge toast adds about folded rows, already worded. */
  mergeSuffix?: string;
  /** The summary lines for the persistent on-screen card; `merge` only. */
  summaryLines?: ImportSummaryLine[];
  /** Row counts folded in; only present for `mode: 'merge'`. */
  merged?: {
    animalsAdded: number;
    animalsUpdated: number;
    animalsKeptNewer: number;
    breedsFolded: number;
    photosMerged: number;
  };
}

/**
 * Installs `incoming` into the live workspace.
 *
 * `replace` is destructive: it takes a safety snapshot first, resets sync bookkeeping and the
 * wiped-recovery context. `merge` folds the file into the current snapshot and leaves both
 * alone, but still takes the safety snapshot first: a merge can overwrite local rows, so a
 * failed safety copy stops it before anything moves, exactly as on the replace door.
 * Returns `null` when the store has no snapshot loaded yet.
 */
export async function installImportedSnapshot(
  ports: BackupImportPorts,
  params: {
    mode: BackupImportMode;
    incoming: WorkspaceSnapshot;
    safetyNote: string;
    /** File name and format of the backup file, when the restore came from a file. */
    restore?: { fileName?: string; format?: 'zip' | 'sqlite' | 'json' };
    /** What the file held that could not be read as written, already worded for the keeper. */
    warnings?: readonly string[];
  }
): Promise<ImportedSnapshotResult | null> {
  const currentSnapshot = ports.snapshotRef.current;
  if (!currentSnapshot) return null;
  const pending = await loadPendingKeeperAction();
  await pending.b(params.mode === 'replace' ? 'restore' : 'import', currentSnapshot);
  try {
  // The offloaded fields travel with the animal; callers rebuild its cold-store bundle before
  // this install so the animal returns under Offloaded animals, not as an ordinary Archived one.
  const restoredIncoming = params.incoming;

  // A new file must never inherit the previous file's sentence: the card describes one import, and
  // the keeper reads it as the warning about the file they just chose.
  ports.setImportConflictAlert(null);

  /** One alert card for either mode; `extraCount` lets a merge count its skipped rows too. */
  const surfaceConflictAlert = (
    flagRes: ImportConflictFlagResult,
    extraNote?: string | null,
    extraCount = 0
  ) => {
    const card = describeImportConflictCard(flagRes, extraNote, extraCount);
    if (!card) return;
    ports.setImportConflictAlert(card);
    ports.logDiagnosticEvent({ level: 'warn', category: 'storage', message: card.message });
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
  // One module object for both jobs: the import gate and the summary card a merge shows afterwards.
  const importRules = await import('../../domain/importedAnimalCompleteness');
  const { partitionIdentifiableImportedAnimals, describeSkippedImportedAnimals } = importRules;

  if (params.mode === 'replace') {
    if (hasWorkspaceDataToProtect(currentSnapshot)) {
      await ports.saveSafetyRollingBackup(currentSnapshot, params.safetyNote);
    }
    ports.clearPhotoCache();
    // A record that names no animal cannot be restored as itself, so it is skipped with a sentence
    // rather than installed as an anonymous row the keeper can never match to a real animal.
    const { kept: identifiableReplace, skipped: skippedReplace } =
      partitionIdentifiableImportedAnimals(restoredIncoming.animals);
    const skippedNote = describeSkippedImportedAnimals(skippedReplace.length);
    const flagRes = applyImportConflictAttentionFlags(identifiableReplace);
    const nextSnapshot: WorkspaceSnapshot = withSpeciesHubs({
      ...stripRestoredBackupBookkeeping(restoredIncoming, buildRestoreMeta(params.restore)),
      animals: flagRes.animals,
    });
    const orphanPhotoNote = describeOrphanPhotoNote(countOrphanAnimalPhotos(nextSnapshot));
    await ports.replaceSnapshot(nextSnapshot);
    try {
      await ports.reloadFromAdapter();
      await ports.clearLocalSyncAndBackupReminderState();
      ports.clearWipedRecoveryContext();
      const replaceNotes = joinNotes(flagRes.alertMessage, skippedNote, warningNote, orphanPhotoNote);
      surfaceConflictAlert(flagRes, joinNotes(skippedNote, warningNote, orphanPhotoNote));
      return { snapshot: nextSnapshot, alertMessage: replaceNotes };
    } catch (err) {
      try {
        await ports.replaceSnapshot(currentSnapshot);
        await ports.reloadFromAdapter();
      } catch {
        throw err;
      }
      throw new Error(`${err};put back`);
    }
  }

  if (hasWorkspaceDataToProtect(currentSnapshot)) {
    await ports.saveSafetyRollingBackup(currentSnapshot, params.safetyNote);
  }
  const { mergeWorkspaceSnapshots } = await loadSyncAndExports();
  const { kept: identifiableAnimals, skipped } = partitionIdentifiableImportedAnimals(
    restoredIncoming.animals
  );
  const incomingForMerge: WorkspaceSnapshot =
    skipped.length === 0 ? restoredIncoming : { ...restoredIncoming, animals: identifiableAnimals };
  const merged = mergeWorkspaceSnapshots(currentSnapshot, incomingForMerge);
  const importedIds = new Set(identifiableAnimals.map((animal) => animal.id));
  const flagRes = applyImportConflictAttentionFlags(merged.snapshot.animals, importedIds);
  const nextSnapshot: WorkspaceSnapshot = withSpeciesHubs({ ...merged.snapshot, animals: flagRes.animals });
  const orphanPhotoNote = describeOrphanPhotoNote(countOrphanAnimalPhotos(nextSnapshot));
  await ports.replaceSnapshot(nextSnapshot);
  try {
    await ports.reloadFromAdapter();
  } catch (err) {
    try {
      await ports.replaceSnapshot(currentSnapshot);
      await ports.reloadFromAdapter();
    } catch {
      throw err;
    }
    throw new Error(`${err};put back`);
  }
  const skippedMessage = describeSkippedImportedAnimals(skipped.length);
  const notes = joinNotes(skippedMessage, warningNote, orphanPhotoNote);
  surfaceConflictAlert(flagRes, notes, skipped.length);
  return {
    snapshot: nextSnapshot,
    alertMessage: joinNotes(flagRes.alertMessage, notes),
    summaryLines: importRules.importMergeSummaryLines(
      currentSnapshot,
      merged,
      identifiableAnimals,
      skipped.length
    ),
    mergeSuffix:
      // The count also holds rows whose stamp matched the barn's, so the words cannot say "newer".
      (merged.animalsKeptNewer ? `, ${merged.animalsKeptNewer} kept the copy already here` : '') +
      (merged.breedsFolded
        ? `, ${merged.breedsFolded} breed spelling${merged.breedsFolded === 1 ? '' : 's'} folded`
        : ''),
    merged: {
      animalsAdded: merged.animalsAdded,
      animalsUpdated: merged.animalsUpdated,
      animalsKeptNewer: merged.animalsKeptNewer,
      breedsFolded: merged.breedsFolded,
      photosMerged: merged.photosMerged,
    },
  };
  } finally {
    await pending.c();
  }
}
