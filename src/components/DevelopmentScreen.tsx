/**
 * PART 1 — FOR HUMANS: Developer console screen composition.
 * PART 2 — FOR AI / DEVELOPERS: Developer console screen composition.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { CLASSES } from './development/developmentClasses';
import { CapabilityMatrix } from './development/CapabilityMatrix';
import { ConsoleWorkspaceTabs } from './development/ConsoleWorkspaceTabs';
import { DevelopmentHeader } from './development/DevelopmentHeader';
import { ReadOnlySafeModePanel } from './development/ReadOnlySafeModePanel';
import { HostTelemetryStrip } from './development/HostTelemetryStrip';
import { LogsSupportWorkspace } from './development/LogsSupportWorkspace';
import { MaintenanceWorkspace } from './development/MaintenanceWorkspace';
import { RescueBundlePanel } from './development/RescueBundlePanel';
import { RuntimeSyncWorkspace } from './development/RuntimeSyncWorkspace';
import { StorageWorkspace } from './development/StorageWorkspace';
import { buildBrowserMatrixEntries } from './development/runtimeBrowserMatrix';
import type { DevelopmentScreenProps } from './development/developmentTypes';
import { useDevelopmentScreenState } from './development/useDevelopmentScreenState';
import { useDevelopmentScreenHandlers } from './development/useDevelopmentScreenHandlers';
import { isModulePanelOn } from '../app/moduleHiderIds';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { staticFileHrefFor } from '@domain/routePaths';

export function DevelopmentScreen(props: DevelopmentScreenProps) {
  const {snapshot, engineName, storageStatus, opfsSupported, opfsVaultBackups, deviceCapability, deviceId, rollingBackups = [], syncOperations: syncOperationsProp, syncConflicts: syncConflictsProp, backupSyncStatus, cloudSyncState, onSyncVaultToSyncFolderNow, onBackToSettings, onOpenImportExportHub, onOpenPromptsDirectory, onOpenSuggestionsBacklog, onRefreshStorageStatus, onRequestPersistentStorage, onPurgeOpfsTmp, onClearLocalSyncAndReminderState, recordBackupExport, onAnalyzePhotoFootprint, onPruneOrphanPhotos, onReoptimizeOversizedPhotos, onPruneFullResPhotoPayloads, onScanDatabaseHealth, onRepairDatabaseHealth, onResetDatabaseConnection, onPurgeCorruptedCaches, onLocateConflicts, onHydrateSnapshotForExport, onSaveManualOpfsVaultBackup, onCreateVerifiedPreUpgradeBackup, onSeedAllSpecies, onClearAllRecords,} = props;

  const adminOn = isAppRouteEnabled('admin');
  const s = useDevelopmentScreenState(props);
  const h = useDevelopmentScreenHandlers(s, props);

  const sSt = s.activeTab === 'storage' || s.activeTab === 'all';
  const sRt = s.activeTab === 'runtime' || s.activeTab === 'all';
  const sLt = s.activeTab === 'logs' || s.activeTab === 'all';
  const sMt = s.activeTab === 'maintenance' || s.activeTab === 'all';

  const poc = s.liveSyncOps?.length ?? null;
  const ucc = s.liveSyncConflicts?.length ?? null;
  const rtb = rollingBackups.reduce((acc, r) => acc + (r.byteSize || 0), 0);

  const bme = buildBrowserMatrixEntries({ activeBrowserCompat: s.activeBrowserCompat, persistStorageSupported: s.persistStorageSupported, storageStatus: storageStatus, liveResourceSnapshot: s.liveResourceSnapshot, platformBridge: s.platformBridge });

  const swp = { snapshot: snapshot, storageStatus: storageStatus, deviceCapability: deviceCapability, onRefreshStorageStatus: onRefreshStorageStatus, onAnalyzePhotoFootprint: onAnalyzePhotoFootprint, onPruneOrphanPhotos: onPruneOrphanPhotos, onReoptimizeOversizedPhotos: onReoptimizeOversizedPhotos, onPruneFullResPhotoPayloads: onPruneFullResPhotoPayloads, onScanDatabaseHealth: onScanDatabaseHealth, onRepairDatabaseHealth: onRepairDatabaseHealth, onResetDatabaseConnection: onResetDatabaseConnection, onPurgeCorruptedCaches: onPurgeCorruptedCaches, onLocateConflicts: onLocateConflicts, onHydrateSnapshotForExport: onHydrateSnapshotForExport };

  return (
    <div className="t space-y-5 min-w-0 max-w-full">
      <DevelopmentHeader
        engineName={engineName}
        onBackToSettings={onBackToSettings}
        onOpenPromptsDirectory={adminOn ? onOpenPromptsDirectory : undefined}
        onOpenSuggestionsBacklog={adminOn ? onOpenSuggestionsBacklog : undefined}
        connectivity={s.connectivity}
        isEverythingOpen={s.isEverythingOpen}
        handleToggleAllPanels={s.handleToggleAllPanels}
        liveResourceSnapshot={s.liveResourceSnapshot}
      />

      <ReadOnlySafeModePanel />
      <HostTelemetryStrip
        assessment={s.assessment}
        snapshot={snapshot}
        storageStatus={storageStatus}
        opfsSupported={opfsSupported}
        baseId={s.baseId}
        connectivity={s.connectivity}
        pwaUpdate={s.pwaUpdate}
        subunitOpen={s.subunitOpen}
        toggleSubunit={s.toggleSubunit}
        collectionFootprint={s.collectionFootprint}
        workload={s.workload}
        pendingOutboxCount={poc}
        unresolvedConflictCount={ucc}
      />
      <CapabilityMatrix
        assessment={s.assessment}
        snapshot={snapshot}
        deviceCapability={deviceCapability}
        baseId={s.baseId}
        subunitOpen={s.subunitOpen}
        toggleSubunit={s.toggleSubunit}
        activeTierPolicy={s.activeTierPolicy}
      />
      <ConsoleWorkspaceTabs
        baseId={s.baseId}
        activeTab={s.activeTab}
        setActiveTab={s.setActiveTab}
        setLastSingleTab={s.setLastSingleTab}
        unresolvedConflictCount={ucc}
      />
      {isModulePanelOn('rescue-bundle') && (
        <RescueBundlePanel
          snapshot={snapshot}
          storageStatus={storageStatus}
          engineName={engineName}
        />
      )}
      {sSt && (
        <StorageWorkspace
          snapshot={snapshot}
          storageStatus={storageStatus}
          opfsSupported={opfsSupported}
          opfsVaultBackups={opfsVaultBackups}
          rollingBackups={rollingBackups}
          onRefreshStorageStatus={onRefreshStorageStatus}
          onRequestPersistentStorage={onRequestPersistentStorage}
          onSaveManualOpfsVaultBackup={onSaveManualOpfsVaultBackup}
          onCreateVerifiedPreUpgradeBackup={onCreateVerifiedPreUpgradeBackup}
          baseId={s.baseId}
          pwaUpdate={s.pwaUpdate}
          subunitOpen={s.subunitOpen}
          toggleSubunit={s.toggleSubunit}
          collectionFootprint={s.collectionFootprint}
          persistStorageSupported={s.persistStorageSupported}
          handleRunQuotaProbe={h.handleRunQuotaProbe}
          quotaProbeReport={s.quotaProbeReport}
          preUpgradeBackupLock={s.preUpgradeBackupLock}
          opfsActionLock={s.opfsActionLock}
          setPreUpgradeFeedback={s.setPreUpgradeFeedback}
          preUpgradeFeedback={s.preUpgradeFeedback}
          refreshOpfsInspector={s.refreshOpfsInspector}
          opfsReport={s.opfsReport}
          expandedOpfsNs={s.expandedOpfsNs}
          setExpandedOpfsNs={s.setExpandedOpfsNs}
          priorSentinel={s.priorSentinel}
          pruneWarning={s.pruneWarning}
          setPruneWarning={s.setPruneWarning}
          handleRunExportCanary={h.handleRunExportCanary}
          handleSweepOrphanTmp={h.handleSweepOrphanTmp}
          handleFlushVaultToSyncFolder={h.handleFlushVaultToSyncFolder}
          opfsToolFeedback={s.opfsToolFeedback}
          rollingTotalBytes={rtb}
        />
      )}
      {sRt && (
        <RuntimeSyncWorkspace
          deviceId={deviceId}
          backupSyncStatus={backupSyncStatus}
          cloudSyncState={cloudSyncState}
          onOpenImportExportHub={onOpenImportExportHub}
          baseId={s.baseId}
          connectivity={s.connectivity}
          pwaUpdate={s.pwaUpdate}
          platformBridge={s.platformBridge}
          subunitOpen={s.subunitOpen}
          toggleSubunit={s.toggleSubunit}
          liveResourceSnapshot={s.liveResourceSnapshot}
          pendingOutboxCount={poc}
          unresolvedConflictCount={ucc}
          updateCheckLock={s.updateCheckLock}
          handleUpdatePolicySelect={h.handleUpdatePolicySelect}
          updateCheckFeedback={s.updateCheckFeedback}
          setUpdateCheckFeedback={s.setUpdateCheckFeedback}
          browserMatrixEntries={bme}
          handleTerminateIdleWorker={h.handleTerminateIdleWorker}
          activeBrowserCompat={s.activeBrowserCompat}
          workerActionFeedback={s.workerActionFeedback}
          pausedJobs={s.pausedJobs}
          setResourceTick={s.setResourceTick}
          nativeEvents={s.nativeEvents}
          refreshSyncCounters={s.refreshSyncCounters}
        />
      )}
      {sLt && (
        <LogsSupportWorkspace
          {...swp}
          onSeedAllSpecies={onSeedAllSpecies}
          baseId={s.baseId}
          adminOn={adminOn}
          subunitOpen={s.subunitOpen}
          toggleSubunit={s.toggleSubunit}
          destructiveLabLock={s.destructiveLabLock}
          onInjectDiagnosticTrigger={h.injectDevDiagnosticTrigger}
          triggerCategory={s.triggerCategory}
          setTriggerCategory={s.setTriggerCategory}
          triggerError={s.triggerError}
          triggerFeedback={s.triggerFeedback}
          setTriggerFeedback={s.setTriggerFeedback}
        />
      )}
      {sMt && (
        <MaintenanceWorkspace
          {...swp}
          onCreateVerifiedPreUpgradeBackup={onCreateVerifiedPreUpgradeBackup}
          baseId={s.baseId}
          adminOn={adminOn}
          subunitOpen={s.subunitOpen}
          toggleSubunit={s.toggleSubunit}
          archiveExportLock={s.archiveExportLock}
          destructiveLabLock={s.destructiveLabLock}
          destructiveArmed={s.destructiveArmed}
          setDestructiveArmed={s.setDestructiveArmed}
          tmpPurgePhrase={s.tmpPurgePhrase}
          setTmpPurgePhrase={s.setTmpPurgePhrase}
          syncResetPhrase={s.syncResetPhrase}
          setSyncResetPhrase={s.setSyncResetPhrase}
          wipePhrase={s.wipePhrase}
          setWipePhrase={s.setWipePhrase}
          factoryResetPhrase={s.factoryResetPhrase}
          setFactoryResetPhrase={s.setFactoryResetPhrase}
          labError={s.labError}
          setLabError={s.setLabError}
          labFeedback={s.labFeedback}
          handleDownloadPreResetJson={h.handleDownloadPreResetJson}
          handlePurgeTmpAction={h.handlePurgeTmpAction}
          handleClearSyncOutboxAction={h.handleClearSyncOutboxAction}
          handleWipeAllRecordsAction={h.handleWipeAllRecordsAction}
          handleFactoryRestoreAction={h.handleFactoryRestoreAction}
        />
      )}
      {adminOn && (
        <div className={`${CLASSES.p} pt-4 space-y-3`}>
          <div className={`flex flex-wrap ${CLASSES.r} gap-2`}>
            <div>
              <h3 className={`text-xs ${CLASSES.e}`}>
                Extensible External Schema Registry
              </h3>
              <p className={CLASSES.c}>
                Future external platform templates can drop in without UI rewrites.
              </p>
            </div>
            <span className={`font-mono ${CLASSES.c}`}>
              All built-in schemas ready
            </span>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4">
        <h3 className="text-sm font-bold text-[var(--workspace-ink)]">Privacy Policy</h3>
        <p className="mt-1 text-xs text-[var(--workspace-muted)]">
          Your records stay on your device. What we do with data, in plain language.
        </p>
        <a
          href={staticFileHrefFor('privacy.html', import.meta.env.BASE_URL || '/')}
          className="mt-2 inline-flex items-center min-h-[44px] text-sm font-semibold text-[var(--workspace-ink)] underline underline-offset-2"
        >
          Read the Privacy Policy
        </a>
      </div>
    </div>
  );

}
