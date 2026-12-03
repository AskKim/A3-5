/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One panel of the settings screen, moved out verbatim so the screen is a
 * composition of the panels it renders.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597; the bindings slice this panel reads is its props type.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Preferences, calendar setup, appearance, and the buttons that launch backups and tools.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Workspace Preferences, Calendar Integration, Appearance Studio & Backup/Tool Launchers (`Settings`).
 * Logically organized with a default-open Top Navigation & Status Hub plus 6 collapsible subunits
 * (all defaulting to collapsed until expanded individually or via "Open All"):
 * - Top Unit (Open by default): Title, "Open All / Collapse All" control, unified Quick Launchers
 *   (Backup Hub, Health Library, Help Guides, Developer, About, Prompts), Jump-to-Section nav,
 *   and Live Status strip.
 * 1. Farm & Breeder Details (Workspace name, Breeder name, Logo, Contact & Address with 100% Local Privacy)
 * 2. Species & Pedigree Standards (Merged Species Setup + Units, Currency & Pedigree)
 * 3. Appearance & Custom Color Studio (Theme mode, Warm presets, Custom color pickers)
 * 4. Calendar Integration & Task Alarms (Destination modes, Google calendar, Automated dispatch, Alarms)
 * 5. Device Storage, Photos & Memory (Storage meter, Compression presets, OPFS auto-offload, Device tier)
 * 6. Backup, Sync, Install & Shortcuts (Merged Backup/Sync/Install/Health + Keyboard Shortcuts)
 */

import {
  AlertTriangle,
  ArrowLeftRight,
  Bell,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  FileCode2,
  FolderSync,
  HardDrive,
  HeartPulse,
  HelpCircle,
  Image as ImageIcon,
  Info,
  LogOut,
  Moon,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Terminal,
  Upload,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { DialogShell } from '.././DialogShell';
import { BackupStatusEvaluation } from '../../domain/backupStatus';
import { VaultBackupMetadata } from '../../domain/backupVault';
import {
  CALENDAR_ALARM_LEAD_OPTIONS,
  formatCalendarAlarmSummary,
} from '../../domain/calendarExport';
import {
  calculateSavingsPercent,
  formatByteSizePure,
  IMAGE_OPTIMIZATION_PRESETS,
  ImageOptimizationPresetId,
} from '../../domain/imageOptimizationSpec';
import {
  WorkspaceSnapshot,
  WorkspaceSettings,
  WorkspaceTask,
  CalendarDeliveryMode,
  CalendarSyncSettings,
  normalizeCalendarAlarmList,
  normalizeCalendarSyncSettings,
  normalizeCurrencyCode,
  SpeciesProfile,
  WeightUnit,
} from '../../domain/models';
import {
  CustomThemeColors,
  DEFAULT_WARM_THEME_COLORS,
  WARM_THEME_PRESETS,
} from '../../domain/themePalette';
import { sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { PEDIGREE_APP_CONFIG } from '@app/ModuleHider';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import { hasShippedGoogleCalendarClientId } from '../../app/pedigreeCalendarClient';
import { CalendarImportModal } from '.././CalendarImportModal';
import {
  normalizeCalendarImportSettings,
  normalizeSpeciesCalendarCode,
  speciesClaimingCode,
  speciesCodeFor,
  withSpeciesCalendarCode,
  type CalendarImportSettings,
} from '../../domain/calendarImportSettings';
import { getImageOptimizerPort } from '../../app/ports/imageOptimizer';
import {
  RollingBackupMeta,
  StorageProtectionStatus,
  usePWAInstall,
} from '../../app/ports/storageProtection';
import {
  fetchUpcomingGoogleCalendarEvents,
  getGoogleCalendarAccessToken,
  setGoogleCalendarAccessToken,
  type GoogleCalendarEventSummary,
  type GoogleCalendarOption,
} from '../../utils/googleCalendarClient';
import { AdminBuildStamp } from '.././AdminBuildStamp';
import { DeviceCapabilityCard } from '.././DeviceCapabilityCard';
import { SampleDataNotice } from '.././SampleDataNotice';
import { ImageCompressionNotice } from '.././ImageCompressionNotice';
import type { ImportExportHubSection } from '.././ImportExportHubScreen';
import { SpeciesEditorModal } from '.././SpeciesEditorModal';
import { AboutModal } from '.././AboutModal';
import { PromptsDirectoryScreen } from '.././PromptsDirectoryScreen';
import type {
  CloudSyncClientState,
  RunCloudAppFolderSyncResult,
} from '../../app/ports/cloudAppFolderSync';

import type { SettingsSyncBindings } from './useSettingsSyncBindings';

export type BackupInstallShortcutsSectionProps = Pick<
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
>;

export function BackupInstallShortcutsSection(props: BackupInstallShortcutsSectionProps) {
  const { baseId, canPromptInstall, cloudFoldersEnabled, onOpenHealthReference, onOpenImportExportHub, openAndroidReleases, peerSyncModuleEnabled, promptInstall, smartInstallEnv, snapshot, subunitOpen, toggleSubunit, totalVaultCount } = props;

  return (
    <>
            <section
              id={`${baseId}-section-backup_install_shortcuts`}
              aria-labelledby={`${baseId}-heading-backup_install_shortcuts`}
              className="scroll-mt-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.backup_install_shortcuts}
                aria-controls={`${baseId}-panel-backup_install_shortcuts`}
                onClick={() => toggleSubunit('backup_install_shortcuts')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-heading-backup_install_shortcuts`}
                      className="font-display text-lg font-bold text-[var(--workspace-ink)] flex items-center gap-2"
                    >
                      <FolderSync className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                      <span>Backup, Sync, Install &amp; Shortcuts</span>
                    </h2>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
                      {totalVaultCount} vault snapshot{totalVaultCount === 1 ? '' : 's'}
                      {smartInstallEnv.kind !== 'hidden' ? ' · Install available' : ''} · 10 shortcuts
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Multi-device transfer status, offline Home Screen setup, and keyboard shortcuts
                  </p>
                </div>
                <span className="inline-flex items-center shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-1">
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
                  className="space-y-5 pt-4 border-t border-[var(--workspace-border)]"
                >
                  {/* Subsection A: Backup, Sync & Health Library */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--workspace-muted)]">
                        Backup, Sync &amp; Health Library
                      </h3>
                      <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                        {totalVaultCount} local vault snapshot{totalVaultCount === 1 ? '' : 's'}
                      </span>
                    </div>

                    {/* Multi-Device Sync Preview Notice */}
                    {(peerSyncModuleEnabled || cloudFoldersEnabled) && (
                    <div className="p-3.5 rounded-2xl border border-[var(--workspace-terracotta)]/40 bg-[var(--workspace-terracotta-tint)]/40 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-semibold text-[var(--workspace-ink)] flex items-center gap-1.5">
                          <FolderSync className="w-3.5 h-3.5 text-[var(--workspace-terracotta)]" aria-hidden="true" />
                          <span>Peer Sync &amp; Cloud Folders (Preview)</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] border border-[var(--workspace-terracotta)]/50">
                          Experimental
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                        Direct peer delta syncing and cloud folder previews are experimental. For reliable cross-device transfers today, export a full <strong>.ZIP</strong> or <strong>.JSON</strong> backup in the Hub.
                      </p>
                    </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      {onOpenImportExportHub && (
                        <button
                          type="button"
                          onClick={() => onOpenImportExportHub('backup')}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Open Backup &amp; Export Hub</span>
                        </button>
                      )}
                      {isAppRouteEnabled('healthReference') && onOpenHealthReference && (
                        <button
                          type="button"
                          onClick={() => onOpenHealthReference('all')}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5"
                        >
                          <HeartPulse className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                          <span>Health Wikis &amp; Vet PDFs</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Subsection B: Smart Home Screen Install Card */}
                  {smartInstallEnv.kind !== 'hidden' && (
                    <div className="pt-4 border-t border-[var(--workspace-border)] space-y-3 text-xs">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--workspace-muted)]">
                        Offline App Installation
                      </h3>

                      <div className="p-4 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-semibold text-[var(--workspace-ink)]">
                            <Smartphone className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                            <span>Install App to Home Screen (Offline Mode)</span>
                          </div>
                          {smartInstallEnv.kind === 'chromium' && canPromptInstall && (
                            <button
                              type="button"
                              onClick={() => void promptInstall()}
                              className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold whitespace-nowrap hover:opacity-95 shadow-2xs"
                            >
                              Install App Now
                            </button>
                          )}
                        </div>

                        {smartInstallEnv.kind === 'chromium' && (
                          <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                            {canPromptInstall ? (
                              <>
                                Your Chromium browser supports direct one-tap offline installation. Tap{' '}
                                <strong>Install App Now</strong> above for full-screen workspace mode and elevated storage protection.
                              </>
                            ) : (
                              <>
                                Use your browser address bar install icon or menu (&vellip;) &rarr;{' '}
                                <strong>Install App</strong> / <strong>Add to Home screen</strong> so Pedigree works reliably in Airplane Mode.
                              </>
                            )}
                          </p>
                        )}

                        {smartInstallEnv.kind === 'safari' && (
                          <div className="p-3 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-1.5 text-[11px] text-[var(--workspace-muted)]">
                            <div className="font-semibold text-[var(--workspace-ink)]">
                              {smartInstallEnv.isIos ? 'Safari on iPhone / iPad:' : 'Safari on macOS:'}
                            </div>
                            {smartInstallEnv.isIos ? (
                              <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                                <li>Tap the <strong className="text-[var(--workspace-ink)]">Share</strong> icon in the Safari toolbar.</li>
                                <li>Scroll and choose <strong className="text-[var(--workspace-ink)]">Add to Home Screen</strong>.</li>
                                <li>Launch from your Home Screen to prevent iOS 7-day storage purges.</li>
                              </ol>
                            ) : (
                              <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                                <li>Choose <strong className="text-[var(--workspace-ink)]">File &rarr; Add to Dock</strong>.</li>
                                <li>Launch from your Dock for a standalone offline app window.</li>
                              </ol>
                            )}
                          </div>
                        )}

                        {smartInstallEnv.kind === 'unsupported' && (
                          <div className="p-3 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-1 text-[11px] text-[var(--workspace-muted)]">
                            <div className="font-semibold text-[var(--workspace-ink)]">{smartInstallEnv.reason}</div>
                            <p>{smartInstallEnv.suggestion}</p>
                          </div>
                        )}

                        {smartInstallEnv.isAndroid && (
                          <div className="pt-2 border-t border-[var(--workspace-border)] flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] text-[var(--workspace-muted)]">
                              Prefer native Android APK with hardware printing?
                            </span>
                            <button
                              type="button"
                              onClick={openAndroidReleases}
                              className="min-h-[34px] px-3 py-1 rounded-xl bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] border border-[var(--workspace-sage)]/40 text-[11px] font-semibold inline-flex items-center gap-1.5"
                            >
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Android APK</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Subsection C: Keyboard Navigation Shortcuts */}
                  <div className="pt-4 border-t border-[var(--workspace-border)] space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--workspace-muted)] flex items-center gap-1.5">
                        <HelpCircle className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                        <span>Keyboard Navigation Shortcuts</span>
                      </h3>
                      <span className="text-[11px] text-[var(--workspace-muted)]">
                        Active when not editing fields
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {[
                        { key: 'H', label: 'All Species Home' },
                        { key: 'D', label: 'Species Dashboard' },
                        { key: 'R', label: 'Herd Registry' },
                        { key: 'B', label: 'Breeding Lab' },
                        { key: 'P', label: 'Pedigree Explorer' },
                        { key: 'G', label: "Judge's Notebook" },
                        { key: 'O', label: 'Reports' },
                        { key: 'I', label: 'Import/Export Hub' },
                        { key: 'S', label: 'Settings' },
                        { key: '?', label: 'Shortcuts Help' },
                      ].map((item) => (
                        <div
                          key={item.key}
                          className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                        >
                          <span className="text-[11px] text-[var(--workspace-ink)] font-medium truncate">
                            {item.label}
                          </span>
                          <kbd className="px-1.5 py-0.5 rounded bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-[10px] font-semibold shrink-0">
                            {item.key}
                          </kbd>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
    </>
  );
}
