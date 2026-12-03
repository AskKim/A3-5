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
import { SETTINGS_SECTION_IDS } from './settingsSyncTypes';

export type SettingsOverviewPanelProps = Pick<
  SettingsSyncBindings,
  | 'activeSpeciesName'
  | 'backupStatus'
  | 'baseId'
  | 'defaultSpecies'
  | 'handleOpenAboutTrigger'
  | 'handleToggleOpenAll'
  | 'isDark'
  | 'isEverythingOpen'
  | 'jumpToSection'
  | 'onOpenAdmin'
  | 'onOpenDevelopment'
  | 'onOpenHealthReference'
  | 'onOpenHelpDocs'
  | 'onOpenImportExportHub'
  | 'openSectionCount'
  | 'opfsSupported'
  | 'savedNotice'
  | 'sectionJumpItems'
  | 'setSavedNotice'
  | 'snapshot'
  | 'subunitOpen'
  | 'toggleSubunit'
  | 'totalVaultCount'
  | 'workspaceName'
>;

export function SettingsOverviewPanel(props: SettingsOverviewPanelProps) {
  const { activeSpeciesName, backupStatus, baseId, defaultSpecies, handleOpenAboutTrigger, handleToggleOpenAll, isDark, isEverythingOpen, jumpToSection, onOpenAdmin, onOpenDevelopment, onOpenHealthReference, onOpenHelpDocs, onOpenImportExportHub, openSectionCount, opfsSupported, savedNotice, sectionJumpItems, setSavedNotice, snapshot, subunitOpen, toggleSubunit, totalVaultCount, workspaceName } = props;

  return (
    <>
      {/* =========================================================================
          TOP UNIT (Open by Default): Title, Open All Control, Unified Launchers,
          Section Jump Navigation & Live Status Ribbon
         ========================================================================= */}
      <header className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[var(--workspace-muted)]">
              <Settings className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>Workspace Configuration &amp; Master Preferences</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[var(--workspace-ink)]">v{PEDIGREE_APP_CONFIG.metadata.appVersion}</span>
              <span aria-hidden="true">·</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] border border-[var(--workspace-sage)]/35">
                100% Offline-First
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--workspace-ink)]">
              Settings &amp; Preferences
            </h1>

            <p className="text-xs sm:text-sm text-[var(--workspace-muted)] leading-relaxed">
              Manage your farm identity, species &amp; unit defaults, appearance, calendar alerts,
              storage, and quick links to tools and guides.
            </p>
          </div>

          {/* Open All + Top Subunit Collapse Controls near Title */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleOpenAll}
              aria-pressed={isEverythingOpen}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-2xs ${
                isEverythingOpen
                  ? 'border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-ink)]'
                  : 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] hover:opacity-95'
              }`}
              title={
                isEverythingOpen
                  ? 'Collapse all settings sections below'
                  : 'Open all settings sections on this page'
              }
            >
              {isEverythingOpen ? (
                <>
                  <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Collapse All</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Open All ({SETTINGS_SECTION_IDS.length - openSectionCount} closed)
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleSubunit('top_overview')}
              aria-expanded={subunitOpen.top_overview}
              aria-controls={`${baseId}-top-overview-panel`}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] inline-flex items-center gap-1.5 transition-colors"
              title={
                subunitOpen.top_overview
                  ? 'Collapse top quick links & status'
                  : 'Expand top quick links & status'
              }
            >
              <span>{subunitOpen.top_overview ? 'Hide Top Panel' : 'Show Top Panel'}</span>
              {subunitOpen.top_overview ? (
                <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Top Overview Subunit (Default OPEN) */}
        {subunitOpen.top_overview && (
          <div
            id={`${baseId}-top-overview-panel`}
            className="space-y-4 pt-3 border-t border-[var(--workspace-border)]"
          >
            {/* Unified Quick Launchers & System Tools (Single Source of Truth — no duplicates below) */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--workspace-muted)]">
                Quick Launchers &amp; System Tools
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onOpenImportExportHub && (
                  <button
                    type="button"
                    onClick={() => onOpenImportExportHub('all')}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] hover:opacity-95 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                    title="Open Consolidated Import, Export & Backup Hub"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Backup Hub</span>
                  </button>
                )}

                {isAppRouteEnabled('healthReference') && onOpenHealthReference && (
                  <button
                    type="button"
                    onClick={() => onOpenHealthReference('all')}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                    title="Open Health Reference Wikis & Local Vet PDFs"
                  >
                    <HeartPulse className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                    <span>Health Library</span>
                  </button>
                )}

                {onOpenHelpDocs && (
                  <button
                    type="button"
                    onClick={onOpenHelpDocs}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] hover:bg-[var(--workspace-sage-tint)]/80 text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                    title="Open In-App Help & Species Guides"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                    <span>Help Guides</span>
                  </button>
                )}

                {onOpenDevelopment && (
                  <button
                    type="button"
                    onClick={onOpenDevelopment}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                    title="Open Development Developer & Diagnostic Console"
                  >
                    <Terminal className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                    <span>Developer</span>
                  </button>
                )}

                {isAppRouteEnabled('admin') && onOpenAdmin && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                    title="Open Admin: module reference chart and operator tools"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                    <span>Admin</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleOpenAboutTrigger}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                  title="About The Free Pedigree Project (Version, License & Architecture)"
                >
                  <Info className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                  <span>About</span>
                </button>

              </div>
            </div>

            {/* Section Jump Navigation Bar (auto-expands & scrolls to chosen subunit) */}
            <nav aria-label="Settings section navigation" className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--workspace-muted)]">
                <Compass className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                <span>Jump to Settings Section</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {sectionJumpItems.map((item) => {
                  const isOpen = subunitOpen[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => jumpToSection(item.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 text-left transition-colors ${
                        isOpen
                          ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]/45 text-[var(--workspace-ink)]'
                          : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-ink)]'
                      }`}
                    >
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </nav>

            {/* Live Status Indicators Ribbon */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                <span className="text-[11px] text-[var(--workspace-muted)] block">Workspace Identity</span>
                <span className="font-semibold text-[var(--workspace-ink)] truncate block mt-0.5">
                  {workspaceName || 'My Workspace'}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                <span className="text-[11px] text-[var(--workspace-muted)] block">Active Species</span>
                <span className="font-semibold text-[var(--workspace-ink)] truncate block mt-0.5">
                  {activeSpeciesName || defaultSpecies || 'All Species'}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                <span className="text-[11px] text-[var(--workspace-muted)] block">Storage Model</span>
                <span className="font-semibold text-[var(--workspace-ink)] truncate block mt-0.5">
                  {opfsSupported ? 'SQLite + OPFS Vault' : 'SQLite + IndexedDB'}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                <span className="text-[11px] text-[var(--workspace-muted)] block">Active Theme</span>
                <span className="font-semibold text-[var(--workspace-ink)] truncate block mt-0.5">
                  {isDark ? 'Dark · Woodland' : 'Light · Warm Parchment'}
                </span>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Floating / Transient Save Notice Banner */}
      {savedNotice && (
        <div
          role="status"
          className="p-3.5 rounded-2xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold flex items-center justify-between gap-3 shadow-md animate-in fade-in duration-200"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{savedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSavedNotice(null)}
            className="text-[var(--workspace-on-sage)]/80 hover:text-[var(--workspace-on-sage)] p-1"
            aria-label="Dismiss confirmation"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Top Warning Notices (External Backup Overdue or Missing) */}
      {backupStatus && backupStatus.level !== 'up_to_date' && (
        <section
          role="alert"
          aria-label="External Backup Status Alert"
          className="rounded-2xl border-2 border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
        >
          <div className="flex items-start gap-3 min-w-0">
            <AlertTriangle
              className="w-5 h-5 text-[var(--workspace-danger)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1 min-w-0">
              <div className="text-sm font-bold text-[var(--workspace-ink)]">
                {backupStatus.headline}
              </div>
              <p className="text-xs text-[var(--workspace-ink)]/90 leading-relaxed">
                {backupStatus.detail}
              </p>
              <div className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]">
                Last export: {backupStatus.lastExportLabel} · Latest change:{' '}
                {backupStatus.latestChangeLabel} · {totalVaultCount} local vault snapshot
                {totalVaultCount === 1 ? '' : 's'}
              </div>
            </div>
          </div>
          {onOpenImportExportHub && (
            <button
              type="button"
              onClick={() => onOpenImportExportHub('backup')}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--workspace-terracotta)] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 hover:opacity-95"
            >
              <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
              Open Backup Hub
            </button>
          )}
        </section>
      )}
    </>
  );
}
