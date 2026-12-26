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
 * - Top Unit (Open by default): Title, "Open All / Collapse All" control and the Jump-to-Section
 *   nav. The collapsible quick launchers, troubleshooting tools and live status strip render after
 *   the sections, below the fold.
 * 1. Farm & Breeder Details (Workspace name, Breeder name, Logo, Contact & Address with 100% Local Privacy)
 * 2. Species & Pedigree Standards (Merged Species Setup + Units, Currency & Pedigree)
 * 3. Appearance & Custom Color Studio (Theme mode, Warm presets, Custom color pickers)
 * 4. Calendar Integration & Task Alarms (Destination modes, Google calendar, Automated dispatch, Alarms)
 * 5. Device Storage, Photos & Memory (Storage meter, Compression presets, OPFS auto-offload, Device tier)
 * 6. Backup, Install & Shortcuts (Merged Backup/Sync/Install/Health + Keyboard Shortcuts)
 */

import { useEffect } from 'react';
import { AdminBuildStamp } from './AdminBuildStamp';
import { SaveFailureNotice } from './SaveFailureNotice';
import { SampleDataNotice } from './SampleDataNotice';
import { SpeciesEditorModal } from './SpeciesEditorModal';
import { AboutModal } from './AboutModal';

import { useSettingsSyncBindings } from './settings-sync/useSettingsSyncBindings';
import type { SettingsAndSyncScreenProps } from './settings-sync/settingsSyncTypes';
export type { SettingsAndSyncScreenProps };
import {
  SettingsOverviewHeader,
  SettingsOverviewTopPanel,
} from './settings-sync/SettingsOverviewPanel';
import { IdentitySection } from './settings-sync/IdentitySection';
import { SpeciesStandardsSection } from './settings-sync/SpeciesStandardsSection';
import { StorageMemorySection } from './settings-sync/StorageMemorySection';
import { FactoryResetPanel } from './FactoryResetPanel';
import { AppearanceSection } from './settings-sync/AppearanceSection';
import { CalendarSection } from './settings-sync/CalendarSection';
import {
  normalizeCalendarImportSettings,
  speciesClaimingCode,
  withSpeciesCalendarCode,
} from '../domain/calendarImportSettings';
import { BackupInstallShortcutsSection } from './settings-sync/BackupInstallShortcutsSection';
import { staticFileHrefFor } from '@domain/routePaths';

export function SettingsAndSyncScreen(props: SettingsAndSyncScreenProps) {
  const bindings = useSettingsSyncBindings(props);
  // Large text (root font size above 150%) on a 390 px screen: CSS media queries still read the
  // 390 px width, so the rem-sized header content runs past the right edge. Mark the root element
  // so the header rows wrap; at 100% and 150% the attribute is absent and nothing moves.
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => {
      const rootFontSize = parseFloat(getComputedStyle(root).fontSize);
      root.toggleAttribute('data-large-text', rootFontSize > 24);
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['style', 'class'] });
    return () => {
      observer.disconnect();
      root.removeAttribute('data-large-text');
    };
  }, []);
  const privacyHref = staticFileHrefFor('privacy.html', import.meta.env.BASE_URL || '/');
  const {
    googleTokenDraft,
    setGoogleTokenDraft,
    calendarImportOpen,
    setCalendarImportOpen,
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
    onRemoveSpeciesSampleData,
    onResetAndRetryCloudSync,
    onSaveSpecies,
    onUpdateSettings,
    opfsSupported,
    snapshot,
    storageStatus,
    speciesProfiles,
  } = bindings;

  return (
    <div className="settings-screen t space-y-6">
      <style>{`
        html[data-large-text] .safe-area-header { flex-wrap: wrap; }
        html[data-large-text] .safe-area-header > div:last-child { flex-wrap: wrap; max-width: 100%; }
        html[data-large-text] .settings-screen header > [data-back-control] { max-width: 100%; white-space: normal; }
      `}</style>
      <AdminBuildStamp />
      <SaveFailureNotice scope="settings" />
      <SettingsOverviewHeader {...bindings} />

      {/* Workspace Data: sample-data visibility and its one-click lifecycle */}
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={onRemoveAllSampleData}
        onRemoveSpeciesSampleData={onRemoveSpeciesSampleData}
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
                className="min-h-[44px] px-3 py-1 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-[11px] font-semibold"
              >
                Review Sync in Hub
              </button>
            )}
            {onResetAndRetryCloudSync && (
              <button
                type="button"
                disabled={cloudSyncBusy}
                onClick={() => void onResetAndRetryCloudSync()}
                className="min-h-[44px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold disabled:opacity-55"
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
              6. Backup, Install & Shortcuts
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
                SUBUNIT 6: Backup, Install & Shortcuts (Default: Collapsed)
                Merged: Backup/Sync/Install + Keyboard Navigation Shortcuts
                (Duplicate Prompts/About/Developer/Help cards removed — unified in Top Unit)
               ----------------------------------------------------------------------- */}
            <BackupInstallShortcutsSection {...bindings} />
          </div>
        </div>

      </form>

      {/* Quick launchers, troubleshooting tools and the live status ribbon sit below the sections. */}
      <SettingsOverviewTopPanel {...bindings} />

      {/* The factory reset: wipe every store in this browser, then open the first-run screen.
          One shared action, also on the Storage Stress page; it is not the developer
          console's sample-herd restore. It sits at the bottom of Settings, below both
          columns, so a keeper finds it last. */}
      <FactoryResetPanel snapshot={snapshot} testId="settings-factory-reset" />

      <div className="pt-1 text-center">
        <a
          href={privacyHref}
          className="inline-flex items-center min-h-[44px] text-[11px] text-[var(--workspace-muted)] underline underline-offset-2 hover:text-[var(--workspace-ink)]"
        >
          Privacy and data map
        </a>
      </div>

      {/* Custom Species Editor Modal */}
      {showCustomSpeciesModal && (
        <SpeciesEditorModal
          initialProfile={null}
          existingNames={speciesProfiles.map((sp) => sp.name)}
          onSave={onSaveSpecies}
          onDelete={onDeleteSpecies}
          onDownloadTimestampedBackup={onDownloadTimestampedSpeciesBackup}
          calendarCodeOwner={(code, speciesName) =>
            speciesClaimingCode(
              normalizeCalendarImportSettings(snapshot.settings.calendarImport),
              code,
              speciesName
            )
          }
          onSaveCalendarCode={(speciesName, code) =>
            onUpdateSettings(
              {
                calendarImport: withSpeciesCalendarCode(
                  snapshot.settings.calendarImport,
                  speciesName,
                  code
                ),
              },
              { silent: true }
            )
          }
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
          onOpenImportExportHub={onOpenImportExportHub ? () => onOpenImportExportHub('all') : undefined}
        />
      )}

    </div>
  );
}

