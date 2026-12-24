/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Install probes, photo/record totals, jump items, storage summary and view helpers.
 * PART 2 — FOR AI / DEVELOPERS: Sub-hook of `useSettingsSyncBindings` (derived view values).
 */

import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  FolderSync,
  HardDrive,
  Palette,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { calculateSavingsPercent } from '../../domain/imageOptimizationSpec';
import { sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import {
  MANUAL_OFFLINE_LINK_MESSAGE,
  readStorageFullKnown,
  useConnectivityStatus,
  usePWAInstall,
} from '../../app/ports/storageProtection';
import {
  ANDROID_APK_RELEASES_URL,
  STORAGE_FULL_SETTINGS_SUMMARY,
  buildBackupInstallShortcutsLabels,
  detectSmartInstallEnvironment,
  type SettingsAndSyncScreenProps,
  type SettingsSectionId,
} from './settingsSyncTypes';
import { isDesktopTauriShell } from '@engine/bridge/desktopBridgeAdapter';

export function useSettingsViewDerived(input: {
  snapshot: SettingsAndSyncScreenProps['snapshot'];
  storageStatus: SettingsAndSyncScreenProps['storageStatus'];
  opfsSupported: boolean;
  opfsVaultBackups: NonNullable<SettingsAndSyncScreenProps['opfsVaultBackups']>;
  rollingBackups: NonNullable<SettingsAndSyncScreenProps['rollingBackups']>;
  breederLogoDataUrl: string;
  onOpenAbout: SettingsAndSyncScreenProps['onOpenAbout'];
  onOpenImportExportHub: SettingsAndSyncScreenProps['onOpenImportExportHub'];
  onOpenHealthReference: SettingsAndSyncScreenProps['onOpenHealthReference'];
  calendarModuleEnabled: boolean;
  cloudFoldersEnabled: boolean;
  peerSyncModuleEnabled: boolean;
  setShowInternalAboutModal: React.Dispatch<React.SetStateAction<boolean>>;
  setShowPromptsModal: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const {
    snapshot,
    storageStatus,
    opfsSupported,
    opfsVaultBackups,
    rollingBackups,
    breederLogoDataUrl,
    onOpenAbout,
    onOpenImportExportHub,
    onOpenHealthReference,
    calendarModuleEnabled,
    cloudFoldersEnabled,
    peerSyncModuleEnabled,
    setShowInternalAboutModal,
    setShowPromptsModal,
  } = input;
  const [externalLinkNotice, setExternalLinkNotice] = useState<string | null>(null);

  const platformBridge = usePlatformBridge();
  const isOnline = useConnectivityStatus().navigatorOnline;
  const { canPromptInstall, isInstalled, isIos, promptInstall } = usePWAInstall();
  const smartInstallEnv = useMemo(
    () =>
      detectSmartInstallEnvironment(
        isInstalled,
        isIos,
        platformBridge.getCapabilities().hasNativeBridge
      ),
    [isInstalled, isIos, platformBridge]
  );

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

  const openAndroidReleases = () => {
    if (!isOnline) {
      setExternalLinkNotice(MANUAL_OFFLINE_LINK_MESSAGE);
      return;
    }
    setExternalLinkNotice(null);
    if (!platformBridge.openExternalUrl?.(ANDROID_APK_RELEASES_URL) && typeof window !== 'undefined') {
      window.open(ANDROID_APK_RELEASES_URL, '_blank', 'noopener,noreferrer');
    }
  };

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
    hasBackupHub: Boolean(onOpenImportExportHub),
    hasSync: peerSyncModuleEnabled || cloudFoldersEnabled,
    hasInstall: smartInstallEnv.kind !== 'hidden' && !isDesktopTauriShell(),
    hasShortcuts: true,
    hasHealth: isAppRouteEnabled('healthReference') && Boolean(onOpenHealthReference),
  }).heading;
  const sectionJumpItems = ([
    {
      id: 'identity',
      label: 'Farm & Breeder Identity',
      icon: <Sliders className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />,
    },
    {
      id: 'species_standards',
      label: 'Species & Pedigree Standards',
      icon: <Sparkles className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />,
    },
    {
      id: 'appearance',
      label: 'Appearance & Custom Color Studio',
      icon: <Palette className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />,
    },
    {
      id: 'calendar',
      label: 'Calendar Integration & Task Alarms',
      icon: <CalendarPlus className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />,
    },
    {
      id: 'storage_memory',
      label: 'Device Storage, Photos & Memory',
      icon: <HardDrive className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />,
    },
    {
      id: 'backup_install_shortcuts',
      label: backupSectionHeading,
      icon: <FolderSync className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />,
    },
  ] as Array<{ id: SettingsSectionId; label: string; icon: React.ReactNode }>).filter(
    (item) => item.id !== 'calendar' || calendarModuleEnabled
  );

  const storageFullKnown = readStorageFullKnown();
  const storageQuotaSummary = storageFullKnown
    ? STORAGE_FULL_SETTINGS_SUMMARY
    : storageStatus && storageStatus.supported && storageStatus.quotaBytes > 0
      ? `about ${storageStatus.percentUsed}% of the space this browser reports`
      : opfsSupported
      ? 'local files'
      : 'browser storage';

  // The stored logo is sanitised on read and on write; this is the sink's own guarantee, so a future
  // writer that skips both layers cannot turn the `<img src>` into a non-raster `data:` URL.
  const safeBreederLogoDataUrl = sanitizeSafeRasterImageDataUrl(breederLogoDataUrl);

  return {
    platformBridge,
    smartInstallEnv,
    canPromptInstall,
    isInstalled,
    isIos,
    promptInstall,
    externalLinkNotice,
    allPhotos,
    totalStoredPhotoBytes,
    totalOriginalPhotoBytes,
    totalPhotoSavingsPct,
    totalWorkspaceRecords,
    totalVaultCount,
    openAndroidReleases,
    handleOpenAboutTrigger,
    handleOpenPromptsTrigger,
    sectionJumpItems,
    storageFullKnown,
    storageQuotaSummary,
    safeBreederLogoDataUrl,
  };
}
