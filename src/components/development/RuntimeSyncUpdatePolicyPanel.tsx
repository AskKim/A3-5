/**
 * PART 1 — FOR HUMANS: App update policy and release gate inspector panel.
 * PART 2 — FOR AI / DEVELOPERS: App update policy and release gate inspector panel.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * App update policy and release gate inspector panel.
 */

import { CLASSES } from './developmentClasses';
import { RUNTIME_CLS } from './runtimeSyncShared';
import type { RuntimeSyncWorkspaceProps } from './runtimeSyncShared';
import { RuntimeSyncPanelHeader } from './RuntimeSyncPanelHeader';
import type { PwaUpdatePolicy } from '../../app/ports/pwaUpdateManager';
import { getEffectiveOnlineStatus } from '../../app/ports/storageProtection';
import { CURRENT_BACKUP_SCHEMA_VERSION } from '../../domain/backupVault';
import { CURRENT_APP_VERSION } from '../../domain/upgradeGate';
import { RefreshCw } from 'lucide-react';

export const UpdatePolicyPanel = ({ baseId, subunitOpen, toggleSubunit, pwaUpdate, updateCheckLock, handleUpdatePolicySelect, updateCheckFeedback, setUpdateCheckFeedback }: RuntimeSyncWorkspaceProps) => (
            <section
              aria-labelledby={`${baseId}-update-policy-heading`}
              className={RUNTIME_CLS.c}
            >
              {RuntimeSyncPanelHeader({
                baseId,
                subunitId: 'update_release_gate',
                panelId: 'update-policy-panel',
                headingId: 'update-policy-heading',
                title: 'App Update Policy & Release Gate Inspector',
                statusClassName: RUNTIME_CLS.r,
                status: (
      <>
        v{CURRENT_APP_VERSION} · {pwaUpdate.state.policy}
      </>
    ),
                description: (
      <>
        Control SW reload behavior and inspect live{' '}
        <span className="font-mono">version.json</span> &amp;{' '}
        <span className="font-mono">status.json</span> manifests.
      </>
    ),
                icons: <RefreshCw className={RUNTIME_CLS.j} aria-hidden="true" />,
                subunitOpen,
                toggleSubunit,
              })}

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

              <div className={RUNTIME_CLS.q}>
                <table aria-label="Release gate manifest comparison" className={RUNTIME_CLS.B}>
                  <tbody className={RUNTIME_CLS.x}>
                    <tr className={RUNTIME_CLS.s}>
                      <th scope="row" className={RUNTIME_CLS.e}>
                        Running / Remote App Version
                      </th>
                      <td className={RUNTIME_CLS.w}>
                        v{CURRENT_APP_VERSION} /{' '}
                        {pwaUpdate.state.remoteVersion?.appVersion
                          ? `v${pwaUpdate.state.remoteVersion.appVersion}`
                          : 'unfetched'}
                      </td>
                    </tr>
                    <tr className={RUNTIME_CLS.u}>
                      <th scope="row" className={RUNTIME_CLS.e}>
                        Local / Remote Schema Version
                      </th>
                      <td className={RUNTIME_CLS.w}>
                        v{CURRENT_BACKUP_SCHEMA_VERSION} /{' '}
                        {pwaUpdate.state.remoteVersion?.schemaVersion !== undefined
                          ? `v${pwaUpdate.state.remoteVersion.schemaVersion}`
                          : 'unfetched'}
                      </td>
                    </tr>
                    <tr className={RUNTIME_CLS.s}>
                      <th scope="row" className={RUNTIME_CLS.e}>
                        Service Worker State
                      </th>
                      <td className={RUNTIME_CLS.w}>
                        {pwaUpdate.state.updateAvailable
                          ? 'Waiting update'
                          : pwaUpdate.state.offlineReady
                          ? 'Offline ready'
                          : 'Active / standard'}
                      </td>
                    </tr>
                    <tr className={RUNTIME_CLS.u}>
                      <th scope="row" className={RUNTIME_CLS.e}>
                        Pre-Upgrade Backup Gate
                      </th>
                      <td className={RUNTIME_CLS.w}>
                        {pwaUpdate.state.preUpgradeBackupVerified
                          ? 'Verified'
                          : 'Not verified yet'}
                      </td>
                    </tr>
                    <tr className={RUNTIME_CLS.s}>
                      <th scope="row" className={RUNTIME_CLS.e}>
                        Last Manifest Check
                      </th>
                      <td className={RUNTIME_CLS.w}>
                        {pwaUpdate.state.lastCheckedAtIso || 'Never checked'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className={RUNTIME_CLS.i}>
                <button
                  type="button"
                  disabled={updateCheckLock.isSubmitting || pwaUpdate.state.checking}
                  onClick={() =>
                    void updateCheckLock.runLocked(async () => {
                      setUpdateCheckFeedback(null);
                      const res = await pwaUpdate.checkNow(true);
                      if (res === 'checked') {
                        setUpdateCheckFeedback(
                          getEffectiveOnlineStatus()
                            ? 'Verified remote version.json & status.json manifests.'
                            : 'Could not reach the update server. Reconnect and try again.'
                        );
                      } else if (res === 'offline') {
                        setUpdateCheckFeedback(
                          'Skipped update check because device is offline.'
                        );
                      } else if (res === 'blocked') {
                        setUpdateCheckFeedback(
                          'Release Gate paused or revoked remote update installation.'
                        );
                      } else if (res === 'unreachable') {
                        setUpdateCheckFeedback(
                          'Could not reach the update server. Showing the last known gate decision.'
                        );
                      } else {
                        setUpdateCheckFeedback(`Update probe finished with status "${res}".`);
                      }
                    })
                  }
                  className={`${CLASSES.f} border ${CLASSES.b} inline-flex items-center gap-1.5 disabled:opacity-50`}
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  {pwaUpdate.state.checking ? 'Checking...' : 'Check Release Manifest Now'}
                </button>

                {pwaUpdate.state.updateAvailable && pwaUpdate.state.policy !== 'pinned' && (
                  <button
                    type="button"
                    disabled={pwaUpdate.state.applying}
                    onClick={() => void pwaUpdate.applyUpdate()}
                    className={`min-h-[40px] ${CLASSES.j} font-semibold hover:opacity-95`}
                  >
                    {pwaUpdate.state.applying ? 'Applying...' : 'Apply Available Update'}
                  </button>
                )}
              </div>

              {pwaUpdate.state.gateDecision && (
                <div className={`p-2.5 ${CLASSES.i} ${CLASSES.N} space-y-0.5`}>
                  <div className={RUNTIME_CLS.t}>
                    Gate Decision: {pwaUpdate.state.gateDecision.headline}
                  </div>
                  <div className={RUNTIME_CLS.p}>
                    {pwaUpdate.state.gateDecision.detail}
                  </div>
                </div>
              )}

              {updateCheckFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={RUNTIME_CLS.o}
                >
                  {updateCheckFeedback}
                </div>
              )}
                </div>
              )}
            </section>
);
