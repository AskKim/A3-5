/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The settings screen's shared types and small pure helpers: the screen props, section ids, weight-unit labels, the Backup/Install/Shortcuts section naming, the smart-install check and the default open map.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The shared settings types and pure helpers used by `SettingsAndSyncScreen.tsx` and its panels:
 * `ANDROID_APK_RELEASES_URL`, `SettingsSubunitId`, `SettingsSectionId`, `SETTINGS_SECTION_IDS`,
 * `createDefaultSettingsSectionOpenMap`, `BackupInstallShortcutsLabelFlags`,
 * `buildBackupInstallShortcutsLabels`, `WEIGHT_UNIT_LABELS`, `detectSmartInstallEnvironment` and
 * `SettingsAndSyncScreenProps`.
 */

import { BackupStatusEvaluation } from '../../domain/backupStatus';
import { VaultBackupMetadata } from '../../domain/backupVault';
import {
  WorkspaceSnapshot,
  WorkspaceSettings,
  WorkspaceTask,
  SpeciesProfile,
  WeightUnit,
} from '../../domain/models';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import type { WorkspaceStore } from '../../hooks/workspaceStore/storeFacades';
import { RollingBackupMeta, StorageProtectionStatus } from '../../app/ports/storageProtection';
import { type GoogleCalendarOption } from '@app/pedigreeCalendarClient';
import type { ImportExportHubSection } from '../ImportExportHubScreen';
import type {
  CloudSyncClientState,
  RunCloudAppFolderSyncResult,
} from '../../app/ports/cloudAppFolderSync';

export const ANDROID_APK_RELEASES_URL = 'https://github.com/AskKim/Pedigree/releases/latest';

export type SettingsSubunitId =
  | 'top_overview'
  | 'identity'
  | 'species_standards'
  | 'appearance'
  | 'calendar'
  | 'storage_memory'
  | 'backup_install_shortcuts';

export type SettingsSectionId = Exclude<SettingsSubunitId, 'top_overview'>;

export const SETTINGS_SECTION_IDS: readonly SettingsSectionId[] = [
  'identity',
  'species_standards',
  'appearance',
  'calendar',
  'storage_memory',
  'backup_install_shortcuts',
];

export function createDefaultSettingsSectionOpenMap(): Record<SettingsSubunitId, boolean> {
  return {
    top_overview: true,
    identity: false,
    species_standards: false,
    // Decision 2026-12-24-restore-alpha-1-warm-palette-and-picker: Appearance open by default
    // so the five color pickers are visible on Settings without an extra tap.
    appearance: true,
    calendar: false,
    storage_memory: false,
    backup_install_shortcuts: false,
  };
}

interface BackupInstallShortcutsLabelFlags {
  hasBackupHub: boolean;
  hasSync: boolean;
  hasInstall: boolean;
  hasShortcuts: boolean;
  hasHealth: boolean;
}

function joinAmpersand(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? '';
  if (parts.length === 2) return `${parts[0]} & ${parts[1]}`;
  return `${parts.slice(0, -1).join(', ')} & ${parts[parts.length - 1]}`;
}

function joinAnd(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? '';
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
}

/**
 * Names the Backup/Install/Shortcuts section from the parts this build actually shows, so a hidden
 * module is never advertised by the heading, subtitle or library heading. Kept pure so the keeper
 * Settings section-name test can read the keeper heading without a DOM.
 */
export function buildBackupInstallShortcutsLabels(
  flags: BackupInstallShortcutsLabelFlags
): { heading: string; subtitle: string; libraryHeading: string } {
  const headingParts = [
    flags.hasBackupHub ? 'Backup' : '',
    flags.hasSync ? 'Sync' : '',
    flags.hasInstall ? 'Install' : '',
    flags.hasShortcuts ? 'Shortcuts' : '',
  ].filter(Boolean);
  const libraryParts = [
    flags.hasBackupHub ? 'Backup' : '',
    flags.hasSync ? 'Sync' : '',
    flags.hasHealth ? 'Health Library' : '',
  ].filter(Boolean);
  const subtitleParts = [
    flags.hasBackupHub ? 'Backup hub' : '',
    flags.hasSync ? 'multi-device transfer status' : '',
    flags.hasInstall ? 'offline Home Screen setup' : '',
    flags.hasShortcuts ? 'keyboard shortcuts' : '',
  ].filter(Boolean);

  return {
    heading: joinAmpersand(headingParts),
    subtitle: joinAnd(subtitleParts),
    libraryHeading: joinAmpersand(libraryParts),
  };
}

export const WEIGHT_UNIT_LABELS: Record<WeightUnit, string> = {
  lbs_oz: 'pounds and ounces',
  lbs_oz_hash: 'pounds # ounces (7#6)',
  lbs: 'decimal pounds',
  kg: 'kilograms',
  grams: 'grams',
};

type SmartInstallEnvironment =
  | { kind: 'hidden' }
  | { kind: 'unsupported'; isAndroid: boolean; reason: string; suggestion: string }
  | { kind: 'safari'; isAndroid: false; isIos: boolean }
  | { kind: 'chromium'; isAndroid: boolean };

export function detectSmartInstallEnvironment(
  isInstalled: boolean,
  isIosHook: boolean,
  isNativeWrapper: boolean
): SmartInstallEnvironment {
  if (isNativeWrapper || isInstalled) {
    return { kind: 'hidden' };
  }
  if (typeof navigator === 'undefined') {
    return { kind: 'chromium', isAndroid: false };
  }
  const ua = navigator.userAgent || '';
  const isAndroid = /android/i.test(ua);
  const isAppleTouchMac =
    typeof document !== 'undefined' && /macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
  const isIosDevice = isIosHook || /iphone|ipad|ipod/i.test(ua) || isAppleTouchMac;

  const isInAppWebView =
    /\b(FBAN|FBAV|FB_IAB|Instagram|Line|MicroMessenger|Twitter|Snapchat|TikTok|BytedanceWebview|Pinterest)\b/i.test(
      ua
    ) ||
    (isAndroid && /;\s*wv\)/i.test(ua));

  if (isInAppWebView) {
    return {
      kind: 'unsupported',
      isAndroid,
      reason: 'Embedded in-app browser detected (Facebook, Instagram, TikTok, or Android WebView).',
      suggestion: isAndroid
        ? 'Open this page in Chrome / Edge or install the native Android APK release below.'
        : 'Tap the browser menu and choose Open in Safari (iOS/macOS) or Chrome/Edge to install offline.',
    };
  }

  if (/firefox|fxios/i.test(ua)) {
    return {
      kind: 'unsupported',
      isAndroid,
      reason: 'Firefox does not support one-tap PWA Home Screen installation on this platform.',
      suggestion: isAndroid
        ? 'Open in Chrome / Edge to install the offline PWA, or download the Android APK release directly below.'
        : isIosDevice
        ? 'Open this address in Safari on iPhone or iPad to add Pedigree to your Home Screen.'
        : 'Open this page in Chrome, Edge, or Brave (or Safari on macOS) to install Pedigree as an offline app.',
    };
  }

  const isSafariBrowser =
    /safari/i.test(ua) &&
    !/chrome|chromium|crios|edg|edgios|edga|opr|opt|samsungbrowser|fxios|firefox/i.test(ua);

  if (isIosDevice || isSafariBrowser) {
    return { kind: 'safari', isAndroid: false, isIos: isIosDevice };
  }

  return { kind: 'chromium', isAndroid };
}

/** The Settings summary phrase shown in place of the browser-estimate percentage when full is known. */
export const STORAGE_FULL_SETTINGS_SUMMARY =
  'Storage is full. Export a backup or free some space.';
/** The one plain explanation line under the Settings summary when full is known. */
export const STORAGE_FULL_SETTINGS_NOTE =
  "The browser's reported space can be higher than what it lets this app write.";

export interface SettingsAndSyncScreenProps {
  snapshot: WorkspaceSnapshot;
  activeSpeciesName: string;
  storageStatus: StorageProtectionStatus | null;
  backupStatus: BackupStatusEvaluation | null;
  openAddSpeciesOnMount: boolean;
  onConsumedOpenAddSpecies: () => void;
  recordBackupExport?: (
    format: 'zip' | 'sqlite' | 'json',
    fileName?: string
  ) => Promise<void> | void;
  /** Resolves true/false when the host reports the write result; the screen confirms only true. */
  onUpdateSettings: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<boolean> | void;
  onSaveSpecies: (profile: SpeciesProfile) => Promise<boolean | void> | void;
  onDeleteSpecies: (profile: SpeciesProfile) => void;
  onDownloadTimestampedSpeciesBackup: (speciesName: string) => Promise<void> | void;
  onExportTasksToCalendar?: (tasks: WorkspaceTask[], filenameHint?: string) => number | Promise<number>;
  /**
   * The store's own breeding cascade writer, passed straight through. The calendar review maps its
   * confirmed rows onto it (in `useSettingsSyncBindings`), so the due date stays the species
   * profile's rule and this props type carries no calendar logic. Absent when `ics-calendar` is off.
   */
  writeCalendarBreeding?: WorkspaceStore['logBreedingWithCascade'];
  /**
   * Saves the animal a calendar title names before the pairing is written. Absent when `ics-calendar`
   * is off, and the review is then read-only.
   */
  saveCalendarAnimal?: WorkspaceStore['saveAnimal'];
  /**
   * Saves one dated chore the calendar review confirmed. Absent when `ics-calendar` is off, and the
   * review's task list is then read-only.
   */
  saveCalendarTask?: WorkspaceStore['saveTask'];
  /** Deletes one task from the calendar review's Clear outdated tasks button. */
  deleteCalendarTask?: WorkspaceStore['deleteTask'];
  /** Deletes the review's outdated tasks in one store write. */
  deleteCalendarTasks?: WorkspaceStore['deleteTasks'];
  googleAuthConnected?: boolean;
  googleUserEmail?: string | null;
  googleCalendars?: GoogleCalendarOption[];
  googleSyncBusy?: boolean;
  onConnectGoogleCalendar?: (clientId?: string) => Promise<boolean>;
  onDisconnectGoogleCalendar?: () => Promise<void>;
  onRefreshGoogleCalendars?: () => Promise<void>;
  deviceCapability?: DeviceCapabilityController;
  onHydrateSnapshotForExport?: (
    targetSnapshot?: WorkspaceSnapshot,
    filterSpecies?: string
  ) => Promise<WorkspaceSnapshot>;
  opfsSupported?: boolean;
  opfsVaultBackups?: VaultBackupMetadata[];
  rollingBackups?: RollingBackupMeta[];
  onOpenImportExportHub?: (section?: ImportExportHubSection) => void;
  /** Back to the workspace home; Settings is a page, not a room, so it offers a way out. */
  onBackToWorkspace?: () => void;
  onOpenDevelopment?: () => void;
  onOpenAdmin?: () => void;
  onOpenHealthReference?: (section?: 'all' | 'wikis' | 'pdfs') => void;
  onOpenHelpDocs?: () => void;
  onRemoveAllSampleData?: () => void | Promise<void>;
  onRemoveSpeciesSampleData?: (speciesName: string) => void | Promise<void>;
  onLoadSampleData?: (speciesNames: string[]) => void | Promise<void>;
  /**
   * Deliberately absent: the Prompts Directory moved under Admin (IMP-296) and Settings no longer
   * launches it. The About modal keeps a read-only reference view, gated on that module.
   */
  onOpenAbout?: () => void;
  cloudSyncState?: CloudSyncClientState | null;
  cloudSyncBusy?: boolean;
  onResetAndRetryCloudSync?: () => Promise<RunCloudAppFolderSyncResult>;
}
