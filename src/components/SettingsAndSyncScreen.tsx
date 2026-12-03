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
import { DialogShell } from './DialogShell';
import { BackupStatusEvaluation } from '../domain/backupStatus';
import { VaultBackupMetadata } from '../domain/backupVault';
import {
  CALENDAR_ALARM_LEAD_OPTIONS,
  formatCalendarAlarmSummary,
} from '../domain/calendarExport';
import {
  calculateSavingsPercent,
  formatByteSizePure,
  IMAGE_OPTIMIZATION_PRESETS,
  ImageOptimizationPresetId,
} from '../domain/imageOptimizationSpec';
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
} from '../domain/models';
import {
  CustomThemeColors,
  DEFAULT_WARM_THEME_COLORS,
  WARM_THEME_PRESETS,
} from '../domain/themePalette';
import { sanitizeSafeRasterImageDataUrl } from '../domain/inputSanitization';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { PEDIGREE_APP_CONFIG } from '@app/ModuleHider';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import type { DeviceCapabilityController } from '../app/ports/deviceCapabilityDetector';
import { hasShippedGoogleCalendarClientId } from '../app/pedigreeCalendarClient';
import { CalendarImportModal } from './CalendarImportModal';
import {
  normalizeCalendarImportSettings,
  normalizeSpeciesCalendarCode,
  speciesClaimingCode,
  speciesCodeFor,
  withSpeciesCalendarCode,
  type CalendarImportSettings,
} from '../domain/calendarImportSettings';
import { getImageOptimizerPort } from '../app/ports/imageOptimizer';
import {
  RollingBackupMeta,
  StorageProtectionStatus,
  usePWAInstall,
} from '../app/ports/storageProtection';
import {
  fetchUpcomingGoogleCalendarEvents,
  getGoogleCalendarAccessToken,
  setGoogleCalendarAccessToken,
  type GoogleCalendarEventSummary,
  type GoogleCalendarOption,
} from '../utils/googleCalendarClient';
import { AdminBuildStamp } from './AdminBuildStamp';
import { DeviceCapabilityCard } from './DeviceCapabilityCard';
import { SampleDataNotice } from './SampleDataNotice';
import { ImageCompressionNotice } from './ImageCompressionNotice';
import type { ImportExportHubSection } from './ImportExportHubScreen';
import { SpeciesEditorModal } from './SpeciesEditorModal';
import { AboutModal } from './AboutModal';
import { PromptsDirectoryScreen } from './PromptsDirectoryScreen';
import type {
  CloudSyncClientState,
  RunCloudAppFolderSyncResult,
} from '../app/ports/cloudAppFolderSync';

import { useSettingsSyncBindings } from './settings-sync/useSettingsSyncBindings';
import type { SettingsAndSyncScreenProps } from './settings-sync/settingsSyncTypes';
export type { SettingsAndSyncScreenProps };
import { SettingsOverviewPanel } from './settings-sync/SettingsOverviewPanel';
import { IdentitySection } from './settings-sync/IdentitySection';
import { SpeciesStandardsSection } from './settings-sync/SpeciesStandardsSection';
import { StorageMemorySection } from './settings-sync/StorageMemorySection';
import { AppearanceSection } from './settings-sync/AppearanceSection';
import { CalendarSection } from './settings-sync/CalendarSection';
import { BackupInstallShortcutsSection } from './settings-sync/BackupInstallShortcutsSection';


export function SettingsAndSyncScreen(props: SettingsAndSyncScreenProps) {
  const bindings = useSettingsSyncBindings(props);
  const {
    googleTokenDraft,
    setGoogleTokenDraft,
    calendarImportOpen,
    setCalendarImportOpen,
    speciesCodeDrafts,
    setSpeciesCodeDrafts,
    googleEvents,
    setGoogleEvents,
    googleEventsBusy,
    setGoogleEventsBusy,
    googleEventsError,
    setGoogleEventsError,
    subunitOpen,
    setSubunitOpen,
    workspaceName,
    setWorkspaceName,
    breederName,
    setBreederName,
    breederEmail,
    setBreederEmail,
    breederPhone,
    setBreederPhone,
    breederAddress,
    setBreederAddress,
    breederLocation,
    setBreederLocation,
    breederZip,
    setBreederZip,
    breederCountry,
    setBreederCountry,
    breederWebsite,
    setBreederWebsite,
    showcaseTagline,
    setShowcaseTagline,
    preferredUnit,
    setPreferredUnit,
    currencyCode,
    setCurrencyCode,
    defaultSpecies,
    setDefaultSpecies,
    pinnedLandingSpecies,
    setPinnedLandingSpecies,
    defaultGenerations,
    setDefaultGenerations,
    imageOptimizationPreset,
    setImageOptimizationPreset,
    showHomeSummaryGrid,
    setShowHomeSummaryGrid,
    includePhotoOnPedigree,
    setIncludePhotoOnPedigree,
    breederLogoDataUrl,
    setBreederLogoDataUrl,
    logoUploading,
    setLogoUploading,
    logoError,
    setLogoError,
    autoOffloadRetiredToOpfs,
    setAutoOffloadRetiredToOpfs,
    enableJudgeNotebook,
    setEnableJudgeNotebook,
    showCustomSpeciesModal,
    setShowCustomSpeciesModal,
    showInternalAboutModal,
    setShowInternalAboutModal,
    showPromptsModal,
    setShowPromptsModal,
    savedNotice,
    setSavedNotice,
    baseId,
    calendarSync,
    shippedGoogleClientId,
    calendarModuleEnabled,
    cloudFoldersEnabled,
    peerSyncModuleEnabled,
    selectedAlarmOffsets,
    updateCalendarSync,
    calendarImport,
    updateCalendarImport,
    toggleAlarmOffset,
    connectGoogleCalendarNow,
    applyGoogleTokenDraft,
    readUpcomingGoogleEvents,
    openDatedTasks,
    toggleSubunit,
    openSectionCount,
    allSettingsSectionsOpen,
    isEverythingOpen,
    handleToggleOpenAll,
    jumpToSection,
    logoInputRef,
    saveNoticeTimerRef,
    platformBridge,
    smartInstallEnv,
    isDark,
    allPhotos,
    totalStoredPhotoBytes,
    totalOriginalPhotoBytes,
    totalPhotoSavingsPct,
    activeColorValue,
    handleColorPick,
    handleApplyPreset,
    handleResetColors,
    triggerSavedFeedback,
    handleSavePreferences,
    handleUploadBreederLogo,
    handleClearBreederLogo,
    totalWorkspaceRecords,
    totalVaultCount,
    openAndroidReleases,
    handleOpenAboutTrigger,
    handleOpenPromptsTrigger,
    sectionJumpItems,
    storageQuotaSummary,
    safeBreederLogoDataUrl,
    activeSpeciesName,
    backupStatus,
    cloudSyncBusy,
    cloudSyncState,
    colorPickersForMode,
    deviceCapability,
    googleAuthConnected,
    googleCalendars,
    googleSyncBusy,
    googleUserEmail,
    onDeleteSpecies,
    onDisconnectGoogleCalendar,
    onDownloadTimestampedSpeciesBackup,
    onExportTasksToCalendar,
    onLoadSampleData,
    onOpenAdmin,
    onOpenDevelopment,
    onOpenHealthReference,
    onOpenHelpDocs,
    onOpenImportExportHub,
    onRefreshGoogleCalendars,
    onRemoveAllSampleData,
    onResetAndRetryCloudSync,
    onSaveSpecies,
    onUpdateSettings,
    opfsSupported,
    snapshot,
    storageStatus,
    speciesProfiles,
  } = bindings;

  return (
    <div className="space-y-6">
      <AdminBuildStamp />
      <SettingsOverviewPanel {...bindings} />

      {/* Workspace Data: sample-data visibility and its one-click lifecycle */}
      <SampleDataNotice
        snapshot={snapshot}
        variant="settings"
        onRemoveAllSampleData={onRemoveAllSampleData}
        onLoadSampleData={onLoadSampleData}
      />

      {/* Tripped Cloud Sync Quota Alert */}
      {cloudFoldersEnabled && cloudSyncState && cloudSyncState.circuitBreaker.tripped && (
        <div
          role="alert"
          className="p-4 rounded-2xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] text-xs space-y-2"
        >
          <div className="font-semibold text-[var(--workspace-ink)]">
            Optional Cloud Sync Paused (HTTP {cloudSyncState.circuitBreaker.statusCode ?? '403/507'} Quota)
          </div>
          <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
            {cloudSyncState.circuitBreaker.reason} Local IndexedDB saves remain unaffected.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenImportExportHub && (
              <button
                type="button"
                onClick={() => onOpenImportExportHub('sync')}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-terracotta)] text-white text-[11px] font-semibold"
              >
                Review Sync in Hub
              </button>
            )}
            {onResetAndRetryCloudSync && (
              <button
                type="button"
                disabled={cloudSyncBusy}
                onClick={() => void onResetAndRetryCloudSync()}
                className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold disabled:opacity-55"
              >
                Reset Breaker &amp; Retry
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Settings Form enclosing the 6 collapsible preference subunits */}
      <form onSubmit={handleSavePreferences} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* =========================================================================
              LEFT COLUMN (6 Columns):
              1. Farm & Breeder Details
              2. Species & Pedigree Standards
              5. Device Storage, Photos & Memory
             ========================================================================= */}
          <div className="lg:col-span-6 space-y-5">
            {/* -----------------------------------------------------------------------
                SUBUNIT 1: Farm & Breeder Details (Default: Collapsed)
               ----------------------------------------------------------------------- */}
            <IdentitySection {...bindings} />

            {/* -----------------------------------------------------------------------
                SUBUNIT 2: Species & Pedigree Standards (Default: Collapsed)
                Merged: Species & Workspace Setup + Units, Currency & Pedigree Standards
               ----------------------------------------------------------------------- */}
            <SpeciesStandardsSection {...bindings} />

            {/* -----------------------------------------------------------------------
                SUBUNIT 5: Device Storage, Photos & Memory (Default: Collapsed)
               ----------------------------------------------------------------------- */}
            <StorageMemorySection {...bindings} />
          </div>

          {/* =========================================================================
              RIGHT COLUMN (6 Columns):
              3. Appearance & Custom Color Studio
              4. Calendar Integration & Task Alarms
              6. Backup, Sync, Install & Shortcuts
             ========================================================================= */}
          <div className="lg:col-span-6 space-y-5">
            {/* -----------------------------------------------------------------------
                SUBUNIT 3: Appearance & Custom Color Studio (Default: Collapsed)
               ----------------------------------------------------------------------- */}
            <AppearanceSection {...bindings} />

            {/* -----------------------------------------------------------------------
                SUBUNIT 4: Calendar Integration & Task Alarms (Default: Collapsed)
               ----------------------------------------------------------------------- */}
            {calendarModuleEnabled && (
            <CalendarSection {...bindings} />
            )}

            {/* -----------------------------------------------------------------------
                SUBUNIT 6: Backup, Sync, Install & Shortcuts (Default: Collapsed)
                Merged: Backup/Sync/Install + Keyboard Navigation Shortcuts
                (Duplicate Prompts/About/Developer/Help cards removed — unified in Top Unit)
               ----------------------------------------------------------------------- */}
            <BackupInstallShortcutsSection {...bindings} />
          </div>
        </div>

        {/* =========================================================================
            Primary Submit / Save Action Bar
           ========================================================================= */}
        <div className="sticky bottom-4 z-20 p-4 rounded-2xl bg-[var(--workspace-surface)]/95 backdrop-blur-md border border-[var(--workspace-border)] shadow-xl flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[var(--workspace-muted)]">
            Changes to identity, species preferences, and units are saved to your local database.
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-2 hover:opacity-95 shadow-xs transition-opacity"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Save Workspace Preferences</span>
            </button>
          </div>
        </div>
      </form>

      {/* Custom Species Editor Modal */}
      {showCustomSpeciesModal && (
        <SpeciesEditorModal
          initialProfile={null}
          existingNames={speciesProfiles.map((sp) => sp.name)}
          onSave={onSaveSpecies}
          onDelete={onDeleteSpecies}
          onDownloadTimestampedBackup={onDownloadTimestampedSpeciesBackup}
          onClose={() => setShowCustomSpeciesModal(false)}
        />
      )}

      {/* Internal About The Free Pedigree Project Modal */}
      {showInternalAboutModal && (
        <AboutModal
          isOpen={showInternalAboutModal}
          onClose={() => setShowInternalAboutModal(false)}
          onOpenHelpDocs={onOpenHelpDocs}
          onOpenDevelopment={onOpenDevelopment}
          onOpenPromptsDirectory={
            isAppRouteEnabled('prompts') ? handleOpenPromptsTrigger : undefined
          }
          onOpenImportExportHub={onOpenImportExportHub ? () => onOpenImportExportHub('all') : undefined}
        />
      )}

      {/* Prompts Directory Modal (when standalone or without external route handler) */}
      {showPromptsModal && (
        <div
          role="presentation"
          className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPromptsModal(false);
          }}
        >
          <DialogShell
            ariaLabel="Prompts Directory"
            tabIndex={null}
            className="w-full max-w-4xl kb-sheet-90vh bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 overflow-y-auto space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--workspace-border)] pb-3">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-5 h-5 text-[var(--workspace-sage)]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[var(--workspace-ink)]">
                  Prompts Directory
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPromptsModal(false)}
                aria-label="Close Prompts Directory"
                className="w-8 h-8 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <PromptsDirectoryScreen onBackToDevelopment={() => setShowPromptsModal(false)} />
          </DialogShell>
        </div>
      )}
    </div>
  );
}

