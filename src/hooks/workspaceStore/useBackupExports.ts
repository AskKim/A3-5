/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Backup state for the reminder banner, plus the one way a snapshot is made
 * export-ready: photos hydrated, then rolling/OPFS/native copies written.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Backup meta, export hydration and native vault mirroring, extracted from `useWorkspaceStore`
 * (Q7 slice: backup meta, export hydration and native vault mirroring).
 *
 * Every export and every destructive action funnels through two functions here:
 * `hydrateSnapshotForExport` (waits for the write queue, falls back to the live snapshot, and pulls
 * full-res photos through the adapter or the bounded cache) and `saveSafetyRollingBackup` (the
 * rolling IDB copy, the OPFS vault copy and the native bridge mirror, all settled together).
 *
 * The reminder state itself is derived: the persisted settings win, the local values fill in while a
 * write is in flight, and `clockSkewMs` keeps the evaluation on server time. The action bodies live
 * in `backupExportUnits.ts` and `backupExportUnits.ts`.
 */
import { useCallback, useMemo } from 'react';
import { evaluateBackupStatus } from '../../domain/backupStatus';
import { getAdjustedNowMs } from '../../storage/storageProtection';
import { resolveEffectiveSnoozedUntilMs } from './backupReminder';
import type {
  BackupExports,
  BackupExportsDeps,
} from './backupExportDeps';
import { hydrateSnapshotForExportAction } from './backupExportUnits';
import {
  mirrorSnapshotToNativeVaultIfWrappedAction,
  saveSafetyRollingBackupAction,
} from './backupExportUnits';

export type { BackupExportsDeps } from './backupExportDeps';
export { hydrateSnapshotForExportAction } from './backupExportUnits';
export {
  mirrorSnapshotToNativeVaultIfWrappedAction,
  saveSafetyRollingBackupAction,
} from './backupExportUnits';

export function useBackupExports(deps: BackupExportsDeps): BackupExports {
  const {
    snapshot,
    localLastBackupMeta,
    localSnoozedUntilMs,
    clockSkewMs,
    writeQueueRef,
    snapshotRef,
    adapterRef,
    photoCacheRef,
    activeBridge,
    refreshVaultAndColdStore,
  } = deps;

  const effectiveLastBackupMeta =
    snapshot?.settings.lastBackupMeta ?? localLastBackupMeta;

  const effectiveBackupSnoozedUntilMs: number = resolveEffectiveSnoozedUntilMs(
    snapshot?.settings.backupReminderSnoozedUntilMs,
    localSnoozedUntilMs
  );

  const backupStatus = useMemo(() => {
    if (!snapshot) return null;
    void clockSkewMs;
    return evaluateBackupStatus(
      snapshot,
      effectiveLastBackupMeta,
      getAdjustedNowMs(),
      effectiveBackupSnoozedUntilMs
    );
  }, [snapshot, effectiveLastBackupMeta, effectiveBackupSnoozedUntilMs, clockSkewMs]);

  const ports = useMemo(
    () => ({
      snapshot,
      localLastBackupMeta,
      localSnoozedUntilMs,
      clockSkewMs,
      writeQueueRef,
      snapshotRef,
      adapterRef,
      photoCacheRef,
      activeBridge,
      refreshVaultAndColdStore,
    }),
    [
      snapshot,
      localLastBackupMeta,
      localSnoozedUntilMs,
      clockSkewMs,
      writeQueueRef,
      snapshotRef,
      adapterRef,
      photoCacheRef,
      activeBridge,
      refreshVaultAndColdStore,
    ]
  );

  const hydrateSnapshotForExport = useCallback(
    (targetSnapshot?: Parameters<typeof hydrateSnapshotForExportAction>[1], filterSpecies?: string) =>
      hydrateSnapshotForExportAction(ports, targetSnapshot, filterSpecies),
    [ports]
  );

  const mirrorSnapshotToNativeVaultIfWrapped = useCallback(
    (
      hydratedSnapshot: Parameters<typeof mirrorSnapshotToNativeVaultIfWrappedAction>[1],
      kind: 'manual' | 'monthly' | 'pre_reset' | 'pre_upgrade'
    ) => mirrorSnapshotToNativeVaultIfWrappedAction(ports, hydratedSnapshot, kind),
    [ports]
  );

  const saveSafetyRollingBackup = useCallback(
    (targetSnapshot: Parameters<typeof saveSafetyRollingBackupAction>[1], note?: string) =>
      saveSafetyRollingBackupAction(ports, targetSnapshot, note),
    [ports]
  );

  return {
    effectiveLastBackupMeta,
    effectiveBackupSnoozedUntilMs,
    backupStatus,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    saveSafetyRollingBackup,
  };
}
