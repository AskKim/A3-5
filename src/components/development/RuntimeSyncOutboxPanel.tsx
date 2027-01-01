/**
 * PART 1 — FOR HUMANS: Sync outbox, cloud gate and native bridge events panel.
 * PART 2 — FOR AI / DEVELOPERS: Sync outbox, cloud gate and native bridge events panel.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Sync outbox, cloud gate and native bridge events panel.
 */

import { CLASSES } from './developmentClasses';
import { RUNTIME_CLS } from './runtimeSyncShared';
import type { RuntimeSyncWorkspaceProps } from './runtimeSyncShared';
import { RuntimeSyncPanelHeader } from './RuntimeSyncPanelHeader';
import { Radio, RefreshCw } from 'lucide-react';

export const OutboxPanel = ({ baseId, deviceId, backupSyncStatus, cloudSyncState, onOpenImportExportHub, pendingOutboxCount, unresolvedConflictCount, refreshSyncCounters, subunitOpen, toggleSubunit, platformBridge, nativeEvents }: RuntimeSyncWorkspaceProps) => (
            <section
              aria-labelledby={`${baseId}-sync-outbox-heading`}
              className={RUNTIME_CLS.c}
            >
              {RuntimeSyncPanelHeader({
                baseId,
                subunitId: 'sync_outbox',
                panelId: 'sync-outbox-panel',
                headingId: 'sync-outbox-heading',
                title: 'Sync Outbox, Cloud Gate & Native Events',
                statusClassName: RUNTIME_CLS.n,
                status: (
      <>
        {pendingOutboxCount ?? 0} ops · {unresolvedConflictCount ?? 0} conflicts ·{' '}
        {nativeEvents.length} events
      </>
    ),
                description: 'Local device sync queue, unresolved merge conflicts, Backup Sync folder handle, cloud circuit breaker, and Android/iOS bridge events.',
                icons: <Radio className={RUNTIME_CLS.j} aria-hidden="true" />,
                subunitOpen,
                toggleSubunit,
              })}

              {subunitOpen.sync_outbox && (
                <div id={`${baseId}-sync-outbox-panel`} className="space-y-4 pt-1">

              <div className={RUNTIME_CLS.q}>
                <table aria-label="Sync outbox details" className={RUNTIME_CLS.B}>
                  <tbody className={RUNTIME_CLS.x}>
                    <tr className={RUNTIME_CLS.s}>
                      <th scope="row" className={RUNTIME_CLS.h}>
                        Device ID
                      </th>
                      <td className="py-2 px-3 text-right truncate max-w-[190px]">
                        {deviceId || 'local-session'}
                      </td>
                    </tr>
                    <tr className={RUNTIME_CLS.u}>
                      <th scope="row" className={RUNTIME_CLS.h}>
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
                    <tr className={RUNTIME_CLS.s}>
                      <th scope="row" className={RUNTIME_CLS.h}>
                        Backup Sync Folder
                      </th>
                      <td className={RUNTIME_CLS.D}>
                        {backupSyncStatus?.configured
                          ? `${backupSyncStatus.folderName || 'Connected'} (${backupSyncStatus.permissionState})`
                          : 'Not connected'}
                      </td>
                    </tr>
                    <tr className={RUNTIME_CLS.u}>
                      <th scope="row" className={RUNTIME_CLS.h}>
                        Cloud App-Folder Sync
                      </th>
                      <td className={RUNTIME_CLS.D}>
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
                  className={`${CLASSES.f} border ${CLASSES.b} inline-flex items-center gap-1.5`}
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reload Sync Outbox State
                </button>
                {onOpenImportExportHub && (
                  <button
                    type="button"
                    onClick={() => onOpenImportExportHub('sync')}
                    className={`${CLASSES.f} border ${CLASSES.b}`}
                  >
                    Open Import/Export Hub
                  </button>
                )}
              </div>

              <div className={RUNTIME_CLS.v}>
                <div className={RUNTIME_CLS.z}>
                  Native Wrapper Bridge Events ({nativeEvents.length})
                </div>
                {nativeEvents.length === 0 ? (
                  <p className={RUNTIME_CLS.A}>
                    No native WebView bridge events recorded in this session (platform:{' '}
                    <span className="font-mono">{platformBridge.shellType}</span>).
                  </p>
                ) : (
                  <div
                    role="region"
                    tabIndex={0}
                    aria-label="Native bridge events this session"
                    className={`${CLASSES.H} max-h-40 overflow-y-auto border ${CLASSES.o} scrollbar-themed`}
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
);
