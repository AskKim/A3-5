/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The single path for a restore that replaces everything, whichever kind of backup it came from.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One destructive-restore path for every backup source.
 *
 * OPFS vault restores, rolling IndexedDB restores and (eventually) JSON/archive imports all replace
 * the live workspace with bytes from elsewhere. Written separately they drifted: each had its own copy of
 * "safety snapshot first, clear the photo cache, strip backup bookkeeping, clear sync state, reset
 * recovery context, reload, toast". This orchestrator owns that order once, and adds the step none
 * of them had — after the replace, re-read what actually landed and roll back if it does not match
 * the file we loaded.
 *
 * Callers stay responsible for: serializing the restore through `enqueueStoreMutation`, decoding
 * their own file format, and anything specific to their source (the OPFS path switches species).
 */
import {
  buildRestoreMeta,
  hasWorkspaceDataToProtect,
  stripRestoredBackupBookkeeping,
} from '../../domain/backupStatus';
import { appPerfTimings } from '@utils/perfTiming';
import { clearStorageFullKnown } from '../../storage/storageProtection';
import type { WorkspaceSnapshot } from '../../domain/models';
import { beginDatabaseWrite } from '../../storage/databaseChange';
import { nextPaint } from './paintBeforeWrite';
import { invalidateSpeciesSelectorCache } from './speciesSelectors';
import type { ReloadSelections } from './snapshotReloadDeps';
import { selectionClearedAfterReload, SELECTION_CLEARED_NOTICE } from './snapshotReloadActions';
import { loadPendingKeeperAction } from './pendingKeeperActionLazy';

export { stripRestoredBackupBookkeeping } from '../../domain/backupStatus';

/** Every capability a restore source must supply to `runDestructiveRestore`. */
export interface DestructiveRestoreDeps {
  snapshotRef: { current: WorkspaceSnapshot | null };
  /** After a wiped-storage recovery there is nothing left worth backing up. */
  wipedRecoveryDetected: boolean;
  saveSafetyRollingBackup: (
    snapshot: WorkspaceSnapshot,
    note?: string
  ) => Promise<unknown>;
  clearPhotoCache: () => void;
  replaceSnapshot: (snapshot: WorkspaceSnapshot) => Promise<void>;
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
  clearWipedRecoveryContext: () => void;
  getActiveSpeciesName: () => string;
  setActiveSpeciesName: (name: string) => void;
  getSelection?: () => ReloadSelections;
  reloadFromAdapter: () => Promise<void>;
  /** Reads back what the adapter actually holds; enables post-replace verification. */
  readCommittedSnapshot?: () => Promise<WorkspaceSnapshot | null>;
  notify: (message: string) => void;
  reportPersistenceFailure: (action: string, error: unknown) => void;
}

/** Minimum payload every restore source decodes: the snapshot to install. */
interface RestorePayload {
  snapshot: WorkspaceSnapshot;
}

interface DestructiveRestorePlan<P extends RestorePayload> {
  /** Label used for failure reporting, e.g. `restore OPFS vault backup`. */
  action: string;
  /** Toast when the source could not produce a readable snapshot. */
  missingMessage: string;
  /** Note stored on the pre-restore safety snapshot. */
  safetyNote: string;
  /** File name and format of the backup file, when the restore came from a file. */
  restore?: { fileName?: string; format?: 'zip' | 'sqlite' | 'json' };
  /** Source-specific work that must happen before the reload (OPFS switches species here). */
  afterReplace?: (payload: P) => void;
  successMessage: (payload: P) => string;
  /** Busy note painted before the synchronous replace; without it the screen freezes silently. */
  busyMessage?: (payload: P) => string;
  /** Busy note painted before the backup is read, which is where the vault decompress happens. */
  busyLoadingMessage?: string;
  /** Compare committed row counts with the loaded file and roll back on mismatch. */
  verifyRowCounts?: boolean;
  /**
   * Compare a structural checksum of the committed snapshot with the loaded one and roll back on
   * mismatch. Catches a restore that landed the right row counts with the wrong values.
   */
  verifyChecksum?: boolean;
}

const rowCounts = (snapshot: WorkspaceSnapshot) => ({
  animals: snapshot.animals.length,
  photos: (snapshot.animalPhotos ?? []).length,
});

/**
 * Replace the live workspace with `load()`'s snapshot, in the safe order, and verify the result.
 * Returns the payload on success, or `null` when the source had nothing readable.
 * Throws (after attempting a rollback) when verification fails or a write errors.
 */
export async function runDestructiveRestore<P extends RestorePayload>(
  deps: DestructiveRestoreDeps,
  plan: DestructiveRestorePlan<P>,
  load: () => Promise<P | null>
): Promise<P | null> {
  // Hold the whole restore as one pending database write so the automatic update waits between steps.
  const finishWrite = beginDatabaseWrite();
  try {
    // Restores are the operation most likely to get slow as the stored dataset grows; time it so the
    // diagnostics screen can show a real number instead of "it feels slow".
    return await appPerfTimings.time('restore:destructive', () =>
      runDestructiveRestoreInner(deps, plan, load)
    );
  } finally {
    finishWrite();
  }
}

async function runDestructiveRestoreInner<P extends RestorePayload>(
  deps: DestructiveRestoreDeps,
  plan: DestructiveRestorePlan<P>,
  load: () => Promise<P | null>
): Promise<P | null> {
  const currentSnapshot = deps.snapshotRef.current;
  const pending = await loadPendingKeeperAction();
  await pending.b('restore', currentSnapshot);
  let speciesBeforeRestore = '';
  const beforeSelection = deps.getSelection?.();
  const putBack = async (previous: WorkspaceSnapshot) => {
    await deps.replaceSnapshot(previous);
    if (speciesBeforeRestore) deps.setActiveSpeciesName(speciesBeforeRestore);
    invalidateSpeciesSelectorCache();
    await deps.reloadFromAdapter();
  };
  try {
    if (plan.busyLoadingMessage) {
      deps.notify(plan.busyLoadingMessage);
      // Paint the note before the read and its decompress take the main thread.
      await nextPaint();
    }
    const payload = await load();
    if (!payload) {
      deps.notify(plan.missingMessage);
      return null;
    }
    const expected = rowCounts(payload.snapshot);

    const safetySnapshot =
      currentSnapshot && !deps.wipedRecoveryDetected && hasWorkspaceDataToProtect(currentSnapshot)
        ? currentSnapshot
        : null;
    if (safetySnapshot) {
      await deps.saveSafetyRollingBackup(safetySnapshot, plan.safetyNote);
    }

    deps.clearPhotoCache();
    const replacedSnapshot = stripRestoredBackupBookkeeping(
      payload.snapshot,
      buildRestoreMeta(plan.restore)
    );
    // Checksum verification runs only on a destructive restore, so its hasher loads with the restore.
    const checksum = plan.verifyChecksum
      ? await import('../../domain/snapshotChecksum')
      : null;
    const expectedChecksum = checksum ? checksum.computeSnapshotChecksum(replacedSnapshot) : null;
    if (plan.busyMessage) {
      deps.notify(plan.busyMessage(payload));
      // Paint the note before the write takes the main thread.
      await nextPaint();
    }
    speciesBeforeRestore = deps.getActiveSpeciesName();
    await deps.replaceSnapshot(replacedSnapshot);
    let rolledBack = false;
    try {
      // The restored rows may carry the same ids and revisions as the dataset they replace.
      invalidateSpeciesSelectorCache();

      if ((plan.verifyRowCounts || expectedChecksum) && deps.readCommittedSnapshot) {
        const committed = await deps.readCommittedSnapshot();
        const actual = committed ? rowCounts(committed) : null;
        const countsOk =
          !plan.verifyRowCounts ||
          (actual != null && actual.animals === expected.animals && actual.photos === expected.photos);
        // Compare on the values the loaded backup states: the SQLite reader fills writer defaults
        // (`ownershipType: 'Owned'`, `0`, `''`, `[]`) that the file never carried, and hashing those
        // as differences rejected every OPFS vault restore.
        const checksumOk =
          !expectedChecksum || checksum!.snapshotStatedValuesSurvived(replacedSnapshot, committed);
        if (!countsOk || !checksumOk) {
          if (currentSnapshot) { rolledBack = true; await putBack(currentSnapshot); }
          const detail = checksumOk
            ? `${actual ? `${actual.animals} / ${actual.photos}` : 'nothing'} rows`
            : 'the committed records do not match the file checksum';
          const verification = `Restore verification failed (expected ${expected.animals} animals / ${expected.photos} photos, found ${detail}).`;
          deps.notify(
            currentSnapshot
              ? `${verification} Your previous workspace was put back. Try again.`
              : `${verification} Try again.`
          );
          const failure = checksumOk
            ? 'Restore verification failed'
            : 'Restore checksum verification failed';
          throw new Error(currentSnapshot ? `${failure}; your previous workspace was put back` : failure);
        }
      }

      // Sync/recovery state clears only after verification passes: a failed
      // restore that rolls back must keep the state that described the old herd.
      await deps.clearLocalSyncAndBackupReminderState();
      deps.clearWipedRecoveryContext();
      plan.afterReplace?.(payload);
      await deps.reloadFromAdapter();
    } catch (err) {
      if (currentSnapshot && !rolledBack) {
        try {
          await putBack(currentSnapshot);
        } catch {
          // Rollback failure must not mask the original restore failure.
          throw err;
        }
        throw new Error(`${err};put back`);
      }
      throw err;
    }
    clearStorageFullKnown();
    const selectionCleared =
      beforeSelection && selectionClearedAfterReload(replacedSnapshot, beforeSelection);
    deps.notify(
      plan.successMessage(payload) + (selectionCleared ? ` ${SELECTION_CLEARED_NOTICE}` : '')
    );
    return payload;
  } catch (err) {
    deps.reportPersistenceFailure(plan.action, err);
    throw err;
  } finally {
    await pending.c();
  }
}
