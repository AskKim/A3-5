/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Takes back a bulk archive or restore in one step when every affected animal is still unchanged, and says so plainly if another tab changed or removed one.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazy archive/restore undo action, loaded only when Undo is pressed on an archive batch. `restoreAnimalsForUndoAction` checks each animal's expected `_rev`, writes the restored archive and status, records outbox ops, reloads and reports the result through `runMutation`.
 */
import type { Animal } from '../../domain/models';
import { diffEntityFieldsToOperations, type SyncOperation } from '../../domain/syncOutbox';
import { localSaveNotice } from '../../app/localSaveNotice';
import { runMutation } from './slicePorts';
import type { AnimalsCrudDeps } from './animalsCrudDeps';
import type { ArchiveUndoRecord, UndoRestoreResult } from './animalCrudUnits';

/** Revert a bulk archive/restore only if every affected animal is still present and unchanged. */
export async function restoreAnimalsForUndoAction(
  deps: AnimalsCrudDeps,
  records: ArchiveUndoRecord[]
): Promise<UndoRestoreResult> {
  if (records.length === 0) return { ok: true };
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) {
      return { ok: false, reason: 'Storage is not ready yet. Nothing was undone. Wait a moment, then try again.' };
    }
    const ts = deps.nowIsoUtc();
    const updatedBatch: Animal[] = [];
    const ops: SyncOperation[] = [];
    for (const rec of records) {
      const current = currentSnapshot.animals.find((a) => a.id === rec.id);
      if (!current || current._rev !== rec.expectedRev) {
        const message =
          'A record changed or was removed in another tab. Nothing was undone.';
        deps.notify(message);
        return { ok: false, conflict: true, reason: message };
      }
      const nextRev = deps.nextEntityRev(current.id, current._rev);
      const updated: Animal = {
        ...current,
        archived: rec.previousArchived,
        status: rec.previousStatus,
        _rev: nextRev,
        updatedAt: ts,
      };
      updatedBatch.push(updated);
      ops.push(
        ...diffEntityFieldsToOperations({
          entityType: 'animal',
          previous: current,
          next: updated,
          deviceId: deps.deviceId,
          nextCounter: deps.allocateNextLogicalCounter,
          timestamp: ts,
          recordRev: nextRev,
        })
      );
    }
    try {
      await deps.adapter.saveAnimalsBatch(updatedBatch);
      await deps.recordOutboxOps(ops);
      await deps.reloadFromAdapter();
      deps.notify(
        localSaveNotice(
          `Undid change for ${updatedBatch.length} animal${updatedBatch.length === 1 ? '' : 's'}.`
        )
      );
      return { ok: true };
    } catch (err) {
      deps.reportPersistenceFailure('undo archive change', err);
      return { ok: false, reason: 'Could not undo that change. Please check your device storage.' };
    }
  });
}

