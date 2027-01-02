/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Header, warning and action cards of the Local Backups panel (backup and restore actions).
 *
 * PART 1 — FOR HUMANS: The header, warning and action cards of the Local Backups panel.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the backup, restore and sync-folder actions from the vault controller model.
 */
import type { ReactNode } from 'react';
import {
  AlertTriangle, Archive, FolderSync, HardDrive, Plus, RefreshCw, ShieldCheck, Upload, X,
} from 'lucide-react';
import { RescueBundleLink } from '../development/RescueBundlePanel';
import { formatLocalDate } from '../../domain/localeFormatter';
import { BackupSafetyCheckCard } from '../backup/BackupSafetyCheckCard';
import {
  B, C, D, FS, H, IFI, INK, MUTED, NW, RLG, RXL, S, SHARED_CLASS_9, SHARED_CLASS_11, SHARED_CLASS_12,
  SHARED_TEXT_1, TB, fieldLengthHint,
} from './shared';
import type { UnifiedBackupVaultModel } from './useUnifiedBackupVaultController';

const MH = 'min-h-[44px]';

export function UnifiedBackupVaultCards(m: UnifiedBackupVaultModel, badge: ReactNode) {
  const [
    opfsSupported, opfsBackups, , coldBundlesCount, archivedAnimalsCount, backupSyncStatus,
    pruneSyncWarning, onOpenColdStoreModal, onDismissPruneWarning, onConnectBackupSync,
    onReauthorizeBackupSync, onDisconnectBackupSync, onSyncVaultToSyncNow, , , , currentSnapshot,
    noteInput, setNoteInput, savingVault, syncBusy, setSyncBusy, , , , , , vaultError, , ,
    openingBackupFile, comparingKey, , , drillRunning, drillStatusNotice, , ,
    latestVaultVerifiedIso, openBackupFileRef, tierPolicy, , totalEntries, handleSaveSnapshot,
    handleOpenBackupCopyFile, , , , , , handleTestLatestBackup
  ] = m;
  const downloadedLastIso = currentSnapshot?.settings?.lastBackupMeta?.exportedAtIso ?? null;
  const runSync = async (fn: () => Promise<unknown>) => {
    setSyncBusy(true);
    try { await fn(); } finally { setSyncBusy(false); }
  };
  return (
    <>
      <div className={SHARED_CLASS_12}>
        <div>
          <h3 className={`${TB} ${FS} ${INK} flex items-center gap-2`}>
            <HardDrive className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            <span>Local Backups ({totalEntries})</span>
          </h3>
          <p className={`${TB} ${MUTED} mt-0.5`}>
            {opfsSupported
              ? `Saved inside this browser: up to ${tierPolicy.monthlyCap} monthly, ${tierPolicy.preUpgradeCap} before an upgrade and ${tierPolicy.manualCap} manual Backup Copies, plus ${tierPolicy.rollingIdbCap} rolling Backup Copies${tierPolicy.dehydrateMirrorPhotos ? ' without full photos' : ''}.`
              : `This browser has no local file storage; up to ${tierPolicy.rollingIdbCap} IndexedDB fallback Backup Copies are kept.`}{' '}
Clearing browser data can remove them. Keep a file off-device.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {badge}
          <button type="button" onClick={onOpenColdStoreModal} className={`${MH} px-3 py-1.5 ${RXL} border ${B} ${C} ${TB} font-medium ${H} ${IFI} gap-1.5 ${NW}`}>
            <Archive className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
            <span>
              Offloaded animals ({coldBundlesCount}
              {archivedAnimalsCount > 0
                ? ` · ${archivedAnimalsCount} animal${archivedAnimalsCount === 1 ? '' : 's'}`
                : ''})
            </span>
          </button>
        </div>
      </div>

      {/* Quiet Rescue Bundle link, owned by the hidden `rescue-bundle` module. */}
      {currentSnapshot && <RescueBundleLink snapshot={currentSnapshot} />}

      {/* Unbacked Prune / Sync-Retained Warning Alert */}
      {pruneSyncWarning && (
        <div role="alert" className={`p-3 ${RXL} bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] ${TB} flex items-start justify-between gap-2.5`}>
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className={`${FS} ${INK}`}>
                {pruneSyncWarning.retained
                  ? 'Expiring Local Backups Retained Pending Sync'
                  : 'Aging Local Backups Pruned Without Sync Copy'}
              </div>
              <p className={SHARED_CLASS_11}>{pruneSyncWarning.message}</p>
            </div>
          </div>
          {onDismissPruneWarning && (
            <button type="button" onClick={onDismissPruneWarning} aria-label="Dismiss prune warning" className={`${MH} min-w-[44px] ${RLG} hover:bg-[var(--workspace-surface)]/70 flex items-center justify-center shrink-0`}>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Pre-Prune External Backup Sync Folder */}
      <div className={`p-3.5 ${RXL} ${C} border ${B} space-y-2 ${TB}`}>
        <div className={SHARED_CLASS_12}>
          <div className="space-y-0.5 min-w-0 flex-1">
            <div className={`${FS} ${INK} flex items-center gap-1.5`}>
              <FolderSync className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>Sync folder for extra backups</span>
            </div>
            <p id={SHARED_TEXT_1} className={SHARED_CLASS_11}>
              {!opfsSupported
                ? 'Disabled: local file storage is unavailable in this browser version. Rolling backups remain saved in this browser; download Timestamped Backup (.JSON) copies manually.'
                : backupSyncStatus?.supported
                  ? backupSyncStatus.configured
                    ? `Connected: "${backupSyncStatus.folderName}" · Expiring backups copy here automatically before local cleanup.`
                    : 'Choose a folder on this device or in cloud storage. Old backups copy there before they are removed.'
                  : 'Disabled: Persistent folder access (showDirectoryPicker) is unsupported in this browser (e.g., iOS Safari or older Firefox). Export manual .JSON backups off-device regularly.'}
            </p>
            {opfsSupported && backupSyncStatus?.configured && (
              <div aria-live="polite" className={`${TB} font-mono ${MUTED} pt-0.5`}>
                Permission:{' '}
                <span className={`${INK} ${FS}`}>
                  {backupSyncStatus.permissionState === 'granted'
                    ? 'Ready (auto-offload active)'
                    : backupSyncStatus.permissionState === 'prompt'
                      ? 'Needs re-authorization'
                      : backupSyncStatus.permissionState}
                </span>
                {backupSyncStatus.lastPushFileName && backupSyncStatus.lastPushAtIso
                  ? ` · Last synced ${backupSyncStatus.lastPushFileName} (${formatLocalDate(backupSyncStatus.lastPushAtIso)})`
                  : ''}
                {backupSyncStatus.lastPushError ? ` · ${backupSyncStatus.lastPushError}` : ''}
              </div>
            )}
          </div>
          <div className={SHARED_CLASS_9}>
            {opfsSupported && backupSyncStatus?.supported ? (
              backupSyncStatus.configured ? (
                <>
                  {backupSyncStatus.permissionState !== 'granted' && onReauthorizeBackupSync && (
                    <button type="button" disabled={syncBusy} onClick={() => void runSync(onReauthorizeBackupSync)}
                      className={`${MH} px-3 py-1 ${RLG} bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] ${TB} ${FS} ${NW} ${D}`}>
                      Re-authorize Folder
                    </button>
                  )}
                  {onSyncVaultToSyncNow && (
                    <button type="button" disabled={syncBusy || opfsBackups.length === 0} onClick={() => void runSync(onSyncVaultToSyncNow)}
                      className={`${MH} px-2.5 py-1 ${RLG} border ${B} ${S} ${TB} font-medium ${H} ${IFI} gap-1 ${NW} ${D}`}>
                      <RefreshCw className="w-3 h-3" aria-hidden="true" />
                      Sync Backups Now
                    </button>
                  )}
                  {onDisconnectBackupSync && (
                    <button type="button" disabled={syncBusy} onClick={() => void runSync(onDisconnectBackupSync)}
                      className={`${MH} px-2.5 py-1 ${RLG} border ${B} ${S} ${TB} ${MUTED} hover:text-[var(--workspace-ink)] ${NW} ${D}`}>
                      Disconnect
                    </button>
                  )}
                </>
              ) : (
                onConnectBackupSync && (
                  <button type="button" disabled={syncBusy} onClick={() => void runSync(onConnectBackupSync)}
                    className={`${MH} px-3 py-1.5 ${RLG} bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] ${TB} ${FS} ${IFI} gap-1.5 ${NW} ${D}`}>
                    <FolderSync className="w-3.5 h-3.5" aria-hidden="true" />
                    Connect Backup Folder
                  </button>
                )
              )
            ) : (
              <button type="button" disabled aria-describedby={SHARED_TEXT_1} className={`${MH} px-3 py-1.5 ${RLG} border ${B} ${S} ${MUTED} ${TB} ${FS} ${IFI} gap-1.5 ${NW} opacity-55 cursor-not-allowed`}>
                <FolderSync className="w-3.5 h-3.5" aria-hidden="true" />
                Connect Backup Folder
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Manual Snapshot Creation Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="flex-1 min-w-0 space-y-1">
          <input type="text" aria-label="Optional Backup Copy note" placeholder="Backup Copy label (optional)" value={noteInput} maxLength={120} onChange={(e) => setNoteInput(e.target.value)} className={`w-full ${MH} px-3 py-2 ${RXL} ${C} border ${B} ${TB}`} />
          <p className={`text-[11px] ${MUTED} tabular-nums`}>
            {fieldLengthHint(noteInput, 120)}
          </p>
        </div>
        <button type="button" disabled={savingVault} onClick={() => void handleSaveSnapshot()}
          className={`${MH} max-w-full px-4 py-2 ${RXL} bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] ${TB} ${FS} hover:opacity-95 ${D} ${IFI} justify-center gap-1.5 sm:shrink-0`}>
          <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{savingVault ? 'Saving Local Backup...' : 'Save Local Backup Now'}</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <input ref={openBackupFileRef} type="file" aria-label="Downloaded Backup Copy file" accept=".zip,application/zip" className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            void handleOpenBackupCopyFile(file);
          }} />
        <button type="button" disabled={openingBackupFile}
          aria-describedby="open-backup-copy-hint" onClick={() => openBackupFileRef.current?.click()}
          className={`${MH} max-w-full px-4 py-2 ${RXL} border ${B} ${S} ${TB} ${FS} ${H} ${D} ${IFI} justify-center gap-1.5 ${NW} sm:shrink-0`}>
          <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{openingBackupFile ? 'Checking Backup Copy...' : 'Open Backup Copy from Device'}</span>
        </button>
        <p id="open-backup-copy-hint" className={SHARED_CLASS_11}>
          {opfsSupported
            ? 'Checks a downloaded Backup Copy (.zip) before saving.'
            : 'Read-only preview of a downloaded Backup Copy (.zip). Nothing saved.'}
        </p>
      </div>

      {totalEntries > 0 && currentSnapshot && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <button type="button" disabled={drillRunning || comparingKey !== null}
            onClick={(e) => void handleTestLatestBackup(e.currentTarget)} className={`min-h-11 min-w-11 max-w-full px-4 py-2 ${RXL} border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] ${TB} ${FS} hover:opacity-95 disabled:opacity-50 ${IFI} justify-center gap-1.5 ${NW} sm:shrink-0`}>
            <ShieldCheck className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            <span>{drillRunning ? 'Reading backup…' : 'Test My Latest Backup'}</span>
          </button>
          <p className={SHARED_CLASS_11}>
            Runs a read-only check in memory and opens a throwaway sandbox preview. Your live herd is never changed.
          </p>
        </div>
      )}

      <BackupSafetyCheckCard vaultLastIso={latestVaultVerifiedIso} downloadedLastIso={downloadedLastIso} />

      {drillStatusNotice && (
        <div role="status" aria-live="polite" className={`p-3 ${RXL} bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-ink)]`}>
          {drillStatusNotice}
        </div>
      )}

      {vaultError && (
        <div role="alert" className={`p-3 ${RXL} bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] ${TB} ${INK}`}>
          {vaultError}
        </div>
      )}
    </>
  );
}
