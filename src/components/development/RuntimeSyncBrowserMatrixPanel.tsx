/**
 * PART 1 — FOR HUMANS: Browser capability matrix and worker pool control panel.
 * PART 2 — FOR AI / DEVELOPERS: Browser capability matrix and worker pool control panel.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Browser capability matrix and worker pool control panel.
 */

import { CLASSES } from './developmentClasses';
import { RUNTIME_CLS } from './runtimeSyncShared';
import type { RuntimeSyncWorkspaceProps } from './runtimeSyncShared';
import { RuntimeSyncPanelHeader } from './RuntimeSyncPanelHeader';
import { Cpu } from 'lucide-react';

export const BrowserMatrixPanel = ({ baseId, subunitOpen, toggleSubunit, browserMatrixEntries, handleTerminateIdleWorker, activeBrowserCompat, workerActionFeedback }: RuntimeSyncWorkspaceProps) => (
          <section
            aria-labelledby={`${baseId}-browser-compat-heading`}
            className={RUNTIME_CLS.c}
          >
            {RuntimeSyncPanelHeader({
                baseId,
                subunitId: 'browser_matrix',
                panelId: 'browser-compat-panel',
                headingId: 'browser-compat-heading',
                title: 'Browser Capability Matrix & Worker Pool Control',
                statusClassName: RUNTIME_CLS.n,
                status: (
      <>
        {browserMatrixEntries.filter((e) => e.supported).length}/{browserMatrixEntries.length} APIs
        supported
      </>
    ),
                description: 'Live probe of 14 browser storage, worker, share, and imaging APIs used by The Free Pedigree Project, plus manual worker heap reclaim.',
                icons: <Cpu className={RUNTIME_CLS.j} aria-hidden="true" />,
                subunitOpen,
                toggleSubunit,
              })}

            {subunitOpen.browser_matrix && (
              <div id={`${baseId}-browser-compat-panel`} className="space-y-4 pt-1">
                <div className={`${CLASSES.k} justify-end gap-2`}>
                  <button
                    type="button"
                    onClick={handleTerminateIdleWorker}
                    className={`${CLASSES.f} border ${CLASSES.b}`}
                  >
                    Terminate Idle Archive Worker
                  </button>
                </div>

            {activeBrowserCompat.outdatedReasons.length > 0 && (
              <div className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs space-y-1">
                {activeBrowserCompat.outdatedReasons.map((reason) => (
                  <div key={reason} className="font-medium text-[var(--workspace-ink)]">
                    · {reason}
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
              {browserMatrixEntries.map((item) => (
                <div
                  key={item.id}
                  className={`p-2.5 ${CLASSES.i} border-[var(--workspace-border)] flex items-start ${CLASSES.S}`}
                >
                  <div className="min-w-0">
                    <div className={`${CLASSES.e} truncate`}>{item.label}</div>
                    <div className={`${CLASSES.y} truncate`}>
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
                className={RUNTIME_CLS.o}
              >
                {workerActionFeedback}
              </div>
            )}
              </div>
            )}
          </section>
);
