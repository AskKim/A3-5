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

export type AppearanceSectionProps = Pick<
  SettingsSyncBindings,
  | 'activeColorValue'
  | 'baseId'
  | 'colorPickersForMode'
  | 'handleApplyPreset'
  | 'handleColorPick'
  | 'handleResetColors'
  | 'isDark'
  | 'onUpdateSettings'
  | 'subunitOpen'
  | 'toggleSubunit'
>;

export function AppearanceSection(props: AppearanceSectionProps) {
  const { activeColorValue, baseId, colorPickersForMode, handleApplyPreset, handleColorPick, handleResetColors, isDark, onUpdateSettings, subunitOpen, toggleSubunit } = props;

  return (
    <>
            <section
              id={`${baseId}-section-appearance`}
              aria-labelledby={`${baseId}-heading-appearance`}
              className="scroll-mt-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.appearance}
                aria-controls={`${baseId}-panel-appearance`}
                onClick={() => toggleSubunit('appearance')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-heading-appearance`}
                      className="font-display text-lg font-bold text-[var(--workspace-ink)] flex items-center gap-2"
                    >
                      <Palette className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                      <span>Appearance &amp; Custom Color Studio</span>
                    </h2>
                    <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                      {isDark ? 'Dark · Woodland' : 'Light · Warm Parchment'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Light &amp; dark display modes, warm palette presets, and custom theme color pickers
                  </p>
                </div>
                <span className="inline-flex items-center shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-1">
                  {subunitOpen.appearance ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.appearance && (
                <div
                  id={`${baseId}-panel-appearance`}
                  className="space-y-5 pt-4 border-t border-[var(--workspace-border)]"
                >
                  {/* Theme Mode Toggle */}
                  <div>
                    <span className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1.5">
                      Display Mode
                    </span>
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                      <button
                        type="button"
                        aria-pressed={!isDark}
                        onClick={() => onUpdateSettings({ themeMode: 'light' })}
                        className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 ${
                          !isDark
                            ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] shadow-2xs'
                            : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                        }`}
                      >
                        <Sun className="w-4 h-4" aria-hidden="true" />
                        <span>Warm Parchment Light</span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={isDark}
                        onClick={() => onUpdateSettings({ themeMode: 'dark' })}
                        className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 ${
                          isDark
                            ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] shadow-2xs'
                            : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                        }`}
                      >
                        <Moon className="w-4 h-4" aria-hidden="true" />
                        <span>Original Woodland Dark</span>
                      </button>
                    </div>
                  </div>

                  {/* Palette Presets */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--workspace-ink)]">
                        Workspace Palette Presets
                      </span>
                      <button
                        type="button"
                        onClick={handleResetColors}
                        className="text-xs text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] inline-flex items-center gap-1 transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Reset Default</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {WARM_THEME_PRESETS.map((preset) => {
                        const pBg = isDark ? preset.colors.darkSurface : preset.colors.lightSurface;
                        const pPrimary = isDark ? preset.colors.darkPrimary : preset.colors.lightPrimary;
                        const pAccent = isDark ? preset.colors.darkAccent : preset.colors.lightAccent;
                        const pMale = isDark ? preset.colors.darkMale : preset.colors.lightMale;

                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleApplyPreset(preset.colors)}
                            className="text-left p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] transition-colors space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold truncate">{preset.name}</span>
                              <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                                {[pBg, pPrimary, pAccent, pMale].map((hex, i) => (
                                  <span
                                    key={i}
                                    style={{ backgroundColor: hex }}
                                    className="w-3.5 h-3.5 rounded-full border border-black/20"
                                  />
                                ))}
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--workspace-muted)] line-clamp-1">
                              {preset.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Fine-Grained Custom Colors */}
                  <div className="border-t border-[var(--workspace-border)] pt-4 space-y-3">
                    <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                      Fine-Grained Color Controls ({isDark ? 'Dark Mode' : 'Light Mode'})
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {colorPickersForMode.map(({ key, label, hint }) => {
                        const val = activeColorValue(key);
                        return (
                          <label
                            key={key}
                            className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] cursor-pointer hover:border-[var(--workspace-sage)] transition-colors"
                          >
                            <input
                              type="color"
                              value={val}
                              onChange={(e) => handleColorPick(key, e.target.value)}
                              aria-label={label}
                              className="w-9 h-9 rounded-xl border border-[var(--workspace-border)] bg-transparent cursor-pointer shrink-0 p-0.5"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-medium truncate">{label}</span>
                                <span className="text-[11px] font-mono text-[var(--workspace-muted)]">
                                  {val}
                                </span>
                              </div>
                              <div className="text-[10px] text-[var(--workspace-muted)] truncate">{hint}</div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </section>
    </>
  );
}
