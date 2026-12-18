/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saving a species' target-weight curve, its memo pad, and removing a species nobody uses any more.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species profile writes, extracted from `useWorkspaceStore` as a sub-hook.
 *
 * All three actions edit or remove one `SpeciesProfile` record, and all three share the same shape:
 * bump the revision, write the adapter, record the field diff, reload, then tell the user what
 * happened. Deletion adds the guards that matter — a species with records is never removed, the last
 * species is never removed, and a pre-destructive safety snapshot is taken first — plus the cleanup a
 * removed species needs: clear the landing pin, and move the active species off it.
 *
 * Deletion calls `updateSettingsInternal` (the queue-already-held variant): re-entering the write queue
 * from inside a queued task would deadlock.
 */
import { useCallback, useMemo, type MutableRefObject } from 'react';
import {
  countAllSpeciesRecords,
  isSameSpecies,
  normalizeTargetWeightCurve,
  type SpeciesProfile,
  type TargetWeightPoint,
  type WorkspaceSettings,
  type WorkspaceSnapshot,
} from '../../domain/models';
import {
  createOutboxOperation,
  buildDiffEnvelope,
  diffEntityFieldsToOperations,
  type SyncOperation,
} from '../../domain/syncOutbox';
import { getAdjustedNowIsoUtc } from '../../storage/storageProtection';
import { sanitizeSpeciesMemo } from '../../domain/speciesMemo';
import { runMutation } from './slicePorts';

/** The two persistence calls these actions need; the store's full `StorageAdapter` satisfies them. */
interface SpeciesProfileWriteAdapterPort {
  saveSpeciesProfile(profile: SpeciesProfile): Promise<void>;
  deleteSpeciesProfile(profileId: string): Promise<void>;
}

export interface SpeciesProfileWriteDeps {
  /** Serialises writes through the store's single write queue. */
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  adapterRef: MutableRefObject<SpeciesProfileWriteAdapterPort | null>;
  deviceId: string;
  nextEntityRev: (entityUuid: string, currentRev?: number) => number;
  allocateNextLogicalCounter: () => number;
  recordOutboxOps: (operations: SyncOperation[]) => Promise<void>;
  reloadFromAdapter: () => Promise<void>;
  notify: (message: string) => void;
  reportPersistenceFailure: (action: string, error: unknown) => void;
  /** Pre-destructive snapshot, taken before a species is deleted. */
  saveSafetyRollingBackup: (snapshot: WorkspaceSnapshot, note?: string) => Promise<void>;
  /** Settings patch for callers already holding the write queue. */
  updateSettingsInternal: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<void>;
  activeSpeciesName: string;
  setActiveSpeciesName: (name: string) => void;
  /** Narrow on purpose: the route union lives on the store, and importing it here would be a cycle. */
  goHome: () => void;
}

/** Returns `true` when the curve was written, `false` when it was skipped or the write failed. */
export async function updateSpeciesTargetWeightCurveAction(
  deps: SpeciesProfileWriteDeps,
  speciesId: string,
  curve: TargetWeightPoint[]
): Promise<boolean> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    const existing = currentSnapshot?.speciesProfiles.find((sp) => sp.id === speciesId);
    if (!existing) return false;
    const ts = getAdjustedNowIsoUtc();
    const rev = deps.nextEntityRev(existing.id, existing._rev);
    const cleanCurve = normalizeTargetWeightCurve(curve);
    const updated: SpeciesProfile = {
      ...existing,
      targetWeightCurve: cleanCurve,
      _rev: rev,
      updatedAt: ts,
    };
    try {
      const adapter = deps.adapterRef.current;
      if (!adapter) throw new Error('Storage adapter is not ready');
      await adapter.saveSpeciesProfile(updated);
      await deps.recordOutboxOps(
        diffEntityFieldsToOperations(
          buildDiffEnvelope(deps, 'species', existing, updated, ts, rev)
        )
      );
      await deps.reloadFromAdapter();
      deps.notify(
        cleanCurve.length > 0
          ? `Saved ${cleanCurve.length} target weight goal point${cleanCurve.length === 1 ? '' : 's'} for ${existing.name}.`
          : `Cleared target weight curve for ${existing.name}.`
      );
      return true;
    } catch (err) {
      deps.reportPersistenceFailure(`update ${existing.name} target weight curve`, err);
      return false;
    }
  });
}

/** Writes the species memo pad; an unchanged memo is not rewritten. */
export async function saveSpeciesMemoAction(
  deps: SpeciesProfileWriteDeps,
  speciesId: string,
  rawMemoText: unknown,
  options?: { silent?: boolean }
): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const existing = currentSnapshot.speciesProfiles.find((sp) => sp.id === speciesId);
    if (!existing) return;
    const cleanMemo = sanitizeSpeciesMemo(rawMemoText);
    if ((existing.memoText ?? '') === cleanMemo) return;
    const ts = getAdjustedNowIsoUtc();
    const rev = deps.nextEntityRev(existing.id, existing._rev);
    const updated: SpeciesProfile = {
      ...existing,
      memoText: cleanMemo,
      memoUpdatedAt: ts,
      _rev: rev,
      updatedAt: ts,
    };
    try {
      const adapter = deps.adapterRef.current;
      if (!adapter) throw new Error('Storage adapter is not ready');
      await adapter.saveSpeciesProfile(updated);
      await deps.recordOutboxOps(
        diffEntityFieldsToOperations(
          buildDiffEnvelope(deps, 'species', existing, updated, ts, rev)
        )
      );
      await deps.reloadFromAdapter();
      if (!options?.silent) {
        deps.notify(`${existing.name} memo pad saved.`);
      }
    } catch (err) {
      deps.reportPersistenceFailure(`save ${existing.name} memo pad`, err);
    }
  });
}

/** Writes the shared All species memo pad in workspace settings; unchanged text is not rewritten. */
export async function saveAllSpeciesMemoAction(
  deps: SpeciesProfileWriteDeps,
  rawMemoText: unknown,
  options?: { silent?: boolean }
): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const cleanMemo = sanitizeSpeciesMemo(rawMemoText);
    if ((currentSnapshot.settings.allSpeciesMemoText ?? '') === cleanMemo) return;
    const ts = getAdjustedNowIsoUtc();
    await deps.updateSettingsInternal(
      { allSpeciesMemoText: cleanMemo, allSpeciesMemoUpdatedAt: ts },
      { silent: true }
    );
    if (!options?.silent) {
      deps.notify('All species memo pad saved.');
    }
  });
}

/**
 * Removes a configured species. Refuses when it still has records or is the last one, clears the
 * landing pin if it pointed here, and moves the active species home when this was the active one.
 */
export async function deleteSpeciesProfileAction(
  deps: SpeciesProfileWriteDeps,
  profile: SpeciesProfile
): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    try {
      if (currentSnapshot) {
        const remainingRecords = countAllSpeciesRecords(currentSnapshot, profile.name);
        if (remainingRecords > 0) {
          deps.notify(
            `Only empty species can be fully removed (${profile.name} still has ${remainingRecords} record${remainingRecords === 1 ? '' : 's'}).`
          );
          return;
        }
        if (currentSnapshot.speciesProfiles.length <= 1) {
          deps.notify('At least one species must stay in this app.');
          return;
        }
        await deps.saveSafetyRollingBackup(currentSnapshot);
      }
      const ts = getAdjustedNowIsoUtc();
      const adapter = deps.adapterRef.current;
      if (!adapter) throw new Error('Storage adapter is not ready');
      await adapter.deleteSpeciesProfile(profile.id);
      await deps.recordOutboxOps([
        createOutboxOperation({
          entityType: 'species',
          entityUuid: profile.id,
          deviceId: deps.deviceId,
          logicalCounter: deps.allocateNextLogicalCounter(),
          fieldName: '__delete__',
          newValue: true,
          timestamp: ts,
          recordRev: deps.nextEntityRev(profile.id, profile._rev),
        }),
      ]);
      if (
        currentSnapshot &&
        isSameSpecies(currentSnapshot.settings.pinnedLandingSpecies, profile.name)
      ) {
        await deps.updateSettingsInternal({ pinnedLandingSpecies: '' }, { silent: true });
      }
      await deps.reloadFromAdapter();
      if (isSameSpecies(deps.activeSpeciesName, profile.name)) {
        const fallbackName =
          currentSnapshot?.speciesProfiles.find((p) => p.id !== profile.id)?.name || 'Rabbit';
        deps.setActiveSpeciesName(fallbackName);
        deps.goHome();
      }
      deps.notify(`${profile.name} removed from configured species.`);
    } catch (err) {
      deps.reportPersistenceFailure(`remove ${profile.name} species`, err);
    }
  });
}

interface SpeciesProfileWriteActions {
  updateSpeciesTargetWeightCurve: (speciesId: string, curve: TargetWeightPoint[]) => Promise<boolean>;
  saveSpeciesMemo: (
    speciesId: string,
    rawMemoText: unknown,
    options?: { silent?: boolean }
  ) => Promise<void>;
  saveAllSpeciesMemo: (
    rawMemoText: unknown,
    options?: { silent?: boolean }
  ) => Promise<void>;
  deleteSpeciesProfile: (profile: SpeciesProfile) => Promise<void>;
}

export function useSpeciesProfileWrites(deps: SpeciesProfileWriteDeps): SpeciesProfileWriteActions {
  const { enqueueStoreMutation, snapshotRef, adapterRef, deviceId } = deps;
  const { nextEntityRev, allocateNextLogicalCounter, recordOutboxOps, reloadFromAdapter } = deps;
  const { notify, reportPersistenceFailure, saveSafetyRollingBackup, updateSettingsInternal } = deps;
  const { activeSpeciesName, setActiveSpeciesName, goHome } = deps;

  const ports = useMemo<SpeciesProfileWriteDeps>(
    () => ({
      enqueueStoreMutation,
      snapshotRef,
      adapterRef,
      deviceId,
      nextEntityRev,
      allocateNextLogicalCounter,
      recordOutboxOps,
      reloadFromAdapter,
      notify,
      reportPersistenceFailure,
      saveSafetyRollingBackup,
      updateSettingsInternal,
      activeSpeciesName,
      setActiveSpeciesName,
      goHome,
    }),
    [
      enqueueStoreMutation,
      snapshotRef,
      adapterRef,
      deviceId,
      nextEntityRev,
      allocateNextLogicalCounter,
      recordOutboxOps,
      reloadFromAdapter,
      notify,
      reportPersistenceFailure,
      saveSafetyRollingBackup,
      updateSettingsInternal,
      activeSpeciesName,
      setActiveSpeciesName,
      goHome,
    ]
  );

  const updateSpeciesTargetWeightCurve = useCallback(
    (speciesId: string, curve: TargetWeightPoint[]) =>
      updateSpeciesTargetWeightCurveAction(ports, speciesId, curve),
    [ports]
  );

  const saveSpeciesMemo = useCallback(
    (speciesId: string, rawMemoText: unknown, options?: { silent?: boolean }) =>
      saveSpeciesMemoAction(ports, speciesId, rawMemoText, options),
    [ports]
  );

  const saveAllSpeciesMemo = useCallback(
    (rawMemoText: unknown, options?: { silent?: boolean }) =>
      saveAllSpeciesMemoAction(ports, rawMemoText, options),
    [ports]
  );

  const deleteSpeciesProfile = useCallback(
    (profile: SpeciesProfile) => deleteSpeciesProfileAction(ports, profile),
    [ports]
  );

  return {
    updateSpeciesTargetWeightCurve,
    saveSpeciesMemo,
    saveAllSpeciesMemo,
    deleteSpeciesProfile,
  };
}
