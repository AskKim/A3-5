/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Takes back a saved Barn Bench entry in one step when the new care logs and the animal are still unchanged, and says so plainly if another tab changed or removed them.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazy Bench-entry revert action, loaded only when Undo is pressed on a Bench save. `revertBenchEntryAction` checks every created care log and animal `_rev` from `BenchCommitUndoToken`, then deletes the logs, restores weight and cage, records outbox ops and reloads through `runMutation`.
 */
import type { Animal } from '../../domain/models';
import {
  createOutboxOperation,
  diffEntityFieldsToOperations,
  type SyncOperation,
} from '../../domain/syncOutbox';
import { getAdjustedNowIsoUtc } from '../../storage/storageProtection';
import { runMutation } from './slicePorts';
import type { CareLogActionDeps, BenchCommitUndoToken, BenchRevertResult } from './useCareLogActions';

function outboxMeta(deps: CareLogActionDeps, timestamp: string) {
  return {
    deviceId: deps.deviceId,
    nextCounter: deps.allocateNextLogicalCounter,
    timestamp,
  };
}

/** Atomically revert a Bench save only if every created care log and animal rev still match. */
export async function revertBenchEntryAction(
  deps: CareLogActionDeps,
  token: BenchCommitUndoToken
): Promise<BenchRevertResult> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current ?? deps.snapshot;
    const adapter = deps.adapterRef.current;
    if (!currentSnapshot || !adapter) {
      return { ok: false, reason: 'Storage is not ready yet. Nothing was undone. Wait a moment, then try again.' };
    }
    for (const created of token.createdCareLogs) {
      const currentLog = currentSnapshot.careLogs.find((l) => l.id === created.id);
      if (!currentLog || currentLog._rev !== created.expectedRev) {
        const message =
          'A care log changed or was removed in another tab. Nothing was undone.';
        deps.notify(message);
        return { ok: false, conflict: true, reason: message };
      }
    }
    let currentAnimal: Animal | undefined;
    if (token.previousAnimal && token.animalExpectedRev !== undefined) {
      currentAnimal = currentSnapshot.animals.find((a) => a.id === token.animalId);
      if (!currentAnimal || currentAnimal._rev !== token.animalExpectedRev) {
        const message =
          `${token.animalName} changed or was removed in another tab. Nothing was undone.`;
        deps.notify(message);
        return { ok: false, conflict: true, reason: message };
      }
    }

    const ts = getAdjustedNowIsoUtc();
    try {
      const ops: SyncOperation[] = [];
      for (const created of token.createdCareLogs) {
        await adapter.deleteCareLog(created.id);
        ops.push(
          createOutboxOperation({
            entityType: 'careLog',
            entityUuid: created.id,
            deviceId: deps.deviceId,
            logicalCounter: deps.allocateNextLogicalCounter(),
            fieldName: '__delete__',
            newValue: true,
            timestamp: ts,
            recordRev: deps.nextEntityRev(created.id, created.expectedRev),
          })
        );
      }
      if (currentAnimal && token.previousAnimal) {
        const nextRev = deps.nextEntityRev(currentAnimal.id, currentAnimal._rev);
        const restoredAnimal: Animal = {
          ...currentAnimal,
          weightGrams: token.previousAnimal.weightGrams,
          cageLocation: token.previousAnimal.cageLocation,
          _rev: nextRev,
          updatedAt: ts,
        };
        await adapter.saveAnimal(restoredAnimal);
        ops.push(
          ...diffEntityFieldsToOperations({
            entityType: 'animal',
            previous: currentAnimal,
            next: restoredAnimal,
            ...outboxMeta(deps, ts),
            recordRev: nextRev,
          })
        );
      }
      await deps.recordOutboxOps(ops);
      await deps.reloadFromAdapter();
      return { ok: true };
    } catch (err) {
      deps.reportPersistenceFailure(`undo Clipboard entry for ${token.animalName}`, err);
      return {
        ok: false,
        reason: `Could not undo the entry for ${token.animalName}. Please check the current record.`,
      };
    }
  });
}

