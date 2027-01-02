/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The settings screen's behavior — its state, probes, locks, save notices and
 * handlers — lives here, so the screen below it is only a composition of the panels it renders.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597, the bindings hook behind `SettingsAndSyncScreen`.
 */

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';

import { selectOpenTasks } from '../../domain/models';
import type { SettingsAndSyncScreenProps, SettingsSectionId, SettingsSubunitId } from './settingsSyncTypes';
import {
  SETTINGS_SECTION_IDS,
  createDefaultSettingsSectionOpenMap,
} from './settingsSyncTypes';
import { useSettingsViewDerived } from './useSettingsViewDerived';
import { useSettingsSyncFormState } from './useSettingsSyncFormState';
import { useSettingsCalendarIntegration } from './useSettingsCalendarIntegration';
import { buildSettingsSaveFeedback } from './useSettingsSaveFeedback';
import { buildSettingsAppearanceBindings } from './useSettingsAppearanceBindings';

export function useSettingsSyncBindings(props: SettingsAndSyncScreenProps) {
  const {
  snapshot,
  activeSpeciesName,
  storageStatus,
  backupStatus,
  openAddSpeciesOnMount,
  onConsumedOpenAddSpecies,
  onUpdateSettings,
  onSaveSpecies,
  onDeleteSpecies,
  onDownloadTimestampedSpeciesBackup,
  onExportTasksToCalendar,
  writeCalendarBreeding,
  saveCalendarAnimal,
  googleAuthConnected = false,
  googleUserEmail = null,
  googleCalendars = [],
  googleSyncBusy = false,
  onConnectGoogleCalendar,
  onDisconnectGoogleCalendar,
  onRefreshGoogleCalendars,
  deviceCapability,
  opfsSupported = false,
  opfsVaultBackups = [],
  rollingBackups = [],
  onOpenImportExportHub,
  onBackToWorkspace,
  onOpenDevelopment,
  onOpenAdmin,
  onOpenHealthReference,
  onOpenHelpDocs,
  onRemoveAllSampleData,
  onRemoveSpeciesSampleData,
  onLoadSampleData,
  onOpenAbout,
  cloudSyncState = null,
  cloudSyncBusy = false,
  onResetAndRetryCloudSync,
  } = props;
  const baseId = useId();
  const { settings, speciesProfiles } = snapshot;
  const calendar = useSettingsCalendarIntegration(props);
  const {
    calendarModuleEnabled,
    tasksEnabled,
    cloudFoldersEnabled,
    peerSyncModuleEnabled,
    createCalendarBreedings,
    ...calendarRest
  } = calendar;
  const openDatedTasks = tasksEnabled
    ? selectOpenTasks(snapshot.tasks, { requireRealDueDate: true })
    : [];

  // Collapsible subunit state: only top_overview is open by default
  const [subunitOpen, setSubunitOpen] = useState<Record<SettingsSubunitId, boolean>>(
    createDefaultSettingsSectionOpenMap
  );

  const toggleSubunit = useCallback((id: SettingsSubunitId) => {
    setSubunitOpen((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const openSectionCount = SETTINGS_SECTION_IDS.filter((id) => subunitOpen[id]).length;
  const allSettingsSectionsOpen = openSectionCount === SETTINGS_SECTION_IDS.length;
  const isEverythingOpen = subunitOpen.top_overview && allSettingsSectionsOpen;

  const handleToggleOpenAll = useCallback(() => {
    if (isEverythingOpen) {
      setSubunitOpen(createDefaultSettingsSectionOpenMap());
    } else {
      setSubunitOpen({
        top_overview: true,
        identity: true,
        species_standards: true,
        appearance: true,
        calendar: true,
        storage_memory: true,
        backup_install_shortcuts: true,
      });
    }
  }, [isEverythingOpen]);

  // The section the reader last jumped to. Exactly one jump item can be the current one, so a
  // screen reader hears `aria-current` on that item and on nothing else.
  const [activeJumpSection, setActiveJumpSection] = useState<SettingsSectionId | null>(null);

  const jumpToSection = useCallback(
    (sectionId: SettingsSectionId) => {
      setActiveJumpSection(sectionId);
      setSubunitOpen((prev) => ({ ...prev, [sectionId]: true }));
      if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        window.requestAnimationFrame(() => {
          const el = document.getElementById(`${baseId}-section-${sectionId}`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    },
    [baseId]
  );

  useEffect(() => {
    window._s = jumpToSection as Window['_s'];
    if (window._q) window._s!(window._q);
    window._q = undefined;
    return () => {
      window._s = undefined;
    };
  }, [jumpToSection]);

  const [
    workspaceName, setWorkspaceName, breederName, setBreederName, breederEmail, setBreederEmail,
    breederPhone, setBreederPhone, breederAddress, setBreederAddress, breederLocation,
    setBreederLocation, breederZip, setBreederZip, breederCountry, setBreederCountry,
    breederWebsite, setBreederWebsite, showcaseTagline, setShowcaseTagline, preferredUnit,
    setPreferredUnit, currencyCode, setCurrencyCode, defaultSpecies, setDefaultSpecies,
    pinnedLandingSpecies, setPinnedLandingSpecies, defaultGenerations, setDefaultGenerations,
    imageOptimizationPreset, setImageOptimizationPreset, includePhotoOnPedigree,
    setIncludePhotoOnPedigree, showShowBreederTerms, setShowShowBreederTerms, breederLogoDataUrl,
    setBreederLogoDataUrl, logoUploading, setLogoUploading, logoClearing, setLogoClearing,
    logoError, setLogoError, logoInputRef, autoOffloadRetiredToOpfs, setAutoOffloadRetiredToOpfs,
    enableJudgeNotebook, setEnableJudgeNotebook, showCustomSpeciesModal,
    setShowCustomSpeciesModal, showInternalAboutModal, setShowInternalAboutModal,
    showPromptsModal, setShowPromptsModal, savedNotice, setSavedNotice, savedError, setSavedError,
    saveNoticeTimerRef,
  ] = useSettingsSyncFormState(settings);

  const saveFeedback = buildSettingsSaveFeedback([
    workspaceName, breederName, breederEmail, breederPhone, breederAddress, breederLocation,
    breederZip, breederCountry, breederWebsite, showcaseTagline, preferredUnit, setPreferredUnit,
    currencyCode, setCurrencyCode, defaultSpecies, setDefaultSpecies, pinnedLandingSpecies,
    setPinnedLandingSpecies, defaultGenerations, setDefaultGenerations, imageOptimizationPreset,
    setImageOptimizationPreset, includePhotoOnPedigree, setIncludePhotoOnPedigree,
    showShowBreederTerms, setShowShowBreederTerms, breederLogoDataUrl, autoOffloadRetiredToOpfs,
    setAutoOffloadRetiredToOpfs, enableJudgeNotebook, setEnableJudgeNotebook, savedNotice,
    setSavedNotice, savedError, setSavedError, saveNoticeTimerRef, onUpdateSettings,
  ]);
  const appearance = buildSettingsAppearanceBindings([
    settings,
    breederLogoDataUrl,
    setBreederLogoDataUrl,
    logoUploading,
    setLogoUploading,
    logoClearing,
    setLogoClearing,
    logoError,
    setLogoError,
    onUpdateSettings,
    saveFeedback[0],
  ]);
  const [
    triggerSavedFeedback,
    saveIdentityPreferences,
    savePreferredUnit,
    saveCurrencyCode,
    saveDefaultSpecies,
    savePinnedLandingSpecies,
    saveDefaultGenerations,
    saveImageOptimizationPreset,
    saveIncludePhotoOnPedigree,
    saveShowShowBreederTerms,
    saveAutoOffloadRetiredToOpfs,
    saveEnableJudgeNotebook,
    handleSavePreferences,
    saveCareContacts,
  ] = saveFeedback;
  const { safeSettingsLogoDataUrl, ...appearanceRest } = appearance;

  const view = useSettingsViewDerived(
    props,
    opfsSupported,
    opfsVaultBackups,
    rollingBackups,
    breederLogoDataUrl,
    calendarModuleEnabled,
    cloudFoldersEnabled,
    peerSyncModuleEnabled,
    setShowInternalAboutModal,
    setShowPromptsModal
  );

  useEffect(() => {
    if (openAddSpeciesOnMount) {
      setSubunitOpen((prev) => ({ ...prev, species_standards: true }));
      setShowCustomSpeciesModal(true);
      onConsumedOpenAddSpecies();
    }
  }, [openAddSpeciesOnMount, onConsumedOpenAddSpecies]);

  // Keep the form's unsaved edits when another tab changes settings, and tell the user to reload.
  const prevSettingsRef = useRef(settings);
  const prevSpeciesCountRef = useRef(speciesProfiles.length);
  useEffect(() => {
    const prevSettings = prevSettingsRef.current;
    const prevSpeciesCount = prevSpeciesCountRef.current;
    prevSettingsRef.current = settings;
    prevSpeciesCountRef.current = speciesProfiles.length;
    if (prevSettings !== settings && !savedNotice) {
      const speciesAddedAndPinCleared =
        speciesProfiles.length > prevSpeciesCount &&
        Boolean(prevSettings.pinnedLandingSpecies?.trim()) &&
        !settings.pinnedLandingSpecies?.trim();
      if (speciesAddedAndPinCleared) {
        setPinnedLandingSpecies('');
        return;
      }
      setSavedNotice(null);
      setSavedError('Settings changed in another tab. Reload to see the latest values.');
    }
  }, [settings, speciesProfiles.length, savedNotice, setPinnedLandingSpecies]);

  useEffect(() => {
    return () => {
      if (saveNoticeTimerRef.current !== null) {
        window.clearTimeout(saveNoticeTimerRef.current);
      }
    };
  }, []);

  return {
    ...props,
    ...view,
    ...calendarRest,
    ...appearanceRest,
    googleAuthConnected,
    googleUserEmail,
    googleCalendars,
    googleSyncBusy,
    opfsSupported,
    opfsVaultBackups,
    rollingBackups,
    cloudSyncState,
    cloudSyncBusy,
    onCreateCalendarBreedings: createCalendarBreedings,
    calendarModuleEnabled,
    cloudFoldersEnabled,
    peerSyncModuleEnabled,
    settings,
    careContacts: {
      vetContact: settings.vetContact,
      emergencyContact: settings.emergencyContact,
      backupSitterContact: settings.backupSitterContact,
    },
    speciesProfiles,
    saveIdentityPreferences,
    saveCareContacts,
    setPreferredUnit: savePreferredUnit,
    setCurrencyCode: saveCurrencyCode,
    setDefaultSpecies: saveDefaultSpecies,
    setPinnedLandingSpecies: savePinnedLandingSpecies,
    setDefaultGenerations: saveDefaultGenerations,
    setImageOptimizationPreset: saveImageOptimizationPreset,
    setIncludePhotoOnPedigree: saveIncludePhotoOnPedigree,
    setShowShowBreederTerms: saveShowShowBreederTerms,
    setAutoOffloadRetiredToOpfs: saveAutoOffloadRetiredToOpfs,
    setEnableJudgeNotebook: saveEnableJudgeNotebook,
    handleSavePreferences,
    triggerSavedFeedback,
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
    currencyCode,
    defaultSpecies,
    pinnedLandingSpecies,
    defaultGenerations,
    imageOptimizationPreset,
    includePhotoOnPedigree,
    showShowBreederTerms,
    breederLogoDataUrl,
    setBreederLogoDataUrl,
    logoUploading,
    setLogoUploading,
    logoClearing,
    logoError,
    setLogoError,
    autoOffloadRetiredToOpfs,
    enableJudgeNotebook,
    showCustomSpeciesModal,
    setShowCustomSpeciesModal,
    showInternalAboutModal,
    setShowInternalAboutModal,
    showPromptsModal,
    setShowPromptsModal,
    savedNotice,
    setSavedNotice,
    savedError,
    setSavedError,
    baseId,
    openDatedTasks,
    toggleSubunit,
    openSectionCount,
    allSettingsSectionsOpen,
    isEverythingOpen,
    handleToggleOpenAll,
    jumpToSection,
    activeJumpSection,
    logoInputRef,
    saveNoticeTimerRef,
  };
}

export type SettingsSyncBindings = ReturnType<typeof useSettingsSyncBindings>;
