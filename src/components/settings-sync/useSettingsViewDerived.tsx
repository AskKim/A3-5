/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Install probes, photo/record totals, jump items, storage summary and view helpers.
 * PART 2 — FOR AI / DEVELOPERS: Sub-hook of `useSettingsSyncBindings` (derived view values).
 */

import React from 'react';
import { CLASSES } from './settingsClasses';
import {
  CalendarPlus,
  FolderSync,
  HardDrive,
  Palette,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { calculateSavingsPercent } from '../../domain/imageOptimizationSpec';
import { isAppRouteEnabled } from '@app/ModuleHider';
import {
  buildBackupInstallShortcutsLabels,
  type SettingsAndSyncScreenProps,
  type SettingsSectionId,
} from './settingsSyncTypes';
import { isDesktopTauriShell } from '@engine/bridge/desktopBridgeAdapter';
import { useSettingsInstallEnvironment } from './useSettingsInstallEnvironment';
import { buildSettingsStorageSummary } from './useSettingsStorageSummary';

export function useSettingsViewDerived(
  props: SettingsAndSyncScreenProps,
  opfsSupported: boolean,
  opfsVaultBackups: NonNullable<SettingsAndSyncScreenProps['opfsVaultBackups']>,
  rollingBackups: NonNullable<SettingsAndSyncScreenProps['rollingBackups']>,
  breederLogoDataUrl: string,
  calendarModuleEnabled: boolean,
  cloudFoldersEnabled: boolean,
  peerSyncModuleEnabled: boolean,
  setShowInternalAboutModal: React.Dispatch<React.SetStateAction<boolean>>,
  setShowPromptsModal: React.Dispatch<React.SetStateAction<boolean>>
) {
  const {
    snapshot,
    storageStatus,
    onOpenAbout,
    onOpenImportExportHub,
    onOpenHealthReference,
  } = props;

  const installEnv = useSettingsInstallEnvironment();
  const { smartInstallEnv } = installEnv;

  const allPhotos = snapshot.animalPhotos ?? [];
  const totalStoredPhotoBytes = allPhotos.reduce((acc, p) => acc + p.storedBytes, 0);
  const totalOriginalPhotoBytes = allPhotos.reduce((acc, p) => acc + p.originalBytes, 0);
  const totalPhotoSavingsPct = calculateSavingsPercent(
    totalOriginalPhotoBytes,
    totalStoredPhotoBytes
  );

  const totalWorkspaceRecords =
    snapshot.animals.length +
    allPhotos.length +
    snapshot.breedings.length +
    snapshot.cages.length +
    snapshot.tasks.length +
    snapshot.careLogs.length +
    snapshot.shows.length;

  const totalVaultCount = opfsVaultBackups.length + rollingBackups.length;

  const handleOpenAboutTrigger = () => {
    if (onOpenAbout) {
      onOpenAbout();
    } else {
      setShowInternalAboutModal(true);
    }
  };

  const handleOpenPromptsTrigger = () => {
    setShowPromptsModal(true);
  };

  // Each jump label is the exact heading the link opens. The backup heading is built from the
  // same module flags its section uses, so the label matches in keeper and dev-preview builds.
  const backupSectionHeading = buildBackupInstallShortcutsLabels({
    hasBackupHub: isAppRouteEnabled('importExport') && Boolean(onOpenImportExportHub),
    hasSync: peerSyncModuleEnabled || cloudFoldersEnabled,
    hasInstall: smartInstallEnv.kind !== 'hidden' && !isDesktopTauriShell(),
    hasShortcuts: true,
    hasHealth: isAppRouteEnabled('healthReference') && Boolean(onOpenHealthReference),
  }).heading;
  const jumpIcon = (Icon: typeof CalendarPlus) => (
    <Icon className={`${CLASSES.p} shrink-0`} aria-hidden="true" />
  );
  const sectionJumpItems = ([
    { id: 'identity', label: 'Farm & Breeder Identity', icon: jumpIcon(Sliders) },
    {
      id: 'species_standards',
      label: 'Species & Pedigree Standards',
      icon: jumpIcon(Sparkles),
    },
    {
      id: 'appearance',
      label: 'Appearance & Custom Color Studio',
      icon: jumpIcon(Palette),
    },
    {
      id: 'calendar',
      label: 'Calendar Integration & Task Alarms',
      icon: jumpIcon(CalendarPlus),
    },
    {
      id: 'storage_memory',
      label: 'Device Storage, Photos & Memory',
      icon: jumpIcon(HardDrive),
    },
    {
      id: 'backup_install_shortcuts',
      label: backupSectionHeading,
      icon: jumpIcon(FolderSync),
    },
  ] as Array<{ id: SettingsSectionId; label: string; icon: React.ReactNode }>).filter(
    (item) => item.id !== 'calendar' || calendarModuleEnabled
  );

  const storageSummary = buildSettingsStorageSummary([
    storageStatus,
    opfsSupported,
    breederLogoDataUrl,
  ]);

  return {
    ...installEnv,
    allPhotos,
    totalStoredPhotoBytes,
    totalOriginalPhotoBytes,
    totalPhotoSavingsPct,
    totalWorkspaceRecords,
    totalVaultCount,
    handleOpenAboutTrigger,
    handleOpenPromptsTrigger,
    sectionJumpItems,
    ...storageSummary,
  };
}
