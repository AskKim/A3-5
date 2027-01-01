/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saving workspace preferences (every settings toggle in the app) and pinning a species hub as the startup page.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Settings-write actions, extracted from `useWorkspaceStore` as a sub-hook.
 *
 * Every settings toggle in the app funnels through `updateSettingsInternal`: merge the patch, bump the
 * revision, persist, record the field diff in the outbox, keep the render snapshot and the pedigree
 * depth in step, and tell the user unless the caller asked for silence. The landing pin is a caller of
 * it that knows only about pinning.
 *
 * The store keeps ownership of the write queue, the snapshot refs, the outbox and the toast; this slice
 * takes those as ports plus a narrow `saveSettings` adapter port. Bodies are plain functions so they can
 * be exercised without a React renderer; the sub-hook only supplies `useCallback` identity.
 */
import { useCallback, useMemo, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import {
  isSameSpecies,
  type PedigreeGenerationDepth,
  type WorkspaceSettings,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { diffEntityFieldsToOperations, type SyncOperation } from '../../domain/syncOutbox';
import { mergeRecurringChoreDaysMaps } from '../../domain/recurringChoreBackup';
import { readRecurringChoreDaysMap } from '../../domain/recurringChore';
import { getAdjustedNowIsoUtc } from '../../storage/storageProtection';
import { localSaveNotice } from '../../app/localSaveNotice';
import { runMutation, storageNotReadyError } from './slicePorts';

/** The one persistence call these actions need; the store's full `StorageAdapter` satisfies it. */
interface SettingsAdapterPort {
  saveSettings(settings: WorkspaceSettings): Promise<void>;
}

export interface SettingsActionDeps {
  /** Serializes writes through the store's single write queue. */
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  /** The render-state setter; settings must reach the rendered tree, not only the ref. */
  setSnapshot: Dispatch<SetStateAction<WorkspaceSnapshot | null>>;
  adapterRef: MutableRefObject<SettingsAdapterPort | null>;
  deviceId: string;
  nextEntityRev: (entityUuid: string, currentRev?: number) => number;
  allocateNextLogicalCounter: () => number;
  recordOutboxOps: (operations: SyncOperation[]) => Promise<void>;
  /** Mirrors `settings.defaultGenerations` into the store's pedigree-depth state. */
  setPedigreeGenerations: (depth: PedigreeGenerationDepth) => void;
  notify: (message: string) => void;
  reportPersistenceFailure: (action: string, error: unknown) => void;
}

/** Applies a settings patch. Callers already inside the write queue use this directly. */
export async function updateSettingsInternalAction(
  deps: SettingsActionDeps,
  patch: Partial<WorkspaceSettings>,
  options?: { silent?: boolean }
): Promise<boolean> {
  const currentSnapshot = deps.snapshotRef.current;
  if (!currentSnapshot) return false;
  try {
    const ts = getAdjustedNowIsoUtc();
    const rev = deps.nextEntityRev(currentSnapshot.settings.id, currentSnapshot.settings._rev);
    // The repeat rule for a chore lives in a device-local map, so fold the device's rules into the
    // saved settings on every settings write. A patch that names the field wins, so a restore is
    // never overwritten by the device it lands on.
    const recurringChoreDays =
      patch.recurringChoreDays !== undefined
        ? patch.recurringChoreDays
        : mergeRecurringChoreDaysMaps(
            currentSnapshot.settings.recurringChoreDays,
            readRecurringChoreDaysMap()
          );
    const updated: WorkspaceSettings = {
      ...currentSnapshot.settings,
      ...patch,
      ...(patch.recurringChoreDays !== undefined || Object.keys(recurringChoreDays).length > 0
        ? { recurringChoreDays }
        : {}),
      _rev: rev,
      updatedAt: ts,
    };
    const adapter = deps.adapterRef.current;
    if (!adapter) throw storageNotReadyError();
    await adapter.saveSettings(updated);
    const ops = diffEntityFieldsToOperations({
      entityType: 'settings',
      previous: currentSnapshot.settings,
      next: updated,
      deviceId: deps.deviceId,
      nextCounter: deps.allocateNextLogicalCounter,
      timestamp: ts,
      recordRev: rev,
    });
    await deps.recordOutboxOps(ops);
    if (patch.defaultGenerations) {
      deps.setPedigreeGenerations(patch.defaultGenerations);
    }
    deps.snapshotRef.current = { ...currentSnapshot, settings: updated };
    deps.setSnapshot((prev) => (prev ? { ...prev, settings: updated } : prev));
    if (!options?.silent) {
      deps.notify(localSaveNotice('Workspace preferences saved locally.'));
    }
    return true;
  } catch (err) {
    deps.reportPersistenceFailure('save workspace preferences', err);
    return false;
  }
}

export async function updateSettingsAction(
  deps: SettingsActionDeps,
  patch: Partial<WorkspaceSettings>,
  options?: { silent?: boolean }
): Promise<boolean> {
  return runMutation(deps, () => updateSettingsInternalAction(deps, patch, options));
}

/** Pins a species hub as the startup landing page, or clears the pin when that species is already pinned. */
export async function togglePinSpeciesLandingAction(
  deps: SettingsActionDeps,
  speciesName: string
): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const currentlyPinned = isSameSpecies(
      currentSnapshot.settings.pinnedLandingSpecies,
      speciesName
    );
    const nextPinned = currentlyPinned ? '' : speciesName;
    if (
      await updateSettingsInternalAction(
        deps,
        { pinnedLandingSpecies: nextPinned },
        { silent: true }
      )
    ) {
      deps.notify(
        localSaveNotice(
          nextPinned
            ? `Pinned ${speciesName} hub as your startup landing page.`
            : 'Unpinned startup species — app will open on All-Species Home.'
        )
      );
    }
  });
}

interface SettingsActions {
  /** Settings patch that other actions may call while already holding the write queue. */
  updateSettingsInternal: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<boolean>;
  updateSettings: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<boolean>;
  togglePinSpeciesLanding: (speciesName: string) => Promise<void>;
}

export function useSettingsActions(deps: SettingsActionDeps): SettingsActions {
  const { enqueueStoreMutation, snapshotRef, setSnapshot, adapterRef } = deps;
  const { deviceId, nextEntityRev, allocateNextLogicalCounter, recordOutboxOps } = deps;
  const { setPedigreeGenerations, notify, reportPersistenceFailure } = deps;

  const ports = useMemo<SettingsActionDeps>(
    () => ({
      enqueueStoreMutation,
      snapshotRef,
      setSnapshot,
      adapterRef,
      deviceId,
      nextEntityRev,
      allocateNextLogicalCounter,
      recordOutboxOps,
      setPedigreeGenerations,
      notify,
      reportPersistenceFailure,
    }),
    [
      enqueueStoreMutation,
      snapshotRef,
      setSnapshot,
      adapterRef,
      deviceId,
      nextEntityRev,
      allocateNextLogicalCounter,
      recordOutboxOps,
      setPedigreeGenerations,
      notify,
      reportPersistenceFailure,
    ]
  );

  const updateSettingsInternal = useCallback(
    (patch: Partial<WorkspaceSettings>, options?: { silent?: boolean }) =>
      updateSettingsInternalAction(ports, patch, options),
    [ports]
  );

  const updateSettings = useCallback(
    (patch: Partial<WorkspaceSettings>, options?: { silent?: boolean }) =>
      updateSettingsAction(ports, patch, options),
    [ports]
  );

  const togglePinSpeciesLanding = useCallback(
    (speciesName: string) => togglePinSpeciesLandingAction(ports, speciesName),
    [ports]
  );

  return { updateSettingsInternal, updateSettings, togglePinSpeciesLanding };
}
