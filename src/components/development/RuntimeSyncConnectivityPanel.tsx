/**
 * PART 1 — FOR HUMANS: Connectivity governor and clock causality panel.
 * PART 2 — FOR AI / DEVELOPERS: Connectivity governor and clock causality panel.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Connectivity governor and clock causality panel.
 */

import { CLASSES } from './developmentClasses';
import { RUNTIME_CLS } from './runtimeSyncShared';
import type { RuntimeSyncWorkspaceProps } from './runtimeSyncShared';
import { RuntimeSyncPanelHeader } from './RuntimeSyncPanelHeader';
import { CLOCK_DRIFT_WARNING_THRESHOLD_MS, formatClockSkewHuman, getAdjustedNowIsoUtc } from '../../app/ports/storageProtection';
import { Clock, Wifi, WifiOff } from 'lucide-react';

export const ConnectivityClockPanel = ({ baseId, connectivity, subunitOpen, toggleSubunit }: RuntimeSyncWorkspaceProps) => (
            <section
              aria-labelledby={`${baseId}-connectivity-heading`}
              className={RUNTIME_CLS.c}
            >
              {RuntimeSyncPanelHeader({
                baseId,
                subunitId: 'connectivity_clock',
                panelId: 'connectivity-panel',
                headingId: 'connectivity-heading',
                title: 'Connectivity Governor & Clock Causality',
                statusClassName: RUNTIME_CLS.r,
                status: (
      <>
        {connectivity.manualOffline
          ? 'Manual Offline'
          : connectivity.isEffectivelyOnline
          ? 'Online'
          : 'Offline'}{' '}
        ·{' '}
        {connectivity.clockSkewMs !== null
          ? formatClockSkewHuman(connectivity.clockSkewMs)
          : '0 ms skew'}
      </>
    ),
                description: (
      <>
        Force manual offline mode, test live server reachability, and inspect server{' '}
        <span className="font-mono">Date</span> header skew adjustments for CRDT/outbox ordering.
      </>
    ),
                icons: (
      connectivity.isEffectivelyOnline ? (
        <Wifi className={RUNTIME_CLS.j} aria-hidden="true" />
      ) : (
        <WifiOff
          className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0"
          aria-hidden="true"
        />
      )
    ),
                subunitOpen,
                toggleSubunit,
              })}

              {subunitOpen.connectivity_clock && (
                <div id={`${baseId}-connectivity-panel`} className="space-y-4 pt-1">

              <div className={`p-3 ${CLASSES.i} border-[var(--workspace-border)] space-y-2 text-xs`}>
                <div className={`flex flex-wrap ${CLASSES.r} gap-2`}>
                  <span className={RUNTIME_CLS.t}>
                    Status:{' '}
                    {connectivity.manualOffline
                      ? 'Manual App Offline Mode'
                      : connectivity.isEffectivelyOnline
                      ? 'Online & Reachable'
                      : connectivity.reason === 'captive_or_unreachable'
                      ? 'Unreachable / Captive Portal'
                      : 'Browser Offline'}
                  </span>
                  <span className={RUNTIME_CLS.r}>
                    {connectivity.probeStatus === 'probing'
                      ? 'Probing...'
                      : connectivity.lastProbeAtIso
                      ? `Probed ${connectivity.lastProbeAtIso.slice(11, 19)}Z`
                      : 'Idle'}
                  </span>
                </div>
                {connectivity.probeDetail && (
                  <p className={RUNTIME_CLS.p}>
                    {connectivity.manualOffline &&
                    (connectivity.probeDetail === 'Skipped probe.' ||
                      connectivity.probeDetail === 'Manual App Offline Mode active.')
                      ? 'Offline mode is on, so the app holds the network. Turn it off to check the connection.'
                      : connectivity.probeDetail}
                  </p>
                )}
              </div>

              <div className={RUNTIME_CLS.i}>
                <button
                  type="button"
                  aria-pressed={connectivity.manualOffline}
                  onClick={() => connectivity.setManualOffline(!connectivity.manualOffline)}
                  className={`${CLASSES.f} text-xs font-semibold border transition-colors ${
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
                  className={`min-h-[40px] ${CLASSES.j} font-semibold hover:opacity-95 disabled:opacity-50`}
                >
                  {connectivity.probeStatus === 'probing'
                    ? 'Testing...'
                    : 'Test Live Reachability & Time'}
                </button>
              </div>

              <div
                role="note"
                aria-label="What Manual Offline Mode does not hold back"
                className={`p-3 ${CLASSES.i} border-[var(--workspace-border)] space-y-1.5 ${CLASSES.A}`}
              >
                <p className="text-[var(--workspace-ink)]">
                  Manual Offline Mode holds the app's own checks. These can still use the
                  network while it is on:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>With a newer build, the browser still downloads the new offline helper.</li>
                  <li>The app shows a notice after that download.</li>
                </ul>
                <p>Use airplane mode when nothing may leave the phone.</p>
              </div>

              <div className={`pt-3 ${CLASSES.p} space-y-2 text-xs`}>
                <div className={`flex items-center gap-1.5 ${CLASSES.e}`}>
                  <Clock className={CLASSES.B} aria-hidden="true" />
                  <span>Logical Clock Skew Telemetry</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
                  <div className={RUNTIME_CLS.a}>
                    <div className={RUNTIME_CLS.C}>Detected Skew vs Server</div>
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
                  <div className={RUNTIME_CLS.a}>
                    <div className={RUNTIME_CLS.C}>Skew-Adjusted UTC Clock</div>
                    <div className="font-semibold mt-0.5 truncate">{getAdjustedNowIsoUtc()}</div>
                  </div>
                </div>
                <p className={RUNTIME_CLS.p}>
                  Drift warning threshold: ±
                  {Math.round(CLOCK_DRIFT_WARNING_THRESHOLD_MS / 60_000)} minutes.
                </p>
              </div>
                </div>
              )}
            </section>
);
