/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Workspace 1: quota pre-flight, persistence lock, OPFS namespace inspector and canary, prior-use sentinel, and the collection footprint.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Workspace 1, moved out of `DevelopmentScreen.tsx` by IMP-577: quota pre-flight, persistence lock,
 * OPFS inspector and canary, prior-use sentinel and the collection footprint, rendered from the
 * props it is given.
 */

import { CLASSES } from './developmentClasses';
import type { Dispatch, SetStateAction } from 'react';
import type { OpfsPruneSyncWarning, PriorUseSentinel } from '../../app/ports/opfsStorage';
import type { OpfsNamespacesInspectionReport } from '../../app/ports/opfsStorage';
import type { RollingBackupMeta } from '../../app/ports/storageProtection';
import type { DevelopmentScreenProps } from './developmentTypes';
import { clearOpfsPruneSyncWarning } from '../../app/ports/opfsStorage';
import { usePwaUpdateStatus } from '../../app/ports/pwaUpdateManager';
import { DiagnosticQuotaPreflightResult } from '../../app/ports/storageProtection';
import { DeveloperConsoleSubunitId, computeSnapshotCollectionFootprint } from '../../domain/developmentGuardrails';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { QUARANTINE_LISTING_UNAVAILABLE_MESSAGE } from '../../domain/quarantineSummary';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { Archive, ChevronDown, ChevronUp, Database, FolderSearch, HardDrive, RefreshCw, ShieldCheck, Zap } from 'lucide-react';

const CLS_0 = `${CLASSES.f} border ${CLASSES.b} disabled:opacity-50`;
const CLS_1 = `${CLASSES.f} border ${CLASSES.b} inline-flex items-center gap-1.5`;
const CLS_2 = `p-3 ${CLASSES.i} border-[var(--workspace-border)]`;
const CLS_3 = `${CLASSES.u} group-hover:text-[var(--workspace-ink)] pt-0.5`;
const CLS_4 = `${CLASSES.n} ${CLASSES.v} p-4 sm:p-5 space-y-4`;
const CLS_5 = CLASSES.c;
const CLS_6 = CLASSES.s;
const CLS_7 = `font-display text-lg ${CLASSES.e}`;
const CLS_8 = CLASSES.D;
const CLS_9 = `font-mono ${CLASSES.c}`;
const CLS_10 = `w-4 h-4 ${CLASSES.m}`;
const CLS_11 = `${CLASSES.A} mt-0.5`;
const CLS_12 = "font-mono font-semibold tabular-nums mt-0.5";
const CLS_13 = CLASSES.e;
const CLS_14 = `flex ${CLASSES.E}`;
const CLS_15 = "flex flex-wrap gap-2";
const CLS_16 = "py-2 px-3 text-right";

interface StorageWorkspaceProps extends Pick<DevelopmentScreenProps, 'snapshot' | 'storageStatus' | 'opfsSupported' | 'opfsVaultBackups' | 'rollingBackups' | 'onRefreshStorageStatus' | 'onRequestPersistentStorage' | 'onSaveManualOpfsVaultBackup' | 'onCreateVerifiedPreUpgradeBackup'> {
  rollingBackups: RollingBackupMeta[];
  baseId: string;
  pwaUpdate: ReturnType<typeof usePwaUpdateStatus>;
  subunitOpen: Record<DeveloperConsoleSubunitId, boolean>;
  toggleSubunit: (id: DeveloperConsoleSubunitId) => void;
  collectionFootprint: ReturnType<typeof computeSnapshotCollectionFootprint>;
  persistStorageSupported: boolean;
  handleRunQuotaProbe: () => Promise<void>;
  quotaProbeReport: DiagnosticQuotaPreflightResult | null;
  preUpgradeBackupLock: ReturnType<typeof useAsyncSubmitLock>;
  opfsActionLock: ReturnType<typeof useAsyncSubmitLock>;
  setPreUpgradeFeedback: Dispatch<SetStateAction<string | null>>;
  preUpgradeFeedback: string | null;
  refreshOpfsInspector: () => Promise<void>;
  opfsReport: OpfsNamespacesInspectionReport | null;
  expandedOpfsNs: string | null;
  setExpandedOpfsNs: Dispatch<SetStateAction<string | null>>;
  priorSentinel: PriorUseSentinel | null;
  pruneWarning: OpfsPruneSyncWarning | null;
  setPruneWarning: Dispatch<SetStateAction<OpfsPruneSyncWarning | null>>;
  handleRunExportCanary: () => Promise<void>;
  handleSweepOrphanTmp: () => Promise<void>;
  handleFlushVaultToSyncFolder: () => Promise<void>;
  opfsToolFeedback: string | null;
  rollingTotalBytes: number;
}

export function StorageWorkspace({ snapshot, storageStatus, opfsSupported, opfsVaultBackups, rollingBackups, onRefreshStorageStatus, onRequestPersistentStorage, onSaveManualOpfsVaultBackup, onCreateVerifiedPreUpgradeBackup, baseId, pwaUpdate, subunitOpen, toggleSubunit, collectionFootprint, persistStorageSupported, handleRunQuotaProbe, quotaProbeReport, preUpgradeBackupLock, opfsActionLock, setPreUpgradeFeedback, preUpgradeFeedback, refreshOpfsInspector, opfsReport, expandedOpfsNs, setExpandedOpfsNs, priorSentinel, pruneWarning, setPruneWarning, handleRunExportCanary, handleSweepOrphanTmp, handleFlushVaultToSyncFolder, opfsToolFeedback, rollingTotalBytes }: StorageWorkspaceProps) {
  return (
        <div
          role="tabpanel"
          id={`${baseId}-panel-storage`}
          aria-labelledby={`${baseId}-tab-storage`}
          className="space-y-5"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            {/* Storage Protection & OPFS / IDB Quota Pre-Flight */}
            <section
              aria-labelledby={`${baseId}-storage-protection-heading`}
              className={CLS_4}
            >
              <button
                type="button"
                aria-expanded={subunitOpen.storage_protection}
                aria-controls={`${baseId}-storage-protection-panel`}
                onClick={() => toggleSubunit('storage_protection')}
                className={CLS_8}
              >
                <div className="min-w-0 flex-1">
                  <div className={CLS_14}>
                    <h2
                      id={`${baseId}-storage-protection-heading`}
                      className={CLS_7}
                    >
                      Storage Protection &amp; Quota Pre-Flight
                    </h2>
                    <span className={CLS_9}>
                      {storageStatus?.persisted ? 'Persistent' : 'Best-effort'} ·{' '}
                      {opfsSupported ? `${opfsVaultBackups.length} vault(s)` : 'IDB fallback'}
                    </span>
                  </div>
                  <p className={CLS_11}>
                    Real OPFS namespace availability, persistent storage locks, and pre-flight
                    headroom validation before heavy exports.
                  </p>
                </div>
                <span className={CLS_3}>
                  <HardDrive className={CLS_10} aria-hidden="true" />
                  {subunitOpen.storage_protection ? (
                    <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.storage_protection && (
                <div id={`${baseId}-storage-protection-panel`} className="space-y-4 pt-1">

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className={CLS_2}>
                  <div className={CLS_5}>Persistence Lock</div>
                  <div className={`${CLASSES.e} mt-0.5 flex items-center gap-1.5`}>
                    {storageStatus?.persisted ? (
                      <>
                        <ShieldCheck className={CLASSES.B} aria-hidden="true" />
                        <span>Granted</span>
                      </>
                    ) : (
                      <span>
                        {persistStorageSupported ? 'Not Locked (Best-Effort)' : 'Unsupported'}
                      </span>
                    )}
                  </div>
                </div>

                <div className={CLS_2}>
                  <div className={CLS_5}>OPFS Vault Copies</div>
                  <div className="font-mono font-semibold tabular-nums text-[var(--workspace-ink)] mt-0.5">
                    {opfsSupported
                      ? `${opfsVaultBackups.length} local snapshot(s)`
                      : 'IDB vault fallback'}
                  </div>
                </div>
              </div>

              {storageStatus?.supported && storageStatus.quotaBytes > 0 && (
                <div className="space-y-1.5">
                  <div className={`flex justify-between text-[11px] font-mono ${CLASSES.J}`}>
                    <span>
                      Space this site uses: {formatByteSizePure(storageStatus.usageBytes)} of{' '}
                      {formatByteSizePure(storageStatus.quotaBytes)} the browser allows
                    </span>
                    <span>{storageStatus.percentUsed}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[var(--workspace-subtle)] overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        storageStatus.percentUsed >= 90
                          ? 'bg-[var(--workspace-danger)]'
                          : storageStatus.percentUsed >= 75
                          ? 'bg-[var(--workspace-terracotta)]'
                          : 'bg-[var(--workspace-sage)]'
                      }`}
                      style={{ width: `${Math.max(2, storageStatus.percentUsed)}%` }}
                    />
                  </div>
                  <p className={CLS_5}>
                    This is the browser&apos;s estimate for this whole site; it includes the app&apos;s files, caches and local Backup Copies, and the browser can move it on its own.
                  </p>
                </div>
              )}

              <div className={CLS_15}>
                <button
                  type="button"
                  onClick={() => void onRefreshStorageStatus()}
                  className={CLS_1}
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Refresh Quota Status
                </button>

                <button
                  type="button"
                  disabled={!persistStorageSupported}
                  onClick={() => void onRequestPersistentStorage()}
                  className={CLS_0}
                >
                  Request Persistent Lock
                </button>

                <button
                  type="button"
                  onClick={() => void handleRunQuotaProbe()}
                  className={`min-h-[40px] ${CLASSES.j} font-semibold hover:opacity-95`}
                >
                  Run Quota Pre-Flight Probe
                </button>
              </div>

              {quotaProbeReport && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`p-3 rounded-xl border text-xs space-y-1 ${
                    quotaProbeReport.level === 'blocked'
                      ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-danger)]'
                      : quotaProbeReport.level === 'warn'
                      ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]'
                      : 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)]'
                  }`}
                >
                  <div className={CLS_13}>
                    {quotaProbeReport.headline}
                  </div>
                  <div className={CLS_5}>
                    {quotaProbeReport.detail}
                  </div>
                </div>
              )}

              {/* Pre-Upgrade Vault Snapshot Checksum & Manual Backup */}
              {(onCreateVerifiedPreUpgradeBackup || onSaveManualOpfsVaultBackup) && (
                <div className={`pt-3 ${CLASSES.p} space-y-2.5`}>
                  <div className={`text-xs ${CLASSES.e}`}>
                    Vault Snapshot &amp; Checksum Tools
                  </div>
                  <div className={CLS_15}>
                    {onCreateVerifiedPreUpgradeBackup && (
                      <button
                        type="button"
                        disabled={preUpgradeBackupLock.isSubmitting}
                        onClick={() =>
                          void preUpgradeBackupLock.runLocked(async () => {
                            setPreUpgradeFeedback(null);
                            try {
                              const verified = await onCreateVerifiedPreUpgradeBackup();
                              if (verified?.verified) {
                                pwaUpdate.markBackupVerified(true);
                                setPreUpgradeFeedback(
                                  `Verified OPFS snapshot ${verified.fileName} (SHA-256 ${verified.checksumSha256.slice(0, 12)}...).`
                                );
                              } else {
                                setPreUpgradeFeedback(
                                  'Pre-upgrade snapshot could not be SHA-256 verified in this browser.'
                                );
                              }
                            } catch (err) {
                              // Surfaced to user via setPreUpgradeFeedback.
                              setPreUpgradeFeedback(
                                err instanceof Error
                                  ? err.message
                                  : 'Pre-upgrade snapshot verification failed.'
                              );
                            }
                          })
                        }
                        className={CLS_0}
                      >
                        {preUpgradeBackupLock.isSubmitting
                          ? 'Verifying...'
                          : 'Create & Verify Pre-Upgrade Backup'}
                      </button>
                    )}

                    {onSaveManualOpfsVaultBackup && (
                      <button
                        type="button"
                        disabled={preUpgradeBackupLock.isSubmitting}
                        onClick={() =>
                          void preUpgradeBackupLock.runLocked(async () => {
                            setPreUpgradeFeedback(null);
                            await onSaveManualOpfsVaultBackup('Manual Development Vault snapshot');
                            await refreshOpfsInspector();
                            setPreUpgradeFeedback('Saved manual OPFS Vault snapshot.');
                          })
                        }
                        className={CLS_0}
                      >
                        Save Manual OPFS Snapshot
                      </button>
                    )}
                  </div>
                  {preUpgradeFeedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={CLS_6}
                    >
                      {preUpgradeFeedback}
                    </div>
                  )}
                </div>
              )}
                </div>
              )}
            </section>

            {/* OPFS Namespace Inspector & Export Canary Probe */}
            <section
              aria-labelledby={`${baseId}-opfs-inspector-heading`}
              className={CLS_4}
            >
              <button
                type="button"
                aria-expanded={subunitOpen.opfs_inspector}
                aria-controls={`${baseId}-opfs-inspector-panel`}
                onClick={() => toggleSubunit('opfs_inspector')}
                className={CLS_8}
              >
                <div className="min-w-0 flex-1">
                  <div className={CLS_14}>
                    <h2
                      id={`${baseId}-opfs-inspector-heading`}
                      className={CLS_7}
                    >
                      OPFS Namespace &amp; Canary Inspector
                    </h2>
                    <span className={CLS_9}>
                      {opfsSupported
                        ? `${opfsReport?.namespaces.reduce((acc, n) => acc + n.fileCount, 0) ?? 0} file(s)`
                        : 'OPFS unsupported'}
                    </span>
                  </div>
                  <p className={CLS_11}>
                    Live read-only inventory of <span className="font-mono">/tmp</span>,{' '}
                    <span className="font-mono">/backups</span>, and{' '}
                    <span className="font-mono">/cold</span> directories, plus export canary
                    &amp; eviction sentinels.
                  </p>
                </div>
                <span className={CLS_3}>
                  <FolderSearch className={CLS_10} aria-hidden="true" />
                  {subunitOpen.opfs_inspector ? (
                    <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.opfs_inspector && (
                <div id={`${baseId}-opfs-inspector-panel`} className="space-y-4 pt-1">

              <div className="grid grid-cols-3 gap-2 text-xs">
                {(opfsReport?.namespaces ?? []).map((ns) => {
                  const isOpen = expandedOpfsNs === ns.namespace;
                  return (
                    <button
                      key={ns.namespace}
                      type="button"
                      onClick={() => setExpandedOpfsNs(isOpen ? null : ns.namespace)}
                      className={`p-2.5 rounded-xl border text-left transition-colors ${
                        isOpen
                          ? 'bg-[var(--workspace-sage-tint)]/55 border-[var(--workspace-sage)]'
                          : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
                      }`}
                    >
                      <div className={`font-mono ${CLASSES.e}`}>
                        /{ns.namespace}
                      </div>
                      <div className={`font-mono tabular-nums ${CLASSES.c} mt-0.5`}>
                        {ns.fileCount} file{ns.fileCount === 1 ? '' : 's'} ·{' '}
                        {formatByteSizePure(ns.totalBytes)}
                      </div>
                    </button>
                  );
                })}
              </div>

              {expandedOpfsNs && opfsReport && (
                <div className={`border ${CLASSES.o} bg-[var(--workspace-canvas)] overflow-hidden`}>
                  {(() => {
                    const target = opfsReport.namespaces.find(
                      (n) => n.namespace === expandedOpfsNs
                    );
                    if (!target || target.entries.length === 0) {
                      return (
                        <div className={`p-3 ${CLASSES.A}`}>
                          OPFS <span className="font-mono">/{expandedOpfsNs}</span> is currently empty.
                        </div>
                      );
                    }
                    return (
                      <div
                        role="region"
                        tabIndex={0}
                        aria-label="Files in the selected OPFS namespace"
                        className={`${CLASSES.H} max-h-44 overflow-y-auto scrollbar-themed`}
                      >
                        {target.entries.map((entry) => (
                          <div
                            key={entry.name}
                            className={`px-3 py-2 flex ${CLASSES.r} gap-2 text-[11px] font-mono`}
                          >
                            <span className="break-all text-[var(--workspace-ink)]">{entry.name}</span>
                            <span className="text-[var(--workspace-muted)] shrink-0 tabular-nums">
                              {entry.kind === 'directory' ? 'DIR' : formatByteSizePure(entry.byteSize)}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Prior-Use Eviction Sentinel & Prune Sync Warning */}
              <div className={`space-y-2 text-xs pt-2 ${CLASSES.p}`}>
                <div className={`flex flex-wrap ${CLASSES.r} gap-2`}>
                  <span className={CLS_13}>
                    Prior-Use Eviction Sentinel:
                  </span>
                  <span className={CLS_9}>
                    {priorSentinel
                      ? `${priorSentinel.workspaceName} · ${priorSentinel.animalCount} animals (${priorSentinel.nonTestingCount} user)`
                      : 'Not initialized yet'}
                  </span>
                </div>

                {pruneWarning && (
                  <div className="p-2.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[11px] space-y-1.5">
                    <div className={CLS_13}>
                      OPFS Prune Offload Notice ({pruneWarning.reason})
                    </div>
                    <p className="text-[var(--workspace-muted)]">{pruneWarning.message}</p>
                    <button
                      type="button"
                      onClick={() => {
                        clearOpfsPruneSyncWarning();
                        setPruneWarning(null);
                      }}
                      className="text-[11px] font-semibold underline text-[var(--workspace-ink)]"
                    >
                      Dismiss Warning
                    </button>
                  </div>
                )}
              </div>

              <div className={CLS_15}>
                <button
                  type="button"
                  disabled={opfsActionLock.isSubmitting}
                  onClick={() => void refreshOpfsInspector()}
                  className={CLS_1}
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Rescan OPFS
                </button>

                <button
                  type="button"
                  disabled={!opfsSupported || opfsActionLock.isSubmitting}
                  onClick={() => void handleRunExportCanary()}
                  className={`min-h-[40px] ${CLASSES.j} font-semibold disabled:opacity-50 inline-flex items-center gap-1.5`}
                >
                  <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                  Run Export Canary Probe
                </button>

                <button
                  type="button"
                  disabled={!opfsSupported || opfsActionLock.isSubmitting}
                  onClick={() => void handleSweepOrphanTmp()}
                  className={CLS_0}
                >
                  Sweep Orphan /tmp
                </button>

                <button
                  type="button"
                  disabled={!opfsSupported || opfsActionLock.isSubmitting}
                  onClick={() => void handleFlushVaultToSyncFolder()}
                  className={CLS_0}
                >
                  Flush Vault to Sync Folder
                </button>
              </div>

              {opfsToolFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={CLS_6}
                >
                  {opfsToolFeedback}
                </div>
              )}
                </div>
              )}
            </section>
          </div>

          {/* Quarantined Copies: corrupt or set-aside database and image copies */}
          <section
            aria-labelledby={`${baseId}-quarantine-viewer-heading`}
            className={CLS_4}
          >
            <button
              type="button"
              aria-expanded={subunitOpen.quarantine_viewer}
              aria-controls={`${baseId}-quarantine-viewer-panel`}
              onClick={() => toggleSubunit('quarantine_viewer')}
              className={CLS_8}
            >
              <div className="min-w-0 flex-1">
                <div className={CLS_14}>
                  <h2
                    id={`${baseId}-quarantine-viewer-heading`}
                    className={CLS_7}
                  >
                    Quarantined Copies
                  </h2>
                  <span className={`font-mono text-[11px] ${CLASSES.J}`}>
                    Unavailable
                  </span>
                </div>
                <p className={CLS_11}>
                  Corrupt or set-aside database and image copies that storage kept for inspection.
                </p>
              </div>
              <span className={CLS_3}>
                <Archive className={CLS_10} aria-hidden="true" />
                {subunitOpen.quarantine_viewer ? (
                  <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
              </span>
            </button>

            {subunitOpen.quarantine_viewer && (
              <div id={`${baseId}-quarantine-viewer-panel`} className="space-y-3 pt-1">
                <div
                  role="status"
                  aria-live="polite"
                  className={CLS_6}
                >
                  {QUARANTINE_LISTING_UNAVAILABLE_MESSAGE}
                </div>
              </div>
            )}
          </section>

          {/* Snapshot Collection Footprint & Rolling IDB Backups */}
          <section
            aria-labelledby={`${baseId}-collection-footprint-heading`}
            className={CLS_4}
          >
            <button
              type="button"
              aria-expanded={subunitOpen.collection_footprint}
              aria-controls={`${baseId}-collection-footprint-panel`}
              onClick={() => toggleSubunit('collection_footprint')}
              className={CLS_8}
            >
              <div className="min-w-0 flex-1">
                <div className={CLS_14}>
                  <h2
                    id={`${baseId}-collection-footprint-heading`}
                    className={CLS_7}
                  >
                    Database Collection Footprint &amp; Rolling Mirrors
                  </h2>
                  <span className={`font-mono text-[11px] ${CLASSES.J}`}>
                    Records you entered: ~{formatByteSizePure(collectionFootprint.totalEstimatedBytes)} ·{' '}
                    {rollingBackups.length} rolling mirror(s) (
                    {formatByteSizePure(rollingTotalBytes)})
                  </span>
                </div>
                <p className={CLS_11}>
                  Rough size of the records you entered, estimated per record. This is not all the
                  space the app uses.
                </p>
              </div>
              <span className={CLS_3}>
                <Database className={CLS_10} aria-hidden="true" />
                {subunitOpen.collection_footprint ? (
                  <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
              </span>
            </button>

            {subunitOpen.collection_footprint && (
              <div id={`${baseId}-collection-footprint-panel`} className="space-y-4 pt-1">

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className={CLS_2}>
                <div className={CLS_5}>Full-Res Photos</div>
                <div className={CLS_12}>
                  {collectionFootprint.photoSummary.photosWithFullResCount} /{' '}
                  {collectionFootprint.photoSummary.totalPhotos} photos ·{' '}
                  {formatByteSizePure(collectionFootprint.photoSummary.fullResStoredBytes)}
                </div>
              </div>
              <div className={CLS_2}>
                <div className={CLS_5}>Cached Thumbnails</div>
                <div className={CLS_12}>
                  {formatByteSizePure(collectionFootprint.photoSummary.thumbnailEstimatedBytes)}
                </div>
              </div>
              <div className={CLS_2}>
                <div className={CLS_5}>Species Workspaces</div>
                <div className={CLS_12}>
                  {collectionFootprint.speciesCount} configured species
                </div>
              </div>
            </div>

            <div
              role="region"
              tabIndex={0}
              aria-label="Local storage collection usage table"
              className={`overflow-x-auto border ${CLASSES.o}`}
            >
              <table aria-label="Local storage collection usage" className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className={CLASSES.I}>
                    <th scope="col" className="py-2 px-3">Collection Store</th>
                    <th scope="col" className={CLS_16}>Records</th>
                    <th scope="col" className={CLS_16}>Est. Size</th>
                    <th scope="col" className="py-2 px-3 w-40">Share</th>
                  </tr>
                </thead>
                <tbody className={CLASSES.H}>
                  {collectionFootprint.collections
                    .filter((row) => row.recordCount > 0 || row.key === 'animals' || row.key === 'animalPhotos')
                    .map((row) => (
                      <tr key={row.key} className="bg-[var(--workspace-surface)]">
                        <td className="py-2 px-3 font-medium text-[var(--workspace-ink)]">
                          {row.label}
                          <span className="ml-1.5 font-mono text-[10px] text-[var(--workspace-muted)]">
                            {row.key}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {row.recordCount.toLocaleString('en-US')}
                        </td>
                        <td className={`py-2 px-3 text-right font-mono ${CLASSES.J}`}>
                          {formatByteSizePure(row.estimatedBytes)}
                        </td>
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                            <div className="flex-1 h-1.5 rounded-full bg-[var(--workspace-subtle)] overflow-hidden">
                              <div
                                className="h-full bg-[var(--workspace-sage)]"
                                style={{ width: `${Math.min(100, Math.max(2, row.sharePercent))}%` }}
                              />
                            </div>
                            <span className="w-11 text-right text-[var(--workspace-muted)]">
                              {row.sharePercent}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
              </div>
            )}
          </section>
        </div>
  );
}
