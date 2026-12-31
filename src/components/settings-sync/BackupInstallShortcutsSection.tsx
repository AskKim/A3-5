/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The backup, install and shortcuts panel: cloud folders, peer sync, install prompts, the APK offer, the health library and the shortcut list.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597; the bindings slice this panel reads is its props type.
 */

import { CLASSES } from './settingsClasses';
import {
  ArrowLeftRight,
  Bell,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FolderSync,
  HeartPulse,
  HelpCircle,
  Smartphone,
} from 'lucide-react';
import { useState } from 'react';

import { isAppRouteEnabled } from '@app/ModuleHider';
import { useRemindersPort, type ReminderCategory } from '@app/ports/reminders';
import { isDesktopTauriShell } from '@engine/bridge/desktopBridgeAdapter';
import {
  ANDROID_INSTALL_MENU_LINE,
  ANDROID_INSTALL_PROMPT_LINE,
  InstallTapNotice,
} from '../InstallTapNotice';

import { DesktopSandboxSection } from './DesktopSandboxSection';
import { buildBackupInstallShortcutsLabels } from './settingsSyncTypes';
import type { SettingsSyncBindings } from './useSettingsSyncBindings';

const SEVEN_DAYS_MS = 7 * 86_400_000;

/** The two opt-in local reminder toggles, both OFF by default, with honest reliability copy. */
function LocalRemindersPanel() {
  const port = useRemindersPort();
  const [state, setState] = useState(() => port.loadState());
  const categories = {
    backupCheckIn: state.categories?.backupCheckIn === true,
    withdrawalHold: state.categories?.withdrawalHold === true,
  };

  const toggleCategory = (category: ReminderCategory, next: boolean) => {
    setState(port.setCategoryEnabled(category, next));
  };

  return (
    <div className={`space-y-3 ${CLASSES.f} pt-4 text-xs`}>
      <div className={`flex ${CLASSES.m} gap-2`}>
        <h3 className={`text-xs ${CLASSES.l} flex ${CLASSES.v}`}>
          <Bell className={CLASSES.p} aria-hidden="true" />
          <span>Local reminders</span>
        </h3>
        <span className={CLASSES.b}>
          {state.enabled ? 'On' : 'Paused'}
        </span>
      </div>

      <div className={`p-4 ${CLASSES.j} border ${CLASSES.S}`}>
        <label className={`flex ${CLASSES.m} gap-3 min-h-[44px] cursor-pointer`}>
          <span className="min-w-0">
            <span className={`block ${CLASSES.c}`}>Backup check-in</span>
            <span className={`block text-[11px] ${CLASSES.r}`}>
              It&apos;s been [X] days since your last saved backup file.
            </span>
          </span>
          <input
            type="checkbox"
            checked={categories.backupCheckIn}
            onChange={(event) => toggleCategory('backupCheckIn', event.target.checked)}
            className="min-h-[44px] min-w-[44px] shrink-0 accent-[var(--workspace-sage)]"
          />
        </label>

        <label className={`flex ${CLASSES.m} gap-3 min-h-[44px] cursor-pointer mt-2`}>
          <span className="min-w-0">
            <span className={`block ${CLASSES.c}`}>Withdrawal HOLD ending soon</span>
            <span className={`block text-[11px] ${CLASSES.r}`}>
              [Name]&apos;s withdrawal period clears tomorrow — tap to double-check.
            </span>
          </span>
          <input
            type="checkbox"
            checked={categories.withdrawalHold}
            onChange={(event) => toggleCategory('withdrawalHold', event.target.checked)}
            className="min-h-[44px] min-w-[44px] shrink-0 accent-[var(--workspace-sage)]"
          />
        </label>

        <p className={`mt-2 text-[11px] ${CLASSES.r}`}>
          Your browser or operating system may not wake the app when it is force-closed or when
          battery restrictions are on. A reminder shows only when the app is open or wakes.
        </p>

        <div className={`mt-3 flex flex-wrap ${CLASSES.v} gap-2`}>
          <button
            type="button"
            onClick={() => setState(port.pauseAll())}
            className={`min-h-[44px] px-3.5 py-1.5 ${CLASSES.L} border ${CLASSES.o} font-semibold ${CLASSES.g} gap-1.5`}
          >
            <span>Pause All</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const until = new Date(Date.now() + SEVEN_DAYS_MS).toISOString();
              port.snoozeCategory('backupCheckIn', until);
              setState(port.snoozeCategory('withdrawalHold', until));
            }}
            className={`min-h-[44px] px-3.5 py-1.5 ${CLASSES.L} border ${CLASSES.o} font-semibold ${CLASSES.g} gap-1.5`}
          >
            <span>Snooze 7 days</span>
          </button>
        </div>
      </div>
      {/* Morning Briefing link stays hidden until fifth/T5-04 lands. */}
    </div>
  );
}

type BackupInstallShortcutsSectionProps = Pick<
  SettingsSyncBindings,
  | 'baseId'
  | 'canPromptInstall'
  | 'cloudFoldersEnabled'
  | 'onOpenHealthReference'
  | 'onOpenImportExportHub'
  | 'openAndroidReleases'
  | 'peerSyncModuleEnabled'
  | 'promptInstall'
  | 'smartInstallEnv'
  | 'snapshot'
  | 'subunitOpen'
  | 'toggleSubunit'
  | 'totalVaultCount'
> & { externalLinkNotice?: string | null };

export function BackupInstallShortcutsSection(props: BackupInstallShortcutsSectionProps) {
  const { baseId, canPromptInstall, cloudFoldersEnabled, externalLinkNotice, onOpenHealthReference, onOpenImportExportHub, openAndroidReleases, peerSyncModuleEnabled, promptInstall, smartInstallEnv, snapshot, subunitOpen, toggleSubunit, totalVaultCount } = props;
  const desktopTauriShell = isDesktopTauriShell();
  const [tapLine, setTapLine] = useState<string | null>(null);
  const shortcutEntries: ReadonlyArray<{ key: string; label: string; route?: string }> = [
    { key: 'H', label: 'All Species Home', route: 'home' },
    { key: 'D', label: 'Species Dashboard', route: 'dashboard' },
    { key: 'R', label: 'Herd Registry', route: 'herd' },
    { key: 'B', label: 'Breeding Record', route: 'breeding' },
    { key: 'P', label: 'Pedigree Explorer', route: 'pedigree' },
    { key: 'G', label: "Judge's Notebook", route: 'judge' },
    { key: 'O', label: 'Reports', route: 'reports' },
    { key: 'I', label: 'Import/Export', route: 'importExport' },
    { key: 'S', label: 'Settings', route: 'settings' },
    { key: '?', label: 'Shortcuts Help' },
  ];
  const visibleShortcutEntries = shortcutEntries.filter(
    (entry) => entry.route === undefined || isAppRouteEnabled(entry.route)
  );
  const hasBackupHub = Boolean(onOpenImportExportHub);
  const hasSync = peerSyncModuleEnabled || cloudFoldersEnabled;
  const hasInstall = smartInstallEnv.kind !== 'hidden' && !desktopTauriShell;
  const hasShortcuts = visibleShortcutEntries.length > 0;
  const hasHealth = isAppRouteEnabled('healthReference') && Boolean(onOpenHealthReference);
  const sectionLabels = buildBackupInstallShortcutsLabels({
    hasBackupHub,
    hasSync,
    hasInstall,
    hasShortcuts,
    hasHealth,
  });

  return (
    <>
            <section
              id={`${baseId}-section-backup_install_shortcuts`}
              aria-labelledby={`${baseId}-heading-backup_install_shortcuts`}
              className={`scroll-mt-4 ${CLASSES.t} ${CLASSES.D}`}
            >
              <button
                type="button"
                aria-expanded={subunitOpen.backup_install_shortcuts}
                aria-controls={`${baseId}-panel-backup_install_shortcuts`}
                onClick={() => toggleSubunit('backup_install_shortcuts')}
                className={CLASSES.O}
              >
                <div className="min-w-0 flex-1">
                  <div className={`flex ${CLASSES.C}`}>
                    <h2
                      id={`${baseId}-heading-backup_install_shortcuts`}
                      className={CLASSES.y}
                    >
                      <FolderSync className={`w-4 h-4 ${CLASSES.q}`} aria-hidden="true" />
                      <span>{sectionLabels.heading}</span>
                    </h2>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
                      {totalVaultCount} Backup {totalVaultCount === 1 ? 'Copy' : 'Copies'}
                      {hasInstall ? ' · Install available' : ''} · {visibleShortcutEntries.length} shortcuts
                    </span>
                  </div>
                  <p className={`${CLASSES.E} mt-0.5`}>
                    {sectionLabels.subtitle}
                  </p>
                </div>
                <span className={`inline-flex ${CLASSES.u}`}>
                  {subunitOpen.backup_install_shortcuts ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.backup_install_shortcuts && (
                <div
                  id={`${baseId}-panel-backup_install_shortcuts`}
                  className={`space-y-5 pt-4 ${CLASSES.f}`}
                >
                  {/* Subsection A: Backup / Sync / Health library, named only for present modules */}
                  {sectionLabels.libraryHeading && (
                  <div className="space-y-3">
                    <div className={`flex flex-wrap ${CLASSES.m} gap-2`}>
                      <h3 className={`text-xs ${CLASSES.l}`}>
                        {sectionLabels.libraryHeading}
                      </h3>
                      <span className={`font-mono ${CLASSES.b}`}>
                        {totalVaultCount} local Backup {totalVaultCount === 1 ? 'Copy' : 'Copies'}
                      </span>
                    </div>

                    {/* Multi-Device Sync Preview Notice */}
                    {(peerSyncModuleEnabled || cloudFoldersEnabled) && (
                    <div className="p-3.5 rounded-2xl border border-[var(--workspace-terracotta)]/40 bg-[var(--workspace-terracotta-tint)]/40 space-y-1.5 text-xs">
                      <div className={`flex ${CLASSES.m} gap-2`}>
                        <div className={`${CLASSES.c} flex ${CLASSES.v}`}>
                          <FolderSync className="w-3.5 h-3.5 text-[var(--workspace-terracotta)]" aria-hidden="true" />
                          <span>Peer Sync &amp; Cloud Folders (Preview)</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] border border-[var(--workspace-terracotta)]/50">
                          Experimental
                        </span>
                      </div>
                      <p className={`text-[11px] ${CLASSES.r}`}>
                        Peer sync and cloud previews are experimental; export a backup.
                      </p>
                    </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      {onOpenImportExportHub && (
                        <button
                          type="button"
                          onClick={() => onOpenImportExportHub('backup')}
                          className={`min-h-[44px] px-3.5 py-1.5 ${CLASSES.s} ${CLASSES.h} ${CLASSES.g} gap-1.5 hover:opacity-95`}
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Open Import/Export</span>
                        </button>
                      )}
                      {isAppRouteEnabled('healthReference') && onOpenHealthReference && (
                        <button
                          type="button"
                          onClick={() => onOpenHealthReference('all')}
                          className={`${CLASSES.L} ${CLASSES.a} ${CLASSES.M} text-xs ${CLASSES.c} ${CLASSES.g} gap-1.5`}
                        >
                          <HeartPulse className={CLASSES.p} aria-hidden="true" />
                          <span>Health Wikis &amp; Vet PDFs</span>
                        </button>
                      )}
                    </div>
                  </div>
                  )}

                  {/* Subsection B: Smart Home Screen Install Card */}
                  {hasInstall && (
                    <div className={`pt-4 border-t ${CLASSES.S} text-xs`}>
                      <h3 className={`text-xs ${CLASSES.l}`}>
                        Install app
                      </h3>

                      <div className={`p-4 ${CLASSES.j} border ${CLASSES.S}`}>
                        <div className={`flex flex-wrap ${CLASSES.m} gap-2`}>
                          <div className={`flex items-center gap-2 ${CLASSES.c}`}>
                            <Smartphone className={`w-4 h-4 ${CLASSES.q}`} aria-hidden="true" />
                            <span>Install app to Home Screen</span>
                          </div>
                          {smartInstallEnv.kind === 'chromium' && canPromptInstall && (
                            <button
                              type="button"
                              onClick={() => {
                                setTapLine(ANDROID_INSTALL_PROMPT_LINE);
                                void promptInstall();
                              }}
                              className={`min-h-[44px] px-3.5 py-1.5 ${CLASSES.s} ${CLASSES.w} whitespace-nowrap hover:opacity-95 shadow-2xs`}
                            >
                              Install app
                            </button>
                          )}
                        </div>

                        {smartInstallEnv.kind === 'chromium' && (
                          <p className={`text-[11px] ${CLASSES.r}`}>
                            {canPromptInstall
                              ? ANDROID_INSTALL_PROMPT_LINE
                              : ANDROID_INSTALL_MENU_LINE}
                          </p>
                        )}

                        {smartInstallEnv.kind === 'safari' && (
                          <div className={`p-3 rounded-xl bg-[var(--workspace-surface)] ${CLASSES.a} space-y-1.5 ${CLASSES.b}`}>
                            <div className={CLASSES.c}>
                              {smartInstallEnv.isIos ? 'Safari on iPhone / iPad:' : 'Safari on macOS:'}
                            </div>
                            {smartInstallEnv.isIos ? (
                              <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                                <li>Tap the <strong className="text-[var(--workspace-ink)]">Share</strong> icon in the Safari toolbar.</li>
                                <li>Scroll and choose <strong className="text-[var(--workspace-ink)]">Add to Home Screen</strong>.</li>
                                <li>Open it from the Home Screen icon. It works offline and helps Safari keep your herd.</li>
                              </ol>
                            ) : (
                              <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                                <li>Choose <strong className="text-[var(--workspace-ink)]">File &rarr; Add to Dock</strong>.</li>
                                <li>Launch from your Dock as an offline app.</li>
                              </ol>
                            )}
                          </div>
                        )}

                        {smartInstallEnv.kind === 'unsupported' && (
                          <div className={`p-3 rounded-xl bg-[var(--workspace-surface)] ${CLASSES.a} space-y-1 ${CLASSES.b}`}>
                            <div className={CLASSES.c}>{smartInstallEnv.reason}</div>
                            <p>{smartInstallEnv.suggestion}</p>
                          </div>
                        )}

                        {tapLine && (
                          <InstallTapNotice line={tapLine} onDismiss={() => setTapLine(null)} />
                        )}

                        {smartInstallEnv.isAndroid && (
                          <div className={`pt-2 ${CLASSES.f} flex flex-wrap ${CLASSES.m} gap-2`}>
                            <span className={CLASSES.b}>
                              No APK ships with this build — install the web app above.
                            </span>
                            <div className={`flex ${CLASSES.C}`}>
                              <button
                                type="button"
                                disabled
                                className={`min-h-[44px] px-3 py-1 rounded-xl border ${CLASSES.o} font-semibold ${CLASSES.g} gap-1.5 opacity-60 cursor-not-allowed`}
                              >
                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Android APK — not ready</span>
                              </button>
                              <button
                                type="button"
                                onClick={openAndroidReleases}
                                className="inline-flex min-h-[44px] items-center text-[11px] font-medium text-[var(--workspace-muted)] underline"
                              >
                                See release builds
                              </button>
                            </div>
                            {externalLinkNotice && (
                              <p role="alert" className="w-full text-[11px] text-[var(--workspace-terracotta)]">
                                {externalLinkNotice}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {desktopTauriShell && <DesktopSandboxSection />}

                  {/* Subsection C: Keyboard Navigation Shortcuts */}
                  <div className={`pt-4 border-t ${CLASSES.J} text-xs`}>
                    <div className={`flex ${CLASSES.m} gap-2`}>
                      <h3 className={`text-xs ${CLASSES.l} flex ${CLASSES.v}`}>
                        <HelpCircle className={CLASSES.p} aria-hidden="true" />
                        <span>Keyboard Navigation Shortcuts</span>
                      </h3>
                      <span className={CLASSES.b}>
                        Active when not editing fields
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {visibleShortcutEntries.map((item) => (
                        <div
                          key={item.key}
                          className={`flex ${CLASSES.m} gap-1.5 px-2.5 py-1.5 ${CLASSES.n} ${CLASSES.a}`}
                        >
                          <span className="text-[11px] text-[var(--workspace-ink)] font-medium truncate">
                            {item.label}
                          </span>
                          <kbd className={`px-1.5 py-0.5 rounded bg-[var(--workspace-surface)] ${CLASSES.a} font-mono text-[10px] font-semibold shrink-0`}>
                            {item.key}
                          </kbd>
                        </div>
                      ))}
                    </div>
                  </div>

                  <LocalRemindersPanel />
                </div>
              )}
            </section>
    </>
  );
}
