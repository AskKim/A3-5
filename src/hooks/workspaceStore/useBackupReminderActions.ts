/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The actions behind the backup reminder: export, snooze and reset.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Backup-reminder actions, extracted from `useWorkspaceStore` as a sub-hook.
 *
 * The hook keeps ownership of state and persistence wiring; this slice takes the two mutation
 * helpers it needs (`enqueueStoreMutation`, `updateSettingsInternal`) plus the ref/setters it must
 * touch. The bodies live as plain functions so they can be exercised without a React renderer; the
 * sub-hook only supplies `useCallback` identity.
 */
import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { computeBackupContentFingerprint, type LastBackupMeta } from '../../domain/backupStatus';
import type { WorkspaceSnapshot, WorkspaceSettings } from '../../domain/models';
import { getAdjustedNowIsoUtc, getAdjustedNowMs } from '../../storage/storageProtection';
import {
  clearStoredSnoozedUntilMs,
  computeSnoozedUntilMs,
  writeStoredLastBackupMeta,
  writeStoredSnoozedUntilMs,
} from './backupReminder';
import { runMutation } from './slicePorts';
import { isModulePanelOn } from '../../app/moduleHiderIds';

export type BackupExportFormat = 'zip' | 'sqlite' | 'json';

export interface BackupReminderActionDeps {
  /** Serializes writes through the store's single write queue. */
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  /** Writes settings into the live snapshot; the caller owns revisions, outbox and notifications. */
  updateSettingsInternal: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<boolean>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  setLocalLastBackupMeta: Dispatch<SetStateAction<LastBackupMeta | null>>;
  setLocalSnoozedUntilMs: Dispatch<SetStateAction<number>>;
}

export async function recordBackupExportAction(
  deps: BackupReminderActionDeps,
  format: BackupExportFormat,
  fileName?: string
): Promise<void> {
  // Exporting is allowed in Read-Only Safe Mode; do not turn its success into a failed settings write.
  if (isModulePanelOn('read-only-safe-mode')) return;
  const snapshot = deps.snapshotRef.current;
  const meta: LastBackupMeta = {
    exportedAtIso: getAdjustedNowIsoUtc(),
    format,
    fileName,
    // The records as they look right now. The banner later compares against this, so a clock tick
    // with no changed record cannot raise it, and a real edit always can.
    ...(snapshot ? { contentFingerprint: computeBackupContentFingerprint(snapshot) } : {}),
  };
  deps.setLocalLastBackupMeta(meta);
  deps.setLocalSnoozedUntilMs(0);
  writeStoredLastBackupMeta(meta);
  clearStoredSnoozedUntilMs();
  if (snapshot) {
    await runMutation(deps, () =>
      deps.updateSettingsInternal(
        { lastBackupMeta: meta, backupReminderSnoozedUntilMs: 0 },
        { silent: true }
      )
    );
  }
}

export async function snoozeBackupReminderAction(
  deps: BackupReminderActionDeps,
  hours: number = 24
): Promise<void> {
  const untilMs = computeSnoozedUntilMs(getAdjustedNowMs(), hours);
  deps.setLocalSnoozedUntilMs(untilMs);
  writeStoredSnoozedUntilMs(untilMs);
  if (deps.snapshotRef.current) {
    await runMutation(deps, () =>
      deps.updateSettingsInternal({ backupReminderSnoozedUntilMs: untilMs }, { silent: true })
    );
  }
}

interface BackupReminderActions {
  recordBackupExport: (format: BackupExportFormat, fileName?: string) => Promise<void>;
  snoozeBackupReminder: (hours?: number) => Promise<void>;
}

export function useBackupReminderActions(deps: BackupReminderActionDeps): BackupReminderActions {
  const { enqueueStoreMutation, updateSettingsInternal, snapshotRef } = deps;
  const { setLocalLastBackupMeta, setLocalSnoozedUntilMs } = deps;

  const recordBackupExport = useCallback(
    (format: BackupExportFormat, fileName?: string) =>
      recordBackupExportAction(
        {
          enqueueStoreMutation,
          updateSettingsInternal,
          snapshotRef,
          setLocalLastBackupMeta,
          setLocalSnoozedUntilMs,
        },
        format,
        fileName
      ),
    [
      enqueueStoreMutation,
      updateSettingsInternal,
      snapshotRef,
      setLocalLastBackupMeta,
      setLocalSnoozedUntilMs,
    ]
  );

  const snoozeBackupReminder = useCallback(
    (hours: number = 24) =>
      snoozeBackupReminderAction(
        {
          enqueueStoreMutation,
          updateSettingsInternal,
          snapshotRef,
          setLocalLastBackupMeta,
          setLocalSnoozedUntilMs,
        },
        hours
      ),
    [
      enqueueStoreMutation,
      updateSettingsInternal,
      snapshotRef,
      setLocalLastBackupMeta,
      setLocalSnoozedUntilMs,
    ]
  );

  return { recordBackupExport, snoozeBackupReminder };
}
