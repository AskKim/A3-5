/**
 * PART 1 — FOR HUMANS: Live resource handles and background freeze queue panel.
 * PART 2 — FOR AI / DEVELOPERS: Live resource handles and background freeze queue panel.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Live resource handles and background freeze queue panel.
 */

import { CLASSES } from './developmentClasses';
import { RUNTIME_CLS } from './runtimeSyncShared';
import type { RuntimeSyncWorkspaceProps } from './runtimeSyncShared';
import { RuntimeSyncPanelHeader } from './RuntimeSyncPanelHeader';
import { resumePausedBackgroundJob } from '../../app/ports/backgroundFreezeCoordinator';
import { Activity, ChevronDown, ChevronUp } from 'lucide-react';

export const HandlesFreezePanel = ({ baseId, subunitOpen, toggleSubunit, liveResourceSnapshot, pausedJobs, setResourceTick }: RuntimeSyncWorkspaceProps) => (
            <section
              aria-labelledby={`${baseId}-handles-freeze-heading`}
              className={RUNTIME_CLS.c}
            >
              {RuntimeSyncPanelHeader({
                baseId,
                subunitId: 'handles_freeze',
                panelId: 'handles-freeze-panel',
                headingId: 'handles-freeze-heading',
                title: 'Live Resource Handles & Freeze Queue',
                statusClassName: RUNTIME_CLS.n,
                status: (
      <>
        {liveResourceSnapshot.counts.idbConnections} IDB ·{' '}
        {liveResourceSnapshot.activeOpfsHandles} OPFS · {pausedJobs.length} paused
      </>
    ),
                description: 'Real-time open IndexedDB connections/transactions, BroadcastChannels, OPFS file handles, and paused mobile background tasks.',
                icons: <Activity className={RUNTIME_CLS.j} aria-hidden="true" />,
                subunitOpen,
                toggleSubunit,
              })}

              {subunitOpen.handles_freeze && (
                <div id={`${baseId}-handles-freeze-panel`} className="space-y-4 pt-1">

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 text-xs">
                <div className={RUNTIME_CLS.a}>
                  <div className={RUNTIME_CLS.l}>IDB Conns</div>
                  <div className={RUNTIME_CLS.m}>
                    {liveResourceSnapshot.counts.idbConnections}
                  </div>
                </div>
                <div className={RUNTIME_CLS.a}>
                  <div className={RUNTIME_CLS.l}>IDB Tx</div>
                  <div className={RUNTIME_CLS.m}>
                    {liveResourceSnapshot.counts.idbTransactions}
                  </div>
                </div>
                <div className={RUNTIME_CLS.a}>
                  <div className={RUNTIME_CLS.l}>Channels</div>
                  <div className={RUNTIME_CLS.m}>
                    {liveResourceSnapshot.counts.broadcastChannels}
                  </div>
                </div>
                <div className={RUNTIME_CLS.a}>
                  <div className={RUNTIME_CLS.l}>OPFS Handles</div>
                  <div className={RUNTIME_CLS.m}>
                    {liveResourceSnapshot.activeOpfsHandles}
                  </div>
                </div>
                <div className={RUNTIME_CLS.a}>
                  <div className={RUNTIME_CLS.l}>Write Leases</div>
                  <div className={RUNTIME_CLS.m}>
                    {liveResourceSnapshot.counts.activeForegroundTransferLeases}
                  </div>
                </div>
              </div>

              <div className={`${CLASSES.c} font-mono flex flex-wrap ${CLASSES.r} gap-2`}>
                <span>
                  Active /tmp locks:{' '}
                  {liveResourceSnapshot.activeTmpFiles.length > 0
                    ? liveResourceSnapshot.activeTmpFiles.join(', ')
                    : 'none'}
                </span>
                <button
                  type="button"
                  onClick={() => setResourceTick((n) => n + 1)}
                  className={`underline font-sans ${CLASSES.e}`}
                >
                  Refresh Counters
                </button>
              </div>

              <div className={RUNTIME_CLS.v}>
                <div className={RUNTIME_CLS.z}>
                  Background Freeze Queue ({pausedJobs.length})
                </div>
                {pausedJobs.length === 0 ? (
                  <p className={RUNTIME_CLS.A}>
                    No background jobs are currently paused due to lifecycle freeze or interruption.
                  </p>
                ) : (
                  <div className={`${CLASSES.H} border ${CLASSES.o} overflow-hidden`}>
                    {pausedJobs.map((job) => (
                      <div
                        key={job.taskId}
                        className={`p-2.5 bg-[var(--workspace-canvas)] flex flex-wrap ${CLASSES.r} gap-2 text-xs`}
                      >
                        <div className="min-w-0">
                          <div className={RUNTIME_CLS.t}>
                            {job.label}{' '}
                            <span className="font-mono text-[10px] uppercase text-[var(--workspace-terracotta)]">
                              · {job.severity}
                            </span>
                          </div>
                          {job.severityReason && (
                            <div className={RUNTIME_CLS.p}>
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
);
