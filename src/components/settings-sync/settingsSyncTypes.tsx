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
import { DialogShell } from '../DialogShell';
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
import { CalendarImportModal } from '../CalendarImportModal';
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
import { AdminBuildStamp } from '../AdminBuildStamp';
import { DeviceCapabilityCard } from '../DeviceCapabilityCard';
import { SampleDataNotice } from '../SampleDataNotice';
import { ImageCompressionNotice } from '../ImageCompressionNotice';
import type { ImportExportHubSection } from '../ImportExportHubScreen';
import { SpeciesEditorModal } from '../SpeciesEditorModal';
import { AboutModal } from '../AboutModal';
import { PromptsDirectoryScreen } from '../PromptsDirectoryScreen';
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

export function createDefaultSubunitOpenMap(): Record<SettingsSubunitId, boolean> {
  return {
    top_overview: true,
    identity: false,
    species_standards: false,
    appearance: false,
    calendar: false,
    storage_memory: false,
    backup_install_shortcuts: false,
  };
}

export const WEIGHT_UNIT_LABELS: Record<WeightUnit, string> = {
  lbs_oz: 'lbs & oz',
  lbs: 'decimal lbs',
  kg: 'kg',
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
  onUpdateSettings: (patch: Partial<WorkspaceSettings>, options?: { silent?: boolean }) => void;
  onSaveSpecies: (profile: SpeciesProfile) => Promise<boolean | void> | void;
  onDeleteSpecies: (profile: SpeciesProfile) => void;
  onDownloadTimestampedSpeciesBackup: (speciesName: string) => Promise<void> | void;
  onExportTasksToCalendar?: (tasks: WorkspaceTask[], filenameHint?: string) => number;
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
  onOpenDevelopment?: () => void;
  onOpenAdmin?: () => void;
  onOpenHealthReference?: (section?: 'all' | 'wikis' | 'pdfs') => void;
  onOpenHelpDocs?: () => void;
  onRemoveAllSampleData?: () => void;
  onLoadSampleData?: (speciesNames: string[]) => void;
  /**
   * Deliberately absent: the Prompts Directory moved under Admin (IMP-296) and Settings no longer
   * launches it. The About modal keeps a read-only reference view, gated on that module.
   */
  onOpenAbout?: () => void;
  cloudSyncState?: CloudSyncClientState | null;
  cloudSyncBusy?: boolean;
  onResetAndRetryCloudSync?: () => Promise<RunCloudAppFolderSyncResult>;
}
