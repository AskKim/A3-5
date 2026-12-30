/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The collapsible Local P2P / LAN reconciliation drawer: pairing tokens, status, sync conflicts and manual reconcile controls.
 * PART 2 — FOR AI / DEVELOPERS: The P2P reconciliation drawer for the scheduler gantt; state and handlers stay in `SchedulerGanttImplementation`.
 */

import React from 'react';
import { Copy, FolderSync, Radio, RefreshCw, Send, Wifi, X } from 'lucide-react';
import type { SyncOperation, SyncConflictEntry } from '../../domain/syncOutbox';
import type { P2pReconciliationSummary, P2pWireMessage } from '../../domain/p2pSyncProtocol';
import type { BackupSyncStatus } from '../../app/ports/localSyncChannels';
import type { LanP2pSessionController, LanP2pSessionState } from '../../app/ports/p2pLanChannel';
import { SHARED_CLASS_1, SHARED_CLASS_3, SHARED_CLASS_6, SHARED_CLASS_7, SHARED_CLASS_8, SHARED_CLASS_9, SHARED_CLASS_10 } from './shared';

interface SchedulerGanttP2pDrawerProps {
  p2pSyncEnabled: boolean;
  showP2pDrawer: boolean;
  setShowP2pDrawer: (v: boolean | ((prev: boolean) => boolean)) => void;
  deviceId: string;
  syncOperations: SyncOperation[];
  p2pState: LanP2pSessionState;
  p2pStatusText: string;
  p2pError: string | null;
  localOfferToken: string;
  remoteAnswerInput: string;
  setRemoteAnswerInput: (v: string) => void;
  remoteOfferInput: string;
  setRemoteOfferInput: (v: string) => void;
  localAnswerToken: string;
  manualDeltaInput: string;
  setManualDeltaInput: (v: string) => void;
  p2pBusy: boolean;
  lastSummary: P2pReconciliationSummary | null;
  lastPeerAck: Extract<P2pWireMessage, { kind: 'pedigree-p2p-ack-v1' }> | null;
  sessionRef: React.MutableRefObject<LanP2pSessionController | null>;
  ensureLanSession: () => LanP2pSessionController;
  handleCreateOffer: () => Promise<void>;
  handleAcceptOffer: () => Promise<void>;
  handleCompleteHandshake: () => Promise<void>;
  handleSendOutboxOverP2p: () => void;
  handleFolderSyncClick: () => Promise<void>;
  handleManualReconcileClick: () => Promise<void>;
  supportsLanWebRtcP2p: () => boolean;
  copyTextWithFallback: (text: string) => Promise<unknown>;
  onBuildLocalDeltaJson: () => { filename: string; content: string; markExported?: () => void };
  backupSyncStatus?: BackupSyncStatus | null;
  masterBackupJson?: string;
  onReconcileOutboxOps: (incomingOps: SyncOperation[], peerDeviceId?: string) => Promise<P2pReconciliationSummary>;
  onResolveSyncConflict: (conflictId: string, useSide: 'winning' | 'losing') => Promise<void>;
  onDismissSyncConflict: (conflictId: string) => Promise<void>;
  syncConflicts: SyncConflictEntry[];
  unresolvedConflicts: SyncConflictEntry[];
  p2pVerificationCode: string | null;
}

export function renderSchedulerGanttP2pDrawer(p: SchedulerGanttP2pDrawerProps): React.ReactNode {
  const {
    p2pSyncEnabled,
    showP2pDrawer,
    setShowP2pDrawer,
    deviceId,
    syncOperations,
    p2pState,
    p2pStatusText,
    p2pError,
    localOfferToken,
    remoteAnswerInput,
    setRemoteAnswerInput,
    remoteOfferInput,
    setRemoteOfferInput,
    localAnswerToken,
    manualDeltaInput,
    setManualDeltaInput,
    p2pBusy,
    lastSummary,
    lastPeerAck,
    sessionRef,
    ensureLanSession,
    handleCreateOffer,
    handleAcceptOffer,
    handleCompleteHandshake,
    handleSendOutboxOverP2p,
    handleFolderSyncClick,
    handleManualReconcileClick,
    supportsLanWebRtcP2p,
    copyTextWithFallback,
    onBuildLocalDeltaJson,
    backupSyncStatus,
    masterBackupJson,
    onReconcileOutboxOps,
    onResolveSyncConflict,
    onDismissSyncConflict,
    syncConflicts,
    unresolvedConflicts,
    p2pVerificationCode,
  } = p;

  return (
    <>
      {/* Collapsible P2P / LAN Outbox Reconciliation Drawer */}
      {p2pSyncEnabled && showP2pDrawer && (
        <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-4 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold text-[var(--workspace-ink)] flex items-center gap-1.5">
                <Radio className={SHARED_CLASS_8} aria-hidden="true" />
                Local P2P / LAN Outbox Reconciliation (Zero Server)
              </h3>
              <p className="text-[11px] text-[var(--workspace-muted)] mt-0.5">
                Device ID: <span className="font-mono text-[var(--workspace-ink)]">{deviceId}</span> ·{' '}
                Outbox ops: <span className="font-mono">{syncOperations.length}</span> · Link:{' '}
                <span className="font-mono font-semibold text-[var(--workspace-ink)]">{p2pState}</span>
              </p>
            </div>
            {p2pState === 'connected' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSendOutboxOverP2p}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  Push Outbox to Peer
                </button>
                <button
                  type="button"
                  onClick={() => sessionRef.current?.close()}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)]"
                >
                  Disconnect
                </button>
              </div>
            )}
          </div>

          {p2pStatusText && (
            <div className="px-3 py-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[11px] text-[var(--workspace-ink)]">
              {p2pStatusText}
            </div>
          )}
          {p2pError && (
            <div
              role="alert"
              className="px-3 py-2 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-danger)] text-[11px] text-[var(--workspace-danger)] font-medium"
            >
              {p2pError}
            </div>
          )}

          {lastSummary && (
            <div className="font-mono text-[11px] text-[var(--workspace-muted)] tabular-nums">
              Last Reconcile ({lastSummary.peerDeviceId}): {lastSummary.appliedOpCount} applied of{' '}
              {lastSummary.receivedOpsCount} ops ({lastSummary.taskOpsReceivedCount} task ops) ·{' '}
              {lastSummary.newConflictCount} new conflict(s)
            </div>
          )}
          {lastPeerAck && (
            <div className="font-mono text-[11px] text-[var(--workspace-sage)] tabular-nums">
              Ack from {lastPeerAck.senderDeviceId}: merged {lastPeerAck.appliedCount}/
              {lastPeerAck.receivedCount} ops ({lastPeerAck.taskOpsCount} task ops)
            </div>
          )}

          {/* Direct WebRTC Pairing (Host / Join) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className={SHARED_CLASS_6}>
              <div className={SHARED_CLASS_7}>
                1. Host Device (Same Wi-Fi / LAN)
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={p2pBusy || !supportsLanWebRtcP2p()}
                  onClick={() => void handleCreateOffer()}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] text-[11px] font-semibold disabled:opacity-50"
                >
                  Generate LAN Offer Code
                </button>
                {localOfferToken && (
                  <button
                    type="button"
                    onClick={() => void copyTextWithFallback(localOfferToken)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px] inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    Copy Offer
                  </button>
                )}
              </div>
              {localOfferToken && (
                <textarea
                  readOnly
                  aria-label="Local LAN Offer Code"
                  rows={2}
                  value={localOfferToken}
                  className={SHARED_CLASS_3}
                />
              )}
              <div className="flex gap-1.5">
                <input
                  type="text"
                  aria-label="Paste peer Answer code"
                  placeholder="Paste peer CP-LAN1 Answer code..."
                  value={remoteAnswerInput}
                  onChange={(e) => setRemoteAnswerInput(e.target.value)}
                  className={SHARED_CLASS_1}
                />
                <button
                  type="button"
                  disabled={p2pBusy || !remoteAnswerInput.trim()}
                  onClick={() => void handleCompleteHandshake()}
                  className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] font-semibold text-[11px] disabled:opacity-50"
                >
                  Connect
                </button>
              </div>
            </div>

            <div className={SHARED_CLASS_6}>
              <div className={SHARED_CLASS_7}>
                2. Joining Peer Device
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  aria-label="Paste host Offer code"
                  placeholder="Paste host CP-LAN1 Offer code..."
                  value={remoteOfferInput}
                  onChange={(e) => setRemoteOfferInput(e.target.value)}
                  className={SHARED_CLASS_1}
                />
                <button
                  type="button"
                  disabled={p2pBusy || !remoteOfferInput.trim() || !supportsLanWebRtcP2p()}
                  onClick={() => void handleAcceptOffer()}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold text-[11px] disabled:opacity-50"
                >
                  Create Answer
                </button>
              </div>
              {localAnswerToken && (
                <div className="space-y-1.5">
                  <textarea
                    readOnly
                    aria-label="Generated LAN Answer Code"
                    rows={2}
                    value={localAnswerToken}
                    className={SHARED_CLASS_3}
                  />
                  <button
                    type="button"
                    onClick={() => void copyTextWithFallback(localAnswerToken)}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px] inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    Copy Answer Back to Host
                  </button>
                </div>
              )}
              {!supportsLanWebRtcP2p() && (
                <p className={SHARED_CLASS_10}>
                  WebRTC is unavailable in this browser; use Folder Sync or Manual Delta JSON below.
                </p>
              )}
            </div>
          </div>

          {p2pVerificationCode && (
            <div
              role="status"
              aria-label="LAN pairing verification code"
              className="p-3 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-sage)] space-y-1"
            >
              <div className="text-[11px] font-semibold text-[var(--workspace-ink)]">
                Pairing verification code
              </div>
              <div
                data-testid="lan-pairing-sas"
                className="font-mono text-lg tracking-[0.2em] text-[var(--workspace-ink)] tabular-nums"
              >
                {p2pVerificationCode}
              </div>
              <div className={SHARED_CLASS_10}>
                Both devices must show the same code before you sync. If they differ, the pairing
                code was swapped in transit — close the session and generate a new one.
              </div>
            </div>
          )}

          {/* Shared LAN Folder & Manual Delta Fallback */}
          <div className="p-3 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={SHARED_CLASS_7}>
                Shared Folder / Manual Delta Reconciliation
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={p2pBusy}
                  onClick={() => void handleFolderSyncClick()}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 text-[11px] font-medium"
                >
                  <FolderSync className={SHARED_CLASS_8} aria-hidden="true" />
                  {backupSyncStatus?.configured
                    ? `Sync Folder (${backupSyncStatus.folderName})`
                    : 'Pick Shared LAN / SyncThing Folder'}
                </button>
                <button
                  type="button"
                  onClick={() => void copyTextWithFallback(onBuildLocalDeltaJson().content)}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 text-[11px]"
                >
                  <Copy className="w-3 h-3" aria-hidden="true" />
                  Copy My Delta JSON
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                aria-label="Paste peer delta JSON"
                placeholder="Paste peer delta_*.json or wire JSON to reconcile offline..."
                value={manualDeltaInput}
                onChange={(e) => setManualDeltaInput(e.target.value)}
                className={SHARED_CLASS_1}
              />
              <button
                type="button"
                disabled={p2pBusy || !manualDeltaInput.trim()}
                onClick={() => void handleManualReconcileClick()}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] text-[11px] font-semibold disabled:opacity-50 inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                Merge
              </button>
            </div>
          </div>

          {/* Unresolved Field Collisions */}
          {unresolvedConflicts.length > 0 && (
            <div className="space-y-2">
              <div className="font-semibold text-[var(--workspace-terracotta)]">
                Unresolved Outbox Collisions ({unresolvedConflicts.length})
              </div>
              <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-surface)]">
                {unresolvedConflicts.slice(0, 6).map((c) => (
                  <div
                    key={c.conflict_id}
                    className="p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className={SHARED_CLASS_9}>
                        [{c.entity_type}] {c.entity_label} · field{' '}
                        <span className="font-mono">{c.field_name}</span>
                      </div>
                      <div className="text-[var(--workspace-muted)] font-mono truncate">
                        Applied ({c.winning_device_id}): {JSON.stringify(c.winning_value)} · Other (
                        {c.losing_device_id}): {JSON.stringify(c.losing_value)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void onResolveSyncConflict(c.conflict_id, 'winning')}
                        className="min-h-[28px] px-2 py-0.5 rounded-md border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]"
                      >
                        Keep Applied
                      </button>
                      <button
                        type="button"
                        onClick={() => void onResolveSyncConflict(c.conflict_id, 'losing')}
                        className="min-h-[28px] px-2 py-0.5 rounded-md bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] font-semibold"
                      >
                        Use Other
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDismissSyncConflict(c.conflict_id)}
                        aria-label={`Dismiss conflict ${c.conflict_id}`}
                        className="min-h-[28px] px-1.5 rounded-md text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}


/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { formatSystemTaskTitle } from '@askkim/pedigree-calendar/calendarExport';
import { buildGanttTimeline } from '../../domain/scheduler';
import type { GanttWindowDays } from '../../domain/scheduler';
import type { Animal, WorkspaceSettings, WorkspaceTask, SpeciesProfile } from '../../domain/models';