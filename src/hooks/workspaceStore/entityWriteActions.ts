/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two conflict-alert acknowledgments and moving an animal to a cage label.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Single-row animal writes for `useEntityAdapters.ts`. They are ordinary revisioned animal writes
 * that also recompute the conflict summary for the row, so they share the same adapter and outbox
 * path.
 */
import { analyzeWorkspaceAnimalConflicts } from '../../domain/animalConflicts';
import { normalizeCageLabelKey } from '../../domain/alerts';
import {
  type Animal,
  type AnimalConflictKind,
  normalizeIgnoredConflicts,
} from '../../domain/models';
import {
  buildDiffEnvelope,
  diffEntityFieldsToOperations,
} from '../../domain/syncOutbox';
import { localSaveNotice } from '../../app/localSaveNotice';
import { runMutation, storageNotReadyError } from './slicePorts';
import type { EntityWriteDeps } from './entityAdaptersDeps';

/** Acknowledge conflict kinds on one animal and clear its attention flag when nothing is left. */
export async function ignoreAnimalConflictsAction(
  deps: EntityWriteDeps,
  animalId: string,
  kinds: AnimalConflictKind[]
): Promise<void> {
  if (kinds.length === 0) return;
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const target = currentSnapshot.animals.find((a) => a.id === animalId);
    if (!target) return;
    const ts = deps.nowIsoUtc();
    const rev = deps.nextEntityRev(target.id, target._rev);
    const nextIgnored = normalizeIgnoredConflicts([
      ...(target.ignoredConflicts || []),
      ...kinds,
    ]);
    const summariesAfter = analyzeWorkspaceAnimalConflicts(
      currentSnapshot.animals.map((a) =>
        a.id === animalId ? { ...a, ignoredConflicts: nextIgnored } : a
      )
    );
    const stillHasActive = Boolean(summariesAfter.get(animalId)?.hasActiveConflict);
    const updated: Animal = {
      ...target,
      ignoredConflicts: nextIgnored,
      needsAttention: stillHasActive ? target.needsAttention : false,
      _rev: rev,
      updatedAt: ts,
    };
    try {
      const adapter = deps.adapterRef.current;
      if (!adapter) throw storageNotReadyError();
      await adapter.saveAnimal(updated);
      await deps.recordOutboxOps(
        diffEntityFieldsToOperations(
          buildDiffEnvelope(deps, 'animal', target, updated, ts, rev)
        )
      );
      await deps.reloadFromAdapter();
      deps.notify(
        localSaveNotice(
          `Conflict alert ignored for ${target.name}. A soft warning remains visible until the underlying issue is resolved.`
        )
      );
    } catch (err) {
      deps.reportPersistenceFailure(`ignore conflict for ${target.name}`, err);
    }
  });
}

/** Drop ignored conflict kinds (or all of them) and re-raise the attention flag when active. */
export async function restoreAnimalConflictAlertAction(
  deps: EntityWriteDeps,
  animalId: string,
  kinds?: AnimalConflictKind[]
): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const target = currentSnapshot.animals.find((a) => a.id === animalId);
    if (!target) return;
    const ts = deps.nowIsoUtc();
    const rev = deps.nextEntityRev(target.id, target._rev);
    const currentIgnored = normalizeIgnoredConflicts(target.ignoredConflicts);
    const nextIgnored =
      kinds && kinds.length > 0 ? currentIgnored.filter((k) => !kinds.includes(k)) : [];
    const summariesAfter = analyzeWorkspaceAnimalConflicts(
      currentSnapshot.animals.map((a) =>
        a.id === animalId ? { ...a, ignoredConflicts: nextIgnored } : a
      )
    );
    const hasActive = Boolean(summariesAfter.get(animalId)?.hasActiveConflict);
    const updated: Animal = {
      ...target,
      ignoredConflicts: nextIgnored,
      needsAttention: hasActive ? true : target.needsAttention,
      _rev: rev,
      updatedAt: ts,
    };
    try {
      const adapter = deps.adapterRef.current;
      if (!adapter) throw storageNotReadyError();
      await adapter.saveAnimal(updated);
      await deps.recordOutboxOps(
        diffEntityFieldsToOperations(
          buildDiffEnvelope(deps, 'animal', target, updated, ts, rev)
        )
      );
      await deps.reloadFromAdapter();
      deps.notify(localSaveNotice(`Conflict alert re-enabled for ${target.name}.`));
    } catch (err) {
      deps.reportPersistenceFailure(`restore conflict alert for ${target.name}`, err);
    }
  });
}

/** Point one animal at a cage label (or clear it) as a plain revisioned animal write. */
export async function assignAnimalToCageAction(
  deps: EntityWriteDeps,
  animalId: string,
  nextCageLabel: string
): Promise<boolean> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current ?? deps.snapshot;
    const target = currentSnapshot?.animals.find((a) => a.id === animalId);
    if (!target || target.offloadedColdKey) return false;
    const cleanLabel = nextCageLabel.trim();
    if (normalizeCageLabelKey(target.cageLocation) === normalizeCageLabelKey(cleanLabel)) return true;
    const ts = deps.nowIsoUtc();
    const rev = deps.nextEntityRev(target.id, target._rev);
    const updated: Animal = {
      ...target,
      cageLocation: cleanLabel,
      _rev: rev,
      updatedAt: ts,
    };
    try {
      const adapter = deps.adapterRef.current;
      if (!adapter) throw storageNotReadyError();
      await adapter.saveAnimal(updated);
      await deps.recordOutboxOps(
        diffEntityFieldsToOperations(
          buildDiffEnvelope(deps, 'animal', target, updated, ts, rev)
        )
      );
      await deps.reloadFromAdapter();
      deps.notify(
        localSaveNotice(
          cleanLabel
            ? `Assigned ${target.name} to ${cleanLabel}.`
            : `Removed ${target.name} from cage assignment.`
        )
      );
      return true;
    } catch (err) {
      deps.reportPersistenceFailure(`assign ${target.name} to cage`, err);
      return false;
    }
  });
}
