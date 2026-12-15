/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Workspace 2: connectivity governor, clock skew, update policy and release gate, browser feature matrix, live handles and the sync outbox.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One render region of `DevelopmentScreen.tsx`, moved here verbatim by IMP-577: markup, class
 * strings, copy, ordering and formatting are byte-identical to the console they came from. The
 * screen owns every hook, state value and handler; this module renders the bindings it is given and
 * nothing else, so the panel keeps its own guard only where it had one.
 */

import type { Dispatch, SetStateAction } from 'react';
import type { BrowserMatrixEntry, DevelopmentScreenProps, LiveResourceSnapshot } from './developmentTypes';
import { PausedBackgroundJob, resumePausedBackgroundJob } from '../../app/ports/backgroundFreezeCoordinator';
import { detectCurrentBrowserCompatibility } from '../../app/ports/deviceCapabilityDetector';
import { PwaUpdatePolicy, usePwaUpdateStatus } from '../../app/ports/pwaUpdateManager';
import { CLOCK_DRIFT_WARNING_THRESHOLD_MS, formatClockSkewHuman, getAdjustedNowIsoUtc, useConnectivityStatus } from '../../app/ports/storageProtection';
import { CURRENT_BACKUP_SCHEMA_VERSION } from '../../domain/backupVault';
import { DeveloperConsoleSubunitId } from '../../domain/developmentGuardrails';
import { CURRENT_APP_VERSION } from '../../domain/upgradeGate';
import { useAsyncSubmitLock } from '../../utils/useAsyncSubmitLock';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import type { PlatformDiagnosticEvent } from '@engine/bridge';
import { Activity, ChevronDown, ChevronUp, Clock, Cpu, Radio, RefreshCw, Wifi, WifiOff } from 'lucide-react';

export interface RuntimeSyncWorkspaceProps extends Pick<DevelopmentScreenProps, 'deviceId' | 'backupSyncStatus' | 'cloudSyncState' | 'onOpenImportExportHub'> {
  baseId: string;
  connectivity: ReturnType<typeof useConnectivityStatus>;
  pwaUpdate: ReturnType<typeof usePwaUpdateStatus>;
  platformBridge: ReturnType<typeof usePlatformBridge>;
  subunitOpen: Record<DeveloperConsoleSubunitId, boolean>;
  toggleSubunit: (id: DeveloperConsoleSubunitId) => void;
  liveResourceSnapshot: LiveResourceSnapshot;
  pendingOutboxCount: number | null;
  unresolvedConflictCount: number | null;
  updateCheckLock: ReturnType<typeof useAsyncSubmitLock>;
  handleUpdatePolicySelect: (rawPolicy: string) => void;
  updateCheckFeedback: string | null;
  setUpdateCheckFeedback: Dispatch<SetStateAction<string | null>>;
  browserMatrixEntries: BrowserMatrixEntry[];
  handleTerminateIdleWorker: () => void;
  activeBrowserCompat: ReturnType<typeof detectCurrentBrowserCompatibility>;
  workerActionFeedback: string | null;
  pausedJobs: PausedBackgroundJob[];
  setResourceTick: Dispatch<SetStateAction<number>>;
  nativeEvents: PlatformDiagnosticEvent[];
  refreshSyncCounters: () => Promise<void>;
}

export function RuntimeSyncWorkspace({ deviceId, backupSyncStatus, cloudSyncState, onOpenImportExportHub, baseId, connectivity, pwaUpdate, platformBridge, subunitOpen, toggleSubunit, liveResourceSnapshot, pendingOutboxCount, unresolvedConflictCount, updateCheckLock, handleUpdatePolicySelect, updateCheckFeedback, setUpdateCheckFeedback, browserMatrixEntries, handleTerminateIdleWorker, activeBrowserCompat, workerActionFeedback, pausedJobs, setResourceTick, nativeEvents, refreshSyncCounters }: RuntimeSyncWorkspaceProps) {
  return (
        <div
          role="tabpanel"
          id={`${baseId}-panel-runtime`}
          aria-labelledby={`${baseId}-tab-runtime`}
          className="space-y-5"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            {/* Connectivity Governor & Clock Skew Causality Inspector */}
            <section
              aria-labelledby={`${baseId}-connectivity-heading`}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.connectivity_clock}
                aria-controls={`${baseId}-connectivity-panel`}
                onClick={() => toggleSubunit('connectivity_clock')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-connectivity-heading`}
                      className="font-display text-lg font-semibold text-[var(--workspace-ink)]"
                    >
                      Connectivity Governor &amp; Clock Causality
                    </h2>
                    <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                      {connectivity.manualOffline
                        ? 'Manual Offline'
                        : connectivity.isEffectivelyOnline
                        ? 'Online'
                        : 'Offline'}{' '}
                      ·{' '}
                      {connectivity.clockSkewMs !== null
                        ? formatClockSkewHuman(connectivity.clockSkewMs)
                        : '0 ms skew'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Force manual offline mode, test live server reachability, and inspect server{' '}
                    <span className="font-mono">Date</span> header skew adjustments for CRDT/outbox
                    ordering.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-0.5">
                  {connectivity.isEffectivelyOnline ? (
                    <Wifi className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                  ) : (
                    <WifiOff
                      className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  {subunitOpen.connectivity_clock ? (
                    <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.connectivity_clock && (
                <div id={`${baseId}-connectivity-panel`} className="space-y-4 pt-1">

              <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--workspace-ink)]">
                    Status:{' '}
                    {connectivity.manualOffline
                      ? 'Manual App Offline Mode'
                      : connectivity.isEffectivelyOnline
                      ? 'Online & Reachable'
                      : connectivity.reason === 'captive_or_unreachable'
                      ? 'Unreachable / Captive Portal'
                      : 'Browser Offline'}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                    {connectivity.probeStatus === 'probing'
                      ? 'Probing...'
                      : connectivity.lastProbeAtIso
                      ? `Probed ${connectivity.lastProbeAtIso.slice(11, 19)}Z`
                      : 'Idle'}
                  </span>
                </div>
                {connectivity.probeDetail && (
                  <p className="text-[11px] text-[var(--workspace-muted)]">
                    {connectivity.probeDetail}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={connectivity.manualOffline}
                  onClick={() => connectivity.setManualOffline(!connectivity.manualOffline)}
                  className={`min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    connectivity.manualOffline
                      ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)] text-[var(--workspace-ink)]'
                      : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
                  }`}
                >
                  {connectivity.manualOffline
                    ? 'Disable Manual Offline Mode'
                    : 'Enable Manual Offline Mode'}
                </button>

                <button
                  type="button"
                  disabled={connectivity.probeStatus === 'probing' || connectivity.manualOffline}
                  onClick={() => void connectivity.probeNow({ timeoutMs: 3500 })}
                  className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-50"
                >
                  {connectivity.probeStatus === 'probing'
                    ? 'Testing...'
                    : 'Test Live Reachability & Time'}
                </button>
              </div>

              <div
                role="note"
                aria-label="What Manual Offline Mode does not hold back"
                className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1.5 text-xs text-[var(--workspace-muted)]"
              >
                <p className="text-[var(--workspace-ink)]">
                  Manual Offline Mode holds the app's own checks. These five can still use the
                  network while it is on:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>The first paper pedigree or feed-tag scan downloads the scan engine if this phone does not have it yet.</li>
                  <li>Every page open asks the app's server for a newer page before it uses the copy on this phone.</li>
                  <li>The app's offline helper (the service worker) downloads its own files when it first installs.</li>
                  <li>The app's offline helper (the service worker) can update itself in the background.</li>
                  <li>Outside links, sign-in pages, and shares sent to the app.</li>
                </ul>
                <p>Use airplane mode when nothing may leave the phone.</p>
              </div>

              {/* NEW: Clock Skew & Logical Clock Inspector */}
              <div className="pt-3 border-t border-[var(--workspace-border)] space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-[var(--workspace-ink)]">
                  <Clock className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                  <span>Logical Clock Skew Telemetry</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
                  <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                    <div className="text-[var(--workspace-muted)]">Detected Skew vs Server</div>
                    <div
                      className={`font-semibold mt-0.5 ${
                        connectivity.clockDriftWarning ? 'text-[var(--workspace-terracotta)]' : ''
                      }`}
                    >
                      {connectivity.clockSkewMs !== null
                        ? formatClockSkewHuman(connectivity.clockSkewMs)
                        : '0 ms (no server sample)'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                    <div className="text-[var(--workspace-muted)]">Skew-Adjusted UTC Clock</div>
                    <div className="font-semibold mt-0.5 truncate">{getAdjustedNowIsoUtc()}</div>
                  </div>
                </div>
                <p className="text-[11px] text-[var(--workspace-muted)]">
                  Drift warning threshold: ±
                  {Math.round(CLOCK_DRIFT_WARNING_THRESHOLD_MS / 60_000)} minutes.
                </p>
              </div>
                </div>
              )}
            </section>

            {/* App Update Policy & Release Gate Manifest Inspector */}
            <section
              aria-labelledby={`${baseId}-update-policy-heading`}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.update_release_gate}
                aria-controls={`${baseId}-update-policy-panel`}
                onClick={() => toggleSubunit('update_release_gate')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-update-policy-heading`}
                      className="font-display text-lg font-semibold text-[var(--workspace-ink)]"
                    >
                      App Update Policy &amp; Release Gate Inspector
                    </h2>
                    <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                      v{CURRENT_APP_VERSION} · {pwaUpdate.state.policy}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Control SW reload behavior and inspect live{' '}
                    <span className="font-mono">./version.json</span> &amp;{' '}
                    <span className="font-mono">./status.json</span> manifests.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-0.5">
                  <RefreshCw className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                  {subunitOpen.update_release_gate ? (
                    <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.update_release_gate && (
                <div id={`${baseId}-update-policy-panel`} className="space-y-4 pt-1">

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['auto', 'Auto-Prompt', 'Check on focus'],
                    ['notify', 'Notify Only', 'Banner on update'],
                    ['pinned', 'Pinned Hold', 'Freeze SW swaps'],
                  ] as Array<[PwaUpdatePolicy, string, string]>
                ).map(([policyKey, title, desc]) => {
                  const selected = pwaUpdate.state.policy === policyKey;
                  return (
                    <button
                      key={policyKey}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleUpdatePolicySelect(policyKey)}
                      className={`p-2.5 rounded-xl border text-left transition-colors ${
                        selected
                          ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-[var(--workspace-sage)]'
                          : 'bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
                      }`}
                    >
                      <div className="text-xs font-semibold">{title}</div>
                      <div
                        className={`text-[10px] mt-0.5 ${
                          selected ? 'text-[var(--workspace-on-sage)]/85' : 'text-[var(--workspace-muted)]'
                        }`}
                      >
                        {desc}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* NEW: Release Gate Manifest Comparison Table */}
              <div className="border border-[var(--workspace-border)] rounded-xl overflow-hidden text-[11px]">
                <table aria-label="Release gate manifest comparison" className="w-full text-left border-collapse">
                  <tbody className="divide-y divide-[var(--workspace-border)] font-mono">
                    <tr className="bg-[var(--workspace-canvas)]">
                      <th scope="row" className="py-1.5 px-3 font-sans font-medium text-[var(--workspace-muted)]">
                        Running / Remote App Version
                      </th>
                      <td className="py-1.5 px-3 text-right">
                        v{CURRENT_APP_VERSION} /{' '}
                        {pwaUpdate.state.remoteVersion?.appVersion
                          ? `v${pwaUpdate.state.remoteVersion.appVersion}`
                          : 'unfetched'}
                      </td>
                    </tr>
                    <tr className="bg-[var(--workspace-surface)]">
                      <th scope="row" className="py-1.5 px-3 font-sans font-medium text-[var(--workspace-muted)]">
                        Local / Remote Schema Version
                      </th>
                      <td className="py-1.5 px-3 text-right">
                        v{CURRENT_BACKUP_SCHEMA_VERSION} /{' '}
                        {pwaUpdate.state.remoteVersion?.schemaVersion !== undefined
                          ? `v${pwaUpdate.state.remoteVersion.schemaVersion}`
                          : 'unfetched'}
                      </td>
                    </tr>
                    <tr className="bg-[var(--workspace-canvas)]">
                      <th scope="row" className="py-1.5 px-3 font-sans font-medium text-[var(--workspace-muted)]">
                        Service Worker State
                      </th>
                      <td className="py-1.5 px-3 text-right">
                        {pwaUpdate.state.updateAvailable
                          ? 'Waiting update'
                          : pwaUpdate.state.offlineReady
                          ? 'Offline ready'
                          : 'Active / standard'}
                      </td>
                    </tr>
                    <tr className="bg-[var(--workspace-surface)]">
                      <th scope="row" className="py-1.5 px-3 font-sans font-medium text-[var(--workspace-muted)]">
                        Pre-Upgrade Backup Gate
                      </th>
                      <td className="py-1.5 px-3 text-right">
                        {pwaUpdate.state.preUpgradeBackupVerified
                          ? 'Verified'
                          : 'Not verified yet'}
                      </td>
                    </tr>
                    <tr className="bg-[var(--workspace-canvas)]">
                      <th scope="row" className="py-1.5 px-3 font-sans font-medium text-[var(--workspace-muted)]">
                        Last Manifest Check
                      </th>
                      <td className="py-1.5 px-3 text-right">
                        {pwaUpdate.state.lastCheckedAtIso || 'Never checked'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={updateCheckLock.isSubmitting || pwaUpdate.state.checking}
                  onClick={() =>
                    void updateCheckLock.runLocked(async () => {
                      setUpdateCheckFeedback(null);
                      const res = await pwaUpdate.checkNow(true);
                      if (res === 'checked') {
                        setUpdateCheckFeedback(
                          'Verified remote version.json & status.json manifests.'
                        );
                      } else if (res === 'offline') {
                        setUpdateCheckFeedback(
                          'Skipped update check because device is offline.'
                        );
                      } else if (res === 'blocked') {
                        setUpdateCheckFeedback(
                          'Release Gate paused or revoked remote update installation.'
                        );
                      } else {
                        setUpdateCheckFeedback(`Update probe finished with status "${res}".`);
                      }
                    })
                  }
                  className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  {pwaUpdate.state.checking ? 'Checking...' : 'Check Release Manifest Now'}
                </button>

                {pwaUpdate.state.updateAvailable && pwaUpdate.state.policy !== 'pinned' && (
                  <button
                    type="button"
                    disabled={pwaUpdate.state.applying}
                    onClick={() => void pwaUpdate.applyUpdate()}
                    className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95"
                  >
                    {pwaUpdate.state.applying ? 'Applying...' : 'Apply Available Update'}
                  </button>
                )}
              </div>

              {pwaUpdate.state.gateDecision && (
                <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs space-y-0.5">
                  <div className="font-semibold text-[var(--workspace-ink)]">
                    Gate Decision: {pwaUpdate.state.gateDecision.headline}
                  </div>
                  <div className="text-[11px] text-[var(--workspace-muted)]">
                    {pwaUpdate.state.gateDecision.detail}
                  </div>
                </div>
              )}

              {updateCheckFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className="p-2.5 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs"
                >
                  {updateCheckFeedback}
                </div>
              )}
                </div>
              )}
            </section>
          </div>

          {/* Browser Feature & Runtime Compatibility Matrix + Worker Heap Reclaim */}
          <section
            aria-labelledby={`${baseId}-browser-compat-heading`}
            className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4"
          >
            <button
              type="button"
              aria-expanded={subunitOpen.browser_matrix}
              aria-controls={`${baseId}-browser-compat-panel`}
              onClick={() => toggleSubunit('browser_matrix')}
              className="w-full text-left flex items-start justify-between gap-3 group"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id={`${baseId}-browser-compat-heading`}
                    className="font-display text-lg font-semibold text-[var(--workspace-ink)]"
                  >
                    Browser Capability Matrix &amp; Worker Pool Control
                  </h2>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
                    {browserMatrixEntries.filter((e) => e.supported).length}/
                    {browserMatrixEntries.length} APIs supported
                  </span>
                </div>
                <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                  Live probe of 14 browser storage, worker, share, and imaging APIs used by The Free
                  Pedigree Project, plus manual worker heap reclaim.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-0.5">
                <Cpu className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                {subunitOpen.browser_matrix ? (
                  <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
              </span>
            </button>

            {subunitOpen.browser_matrix && (
              <div id={`${baseId}-browser-compat-panel`} className="space-y-4 pt-1">
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleTerminateIdleWorker}
                    className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold"
                  >
                    Terminate Idle Archive Worker
                  </button>
                </div>

            {activeBrowserCompat.outdatedReasons.length > 0 && (
              <div className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs space-y-1">
                {activeBrowserCompat.outdatedReasons.map((reason, idx) => (
                  <div key={idx} className="font-medium text-[var(--workspace-ink)]">
                    · {reason}
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
              {browserMatrixEntries.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--workspace-ink)] truncate">{item.label}</div>
                    <div className="text-[11px] font-mono text-[var(--workspace-muted)] truncate mt-0.5">
                      {item.detail}
                    </div>
                  </div>
                  <span
                    className={`font-mono text-[10px] font-bold uppercase shrink-0 mt-0.5 ${
                      item.supported ? 'text-[var(--workspace-sage)]' : 'text-[var(--workspace-terracotta)]'
                    }`}
                  >
                    {item.supported ? 'YES' : 'NO'}
                  </span>
                </div>
              ))}
            </div>

            {workerActionFeedback && (
              <div
                role="status"
                aria-live="polite"
                className="p-2.5 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs"
              >
                {workerActionFeedback}
              </div>
            )}
              </div>
            )}
          </section>

          {/* NEW: Live Browser Resource Handles, Freeze Queue, Sync Outbox & Native Events */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            <section
              aria-labelledby={`${baseId}-handles-freeze-heading`}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.handles_freeze}
                aria-controls={`${baseId}-handles-freeze-panel`}
                onClick={() => toggleSubunit('handles_freeze')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-handles-freeze-heading`}
                      className="font-display text-lg font-semibold text-[var(--workspace-ink)]"
                    >
                      Live Resource Handles &amp; Freeze Queue
                    </h2>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
                      {liveResourceSnapshot.counts.idbConnections} IDB ·{' '}
                      {liveResourceSnapshot.activeOpfsHandles} OPFS · {pausedJobs.length} paused
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Real-time open IndexedDB connections/transactions, BroadcastChannels, OPFS file
                    handles, and paused mobile background tasks.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-0.5">
                  <Activity className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                  {subunitOpen.handles_freeze ? (
                    <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.handles_freeze && (
                <div id={`${baseId}-handles-freeze-panel`} className="space-y-4 pt-1">

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                  <div className="text-[10px] text-[var(--workspace-muted)]">IDB Conns</div>
                  <div className="font-mono font-bold tabular-nums mt-0.5">
                    {liveResourceSnapshot.counts.idbConnections}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                  <div className="text-[10px] text-[var(--workspace-muted)]">IDB Tx</div>
                  <div className="font-mono font-bold tabular-nums mt-0.5">
                    {liveResourceSnapshot.counts.idbTransactions}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                  <div className="text-[10px] text-[var(--workspace-muted)]">Channels</div>
                  <div className="font-mono font-bold tabular-nums mt-0.5">
                    {liveResourceSnapshot.counts.broadcastChannels}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                  <div className="text-[10px] text-[var(--workspace-muted)]">OPFS Handles</div>
                  <div className="font-mono font-bold tabular-nums mt-0.5">
                    {liveResourceSnapshot.activeOpfsHandles}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                  <div className="text-[10px] text-[var(--workspace-muted)]">Write Leases</div>
                  <div className="font-mono font-bold tabular-nums mt-0.5">
                    {liveResourceSnapshot.counts.activeForegroundTransferLeases}
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-[var(--workspace-muted)] font-mono flex flex-wrap items-center justify-between gap-2">
                <span>
                  Active /tmp locks:{' '}
                  {liveResourceSnapshot.activeTmpFiles.length > 0
                    ? liveResourceSnapshot.activeTmpFiles.join(', ')
                    : 'none'}
                </span>
                <button
                  type="button"
                  onClick={() => setResourceTick((n) => n + 1)}
                  className="underline font-sans font-semibold text-[var(--workspace-ink)]"
                >
                  Refresh Counters
                </button>
              </div>

              <div className="pt-3 border-t border-[var(--workspace-border)] space-y-2">
                <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                  Background Freeze Queue ({pausedJobs.length})
                </div>
                {pausedJobs.length === 0 ? (
                  <p className="text-xs text-[var(--workspace-muted)]">
                    No background jobs are currently paused due to lifecycle freeze or interruption.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl overflow-hidden">
                    {pausedJobs.map((job) => (
                      <div
                        key={job.taskId}
                        className="p-2.5 bg-[var(--workspace-canvas)] flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--workspace-ink)]">
                            {job.label}{' '}
                            <span className="font-mono text-[10px] uppercase text-[var(--workspace-terracotta)]">
                              · {job.severity}
                            </span>
                          </div>
                          {job.severityReason && (
                            <div className="text-[11px] text-[var(--workspace-muted)]">
                              {job.severityReason}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void resumePausedBackgroundJob(job.taskId)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold"
                        >
                          Resume
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
                </div>
              )}
            </section>

            {/* Sync Outbox, Conflicts, Backup Folder & Native Bridge Inspector */}
            <section
              aria-labelledby={`${baseId}-sync-outbox-heading`}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.sync_outbox}
                aria-controls={`${baseId}-sync-outbox-panel`}
                onClick={() => toggleSubunit('sync_outbox')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-sync-outbox-heading`}
                      className="font-display text-lg font-semibold text-[var(--workspace-ink)]"
                    >
                      Sync Outbox, Cloud Gate &amp; Native Events
                    </h2>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
                      {pendingOutboxCount ?? 0} ops · {unresolvedConflictCount ?? 0} conflicts ·{' '}
                      {nativeEvents.length} events
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Local device sync queue, unresolved merge conflicts, Backup Sync folder handle,
                    cloud circuit breaker, and Android/iOS bridge events.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-0.5">
                  <Radio className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                  {subunitOpen.sync_outbox ? (
                    <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.sync_outbox && (
                <div id={`${baseId}-sync-outbox-panel`} className="space-y-4 pt-1">

              <div className="border border-[var(--workspace-border)] rounded-xl overflow-hidden text-[11px]">
                <table aria-label="Sync outbox details" className="w-full text-left border-collapse">
                  <tbody className="divide-y divide-[var(--workspace-border)] font-mono">
                    <tr className="bg-[var(--workspace-canvas)]">
                      <th scope="row" className="py-2 px-3 font-sans font-medium text-[var(--workspace-muted)]">
                        Device ID
                      </th>
                      <td className="py-2 px-3 text-right truncate max-w-[190px]">
                        {deviceId || 'local-session'}
                      </td>
                    </tr>
                    <tr className="bg-[var(--workspace-surface)]">
                      <th scope="row" className="py-2 px-3 font-sans font-medium text-[var(--workspace-muted)]">
                        Delta Sync Outbox / Conflicts
                      </th>
                      <td className="py-2 px-3 text-right tabular-nums">
                        {pendingOutboxCount ?? 0} ops ·{' '}
                        <span
                          className={
                            (unresolvedConflictCount ?? 0) > 0
                              ? 'text-[var(--workspace-danger)] font-bold'
                              : ''
                          }
                        >
                          {unresolvedConflictCount ?? 0} conflicts
                        </span>
                      </td>
                    </tr>
                    <tr className="bg-[var(--workspace-canvas)]">
                      <th scope="row" className="py-2 px-3 font-sans font-medium text-[var(--workspace-muted)]">
                        Backup Sync Folder
                      </th>
                      <td className="py-2 px-3 text-right">
                        {backupSyncStatus?.configured
                          ? `${backupSyncStatus.folderName || 'Connected'} (${backupSyncStatus.permissionState})`
                          : 'Not connected'}
                      </td>
                    </tr>
                    <tr className="bg-[var(--workspace-surface)]">
                      <th scope="row" className="py-2 px-3 font-sans font-medium text-[var(--workspace-muted)]">
                        Cloud App-Folder Sync
                      </th>
                      <td className="py-2 px-3 text-right">
                        {cloudSyncState?.settings.enabled
                          ? cloudSyncState.circuitBreaker.tripped
                            ? `Tripped (${cloudSyncState.circuitBreaker.reason || '403/507'})`
                            : `${cloudSyncState.settings.provider} · active`
                          : 'Disabled (opt-in)'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void refreshSyncCounters()}
                  className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reload Sync Outbox State
                </button>
                {onOpenImportExportHub && (
                  <button
                    type="button"
                    onClick={() => onOpenImportExportHub('sync')}
                    className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold"
                  >
                    Open Sync &amp; Delta Channel UI
                  </button>
                )}
              </div>

              <div className="pt-3 border-t border-[var(--workspace-border)] space-y-2">
                <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                  Native Wrapper Bridge Events ({nativeEvents.length})
                </div>
                {nativeEvents.length === 0 ? (
                  <p className="text-xs text-[var(--workspace-muted)]">
                    No native WebView bridge events recorded in this session (platform:{' '}
                    <span className="font-mono">{platformBridge.shellType}</span>).
                  </p>
                ) : (
                  <div
                    role="region"
                    tabIndex={0}
                    aria-label="Native bridge events this session"
                    className="divide-y divide-[var(--workspace-border)] max-h-40 overflow-y-auto border border-[var(--workspace-border)] rounded-xl scrollbar-themed"
                  >
                    {nativeEvents.slice(0, 20).map((ev, i) => (
                      <div key={`${ev.timestamp}-${i}`} className="p-2 text-[11px] font-mono">
                        <span className="font-bold uppercase">{ev.level}</span> [{ev.code}]{' '}
                        {ev.message}
                      </div>
                    ))}
                  </div>
                )}
              </div>
                </div>
              )}
            </section>
          </div>
        </div>
  );
}
