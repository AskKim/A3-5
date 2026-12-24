/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The settings screen's behaviour — its state, probes, locks, save notices and
 * handlers — lives here, so the screen below it is only a composition of the panels it renders.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597, the bindings hook behind `SettingsAndSyncScreen`. The work
 * is split into small sub-hooks in this folder, joined into the same bindings object.
 */

import { useId, useState } from 'react';

import type { SettingsAndSyncScreenProps } from './settingsSyncTypes';
import { assembleSettingsSyncBindings } from './assembleSettingsSyncBindings';
import { useCalendarImportBindings } from './useCalendarImportBindings';
import { useGoogleCalendarBindings } from './useGoogleCalendarBindings';
import { usePreferenceFormState } from './usePreferenceFormState';
import { usePreferenceSaveHandlers } from './usePreferenceSaveHandlers';
import { useBreederLogoHandlers } from './useBreederLogoHandlers';
import { useSettingsSectionNavigation } from './useSettingsSectionNavigation';
import { useSettingsViewDerived } from './useSettingsViewDerived';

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

  // Modals
  const [showCustomSpeciesModal, setShowCustomSpeciesModal] = useState(false);
  const [showInternalAboutModal, setShowInternalAboutModal] = useState(false);
  const [showPromptsModal, setShowPromptsModal] = useState(false);

  const calendar = useCalendarImportBindings(props);
  const google = useGoogleCalendarBindings({
    calendarSync: calendar.calendarSync,
    onConnectGoogleCalendar,
    setCalendarImportNotice: calendar.setCalendarImportNotice,
    setCalendarImportSample: calendar.setCalendarImportSample,
    setCalendarImportEvents: calendar.setCalendarImportEvents,
    setCalendarImportOpen: calendar.setCalendarImportOpen,
  });
  const form = usePreferenceFormState({ settings, onUpdateSettings });
  const preferences = usePreferenceSaveHandlers({ form, onUpdateSettings });
  const breederLogo = useBreederLogoHandlers({
    form,
    onUpdateSettings,
    triggerSavedFeedback: preferences.triggerSavedFeedback,
  });
  const navigation = useSettingsSectionNavigation({
    baseId,
    openAddSpeciesOnMount,
    onConsumedOpenAddSpecies,
    setShowCustomSpeciesModal,
  });
  const view = useSettingsViewDerived({
    snapshot,
    storageStatus,
    opfsSupported,
    opfsVaultBackups,
    rollingBackups,
    breederLogoDataUrl: form.breederLogoDataUrl,
    onOpenAbout,
    onOpenImportExportHub,
    onOpenHealthReference,
    calendarModuleEnabled: calendar.calendarModuleEnabled,
    cloudFoldersEnabled: calendar.cloudFoldersEnabled,
    peerSyncModuleEnabled: calendar.peerSyncModuleEnabled,
    setShowInternalAboutModal,
    setShowPromptsModal,
  });

  return assembleSettingsSyncBindings(
    props,
    {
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
      onCreateCalendarBreedings: calendar.onCreateCalendarBreedings,
      googleAuthConnected,
      googleUserEmail,
      googleCalendars,
      googleSyncBusy,
      onConnectGoogleCalendar,
      onDisconnectGoogleCalendar,
      onRefreshGoogleCalendars,
      deviceCapability,
      opfsSupported,
      opfsVaultBackups,
      rollingBackups,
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
      cloudSyncState,
      cloudSyncBusy,
      onResetAndRetryCloudSync,
      settings,
      speciesProfiles,
      showCustomSpeciesModal,
      setShowCustomSpeciesModal,
      showInternalAboutModal,
      setShowInternalAboutModal,
      showPromptsModal,
      setShowPromptsModal,
    },
    calendar,
    google,
    { ...preferences, ...breederLogo },
    navigation,
    view
  );
}

export type SettingsSyncBindings = ReturnType<typeof useSettingsSyncBindings>;
