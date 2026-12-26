/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ports both backup import doors share, and the step that puts offloaded animals from a backup back into storage.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `collectionBackupImportActions`. `useCollectionBackupImportPorts` builds
 * the same `BackupImportPorts` object the two import hooks take; `restoreOffloadedColdBundlesAction`
 * puts one cold-store bundle per original cold key back before the import installs a snapshot.
 */

import { useMemo } from 'react';
import type { WorkspaceSnapshot } from '../../domain/models';
import { requireAdapter } from '../../domain/models/helpers';
import { formatAnimalCountsByHerd } from '../../domain/models';
import { isMemoryLikeError, logDiagnosticEvent } from '../../storage/crashLogger';
import { isOpfsSupported, saveOpfsColdBundle } from '../../storage/opfsStorage';
import { clearPhotoCache } from './usePhotoCache';
import { loadBackupVault } from './slicePorts';
import type { CollectionActionsDeps } from './collectionActionDeps';
import { installImportedSnapshot, type BackupImportPorts } from './backupImportController';

export async function restoreOffloadedColdBundlesAction(
  snapshot: WorkspaceSnapshot,
  refreshVaultAndColdStore?: () => void
): Promise<WorkspaceSnapshot> {
  if (!snapshot.animals.some((a) => a.offloadedColdKey) || !isOpfsSupported()) return snapshot;
  const { bundles, snapshot: restored } = (
    await loadBackupVault()
  ).rebuildColdStoreBundlesFromRestoredSnapshot(snapshot);
  for (const bundle of bundles) {
    // The rebuilt snapshot already stubs these animals out; if a bundle never lands, the
    // import must stop rather than install stubs whose archive does not exist.
    if (!(await saveOpfsColdBundle(bundle.indexEntry, bundle.zipBytes))) {
      throw new Error(
        'An offloaded-animals archive from this backup could not be saved, so the import was stopped and your current herd is unchanged.'
      );
    }
  }
  if (bundles.length) {
    await refreshVaultAndColdStore?.();
  }
  return restored;
}

export function useCollectionBackupImportPorts(
  deps: CollectionActionsDeps
): BackupImportPorts {
  const {
    adapterRef,
    snapshotRef,
    saveSafetyRollingBackup,
    clearLocalSyncAndBackupReminderState,
    reloadFromAdapter,
    setWipedRecoveryContext,
    setImportConflictAlert,
    photoCacheRef,
  } = deps;

  return useMemo<BackupImportPorts>(
    () => ({
      snapshotRef,
      saveSafetyRollingBackup,
      clearPhotoCache: () => clearPhotoCache(photoCacheRef),
      replaceSnapshot: (next) => requireAdapter(adapterRef).replaceSnapshot(next),
      clearLocalSyncAndBackupReminderState,
      clearWipedRecoveryContext: () => setWipedRecoveryContext(null),
      reloadFromAdapter,
      setImportConflictAlert,
      logDiagnosticEvent,
    }),
    [saveSafetyRollingBackup, clearLocalSyncAndBackupReminderState, reloadFromAdapter]
  );
}

export { installImportedSnapshot };

export function notifyImportInstalled(
  notify: (message: string) => void,
  installed: NonNullable<Awaited<ReturnType<typeof installImportedSnapshot>>>,
  mode: 'merge' | 'replace',
  animals: Parameters<typeof formatAnimalCountsByHerd>[0],
  photos: number,
  source: string,
  mergePrefix: string
): void {
  const alertSuffix = installed.alertMessage ? ` ${installed.alertMessage}` : '';
  const merged = installed.merged;
  notify(
    mode === 'replace'
      ? `Restored ${formatAnimalCountsByHerd(animals)} & ${photos} photo${photos === 1 ? '' : 's'} from ${source} backup.${alertSuffix}`
      : `${mergePrefix}: +${merged?.animalsAdded ?? 0} added, ${merged?.animalsUpdated ?? 0} updated${installed.mergeSuffix ?? ''}, ${merged?.photosMerged ?? 0} photos merged.${alertSuffix}`
  );
}

export function logImport(level: 'info' | 'error', message: string, error?: unknown): void {
  logDiagnosticEvent({
    level,
    category: error && isMemoryLikeError(error) ? 'memory' : 'storage',
    message,
    error,
  });
}
