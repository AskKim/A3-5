/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Workspace 4: the maintenance panel and the safeguarded multi-step destructive reset lab.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One render region of `DevelopmentScreen.tsx`, moved here verbatim by IMP-577: markup, class
 * strings, copy, ordering and formatting are byte-identical to the console they came from. The
 * screen owns every hook, state value and handler; this module renders the bindings it is given and
 * nothing else, so the panel keeps its own guard only where it had one.
 */

import type { Dispatch, SetStateAction } from 'react';
import type { DevelopmentScreenProps } from './developmentTypes';
import { DeveloperConsoleSubunitId } from '../../domain/developmentGuardrails';
import { useAsyncSubmitLock } from '../../utils/useAsyncSubmitLock';
import { DiagnosticsAndSupportPanel } from '../DiagnosticsAndSupportPanel';
import { DestructiveResetLab } from './DestructiveResetLab';

export interface MaintenanceWorkspaceProps extends Pick<DevelopmentScreenProps, 'snapshot' | 'storageStatus' | 'deviceCapability' | 'onRefreshStorageStatus' | 'onAnalyzePhotoFootprint' | 'onPruneOrphanPhotos' | 'onReoptimizeOversizedPhotos' | 'onPruneFullResPhotoPayloads' | 'onScanDatabaseHealth' | 'onRepairDatabaseHealth' | 'onResetDatabaseConnection' | 'onPurgeCorruptedCaches' | 'onLocateConflicts' | 'onHydrateSnapshotForExport'> {
  baseId: string;
  subunitOpen: Record<DeveloperConsoleSubunitId, boolean>;
  toggleSubunit: (id: DeveloperConsoleSubunitId) => void;
  archiveExportLock: ReturnType<typeof useAsyncSubmitLock>;
  destructiveLabLock: ReturnType<typeof useAsyncSubmitLock>;
  destructiveArmed: boolean;
  setDestructiveArmed: Dispatch<SetStateAction<boolean>>;
  tmpPurgePhrase: string;
  setTmpPurgePhrase: Dispatch<SetStateAction<string>>;
  syncResetPhrase: string;
  setSyncResetPhrase: Dispatch<SetStateAction<string>>;
  wipePhrase: string;
  setWipePhrase: Dispatch<SetStateAction<string>>;
  factoryResetPhrase: string;
  setFactoryResetPhrase: Dispatch<SetStateAction<string>>;
  labError: string | null;
  setLabError: Dispatch<SetStateAction<string | null>>;
  labFeedback: string | null;
  handleDownloadPreResetJson: () => Promise<void>;
  handlePurgeTmpAction: () => Promise<void>;
  handleClearSyncOutboxAction: () => Promise<void>;
  handleWipeAllRecordsAction: () => Promise<void>;
  handleFactoryRestoreAction: () => Promise<void>;
}

export function MaintenanceWorkspace({ snapshot, storageStatus, deviceCapability, onRefreshStorageStatus, onAnalyzePhotoFootprint, onPruneOrphanPhotos, onReoptimizeOversizedPhotos, onPruneFullResPhotoPayloads, onScanDatabaseHealth, onRepairDatabaseHealth, onResetDatabaseConnection, onPurgeCorruptedCaches, onLocateConflicts, onHydrateSnapshotForExport, baseId, subunitOpen, toggleSubunit, archiveExportLock, destructiveLabLock, destructiveArmed, setDestructiveArmed, tmpPurgePhrase, setTmpPurgePhrase, syncResetPhrase, setSyncResetPhrase, wipePhrase, setWipePhrase, factoryResetPhrase, setFactoryResetPhrase, labError, setLabError, labFeedback, handleDownloadPreResetJson, handlePurgeTmpAction, handleClearSyncOutboxAction, handleWipeAllRecordsAction, handleFactoryRestoreAction }: MaintenanceWorkspaceProps) {
  return (
        <div
          role="tabpanel"
          id={`${baseId}-panel-maintenance`}
          aria-labelledby={`${baseId}-tab-maintenance`}
          className="space-y-5"
        >
          <DiagnosticsAndSupportPanel
            visibleSections="maintenance"
            collapsible
            expanded={subunitOpen.diagnostics_maintenance}
            onToggleExpanded={() => toggleSubunit('diagnostics_maintenance')}
            snapshot={snapshot}
            deviceCapability={deviceCapability}
            storageStatus={storageStatus}
            onRefreshStorageStatus={onRefreshStorageStatus}
            onScanDatabaseHealth={onScanDatabaseHealth}
            onRepairDatabaseHealth={onRepairDatabaseHealth}
            onResetDatabaseConnection={onResetDatabaseConnection}
            onPurgeCorruptedCaches={onPurgeCorruptedCaches}
            onLocateConflicts={onLocateConflicts}
            onHydrateSnapshotForExport={onHydrateSnapshotForExport}
            onAnalyzePhotoFootprint={onAnalyzePhotoFootprint}
            onPruneOrphanPhotos={onPruneOrphanPhotos}
            onReoptimizeOversizedPhotos={onReoptimizeOversizedPhotos}
            onPruneFullResPhotoPayloads={onPruneFullResPhotoPayloads}
          />

          {/* Safeguarded Multi-Step Destructive Reset Lab */}
          <DestructiveResetLab
            baseId={baseId}
            isPanelOpen={subunitOpen.destructive_lab}
            toggleSubunit={toggleSubunit}
            destructiveArmed={destructiveArmed}
            setDestructiveArmed={setDestructiveArmed}
            tmpPurgePhrase={tmpPurgePhrase}
            setTmpPurgePhrase={setTmpPurgePhrase}
            syncResetPhrase={syncResetPhrase}
            setSyncResetPhrase={setSyncResetPhrase}
            wipePhrase={wipePhrase}
            setWipePhrase={setWipePhrase}
            factoryResetPhrase={factoryResetPhrase}
            setFactoryResetPhrase={setFactoryResetPhrase}
            labError={labError}
            setLabError={setLabError}
            labFeedback={labFeedback}
            archiveExportLock={archiveExportLock}
            destructiveLabLock={destructiveLabLock}
            handleDownloadPreResetJson={handleDownloadPreResetJson}
            handlePurgeTmpAction={handlePurgeTmpAction}
            handleClearSyncOutboxAction={handleClearSyncOutboxAction}
            handleWipeAllRecordsAction={handleWipeAllRecordsAction}
            handleFactoryRestoreAction={handleFactoryRestoreAction}
          />
        </div>
  );
}
