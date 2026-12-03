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
import { buildCalendarImportSample } from '../domain/calendarImportSample';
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

const ANDROID_APK_RELEASES_URL = 'https://github.com/AskKim/Pedigree/releases/latest';

type SettingsSubunitId =
  | 'top_overview'
  | 'identity'
  | 'species_standards'
  | 'appearance'
  | 'calendar'
  | 'storage_memory'
  | 'backup_install_shortcuts';

type SettingsSectionId = Exclude<SettingsSubunitId, 'top_overview'>;

const SETTINGS_SECTION_IDS: readonly SettingsSectionId[] = [
  'identity',
  'species_standards',
  'appearance',
  'calendar',
  'storage_memory',
  'backup_install_shortcuts',
];

function createDefaultSubunitOpenMap(): Record<SettingsSubunitId, boolean> {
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

const WEIGHT_UNIT_LABELS: Record<WeightUnit, string> = {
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

function detectSmartInstallEnvironment(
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

interface SettingsAndSyncScreenProps {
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

export function SettingsAndSyncScreen({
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
  onOpenDevelopment,
  onOpenAdmin,
  onOpenHealthReference,
  onOpenHelpDocs,
  onRemoveAllSampleData,
  onLoadSampleData,
  onOpenAbout,
  cloudSyncState = null,
  cloudSyncBusy = false,
  onResetAndRetryCloudSync,
}: SettingsAndSyncScreenProps) {
  const baseId = useId();
  const { settings, speciesProfiles } = snapshot;
  const calendarSync = normalizeCalendarSyncSettings(settings.calendarSync);
  const shippedGoogleClientId = hasShippedGoogleCalendarClientId();
  // Calendar output is one module: hiding `ics-calendar` removes the integration & alarms subunit,
  // its jump link, the hand-off button and the cloud-side surfaces that only feed it.
  const calendarModuleEnabled = isAppRouteEnabled('ics-calendar');
  const cloudFoldersEnabled = isAppRouteEnabled('cloud-sync');
  const peerSyncModuleEnabled = isAppRouteEnabled('p2p-sync');
  const selectedAlarmOffsets = normalizeCalendarAlarmList(
    calendarSync.alarmMinutesBeforeList,
    calendarSync.alarmMinutesBefore
  );

  const updateCalendarSync = (patch: Partial<CalendarSyncSettings>) => {
    onUpdateSettings(
      { calendarSync: { ...calendarSync, ...patch } },
      { silent: true }
    );
  };

  const calendarImport = normalizeCalendarImportSettings(settings.calendarImport);
  const updateCalendarImport = (patch: Partial<typeof calendarImport>) => {
    onUpdateSettings(
      { calendarImport: normalizeCalendarImportSettings({ ...calendarImport, ...patch }) },
      { silent: true }
    );
  };

  const openCalendarImport = (icsText?: string) => {
    setCalendarImportSample(icsText);
    setCalendarImportOpen(true);
  };

  /** The walk-through calendar: built from this herd, so every row in the review is a real case. */
  const startSampleCalendarImport = () => {
    const sample = buildCalendarImportSample({
      speciesProfiles,
      animals: snapshot.animals,
      settings: calendarImport,
    });
    openCalendarImport(sample.ics);
  };

  const toggleAlarmOffset = (minutes: number) => {
    const exists = selectedAlarmOffsets.includes(minutes);
    const nextList = exists
      ? selectedAlarmOffsets.filter((m) => m !== minutes)
      : [...selectedAlarmOffsets, minutes];
    const normalized =
      nextList.length > 0
        ? normalizeCalendarAlarmList(nextList, calendarSync.alarmMinutesBefore)
        : selectedAlarmOffsets;
    updateCalendarSync({
      alarmMinutesBeforeList: normalized,
      alarmMinutesBefore: normalized[0] ?? calendarSync.alarmMinutesBefore,
    });
  };

  // Google Calendar connection without Firebase: a PKCE redirect for the owner's own OAuth Client
  // ID, a pasted short-lived token for a build that cannot redirect, and a read-only event preview.
  const [googleTokenDraft, setGoogleTokenDraft] = useState('');
  const [calendarImportOpen, setCalendarImportOpen] = useState(false);
  const [calendarImportSample, setCalendarImportSample] = useState<string | undefined>(undefined);
  // Code drafts are kept as typed so a single character is visible while it is being entered; the
  // settings update normalises (upper-case, 2–3 alphanumerics) when the field is left.
  const [speciesCodeDrafts, setSpeciesCodeDrafts] = useState<Record<string, string>>({});
  const [googleEvents, setGoogleEvents] = useState<GoogleCalendarEventSummary[]>([]);
  const [googleEventsBusy, setGoogleEventsBusy] = useState(false);
  const [googleEventsError, setGoogleEventsError] = useState<string | null>(null);

  const connectGoogleCalendarNow = async (clientId?: string) => {
    if (!onConnectGoogleCalendar) return;
    await onConnectGoogleCalendar(clientId);
  };

  const applyGoogleTokenDraft = async () => {
    const clean = googleTokenDraft.trim();
    if (!clean) return;
    try {
      setGoogleCalendarAccessToken(clean);
    } catch (err) {
      setGoogleEventsError(err instanceof Error ? err.message : 'That token could not be used.');
      return;
    }
    setGoogleTokenDraft('');
    setGoogleEventsError(null);
    await connectGoogleCalendarNow();
  };

  const readUpcomingGoogleEvents = async () => {
    const token = getGoogleCalendarAccessToken();
    if (!token) {
      setGoogleEventsError('Connect Google Calendar first.');
      return;
    }
    setGoogleEventsBusy(true);
    setGoogleEventsError(null);
    try {
      const events = await fetchUpcomingGoogleCalendarEvents({
        accessToken: token,
        calendarId: calendarSync.googleCalendarId,
        days: 14,
      });
      setGoogleEvents(events);
    } catch (err) {
      // Reported in the panel below the button, which is the only place the owner reads it.
      const message = err instanceof Error ? err.message : 'Could not read Google Calendar.';
      setGoogleEventsError(
        message === 'GOOGLE_AUTH_EXPIRED'
          ? 'The Google session expired; reconnect or paste a fresh access token.'
          : message
      );
    } finally {
      setGoogleEventsBusy(false);
    }
  };

  const openDatedTasks = snapshot.tasks.filter((t) => !t.completed && Boolean(t.dueDateIso));

  // Collapsible subunit state: only top_overview is open by default
  const [subunitOpen, setSubunitOpen] = useState<Record<SettingsSubunitId, boolean>>(
    createDefaultSubunitOpenMap
  );

  const toggleSubunit = useCallback((id: SettingsSubunitId) => {
    setSubunitOpen((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const openSectionCount = SETTINGS_SECTION_IDS.filter((id) => subunitOpen[id]).length;
  const allSettingsSectionsOpen = openSectionCount === SETTINGS_SECTION_IDS.length;
  const isEverythingOpen = subunitOpen.top_overview && allSettingsSectionsOpen;

  const handleToggleOpenAll = useCallback(() => {
    if (isEverythingOpen) {
      setSubunitOpen(createDefaultSubunitOpenMap());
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

  const jumpToSection = useCallback(
    (sectionId: SettingsSectionId) => {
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

  // Form State
  const [workspaceName, setWorkspaceName] = useState(settings.workspaceName);
  const [breederName, setBreederName] = useState(settings.breederName);
  const [breederEmail, setBreederEmail] = useState(settings.breederEmail || '');
  const [breederPhone, setBreederPhone] = useState(settings.breederPhone || '');
  const [breederAddress, setBreederAddress] = useState(settings.breederAddress || '');
  const [breederLocation, setBreederLocation] = useState(settings.breederLocation || '');
  const [breederZip, setBreederZip] = useState(settings.breederZip || '');
  const [breederCountry, setBreederCountry] = useState(settings.breederCountry || '');
  const [breederWebsite, setBreederWebsite] = useState(settings.breederWebsite || '');
  const [showcaseTagline, setShowcaseTagline] = useState(settings.showcaseTagline || '');
  const [preferredUnit, setPreferredUnit] = useState<WeightUnit>(settings.preferredUnit);
  const [currencyCode, setCurrencyCode] = useState<string>(() =>
    normalizeCurrencyCode(settings.currencyCode, 'USD')
  );
  const [defaultSpecies, setDefaultSpecies] = useState(settings.defaultSpecies);
  const [pinnedLandingSpecies, setPinnedLandingSpecies] = useState(settings.pinnedLandingSpecies);
  const [defaultGenerations, setDefaultGenerations] = useState<3 | 4 | 5 | 6>(
    settings.defaultGenerations
  );
  const [imageOptimizationPreset, setImageOptimizationPreset] =
    useState<ImageOptimizationPresetId>(settings.imageOptimizationPreset || 'balanced');
  const [showHomeSummaryGrid, setShowHomeSummaryGrid] = useState<boolean>(
    settings.showHomeSummaryGrid !== false
  );
  const [includePhotoOnPedigree, setIncludePhotoOnPedigree] = useState<boolean>(
    Boolean(settings.includePhotoOnPedigree)
  );
  const [breederLogoDataUrl, setBreederLogoDataUrl] = useState<string>(
    sanitizeSafeRasterImageDataUrl(settings.breederLogoDataUrl)
  );
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [autoOffloadRetiredToOpfs, setAutoOffloadRetiredToOpfs] = useState<boolean>(
    Boolean(settings.autoOffloadRetiredToOpfs)
  );
  const [enableJudgeNotebook, setEnableJudgeNotebook] = useState<boolean>(
    Boolean(settings.enableJudgeNotebook)
  );

  // Modals
  const [showCustomSpeciesModal, setShowCustomSpeciesModal] = useState(false);
  const [showInternalAboutModal, setShowInternalAboutModal] = useState(false);
  const [showPromptsModal, setShowPromptsModal] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const saveNoticeTimerRef = useRef<number | null>(null);

  const platformBridge = usePlatformBridge();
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

  useEffect(() => {
    if (openAddSpeciesOnMount) {
      setSubunitOpen((prev) => ({ ...prev, species_standards: true }));
      setShowCustomSpeciesModal(true);
      onConsumedOpenAddSpecies();
    }
  }, [openAddSpeciesOnMount, onConsumedOpenAddSpecies]);

  useEffect(() => {
    setWorkspaceName(settings.workspaceName);
    setBreederName(settings.breederName);
    setBreederEmail(settings.breederEmail || '');
    setBreederPhone(settings.breederPhone || '');
    setBreederAddress(settings.breederAddress || '');
    setBreederLocation(settings.breederLocation || '');
    setBreederZip(settings.breederZip || '');
    setBreederCountry(settings.breederCountry || '');
    setBreederWebsite(settings.breederWebsite || '');
    setShowcaseTagline(settings.showcaseTagline || '');
    setPreferredUnit(settings.preferredUnit);
    setCurrencyCode(normalizeCurrencyCode(settings.currencyCode, 'USD'));
    setDefaultSpecies(settings.defaultSpecies);
    setPinnedLandingSpecies(settings.pinnedLandingSpecies);
    setDefaultGenerations(settings.defaultGenerations);
    setImageOptimizationPreset(settings.imageOptimizationPreset || 'balanced');
    setShowHomeSummaryGrid(settings.showHomeSummaryGrid !== false);
    setIncludePhotoOnPedigree(Boolean(settings.includePhotoOnPedigree));
    setBreederLogoDataUrl(sanitizeSafeRasterImageDataUrl(settings.breederLogoDataUrl));
    setAutoOffloadRetiredToOpfs(Boolean(settings.autoOffloadRetiredToOpfs));
    setEnableJudgeNotebook(Boolean(settings.enableJudgeNotebook));
  }, [settings]);

  useEffect(() => {
    return () => {
      if (saveNoticeTimerRef.current !== null) {
        window.clearTimeout(saveNoticeTimerRef.current);
      }
    };
  }, []);

  const isDark = settings.themeMode === 'dark';
  const customColors: CustomThemeColors = settings.customColors || {};

  const allPhotos = snapshot.animalPhotos ?? [];
  const totalStoredPhotoBytes = allPhotos.reduce((acc, p) => acc + p.storedBytes, 0);
  const totalOriginalPhotoBytes = allPhotos.reduce((acc, p) => acc + p.originalBytes, 0);
  const totalPhotoSavingsPct = calculateSavingsPercent(
    totalOriginalPhotoBytes,
    totalStoredPhotoBytes
  );

  const activeColorValue = (key: keyof CustomThemeColors): string => {
    const val = customColors[key];
    if (val && /^#[0-9a-fA-F]{6}$/.test(val)) return val.toUpperCase();
    return DEFAULT_WARM_THEME_COLORS[key];
  };

  const handleColorPick = (key: keyof CustomThemeColors, hex: string) => {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    onUpdateSettings(
      {
        customColors: {
          ...customColors,
          [key]: hex.toUpperCase(),
        },
      },
      { silent: true }
    );
  };

  const handleApplyPreset = (colors: CustomThemeColors) => {
    onUpdateSettings({
      customColors: { ...colors },
    });
  };

  const handleResetColors = () => {
    onUpdateSettings({
      customColors: {},
    });
  };

  const triggerSavedFeedback = (msg = 'Workspace preferences saved successfully.') => {
    if (saveNoticeTimerRef.current !== null) {
      window.clearTimeout(saveNoticeTimerRef.current);
    }
    setSavedNotice(msg);
    saveNoticeTimerRef.current = window.setTimeout(() => {
      setSavedNotice(null);
      saveNoticeTimerRef.current = null;
    }, 2800);
  };

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      workspaceName: workspaceName.trim() || 'My Workspace',
      workspaceNameOnboarded: true,
      breederName: breederName.trim(),
      breederEmail: breederEmail.trim() || undefined,
      breederPhone: breederPhone.trim() || undefined,
      breederAddress: breederAddress.trim() || undefined,
      breederLocation: breederLocation.trim() || undefined,
      breederZip: breederZip.trim() || undefined,
      breederCountry: breederCountry.trim() || undefined,
      breederWebsite: breederWebsite.trim() || undefined,
      showcaseTagline: showcaseTagline.trim() || undefined,
      preferredUnit,
      currencyCode: normalizeCurrencyCode(currencyCode, 'USD'),
      defaultSpecies,
      pinnedLandingSpecies,
      defaultGenerations,
      imageOptimizationPreset,
      showHomeSummaryGrid,
      includePhotoOnPedigree,
      breederLogoDataUrl: breederLogoDataUrl || undefined,
      autoOffloadRetiredToOpfs,
      enableJudgeNotebook,
    });
    triggerSavedFeedback();
  };

  const handleUploadBreederLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoError(null);
    setLogoUploading(true);
    try {
      const optimized = await getImageOptimizerPort().optimizeImageFile(file, 'compact');
      const nextUrl = sanitizeSafeRasterImageDataUrl(
        optimized.thumbnailDataUrl || optimized.dataUrl
      );
      if (!nextUrl) {
        throw new Error('Could not process the selected logo image.');
      }
      setBreederLogoDataUrl(nextUrl);
      onUpdateSettings({ breederLogoDataUrl: nextUrl }, { silent: true });
      triggerSavedFeedback('Workspace logo uploaded and saved.');
    } catch (err) {
      // Reported beside the upload control, which is where the owner retries from.
      setLogoError(err instanceof Error ? err.message : 'Could not optimize logo image.');
    } finally {
      setLogoUploading(false);
    }
  };

  const handleClearBreederLogo = () => {
    setLogoError(null);
    setBreederLogoDataUrl('');
    onUpdateSettings({ breederLogoDataUrl: undefined }, { silent: true });
    triggerSavedFeedback('Workspace logo removed.');
  };

  const colorPickersForMode: Array<{
    key: keyof CustomThemeColors;
    label: string;
    hint: string;
  }> = isDark
    ? [
        {
          key: 'darkPrimary',
          label: 'Primary Action Fill',
          hint: 'Main buttons & active lineage outlines',
        },
        {
          key: 'darkAccent',
          label: 'Warm Copper / Dam Chip',
          hint: 'Selected filter chips, nav tabs & Dam line',
        },
        {
          key: 'darkMale',
          label: 'Sire / Male Accent',
          hint: 'Sire pedigree Bezier curves & male tags',
        },
        {
          key: 'darkCanvas',
          label: 'Page Background',
          hint: 'Deep outer page background',
        },
        {
          key: 'darkSurface',
          label: 'Card & Panel Surface',
          hint: 'Elevated cards, header & modals',
        },
      ]
    : [
        {
          key: 'lightPrimary',
          label: 'Primary Action Fill',
          hint: 'Main buttons & active lineage outlines',
        },
        {
          key: 'lightAccent',
          label: 'Warm Copper / Dam Chip',
          hint: 'Selected filter chips, nav tabs & Dam line',
        },
        {
          key: 'lightMale',
          label: 'Sire / Male Accent',
          hint: 'Sire pedigree Bezier curves & male tags',
        },
        {
          key: 'lightCanvas',
          label: 'Parchment Background',
          hint: 'Warm outer page background',
        },
        {
          key: 'lightSurface',
          label: 'Card & Panel Surface',
          hint: 'Elevated cards, header & modals',
        },
      ];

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

  const sectionJumpItems = ([
    {
      id: 'identity',
      label: 'Farm & Identity',
      icon: <Sliders className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />,
    },
    {
      id: 'species_standards',
      label: 'Species & Units',
      icon: <Sparkles className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />,
    },
    {
      id: 'appearance',
      label: 'Appearance',
      icon: <Palette className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />,
    },
    {
      id: 'calendar',
      label: 'Calendar & Alarms',
      icon: <CalendarPlus className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />,
    },
    {
      id: 'storage_memory',
      label: 'Storage & Photos',
      icon: <HardDrive className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />,
    },
    {
      id: 'backup_install_shortcuts',
      label: 'Backup & Shortcuts',
      icon: <FolderSync className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />,
    },
  ] as Array<{ id: SettingsSectionId; label: string; icon: React.ReactNode }>).filter(
    (item) => item.id !== 'calendar' || calendarModuleEnabled
  );

  const storageQuotaSummary =
    storageStatus && storageStatus.supported && storageStatus.quotaBytes > 0
      ? `${storageStatus.percentUsed}% quota`
      : opfsSupported
      ? 'OPFS'
      : 'IDB';

  // The stored logo is sanitised on read and on write; this is the sink's own guarantee, so a future
  // writer that skips both layers cannot turn the `<img src>` into a non-raster `data:` URL.
  const safeBreederLogoDataUrl = sanitizeSafeRasterImageDataUrl(breederLogoDataUrl);

  return (
    <div className="space-y-6">
      <AdminBuildStamp />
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
            <section
              id={`${baseId}-section-identity`}
              aria-labelledby={`${baseId}-heading-identity`}
              className="scroll-mt-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.identity}
                aria-controls={`${baseId}-panel-identity`}
                onClick={() => toggleSubunit('identity')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-heading-identity`}
                      className="font-display text-lg font-bold text-[var(--workspace-ink)] flex items-center gap-2"
                    >
                      <Sliders className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                      <span>Farm &amp; Breeder Identity</span>
                    </h2>
                    <span className="font-mono text-[11px] text-[var(--workspace-muted)] truncate">
                      {workspaceName || 'My Workspace'}
                      {breederName ? ` · ${breederName}` : ''}
                      {breederLogoDataUrl ? ' · Logo set' : ''}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Workspace name, breeder identity, printed pedigree logo, and local contact details
                  </p>
                </div>
                <span className="inline-flex items-center shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-1">
                  {subunitOpen.identity ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.identity && (
                <div
                  id={`${baseId}-panel-identity`}
                  className="space-y-5 pt-4 border-t border-[var(--workspace-border)]"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor={`${baseId}-workspaceName`}
                        className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1"
                      >
                        Workspace / Farm / Rabbitry Name
                      </label>
                      <input
                        id={`${baseId}-workspaceName`}
                        type="text"
                        value={workspaceName}
                        onChange={(e) => setWorkspaceName(e.target.value)}
                        placeholder="e.g. Copper Creek Rabbitry"
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm focus:border-[var(--workspace-sage)] transition-colors"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`${baseId}-breederName`}
                        className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1"
                      >
                        Breeder Name (for Pedigrees &amp; Showcase)
                      </label>
                      <input
                        id={`${baseId}-breederName`}
                        type="text"
                        value={breederName}
                        onChange={(e) => setBreederName(e.target.value)}
                        placeholder="e.g. Jane &amp; John Doe"
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm focus:border-[var(--workspace-sage)] transition-colors"
                      />
                    </div>
                  </div>

                  {/* Workspace / Rabbitry Logo */}
                  <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {safeBreederLogoDataUrl ? (
                          <img
                            src={safeBreederLogoDataUrl}
                            alt={`${workspaceName || 'Workspace'} logo`}
                            className="h-12 max-w-[120px] w-auto object-contain rounded-xl border border-[var(--workspace-border)] bg-white p-1 shrink-0"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-xl border border-dashed border-[var(--workspace-border)] bg-[var(--workspace-surface)] flex items-center justify-center shrink-0 text-[var(--workspace-muted)]">
                            <ImageIcon className="w-5 h-5" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                            Workspace Logo (Printed Pedigree Header)
                          </div>
                          <p className="text-[11px] text-[var(--workspace-muted)]">
                            Optional raster image (PNG/JPG/WebP) printed next to your workspace title on formal pedigrees &amp; PDFs.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={handleUploadBreederLogo}
                          className="sr-only"
                          aria-label="Upload workspace or rabbitry logo"
                        />
                        <button
                          type="button"
                          disabled={logoUploading}
                          onClick={() => logoInputRef.current?.click()}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          {logoUploading ? 'Optimizing...' : breederLogoDataUrl ? 'Change Logo' : 'Upload Logo'}
                        </button>
                        {breederLogoDataUrl && (
                          <button
                            type="button"
                            onClick={handleClearBreederLogo}
                            aria-label="Remove workspace logo"
                            className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-danger)]/10 text-xs font-medium text-[var(--workspace-danger)] inline-flex items-center gap-1 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                    {logoError && (
                      <p role="alert" className="text-[11px] text-[var(--workspace-danger)]">
                        {logoError}
                      </p>
                    )}
                  </div>

                  {/* Optional Contact, Address & Local Privacy */}
                  <div className="p-4 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3.5">
                    <div>
                      <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                        Workspace Contact &amp; Address Info (Optional)
                      </div>
                      <p className="text-[11px] text-[var(--workspace-muted)] mt-0.5 leading-relaxed">
                        Used to populate printed pedigree headers/footers, upcoming local weather forecasts,
                        and ARBA / BRC registry formats, as well as exported buyer stock catalogs.
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl border border-[var(--workspace-sage)]/50 bg-[var(--workspace-sage-tint)]/45 flex items-start gap-2.5 text-[11px] text-[var(--workspace-ink)]">
                      <ShieldCheck
                        className="w-4 h-4 text-[var(--workspace-sage)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        <strong>100% Local Privacy:</strong> Stored strictly inside your private local browser database
                        — never uploaded to remote servers. Appears only on documents or catalogs you explicitly export.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`${baseId}-breederAddress`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Street Address
                        </label>
                        <input
                          id={`${baseId}-breederAddress`}
                          type="text"
                          placeholder="e.g. 1420 Meadow Lane"
                          value={breederAddress}
                          onChange={(e) => setBreederAddress(e.target.value)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`${baseId}-breederLocation`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          City / State / Region
                        </label>
                        <input
                          id={`${baseId}-breederLocation`}
                          type="text"
                          placeholder="e.g. Willamette Valley, OR"
                          value={breederLocation}
                          onChange={(e) => setBreederLocation(e.target.value)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor={`${baseId}-breederZip`}
                            className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                          >
                            ZIP / Postal Code
                          </label>
                          <input
                            id={`${baseId}-breederZip`}
                            type="text"
                            placeholder="e.g. 97301"
                            value={breederZip}
                            onChange={(e) => setBreederZip(e.target.value)}
                            className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`${baseId}-breederCountry`}
                            className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                          >
                            Country
                          </label>
                          <input
                            id={`${baseId}-breederCountry`}
                            type="text"
                            placeholder="e.g. USA / UK"
                            value={breederCountry}
                            onChange={(e) => setBreederCountry(e.target.value)}
                            className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor={`${baseId}-breederPhone`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Phone Number
                        </label>
                        <input
                          id={`${baseId}-breederPhone`}
                          type="tel"
                          placeholder="(555) 123-4567"
                          value={breederPhone}
                          onChange={(e) => setBreederPhone(e.target.value)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`${baseId}-breederEmail`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Inquiry Email
                        </label>
                        <input
                          id={`${baseId}-breederEmail`}
                          type="email"
                          placeholder="breeder@example.com"
                          value={breederEmail}
                          onChange={(e) => setBreederEmail(e.target.value)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`${baseId}-breederWebsite`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Website / Public Link
                        </label>
                        <input
                          id={`${baseId}-breederWebsite`}
                          type="text"
                          placeholder="https://myrabbitry.github.io"
                          value={breederWebsite}
                          onChange={(e) => setBreederWebsite(e.target.value)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`${baseId}-showcaseTagline`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Showcase Tagline / Pickup Terms
                        </label>
                        <input
                          id={`${baseId}-showcaseTagline`}
                          type="text"
                          placeholder="e.g. Registered breeding stock · Local pickup &amp; show transport available"
                          value={showcaseTagline}
                          onChange={(e) => setShowcaseTagline(e.target.value)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* -----------------------------------------------------------------------
                SUBUNIT 2: Species & Pedigree Standards (Default: Collapsed)
                Merged: Species & Workspace Setup + Units, Currency & Pedigree Standards
               ----------------------------------------------------------------------- */}
            <section
              id={`${baseId}-section-species_standards`}
              aria-labelledby={`${baseId}-heading-species_standards`}
              className="scroll-mt-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.species_standards}
                aria-controls={`${baseId}-panel-species_standards`}
                onClick={() => toggleSubunit('species_standards')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-heading-species_standards`}
                      className="font-display text-lg font-bold text-[var(--workspace-ink)] flex items-center gap-2"
                    >
                      <Sparkles className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                      <span>Species, Workspace &amp; Pedigree Standards</span>
                    </h2>
                    <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                      {defaultSpecies} · {WEIGHT_UNIT_LABELS[preferredUnit]} · {currencyCode} ·{' '}
                      {defaultGenerations} Gen
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Primary species, startup landing, view options, weight units, currency, and chart depth
                  </p>
                </div>
                <span className="inline-flex items-center shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-1">
                  {subunitOpen.species_standards ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.species_standards && (
                <div
                  id={`${baseId}-panel-species_standards`}
                  className="space-y-5 pt-4 border-t border-[var(--workspace-border)]"
                >
                  {/* Subsection A: Species & Startup Workspace */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--workspace-muted)]">
                        Species &amp; Startup Workspace
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowCustomSpeciesModal(true)}
                        className="min-h-[34px] px-3 py-1 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shadow-2xs hover:opacity-95"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add Custom Livestock</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor={`${baseId}-defaultSpecies`}
                          className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1"
                        >
                          Default Primary Species
                        </label>
                        <select
                          id={`${baseId}-defaultSpecies`}
                          value={defaultSpecies}
                          onChange={(e) => setDefaultSpecies(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-medium"
                        >
                          {speciesProfiles.map((sp) => (
                            <option key={sp.id} value={sp.name}>
                              {sp.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`${baseId}-pinnedLandingSpecies`}
                          className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1"
                        >
                          Pinned Startup Landing Page
                        </label>
                        <select
                          id={`${baseId}-pinnedLandingSpecies`}
                          value={pinnedLandingSpecies}
                          onChange={(e) => setPinnedLandingSpecies(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-medium"
                        >
                          <option value="">All-Species Workspace Home Page (Summary Cards)</option>
                          {speciesProfiles.map((sp) => (
                            <option key={sp.id} value={sp.name}>
                              Open Directly Inside {sp.name} Workspace Hub
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Configured Species Overview Badges */}
                    <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2">
                      <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                        Configured Species Profiles ({speciesProfiles.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {speciesProfiles.map((sp) => (
                          <span
                            key={sp.id}
                            className="px-2.5 py-1 rounded-xl text-xs font-medium bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[var(--workspace-ink)]"
                          >
                            {sp.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Workspace View Options */}
                    <div className="space-y-2.5 text-xs">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showHomeSummaryGrid}
                          onChange={(e) => setShowHomeSummaryGrid(e.target.checked)}
                          className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                        />
                        <span className="text-[var(--workspace-ink)]">
                          Show condensed 4-square summary strip on Home and Species pages
                        </span>
                      </label>

                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={enableJudgeNotebook}
                          onChange={(e) => setEnableJudgeNotebook(e.target.checked)}
                          className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                        />
                        <span className="text-[var(--workspace-ink)]">
                          Enable The Judge&apos;s Notebook (show judge bids, contracts, club directory &amp; travel expenses module)
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Subsection B: Units, Currency & Pedigree Standards */}
                  <div className="pt-4 border-t border-[var(--workspace-border)] space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--workspace-muted)]">
                      Units, Currency &amp; Pedigree Standards
                    </h3>

                    {/* Default Weight Unit */}
                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-[var(--workspace-ink)]">
                        Default Weight Display Unit
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(
                          [
                            ['lbs_oz', 'Pounds & Oz'],
                            ['lbs', 'Decimal Pounds'],
                            ['kg', 'Kilograms (Metric)'],
                            ['grams', 'Grams (Metric)'],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            aria-pressed={preferredUnit === val}
                            onClick={() => setPreferredUnit(val)}
                            className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                              preferredUnit === val
                                ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] border-transparent shadow-2xs'
                                : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Currency */}
                      <div>
                        <label
                          htmlFor={`${baseId}-currencyCode`}
                          className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1"
                        >
                          Report Currency
                        </label>
                        <select
                          id={`${baseId}-currencyCode`}
                          value={currencyCode}
                          onChange={(e) => setCurrencyCode(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono"
                        >
                          <option value="USD">USD ($)</option>
                          <option value="CAD">CAD (CA$)</option>
                          <option value="GBP">GBP (£)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="AUD">AUD (A$)</option>
                          <option value="NZD">NZD (NZ$)</option>
                        </select>
                      </div>

                      {/* Pedigree Depth */}
                      <div>
                        <span className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1">
                          Default Pedigree Depth
                        </span>
                        <div className="grid grid-cols-4 gap-1.5">
                          {([3, 4, 5, 6] as const).map((g) => (
                            <button
                              key={g}
                              type="button"
                              aria-pressed={defaultGenerations === g}
                              onClick={() => setDefaultGenerations(g)}
                              className={`min-h-[42px] px-2 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                                defaultGenerations === g
                                  ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] border-transparent shadow-2xs'
                                  : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                              }`}
                            >
                              {g} Gen
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Pedigree Print Photo Toggle */}
                    <div className="pt-2 border-t border-[var(--workspace-border)] text-xs">
                      <label className="flex items-center gap-2.5 cursor-pointer flex-wrap">
                        <input
                          type="checkbox"
                          checked={includePhotoOnPedigree}
                          onChange={(e) => setIncludePhotoOnPedigree(e.target.checked)}
                          className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                        />
                        <span className="text-[var(--workspace-ink)]">
                          Include animal&apos;s primary photo on printed .HTM / PDF pedigrees
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* -----------------------------------------------------------------------
                SUBUNIT 5: Device Storage, Photos & Memory (Default: Collapsed)
               ----------------------------------------------------------------------- */}
            <section
              id={`${baseId}-section-storage_memory`}
              aria-labelledby={`${baseId}-heading-storage_memory`}
              className="scroll-mt-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.storage_memory}
                aria-controls={`${baseId}-panel-storage_memory`}
                onClick={() => toggleSubunit('storage_memory')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-heading-storage_memory`}
                      className="font-display text-lg font-bold text-[var(--workspace-ink)] flex items-center gap-2"
                    >
                      <HardDrive className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                      <span>Device Storage, Photos &amp; Memory</span>
                    </h2>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
                      {storageQuotaSummary} · {allPhotos.length} photo{allPhotos.length === 1 ? '' : 's'} ·{' '}
                      {IMAGE_OPTIMIZATION_PRESETS[imageOptimizationPreset].shortBadge}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Storage quotas, photo compression presets, OPFS archive offload, and device tier
                  </p>
                </div>
                <span className="inline-flex items-center shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-1">
                  {subunitOpen.storage_memory ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.storage_memory && (
                <div
                  id={`${baseId}-panel-storage_memory`}
                  className="space-y-5 pt-4 border-t border-[var(--workspace-border)]"
                >
                  {/* Storage Quota Meter */}
                  {storageStatus && storageStatus.supported && (
                    <div className="p-4 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--workspace-ink)]">
                          <HardDrive className="w-4 h-4 text-[var(--workspace-slate)]" aria-hidden="true" />
                          <span>On-Device Storage Quota</span>
                          {storageStatus.persisted ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] border border-[var(--workspace-sage)]/40">
                              Protected
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] border border-[var(--workspace-border)]">
                              Standard
                            </span>
                          )}
                        </span>
                        <span className="font-mono tabular-nums text-[11px] text-[var(--workspace-muted)]">
                          {storageStatus.quotaBytes > 0
                            ? `${formatByteSizePure(storageStatus.usageBytes)} / ${formatByteSizePure(storageStatus.quotaBytes)} (${storageStatus.percentUsed}%)`
                            : `${formatByteSizePure(storageStatus.usageBytes)} used`}
                        </span>
                      </div>

                      {storageStatus.quotaBytes > 0 && (
                        <div
                          className="h-2 rounded-full bg-[var(--workspace-subtle)] overflow-hidden"
                          role="progressbar"
                          aria-label="Browser storage quota usage"
                          aria-valuenow={Math.round(storageStatus.percentUsed)}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            style={{ width: `${Math.max(1, Math.min(100, storageStatus.percentUsed))}%` }}
                            className={`h-full rounded-full transition-all ${
                              storageStatus.percentUsed >= 90
                                ? 'bg-[var(--workspace-danger)]'
                                : storageStatus.percentUsed >= 75
                                  ? 'bg-[var(--workspace-terracotta)]'
                                  : 'bg-[var(--workspace-sage)]'
                            }`}
                          />
                        </div>
                      )}

                      {storageStatus.percentUsed >= 75 && (
                        <p className="text-[11px] text-[var(--workspace-terracotta)] font-medium">
                          Storage is above {Math.round(storageStatus.percentUsed)}% of quota. Consider
                          exporting a Complete .ZIP backup or choosing a smaller photo optimization preset.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Photo Compression Profile */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor={`${baseId}-imageOptimizationPreset`}
                        className="block text-xs font-semibold text-[var(--workspace-ink)]"
                      >
                        Image Optimization Profile
                      </label>
                      <span className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]">
                        {allPhotos.length} photo{allPhotos.length === 1 ? '' : 's'} ·{' '}
                        {formatByteSizePure(totalStoredPhotoBytes)}
                        {totalPhotoSavingsPct > 0 ? ` (-${totalPhotoSavingsPct}% saved)` : ''}
                      </span>
                    </div>

                    <select
                      id={`${baseId}-imageOptimizationPreset`}
                      value={imageOptimizationPreset}
                      onChange={(e) =>
                        setImageOptimizationPreset(e.target.value as ImageOptimizationPresetId)
                      }
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-medium"
                    >
                      {Object.values(IMAGE_OPTIMIZATION_PRESETS).map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {preset.shortBadge} — {preset.typicalSizeHint}
                        </option>
                      ))}
                    </select>

                    <p className="text-[11px] text-[var(--workspace-muted)]">
                      {IMAGE_OPTIMIZATION_PRESETS[imageOptimizationPreset].description}
                    </p>

                    <ImageCompressionNotice />
                  </div>

                  {/* OPFS Retired Animals Auto-Offload */}
                  <div className="pt-2 border-t border-[var(--workspace-border)] text-xs">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoOffloadRetiredToOpfs}
                        disabled={!opfsSupported}
                        onChange={(e) => setAutoOffloadRetiredToOpfs(e.target.checked)}
                        className="w-4 h-4 mt-0.5 accent-[var(--workspace-sage)] rounded shrink-0"
                      />
                      <span>
                        <span className="font-medium text-[var(--workspace-ink)] block">
                          Auto-offload Sold &amp; Deceased animals to OPFS /archives
                        </span>
                        <span className="text-[11px] text-[var(--workspace-muted)] block mt-0.5">
                          Offloads heavy animal photos &amp; care logs to local filesystem archives to reduce active RAM usage while keeping all lineage data intact.
                        </span>
                      </span>
                    </label>
                  </div>

                  {/* Device Capability & Tier Governor */}
                  {deviceCapability && (
                    <div className="pt-2 border-t border-[var(--workspace-border)]">
                      <DeviceCapabilityCard
                        location="settings"
                        controller={deviceCapability}
                        settings={settings}
                        totalWorkspaceRecords={totalWorkspaceRecords}
                        onApplyLowMemorySettings={(patch) => onUpdateSettings(patch)}
                      />
                    </div>
                  )}
                </div>
              )}
            </section>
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

            {/* -----------------------------------------------------------------------
                SUBUNIT 4: Calendar Integration & Task Alarms (Default: Collapsed)
               ----------------------------------------------------------------------- */}
            {calendarModuleEnabled && (
            <section
              id={`${baseId}-section-calendar`}
              aria-labelledby={`${baseId}-heading-calendar`}
              className="scroll-mt-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.calendar}
                aria-controls={`${baseId}-panel-calendar`}
                onClick={() => toggleSubunit('calendar')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-heading-calendar`}
                      className="font-display text-lg font-bold text-[var(--workspace-ink)] flex items-center gap-2"
                    >
                      <CalendarPlus className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                      <span>Calendar Integration &amp; Task Alarms</span>
                    </h2>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
                      {calendarSync.reminderTimeLocal} ·{' '}
                      {calendarSync.alarmEnabled
                        ? `${selectedAlarmOffsets.length} alarm${selectedAlarmOffsets.length === 1 ? '' : 's'}`
                        : 'Alarms off'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Sync task reminders to Google Calendar, desktop apps, or offline .ICS files
                  </p>
                </div>
                <span className="inline-flex items-center shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-1">
                  {subunitOpen.calendar ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.calendar && (
                <div
                  id={`${baseId}-panel-calendar`}
                  className="space-y-5 pt-4 border-t border-[var(--workspace-border)]"
                >
                  {/* Delivery Modes */}
                  <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-xs">
                    <div className="font-semibold text-[var(--workspace-ink)]">
                      Calendar Destination Mode
                    </div>

                    <div className="space-y-2">
                      {(
                        [
                          {
                            id: 'google_calendar' as CalendarDeliveryMode,
                            title: 'Google Calendar Web Links + .ICS Fallback',
                            desc: 'Preview chores with quick online event links, and automatically fall back to offline .ICS files.',
                          },
                          {
                            id: 'external_app_or_ics' as CalendarDeliveryMode,
                            title: 'External / Desktop Calendar App (Outlook, Apple, Android)',
                            desc: 'Hands off .ICS directly to your device calendar app without requiring cloud connections.',
                          },
                          {
                            id: 'offline_ics' as CalendarDeliveryMode,
                            title: 'Offline .ICS File Download Only',
                            desc: 'Always download standard .ICS calendar files locally with zero external accounts.',
                          },
                        ] as const
                      ).map((mode) => (
                        <label
                          key={mode.id}
                          className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                            calendarSync.deliveryMode === mode.id
                              ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]/45'
                              : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)]'
                          }`}
                        >
                          <input
                            type="radio"
                            name="calendar-delivery-mode"
                            checked={calendarSync.deliveryMode === mode.id}
                            onChange={() => updateCalendarSync({ deliveryMode: mode.id })}
                            className="w-4 h-4 mt-0.5 accent-[var(--workspace-sage)] shrink-0"
                          />
                          <span>
                            <span className="font-semibold text-[var(--workspace-ink)] block">
                              {mode.title}
                            </span>
                            <span className="text-[11px] text-[var(--workspace-muted)] block mt-0.5">
                              {mode.desc}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>

                    <div className="mt-2 p-3.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-2.5">
                      <div className="text-[11px] font-semibold text-[var(--workspace-ink)]">
                        Calendar import codes
                      </div>
                      <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                        Two or three letters or numbers per species, so an entry like{' '}
                        <code>RAB - bred Buck x Dam</code> knows which species it belongs to. Case never
                        matters, and a code can only belong to one species.
                      </p>
                      <div className="space-y-1.5">
                        {speciesProfiles.map((sp) => {
                          const draft =
                            speciesCodeDrafts[sp.name] ?? speciesCodeFor(calendarImport, sp.name);
                          const cleaned = normalizeSpeciesCalendarCode(draft);
                          const owner = cleaned
                            ? speciesClaimingCode(calendarImport, cleaned, sp.name)
                            : null;
                          return (
                            <div key={sp.name} className="flex items-center gap-2">
                              <label
                                htmlFor={`species-code-${sp.id}`}
                                className="flex-1 text-xs text-[var(--workspace-ink)]"
                              >
                                {sp.name}
                              </label>
                              <input
                                id={`species-code-${sp.id}`}
                                aria-label={`${sp.name} calendar code`}
                                type="text"
                                maxLength={3}
                                value={draft}
                                onChange={(e) =>
                                  setSpeciesCodeDrafts((current) => ({
                                    ...current,
                                    [sp.name]: e.target.value.toUpperCase(),
                                  }))
                                }
                                onBlur={() => {
                                  onUpdateSettings(
                                    {
                                      calendarImport: withSpeciesCalendarCode(
                                        calendarImport,
                                        sp.name,
                                        draft
                                      ),
                                    },
                                    { silent: true }
                                  );
                                  setSpeciesCodeDrafts((current) => {
                                    const next = { ...current };
                                    delete next[sp.name];
                                    return next;
                                  });
                                }}
                                placeholder="RAB"
                                className="w-20 min-h-[36px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-mono uppercase"
                              />
                              {owner && (
                                <span className="text-[11px] text-[var(--workspace-terracotta)]">
                                  Used by {owner}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <label className="text-[11px] text-[var(--workspace-muted)]">
                          Entries name animals by
                          <select
                            value={calendarImport.identifierField}
                            onChange={(e) =>
                              updateCalendarImport({
                                identifierField: e.target
                                  .value as CalendarImportSettings['identifierField'],
                              })
                            }
                            className="mt-1 w-full min-h-[36px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
                          >
                            <option value="name">Animal name</option>
                            <option value="tattoo">Number / tattoo</option>
                            <option value="full">Full name and number</option>
                          </select>
                        </label>
                        <label className="text-[11px] text-[var(--workspace-muted)]">
                          Pairing order
                          <select
                            value={calendarImport.pairOrder}
                            onChange={(e) =>
                              updateCalendarImport({
                                pairOrder: e.target.value as CalendarImportSettings['pairOrder'],
                              })
                            }
                            className="mt-1 w-full min-h-[36px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
                          >
                            <option value="either">Either — read the sexes</option>
                            <option value="sire-first">Sire first</option>
                            <option value="dam-first">Dam first</option>
                          </select>
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() => openCalendarImport()}
                        className="inline-flex items-center min-h-[40px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-semibold"
                      >
                        Review a calendar file (.ics)…
                      </button>

                      <div className="mt-1.5 rounded-lg border border-dashed border-[var(--workspace-border)] p-2.5 space-y-1.5">
                        <div className="text-[11px] font-semibold text-[var(--workspace-ink)]">
                          Test the import
                        </div>
                        <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                          Loads a small sample calendar built from your own herd — one pairing that
                          matches, one misspelt name, one entry under an unknown code and one that is
                          not a pairing — so you can walk the whole review without a file. Nothing is
                          saved.
                        </p>
                        <button
                          type="button"
                          onClick={startSampleCalendarImport}
                          className="inline-flex items-center min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-semibold"
                        >
                          Load the sample calendar
                        </button>
                      </div>
                    </div>

                    <CalendarImportModal
                      open={calendarImportOpen}
                      onClose={() => {
                        setCalendarImportOpen(false);
                        setCalendarImportSample(undefined);
                      }}
                      speciesProfiles={speciesProfiles}
                      animals={snapshot.animals}
                      settings={calendarImport}
                      initialIcsText={calendarImportSample}
                    />

                    {calendarSync.deliveryMode === 'google_calendar' && (
                      <div className="mt-2 p-3.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-3">
                        {!googleAuthConnected ? (
                          <div className="space-y-2.5">
                            <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                              Connect your own Google account. There is no Firebase, no server and no
                              background sync: nothing leaves this device until you press a button, and
                              the offline .ics file and calendar links below keep working whether or
                              not you ever connect.
                            </p>
                            <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                              What Google sees, only when you send or fetch: the chore titles, dates and
                              reminders you send, and your calendar list. That happens under your own
                              account — the consent is yours to give, the token stays in this tab, and
                              signing out forgets it.
                            </p>
                            {shippedGoogleClientId ? (
                              <p className="text-[11px] font-semibold text-[var(--workspace-ink)]">
                                This build ships its own Google client — press Connect and pick your
                                account. You never need to find or paste a key.
                              </p>
                            ) : (
                              <>
                                <label
                                  htmlFor="google-oauth-client-id"
                                  className="text-[11px] font-semibold text-[var(--workspace-ink)] block"
                                >
                                  Google OAuth Client ID (Web application)
                                </label>
                                <input
                                  id="google-oauth-client-id"
                                  type="text"
                                  value={calendarSync.googleCalendarOAuthClientId}
                                  onChange={(e) =>
                                    updateCalendarSync({ googleCalendarOAuthClientId: e.target.value })
                                  }
                                  placeholder="1234-abcd.apps.googleusercontent.com"
                                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
                                />
                                <p className="text-[11px] text-[var(--workspace-muted)]">
                                  Only a build without a shipped client needs this.
                                </p>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                void connectGoogleCalendarNow(
                                  calendarSync.googleCalendarOAuthClientId || undefined
                                )
                              }
                              disabled={
                                googleSyncBusy ||
                                (!calendarSync.googleCalendarOAuthClientId.trim() &&
                                  !shippedGoogleClientId)
                              }
                              className="inline-flex items-center min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-50"
                            >
                              Connect Google Calendar
                            </button>
                            <details className="pt-1 border-t border-[var(--workspace-border)]">
                              <summary className="text-[11px] font-semibold text-[var(--workspace-ink)] cursor-pointer">
                                Advanced: paste a short-lived access token
                              </summary>
                              <div className="mt-1.5 space-y-1.5">
                                <p className="text-[11px] text-[var(--workspace-muted)]">
                                  For a wrapped build whose origin cannot complete the redirect.
                                </p>
                                <input
                                  id="google-access-token"
                                  type="text"
                                  value={googleTokenDraft}
                                  onChange={(e) => setGoogleTokenDraft(e.target.value)}
                                  placeholder="ya29.…"
                                  aria-label="Google access token"
                                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={() => void applyGoogleTokenDraft()}
                                  disabled={googleSyncBusy || !googleTokenDraft.trim()}
                                  className="inline-flex items-center min-h-[40px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-semibold disabled:opacity-50"
                                >
                                  Use access token
                                </button>
                              </div>
                            </details>
                            {googleEventsError && (
                              <p className="text-[11px] text-[var(--workspace-terracotta)]">
                                {googleEventsError}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--workspace-sage)]">
                                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>
                                  Connected{googleUserEmail ? ` as ${googleUserEmail}` : ' to Google Calendar'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {onRefreshGoogleCalendars && (
                                  <button
                                    type="button"
                                    onClick={() => void onRefreshGoogleCalendars()}
                                    disabled={googleSyncBusy}
                                    className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)]"
                                  >
                                    <RefreshCw className="w-3 h-3" aria-hidden="true" />
                                    Refresh
                                  </button>
                                )}
                                {onDisconnectGoogleCalendar && (
                                  <button
                                    type="button"
                                    onClick={() => void onDisconnectGoogleCalendar()}
                                    disabled={googleSyncBusy}
                                    className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)]"
                                  >
                                    <LogOut className="w-3 h-3" aria-hidden="true" />
                                    Sign out
                                  </button>
                                )}
                              </div>
                            </div>

                            {googleCalendars.length > 0 && (
                              <div className="space-y-1">
                                <label
                                  htmlFor="google-target-calendar"
                                  className="text-[11px] font-semibold text-[var(--workspace-ink)] block"
                                >
                                  Target Google Calendar
                                </label>
                                <select
                                  id="google-target-calendar"
                                  value={calendarSync.googleCalendarId}
                                  onChange={(e) => {
                                    const picked = googleCalendars.find((c) => c.id === e.target.value);
                                    updateCalendarSync({
                                      googleCalendarId: e.target.value,
                                      googleCalendarName: picked?.summary || 'Google Calendar',
                                    });
                                  }}
                                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
                                >
                                  {googleCalendars.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.summary}
                                      {c.primary ? ' (Primary)' : ''}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            <div className="pt-2 border-t border-[var(--workspace-border)] space-y-2">
                              <button
                                type="button"
                                onClick={() => void readUpcomingGoogleEvents()}
                                disabled={googleEventsBusy}
                                className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
                              >
                                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                                {googleEventsBusy ? 'Reading Google Calendar…' : 'Fetch next 14 days'}
                              </button>
                              {googleEventsError && (
                                <p className="text-[11px] text-[var(--workspace-terracotta)]">
                                  {googleEventsError}
                                </p>
                              )}
                              {googleEvents.length > 0 && (
                                <ul className="space-y-1 text-[11px] text-[var(--workspace-muted)] max-h-40 overflow-y-auto">
                                  {googleEvents.map((event) => (
                                    <li
                                      key={event.id}
                                      className="flex items-center justify-between gap-2"
                                    >
                                      <span className="truncate text-[var(--workspace-ink)]">
                                        {event.summary}
                                      </span>
                                      <span className="font-mono tabular-nums shrink-0">
                                        {event.allDay
                                          ? event.startIso
                                          : event.startIso.slice(0, 16).replace('T', ' ')}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Automatic Task Dispatch Toggles */}
                  <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3 text-xs">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={calendarSync.autoAddNewTasks}
                        onChange={(e) => updateCalendarSync({ autoAddNewTasks: e.target.checked })}
                        className="w-4 h-4 mt-0.5 accent-[var(--workspace-sage)] shrink-0 rounded"
                      />
                      <span>
                        <span className="font-semibold text-[var(--workspace-ink)] block">
                          Automatically send newly added tasks to calendar
                        </span>
                        <span className="text-[11px] text-[var(--workspace-muted)] block mt-0.5">
                          New dated chores use your selected calendar mode above.
                        </span>
                      </span>
                    </label>

                    <div className="pl-6 space-y-2 border-l-2 border-[var(--workspace-border)]">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={calendarSync.includeBreedingTasks}
                          onChange={(e) =>
                            updateCalendarSync({ includeBreedingTasks: e.target.checked })
                          }
                          className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                        />
                        <span>Include chores auto-generated from new breeding events</span>
                      </label>

                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={calendarSync.includeManualTasks}
                          onChange={(e) =>
                            updateCalendarSync({ includeManualTasks: e.target.checked })
                          }
                          className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                        />
                        <span>Include manually created chores</span>
                      </label>
                    </div>
                  </div>

                  {/* Time & Multi-Alarm Lead Times */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1.5">
                      <label
                        htmlFor="calendar-reminder-time"
                        className="font-semibold text-[var(--workspace-ink)] block"
                      >
                        Scheduled local time on due date
                      </label>
                      <input
                        id="calendar-reminder-time"
                        type="time"
                        value={calendarSync.reminderTimeLocal}
                        onChange={(e) =>
                          updateCalendarSync({
                            reminderTimeLocal: e.target.value || '08:00',
                          })
                        }
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-sm font-mono"
                      />
                      <p className="text-[11px] text-[var(--workspace-muted)]">
                        Uses your device clock (30-minute chore block).
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5">
                      <label className="flex items-center gap-2 cursor-pointer font-semibold text-[var(--workspace-ink)]">
                        <input
                          type="checkbox"
                          checked={calendarSync.alarmEnabled}
                          onChange={(e) => updateCalendarSync({ alarmEnabled: e.target.checked })}
                          className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                        />
                        <Bell className="w-3.5 h-3.5 text-[var(--workspace-terracotta)]" aria-hidden="true" />
                        <span>Include alarm notifications</span>
                      </label>

                      <div
                        role="group"
                        aria-label="Alarm lead times before scheduled task"
                        className="grid grid-cols-2 gap-1.5"
                      >
                        {CALENDAR_ALARM_LEAD_OPTIONS.map((opt) => {
                          const checked = selectedAlarmOffsets.includes(opt.minutes);
                          return (
                            <label
                              key={opt.minutes}
                              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] transition-colors ${
                                !calendarSync.alarmEnabled
                                  ? 'opacity-50 cursor-not-allowed bg-[var(--workspace-surface)] border-[var(--workspace-border)]'
                                  : checked
                                  ? 'cursor-pointer bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] font-semibold text-[var(--workspace-ink)]'
                                  : 'cursor-pointer bg-[var(--workspace-surface)] border-[var(--workspace-border)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={!calendarSync.alarmEnabled}
                                onChange={() => toggleAlarmOffset(opt.minutes)}
                                className="w-3.5 h-3.5 accent-[var(--workspace-sage)] shrink-0 rounded"
                              />
                              <span className="truncate">{opt.label}</span>
                            </label>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-[var(--workspace-muted)]">
                        {formatCalendarAlarmSummary(calendarSync)}
                      </p>
                    </div>
                  </div>

                  {/* Task Naming & Live Preview */}
                  <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-xs">
                    <div className="font-semibold text-[var(--workspace-ink)]">
                      Task Naming Conventions
                    </div>

                    <div className="space-y-2">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={calendarSync.includeAnimalName}
                          onChange={(e) => updateCalendarSync({ includeAnimalName: e.target.checked })}
                          className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                        />
                        <span>Include animal name in titles (uncheck to show ID only)</span>
                      </label>

                      <div className="pl-6 border-l-2 border-[var(--workspace-border)]">
                        <label
                          className={`flex items-center gap-2.5 ${
                            calendarSync.includeAnimalName
                              ? 'cursor-pointer'
                              : 'opacity-50 cursor-not-allowed'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={calendarSync.includeAnimalPrefix}
                            disabled={!calendarSync.includeAnimalName}
                            onChange={(e) =>
                              updateCalendarSync({ includeAnimalPrefix: e.target.checked })
                            }
                            className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                          />
                          <span>Include configured species / herd prefix</span>
                        </label>
                      </div>
                    </div>

                    {/* Live Preview Box */}
                    <div className="p-3 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[11px] space-y-1">
                      {(() => {
                        const activeSp = speciesProfiles.find(
                          (sp) => sp.name.toLowerCase() === activeSpeciesName.toLowerCase()
                        );
                        const spLabel = activeSp?.name || activeSpeciesName || 'Rabbit';
                        const samplePrefix = (activeSp?.defaultAnimalPrefix || '').trim() || 'Copper Creek';
                        const sampleDam = !calendarSync.includeAnimalName
                          ? 'NZR-102'
                          : calendarSync.includeAnimalPrefix
                            ? `${samplePrefix} Briar`
                            : 'Briar';
                        const sampleSire = !calendarSync.includeAnimalName
                          ? 'NZR-051'
                          : calendarSync.includeAnimalPrefix
                            ? `${samplePrefix} Marshal`
                            : 'Marshal';
                        const appSample = `Palpation Check: ${sampleDam} (× ${sampleSire})`;
                        return (
                          <>
                            <div>
                              <span className="text-[var(--workspace-muted)] mr-1.5">App preview:</span>
                              <span className="font-mono text-[var(--workspace-ink)] font-semibold">
                                {appSample}
                              </span>
                            </div>
                            <div>
                              <span className="text-[var(--workspace-muted)] mr-1.5">Calendar preview:</span>
                              <span className="font-mono text-[var(--workspace-ink)] font-semibold">
                                {`${appSample} [${spLabel}]`}
                              </span>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Bulk Export Tasks Button */}
                  {onExportTasksToCalendar && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--workspace-border)]">
                      <span className="text-[11px] text-[var(--workspace-muted)]">
                        {openDatedTasks.length} open dated {openDatedTasks.length === 1 ? 'task' : 'tasks'} available
                      </span>
                      <button
                        type="button"
                        disabled={openDatedTasks.length === 0}
                        onClick={() => onExportTasksToCalendar(openDatedTasks, 'open-pedigree-tasks')}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold disabled:opacity-50 transition-colors"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          Export {openDatedTasks.length} Open Tasks (.ICS)
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
            )}

            {/* -----------------------------------------------------------------------
                SUBUNIT 6: Backup, Sync, Install & Shortcuts (Default: Collapsed)
                Merged: Backup/Sync/Install + Keyboard Navigation Shortcuts
                (Duplicate Prompts/About/Developer/Help cards removed — unified in Top Unit)
               ----------------------------------------------------------------------- */}
            <section
              id={`${baseId}-section-backup_install_shortcuts`}
              aria-labelledby={`${baseId}-heading-backup_install_shortcuts`}
              className="scroll-mt-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.backup_install_shortcuts}
                aria-controls={`${baseId}-panel-backup_install_shortcuts`}
                onClick={() => toggleSubunit('backup_install_shortcuts')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-heading-backup_install_shortcuts`}
                      className="font-display text-lg font-bold text-[var(--workspace-ink)] flex items-center gap-2"
                    >
                      <FolderSync className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                      <span>Backup, Sync, Install &amp; Shortcuts</span>
                    </h2>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
                      {totalVaultCount} vault snapshot{totalVaultCount === 1 ? '' : 's'}
                      {smartInstallEnv.kind !== 'hidden' ? ' · Install available' : ''} · 10 shortcuts
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Multi-device transfer status, offline Home Screen setup, and keyboard shortcuts
                  </p>
                </div>
                <span className="inline-flex items-center shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-1">
                  {subunitOpen.backup_install_shortcuts ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.backup_install_shortcuts && (
                <div
                  id={`${baseId}-panel-backup_install_shortcuts`}
                  className="space-y-5 pt-4 border-t border-[var(--workspace-border)]"
                >
                  {/* Subsection A: Backup, Sync & Health Library */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--workspace-muted)]">
                        Backup, Sync &amp; Health Library
                      </h3>
                      <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                        {totalVaultCount} local vault snapshot{totalVaultCount === 1 ? '' : 's'}
                      </span>
                    </div>

                    {/* Multi-Device Sync Preview Notice */}
                    {(peerSyncModuleEnabled || cloudFoldersEnabled) && (
                    <div className="p-3.5 rounded-2xl border border-[var(--workspace-terracotta)]/40 bg-[var(--workspace-terracotta-tint)]/40 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-semibold text-[var(--workspace-ink)] flex items-center gap-1.5">
                          <FolderSync className="w-3.5 h-3.5 text-[var(--workspace-terracotta)]" aria-hidden="true" />
                          <span>Peer Sync &amp; Cloud Folders (Preview)</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] border border-[var(--workspace-terracotta)]/50">
                          Experimental
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                        Direct peer delta syncing and cloud folder previews are experimental. For reliable cross-device transfers today, export a full <strong>.ZIP</strong> or <strong>.JSON</strong> backup in the Hub.
                      </p>
                    </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      {onOpenImportExportHub && (
                        <button
                          type="button"
                          onClick={() => onOpenImportExportHub('backup')}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Open Backup &amp; Export Hub</span>
                        </button>
                      )}
                      {isAppRouteEnabled('healthReference') && onOpenHealthReference && (
                        <button
                          type="button"
                          onClick={() => onOpenHealthReference('all')}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5"
                        >
                          <HeartPulse className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                          <span>Health Wikis &amp; Vet PDFs</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Subsection B: Smart Home Screen Install Card */}
                  {smartInstallEnv.kind !== 'hidden' && (
                    <div className="pt-4 border-t border-[var(--workspace-border)] space-y-3 text-xs">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--workspace-muted)]">
                        Offline App Installation
                      </h3>

                      <div className="p-4 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-semibold text-[var(--workspace-ink)]">
                            <Smartphone className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                            <span>Install App to Home Screen (Offline Mode)</span>
                          </div>
                          {smartInstallEnv.kind === 'chromium' && canPromptInstall && (
                            <button
                              type="button"
                              onClick={() => void promptInstall()}
                              className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold whitespace-nowrap hover:opacity-95 shadow-2xs"
                            >
                              Install App Now
                            </button>
                          )}
                        </div>

                        {smartInstallEnv.kind === 'chromium' && (
                          <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                            {canPromptInstall ? (
                              <>
                                Your Chromium browser supports direct one-tap offline installation. Tap{' '}
                                <strong>Install App Now</strong> above for full-screen workspace mode and elevated storage protection.
                              </>
                            ) : (
                              <>
                                Use your browser address bar install icon or menu (&vellip;) &rarr;{' '}
                                <strong>Install App</strong> / <strong>Add to Home screen</strong> so Pedigree works reliably in Airplane Mode.
                              </>
                            )}
                          </p>
                        )}

                        {smartInstallEnv.kind === 'safari' && (
                          <div className="p-3 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-1.5 text-[11px] text-[var(--workspace-muted)]">
                            <div className="font-semibold text-[var(--workspace-ink)]">
                              {smartInstallEnv.isIos ? 'Safari on iPhone / iPad:' : 'Safari on macOS:'}
                            </div>
                            {smartInstallEnv.isIos ? (
                              <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                                <li>Tap the <strong className="text-[var(--workspace-ink)]">Share</strong> icon in the Safari toolbar.</li>
                                <li>Scroll and choose <strong className="text-[var(--workspace-ink)]">Add to Home Screen</strong>.</li>
                                <li>Launch from your Home Screen to prevent iOS 7-day storage purges.</li>
                              </ol>
                            ) : (
                              <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                                <li>Choose <strong className="text-[var(--workspace-ink)]">File &rarr; Add to Dock</strong>.</li>
                                <li>Launch from your Dock for a standalone offline app window.</li>
                              </ol>
                            )}
                          </div>
                        )}

                        {smartInstallEnv.kind === 'unsupported' && (
                          <div className="p-3 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-1 text-[11px] text-[var(--workspace-muted)]">
                            <div className="font-semibold text-[var(--workspace-ink)]">{smartInstallEnv.reason}</div>
                            <p>{smartInstallEnv.suggestion}</p>
                          </div>
                        )}

                        {smartInstallEnv.isAndroid && (
                          <div className="pt-2 border-t border-[var(--workspace-border)] flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] text-[var(--workspace-muted)]">
                              Prefer native Android APK with hardware printing?
                            </span>
                            <button
                              type="button"
                              onClick={openAndroidReleases}
                              className="min-h-[34px] px-3 py-1 rounded-xl bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] border border-[var(--workspace-sage)]/40 text-[11px] font-semibold inline-flex items-center gap-1.5"
                            >
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Android APK</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Subsection C: Keyboard Navigation Shortcuts */}
                  <div className="pt-4 border-t border-[var(--workspace-border)] space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--workspace-muted)] flex items-center gap-1.5">
                        <HelpCircle className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                        <span>Keyboard Navigation Shortcuts</span>
                      </h3>
                      <span className="text-[11px] text-[var(--workspace-muted)]">
                        Active when not editing fields
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {[
                        { key: 'H', label: 'All Species Home' },
                        { key: 'D', label: 'Species Dashboard' },
                        { key: 'R', label: 'Herd Registry' },
                        { key: 'B', label: 'Breeding Lab' },
                        { key: 'P', label: 'Pedigree Explorer' },
                        { key: 'G', label: "Judge's Notebook" },
                        { key: 'O', label: 'Reports' },
                        { key: 'I', label: 'Import/Export Hub' },
                        { key: 'S', label: 'Settings' },
                        { key: '?', label: 'Shortcuts Help' },
                      ].map((item) => (
                        <div
                          key={item.key}
                          className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                        >
                          <span className="text-[11px] text-[var(--workspace-ink)] font-medium truncate">
                            {item.label}
                          </span>
                          <kbd className="px-1.5 py-0.5 rounded bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-[10px] font-semibold shrink-0">
                            {item.key}
                          </kbd>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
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
