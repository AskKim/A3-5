/**
 * PART 1 — FOR HUMANS: Handlers for the developer console.
 * PART 2 — FOR AI / DEVELOPERS: Handlers for the developer console.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The button handlers behind the Developer screen. They run a storage quota
 * probe, an OPFS export canary, an orphan temporary-file sweep, a vault sync flush and an idle
 * worker stop; change the update policy; inject a test diagnostic event; download a pre-reset
 * backup; and run the guarded temporary-file purge, sync-outbox clear, record wipe and factory
 * restore actions. Each action runs only after the keeper presses its button, and the destructive
 * actions check their confirmation phrase first.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * React hook `useDevelopmentScreenHandlers(state, props)` for the lazy Developer route. It reads
 * the workspace snapshot and port-backed callbacks, updates `DevelopmentScreenState`, and returns
 * the handlers used by the Developer panels. Destructive checks use
 * `isDestructiveActionConfirmationValid` from `developmentGuardrails` and a per-action lock.
 * All persistence goes through the callbacks in `DevelopmentScreenProps`; this module writes no
 * records itself. It has no direct DOM access and no storage import.
 */
import { afterPaint } from '@utils/browserUiHelpers';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { formatTimestampedBackupSlug, generateWorkspaceBackupJsonChunks } from '../../domain/syncAndExports';
import { isDestructiveActionConfirmationValid, validateDiagnosticTriggerInput, validatePwaUpdatePolicyOverride } from '../../domain/developmentGuardrails';
import { downloadTextChunks } from '@utils/webFileActions';
import { getDiagnosticsPort, runOpfsExportCanary, sweepOrphanedOpfsTmpOnBoot, flushOpfsBackupsToSyncFolder, terminateIdleArchiveWorker, verifyStorageQuotaForDiagnosticAction } from '../developmentScreenPorts';
import type { DiagnosticEventLevelOverride } from '../../domain/developmentGuardrails';
import type { DevelopmentScreenProps } from './developmentTypes';
import type { DevelopmentScreenState } from './useDevelopmentScreenState';

export function useDevelopmentScreenHandlers(state: DevelopmentScreenState, props: DevelopmentScreenProps) {
  const { snapshot, opfsSupported, deviceCapability, onRefreshStorageStatus, onSyncVaultToSyncFolderNow, onPurgeOpfsTmp, onClearLocalSyncAndReminderState, onHydrateSnapshotForExport, recordBackupExport, onClearAllRecords, onRestoreFactoryDefaults } = props;

  const allPhotos = snapshot.animalPhotos ?? [];
  const totalWorkspaceRecords = snapshot.animals.length + allPhotos.length + snapshot.breedings.length + snapshot.cages.length + snapshot.tasks.length + snapshot.careLogs.length + snapshot.shows.length;

  const handleRunQuotaProbe = async () => {
    const photoBytes = allPhotos.reduce((acc, p) => acc + (p.storedBytes || 0), 0);
    const estRequired = Math.max(512 * 1024, photoBytes + snapshot.animals.length * 1024);
    const res = await verifyStorageQuotaForDiagnosticAction({
      operation: 'support_bundle_zip',
      operationLabel: 'Full Diagnostic + Data Archive Probe',
      estimatedRequiredBytes: estRequired,
      requiresOpfsPreferred: true,
    });
    state.setQuotaProbeReport(res);
    await onRefreshStorageStatus();
    await state.refreshOpfsInspector();
  };

  const handleRunExportCanary = async () => {
    await state.opfsActionLock.runLocked(async () => {
      state.setOpfsToolFeedback(null);
      const res = await runOpfsExportCanary(snapshot);
      await state.refreshOpfsInspector();
      if (res.skipped) {
        state.setOpfsToolFeedback('Export canary skipped (OPFS unavailable or browser tab hidden).');
      } else if (res.ok) {
        state.setOpfsToolFeedback(`OPFS /tmp round-trip canary passed cleanly${res.skippedHeavyZip ? ' (Tier 1 lightweight metadata mode)' : ''}.`);
      } else {
        state.setOpfsToolFeedback(`OPFS canary failed: ${res.reason || 'unknown verification mismatch'}.`);
      }
    });
  };

  const handleSweepOrphanTmp = async () => {
    await state.opfsActionLock.runLocked(async () => {
      state.setOpfsToolFeedback(null);
      const res = await sweepOrphanedOpfsTmpOnBoot();
      await onRefreshStorageStatus();
      await state.refreshOpfsInspector();
      state.setOpfsToolFeedback(res.filesRemoved > 0 ? `Swept ${res.filesRemoved} stale /tmp file(s), reclaiming ${formatByteSizePure(res.bytesFreed)}.` : 'Zero stale orphan files found in OPFS /tmp.');
    });
  };

  const handleFlushVaultToSyncFolder = async () => {
    await state.opfsActionLock.runLocked(async () => {
      state.setOpfsToolFeedback(null);
      if (onSyncVaultToSyncFolderNow) {
        await onSyncVaultToSyncFolderNow();
      } else {
        const res = await flushOpfsBackupsToSyncFolder();
        state.setOpfsToolFeedback(res.pushed > 0 ? `Pushed ${res.pushed} OPFS vault snapshot(s) to connected sync folder.` : `No snapshots flushed (${res.skippedReason || 'check sync folder connection'}).`);
      }
      await state.refreshOpfsInspector();
    });
  };

  const handleTerminateIdleWorker = () => {
    const terminated = terminateIdleArchiveWorker();
    deviceCapability.refreshDetection();
    state.setResourceTick((n) => n + 1);
    state.setWorkerActionFeedback(terminated ? 'Terminated idle Archive/Import Web Worker — released ~15–30 MB worker heap.' : 'No idle Archive Web Worker was active (or an export/import job is currently running).');
  };

  const handleUpdatePolicySelect = (rawPolicy: string) => {
    const check = validatePwaUpdatePolicyOverride(rawPolicy);
    if (!check.ok) {
      state.setUpdateCheckFeedback(check.error);
      return;
    }
    state.pwaUpdate.setPolicy(check.policy);
    getDiagnosticsPort().logDiagnosticEvent({
      level: 'info',
      category: 'lifecycle',
      message: `PWA update policy changed to "${check.policy}" via Development`,
    });
    state.setUpdateCheckFeedback(`Update policy set to "${check.policy}".`);
  };

  const injectDevDiagnosticTrigger = (values: {
    level: DiagnosticEventLevelOverride;
    message: string;
    note: string;
  }): boolean => {
    state.setTriggerError(null);
    state.setTriggerFeedback(null);
    const result = validateDiagnosticTriggerInput({
      level: values.level,
      category: state.triggerCategory,
      message: values.message,
      note: values.note,
    });
    if (!result.ok) {
      state.setTriggerError(result.error);
      return false;
    }

    getDiagnosticsPort().logDiagnosticEvent({
      level: result.value.level,
      category: result.value.category,
      message: result.value.message,
      details: {
        source: 'development_manual_trigger',
        tier: state.assessment.tier,
        opfsSupported,
        ...(result.value.note ? { note: result.value.note } : {}),
      },
    });
    state.setTriggerFeedback(`Recorded validated [${result.value.level}/${result.value.category}] event into diagnostic log.`);
    return true;
  };

  const handleDownloadPreResetJson = async () => {
    await state.archiveExportLock.runLocked(async () => {
      state.setLabError(null);
      state.setLabFeedback(null);
      try {
        const exportSnapshot = onHydrateSnapshotForExport
          ? await onHydrateSnapshotForExport(snapshot)
          : snapshot;
        const filename = `pedigree-full-backup-${formatTimestampedBackupSlug()}.json`;
        await downloadTextChunks(
          filename,
          generateWorkspaceBackupJsonChunks(exportSnapshot),
          'application/json'
        );
        void recordBackupExport('json', filename);
        state.setLabFeedback(`Saved pre-reset JSON backup ${filename} (${exportSnapshot.animals.length} animals).`);
      } catch (err) {
        // Surfaced to user via state.setLabError.
        state.setLabError(err instanceof Error ? err.message : 'Could not prepare pre-reset JSON backup.');
      }
    });
  };

  const handlePurgeTmpAction = async () => {
    if (!state.destructiveArmed || !isDestructiveActionConfirmationValid('purge_opfs_tmp', state.tmpPurgePhrase)) {
      return;
    }
    await state.destructiveLabLock.runLocked(async () => {
      state.setLabError(null);
      state.setLabFeedback(null);
      try {
        const quota = await verifyStorageQuotaForDiagnosticAction({
          operation: 'opfs_tmp_purge',
          operationLabel: 'Purge OPFS /tmp Scratchpad',
          estimatedRequiredBytes: 0,
        });
        const { filesRemoved, bytesFreed } = await onPurgeOpfsTmp();
        state.setTmpPurgePhrase('');
        await onRefreshStorageStatus();
        await state.refreshOpfsInspector();
        state.setLabFeedback(`Purged ${filesRemoved} stale file(s) (${formatByteSizePure(bytesFreed)}) from OPFS /tmp (${quota.opfsSupported ? 'OPFS active' : 'OPFS unavailable'}).`);
      } catch (err) {
        // Surfaced to user via state.setLabError.
        state.setLabError(err instanceof Error ? err.message : 'Failed to purge OPFS /tmp scratchpad.');
      }
    });
  };

  const handleClearSyncOutboxAction = async () => {
    if (
      !state.destructiveArmed ||
      !isDestructiveActionConfirmationValid('clear_sync_outbox', state.syncResetPhrase)
    ) {
      return;
    }
    await state.destructiveLabLock.runLocked(async () => {
      state.setLabError(null);
      state.setLabFeedback(null);
      try {
        await onClearLocalSyncAndReminderState();
        state.setSyncResetPhrase('');
        await state.refreshSyncCounters();
        getDiagnosticsPort().logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message: 'Developer manually cleared local sync outbox & backup reminder metadata',
        });
        state.setLabFeedback('Cleared local delta sync outbox queue, conflict log, and reminder snooze metadata (herd records intact).');
      } catch (err) {
        // Surfaced to user via state.setLabError.
        state.setLabError(err instanceof Error ? err.message : 'Failed to clear sync outbox state.');
      }
    });
  };

  const handleWipeAllRecordsAction = async () => {
    if (
      !state.destructiveArmed ||
      !isDestructiveActionConfirmationValid('wipe_all_animals', state.wipePhrase)
    ) {
      return;
    }
    await state.destructiveLabLock.runLocked(async () => {
      state.setLabError(null);
      state.setLabFeedback(`Clearing ${totalWorkspaceRecords.toLocaleString()} records. This can take a few seconds on a phone — keep this screen open.`);
      // One paint before the wipe: it is a heavy write, and a phone must see this note first.
      await afterPaint();
      try {
        if ((await onClearAllRecords()) === false) throw 0;
        state.setWipePhrase('');
        await onRefreshStorageStatus();
        state.setLabFeedback('All animal, breeding, cage, task, care log, and show records cleared.');
      } catch (err) {
        // Surfaced to user via state.setLabError.
        state.setLabFeedback(null);
        state.setLabError(err instanceof Error ? err.message : 'Failed to clear workspace records.');
      }
    });
  };

  const handleFactoryRestoreAction = async () => {
    if (
      !state.destructiveArmed ||
      !isDestructiveActionConfirmationValid('factory_restore', state.factoryResetPhrase)
    ) {
      return;
    }
    await state.destructiveLabLock.runLocked(async () => {
      state.setLabError(null);
      state.setLabFeedback('Resetting the workspace and loading the sample herds. This can take a few seconds on a phone — keep this screen open.');
      // One paint before the rebuild: it is one long write, and a phone must see this note first.
      await afterPaint();
      try {
        if ((await onRestoreFactoryDefaults()) === false) throw 0;
        state.setFactoryResetPhrase('');
        await onRefreshStorageStatus();
        state.setLabFeedback('App restored to factory defaults and sample herds reloaded.');
      } catch (err) {
        // Surfaced to user via state.setLabError.
        state.setLabFeedback(null);
        state.setLabError(err instanceof Error ? err.message : 'Failed to restore factory defaults.');
      }
    });
  };


  return {
    handleRunQuotaProbe, handleRunExportCanary, handleSweepOrphanTmp, handleFlushVaultToSyncFolder,
    handleTerminateIdleWorker, handleUpdatePolicySelect, injectDevDiagnosticTrigger,
    handleDownloadPreResetJson, handlePurgeTmpAction, handleClearSyncOutboxAction,
    handleWipeAllRecordsAction, handleFactoryRestoreAction,
  };
}
