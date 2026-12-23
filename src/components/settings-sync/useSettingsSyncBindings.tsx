/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The settings screen's behaviour — its state, probes, locks, save notices and
 * handlers — lives here, so the screen below it is only a composition of the panels it renders.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597, the bindings hook behind `SettingsAndSyncScreen`.
 */

import {
  CalendarPlus,
  FolderSync,
  HardDrive,
  Palette,
  Settings,
  Sliders,
  Sparkles,
} from 'lucide-react';
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';

import {
  calculateSavingsPercent,
  ImageOptimizationPresetId,
} from '../../domain/imageOptimizationSpec';
import {
  CalendarSyncSettings,
  normalizeCalendarAlarmList,
  normalizeCalendarSyncSettings,
  normalizeCurrencyCode,
  WeightUnit,
  WorkspaceSettings,
  selectOpenTasks,
} from '../../domain/models';
import {
  CustomThemeColors,
  DEFAULT_WARM_THEME_COLORS,
} from '../../domain/themePalette';
import { sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';
import { localSaveNotice } from '../../app/localSaveNotice';
import { isAppRouteEnabled } from '@app/ModuleHider';

import { usePlatformBridge } from '@app/PlatformBridgeContext';

import {
  buildGoogleCalendarIcsExport,
  fetchAllGoogleCalendarData,
  fetchUpcomingGoogleCalendarEvents,
  getGoogleCalendarAccessToken,
  hasShippedGoogleCalendarClientId,
  setGoogleCalendarAccessToken,
  shareGoogleCalendarIcsFile,
  type GoogleCalendarEventRecord,
  type GoogleCalendarEventSummary,
} from '@app/pedigreeCalendarClient';
import type { CalendarImportSourceEvent } from '../CalendarImportModal';
import { buildCalendarImportBreedingWriter } from '../calendarImportWrite';
import {
  normalizeCalendarImportSettings,
} from '../../domain/calendarImportSettings';
import { getImageOptimizerPort } from '../../app/ports/imageOptimizer';
import {
  MANUAL_OFFLINE_LINK_MESSAGE,
  readStorageFullKnown,
  useConnectivityStatus,
  usePWAInstall,
} from '../../app/ports/storageProtection';
import type { SettingsAndSyncScreenProps, SettingsSectionId, SettingsSubunitId } from './settingsSyncTypes';
import {
  buildCalendarImportSample,
  calendarImportSampleGuidance,
} from '../../domain/calendarImportSample';
import {
  ANDROID_APK_RELEASES_URL,
  SETTINGS_SECTION_IDS,
  STORAGE_FULL_SETTINGS_SUMMARY,
  buildBackupInstallShortcutsLabels,
  createDefaultSubunitOpenMap,
  detectSmartInstallEnvironment,
} from './settingsSyncTypes';
import { isDesktopTauriShell } from '@engine/bridge/desktopBridgeAdapter';

function toGoogleEventSummaries(events: GoogleCalendarEventRecord[]): GoogleCalendarEventSummary[] {
  return events.map((event) => ({
    id: `${event.calendarId}:${event.id}`,
    summary: event.summary,
    startIso: event.allDay ? event.startDate || '' : event.startDateTime || '',
    endIso: event.allDay ? event.endDate || '' : event.endDateTime || '',
    allDay: event.allDay,
    htmlLink: event.htmlLink,
  }));
}

function formatGoogleCalendarError(err: unknown, fallback: string): string {
  const message = err instanceof Error ? err.message : fallback;
  if (message === 'GOOGLE_AUTH_EXPIRED')
    return 'The Google session expired; reconnect or paste a fresh access token.';
  if (/Google Calendar/.test(message))
    return `${message} Check your connection; try again.`;
  return message;
}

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
  const calendarSync = normalizeCalendarSyncSettings(settings.calendarSync);
  const shippedGoogleClientId = hasShippedGoogleCalendarClientId();
  // Calendar output is one module: hiding `ics-calendar` removes the integration & alarms subunit,
  // its jump link, the hand-off button and the cloud-side surfaces that only feed it.
  const calendarModuleEnabled = isAppRouteEnabled('ics-calendar');
  // Open task counts and calendar task export point at `tasks` records; hide them with it while
  // the calendar's own import, destination and alarm controls stay active.
  const tasksEnabled = isAppRouteEnabled('tasks');
  // The calendar review hands only the keeper's confirmed rows here. The shared writer saves the
  // animal a title names, then goes through the store's own cascade: the calendar entry's date is the
  // bred date, the title's verb is the status, the species profile's gestation sets the due date, and
  // a store refusal is not counted as created.
  const createCalendarBreedings = buildCalendarImportBreedingWriter({
    saveAnimal: saveCalendarAnimal,
    logBreedingWithCascade: writeCalendarBreeding,
  });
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
    setCalendarImportNotice('');
    setCalendarImportSample(icsText);
    setCalendarImportOpen(true);
  };

  /**
   * The walk-through calendar: built from this herd, so every row in the review is a real case. A
   * sample that cannot match is never built — the review opens and says what to set first, which is
   * the dead end this button used to walk a keeper into.
   */
  const startSampleCalendarImport = () => {
    const sample = buildCalendarImportSample({
      speciesProfiles,
      animals: snapshot.animals,
      settings: calendarImport,
    });
    if (sample.blocked) {
      openCalendarImport();
      setCalendarImportNotice(calendarImportSampleGuidance(sample.blocked));
      return;
    }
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
  // Set when the sample button was pressed in a state that cannot match; shown in the dialog.
  const [calendarImportNotice, setCalendarImportNotice] = useState('');
  const [calendarImportEvents, setCalendarImportEvents] = useState<
    CalendarImportSourceEvent[] | undefined
  >(undefined);
  // Code drafts are kept as typed so a single character is visible while it is being entered; the
  // settings update normalises (upper-case, 2–3 alphanumerics) when the field is left.
  const [googleEvents, setGoogleEvents] = useState<GoogleCalendarEventSummary[]>([]);
  const [googleEventsBusy, setGoogleEventsBusy] = useState(false);
  const [googleEventsError, setGoogleEventsError] = useState<string | null>(null);
  const [googleCalendarNotice, setGoogleCalendarNotice] = useState<string | null>(null);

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
      // Reported, not swallowed: the failure reaches the owner and the draft is kept.
      setGoogleEventsError(err instanceof Error ? err.message : 'That token could not be used. Paste a fresh token or reconnect.');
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
      setGoogleEventsError(formatGoogleCalendarError(err, 'Could not read Google Calendar.'));
    } finally {
      setGoogleEventsBusy(false);
    }
  };

  // Reviewing the fetched entries is click-only and offline: the events already in memory become
  // review rows through the same matcher an `.ics` file uses, and no request is made here.
  const reviewGoogleCalendarEventsFrom = (events: GoogleCalendarEventSummary[]) => {
    if (events.length === 0) return;
    setCalendarImportNotice('');
    setCalendarImportSample(undefined);
    setCalendarImportEvents(
      events.map((event) => ({
        id: event.id,
        summary: event.summary,
        dateIso: event.startIso,
        allDay: event.allDay,
      }))
    );
    setCalendarImportOpen(true);
  };

  const reviewGoogleCalendarEvents = () => reviewGoogleCalendarEventsFrom(googleEvents);

  const downloadGoogleCalendarIcs = async () => {
    const token = getGoogleCalendarAccessToken();
    if (!token) {
      setGoogleEventsError('Connect Google Calendar first.');
      return;
    }
    setGoogleEventsBusy(true);
    setGoogleEventsError(null);
    setGoogleCalendarNotice(null);
    try {
      const data = await fetchAllGoogleCalendarData({ accessToken: token });
      setGoogleEvents(toGoogleEventSummaries(data.events));
      const ics = buildGoogleCalendarIcsExport({ events: data.events });
      const outcome = await shareGoogleCalendarIcsFile({
        filename: ics.suggestedFilename,
        content: ics.icsText,
      });
      if (outcome === 'cancelled') {
        setGoogleCalendarNotice('Google Calendar download cancelled.');
        return;
      }
      setGoogleCalendarNotice(
        `${outcome === 'shared' ? 'Shared' : 'Saved'} ${data.events.length} Google Calendar event${
          data.events.length === 1 ? '' : 's'
        } as an .ics file.`
      );
    } catch (err) {
      // Reported in the panel below the button, which is the only place the owner reads it.
      setGoogleEventsError(formatGoogleCalendarError(err, 'Could not download Google Calendar.'));
    } finally {
      setGoogleEventsBusy(false);
    }
  };

  const importGoogleCalendarEvents = async () => {
    const token = getGoogleCalendarAccessToken();
    if (!token) {
      setGoogleEventsError('Connect Google Calendar first.');
      return;
    }
    setGoogleEventsBusy(true);
    setGoogleEventsError(null);
    setGoogleCalendarNotice(null);
    try {
      const data = await fetchAllGoogleCalendarData({ accessToken: token });
      const summaries = toGoogleEventSummaries(data.events);
      setGoogleEvents(summaries);
      reviewGoogleCalendarEventsFrom(summaries);
    } catch (err) {
      // Reported in the panel below the button, which is the only place the owner reads it.
      setGoogleEventsError(formatGoogleCalendarError(err, 'Could not read Google Calendar.'));
    } finally {
      setGoogleEventsBusy(false);
    }
  };

  const openDatedTasks = tasksEnabled
    ? selectOpenTasks(snapshot.tasks, { requireRealDueDate: true })
    : [];

  // Collapsible subunit state: only top_overview is open by default
  const [subunitOpen, setSubunitOpen] = useState<Record<SettingsSubunitId, boolean>>(
    createDefaultSubunitOpenMap
  );

  const toggleSubunit = useCallback((id: SettingsSubunitId) => {
    setSubunitOpen((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  // Count only the sections this build shows, so the Open All label and the all-open state match
  // the buttons a keeper can see (the calendar section is absent when its module is hidden).
  const visibleSettingsSectionIds = SETTINGS_SECTION_IDS.filter(
    (id) => id !== 'calendar' || calendarModuleEnabled
  );
  const openSectionCount = visibleSettingsSectionIds.filter((id) => subunitOpen[id]).length;
  const allSettingsSectionsOpen = openSectionCount === visibleSettingsSectionIds.length;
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
  const [showShowBreederTerms, setShowShowBreederTerms] = useState<boolean>(
    settings.showShowBreederTerms !== false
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
  const [savedError, setSavedError] = useState<string | null>(null);
  const [externalLinkNotice, setExternalLinkNotice] = useState<string | null>(null);
  const saveNoticeTimerRef = useRef<number | null>(null);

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
    setShowShowBreederTerms(settings.showShowBreederTerms !== false);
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

  const SAVE_FAILED_MESSAGE = 'Preferences were not saved. Free some space, then try again.';

  const triggerSavedError = (msg: string) => {
    if (saveNoticeTimerRef.current !== null) {
      window.clearTimeout(saveNoticeTimerRef.current);
      saveNoticeTimerRef.current = null;
    }
    setSavedNotice(null);
    setSavedError(msg);
  };

  const triggerSavedFeedback = (msg = 'Preferences saved successfully.') => {
    if (saveNoticeTimerRef.current !== null) {
      window.clearTimeout(saveNoticeTimerRef.current);
    }
    setSavedError(null);
    setSavedNotice(localSaveNotice(msg));
    saveNoticeTimerRef.current = window.setTimeout(() => {
      setSavedNotice(null);
      saveNoticeTimerRef.current = null;
    }, 2800);
  };

  /** Reports the host's save result: a promise is awaited, and false never shows the saved notice. */
  const reportSaveResult = (result: Promise<boolean> | void, onSaved: () => void) => {
    if (result && typeof (result as Promise<boolean>).then === 'function') {
      void (result as Promise<boolean>).then(
        (saved) => {
          if (saved === false) triggerSavedError(SAVE_FAILED_MESSAGE);
          else onSaved();
        },
        () => triggerSavedError(SAVE_FAILED_MESSAGE)
      );
      return;
    }
    onSaved();
  };

  const savePreferencePatch = (patch: Partial<WorkspaceSettings>, message?: string) => {
    reportSaveResult(onUpdateSettings(patch, { silent: true }), () => triggerSavedFeedback(message));
  };

  const identityPreferencePatch = (): Partial<WorkspaceSettings> => ({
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
  });

  const saveIdentityPreferences = () => {
    savePreferencePatch(identityPreferencePatch());
  };

  const savePreferredUnit = (value: WeightUnit) => {
    setPreferredUnit(value);
    savePreferencePatch({ preferredUnit: value });
  };

  const saveCurrencyCode = (value: string) => {
    setCurrencyCode(value);
    savePreferencePatch({ currencyCode: normalizeCurrencyCode(value, 'USD') });
  };

  const saveDefaultSpecies = (value: string) => {
    setDefaultSpecies(value);
    savePreferencePatch({ defaultSpecies: value });
  };

  const savePinnedLandingSpecies = (value: string) => {
    setPinnedLandingSpecies(value);
    savePreferencePatch({ pinnedLandingSpecies: value });
  };

  const saveDefaultGenerations = (value: 3 | 4 | 5 | 6) => {
    setDefaultGenerations(value);
    savePreferencePatch({ defaultGenerations: value });
  };

  const saveImageOptimizationPreset = (value: ImageOptimizationPresetId) => {
    setImageOptimizationPreset(value);
    savePreferencePatch({ imageOptimizationPreset: value });
  };

  const saveShowHomeSummaryGrid = (value: boolean) => {
    setShowHomeSummaryGrid(value);
    savePreferencePatch({ showHomeSummaryGrid: value });
  };

  const saveIncludePhotoOnPedigree = (value: boolean) => {
    setIncludePhotoOnPedigree(value);
    savePreferencePatch({ includePhotoOnPedigree: value });
  };

  const saveShowShowBreederTerms = (value: boolean) => {
    setShowShowBreederTerms(value);
    savePreferencePatch({ showShowBreederTerms: value });
  };

  const saveAutoOffloadRetiredToOpfs = (value: boolean) => {
    setAutoOffloadRetiredToOpfs(value);
    savePreferencePatch({ autoOffloadRetiredToOpfs: value });
  };

  const saveEnableJudgeNotebook = (value: boolean) => {
    setEnableJudgeNotebook(value);
    savePreferencePatch({ enableJudgeNotebook: value });
  };

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    reportSaveResult(
      onUpdateSettings({
        ...identityPreferencePatch(),
        preferredUnit,
        currencyCode: normalizeCurrencyCode(currencyCode, 'USD'),
        defaultSpecies,
        pinnedLandingSpecies,
        defaultGenerations,
        imageOptimizationPreset,
        showHomeSummaryGrid,
        includePhotoOnPedigree,
        showShowBreederTerms,
        breederLogoDataUrl: breederLogoDataUrl || undefined,
        autoOffloadRetiredToOpfs,
        enableJudgeNotebook,
      }),
      () => triggerSavedFeedback()
    );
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
      const saved = await onUpdateSettings({ breederLogoDataUrl: nextUrl }, { silent: true });
      if (saved === false) {
        setLogoError('Could not save the logo. Free some space, then try again.');
        return;
      }
      triggerSavedFeedback('Logo uploaded and saved.');
    } catch {
      // Reported beside the upload control, which is where the owner retries from.
      setLogoError('Could not use the selected logo image. Choose a JPG, PNG, or WebP image and try again.');
    } finally {
      setLogoUploading(false);
    }
  };

  const handleClearBreederLogo = () => {
    setLogoError(null);
    setBreederLogoDataUrl('');
    const report = (saved?: boolean) => {
      if (saved === false) {
        setLogoError('Could not remove the logo. Free some space, then try again.');
        return;
      }
      triggerSavedFeedback('Logo removed.');
    };
    const result = onUpdateSettings({ breederLogoDataUrl: undefined }, { silent: true });
    if (result && typeof (result as Promise<boolean>).then === 'function') {
      void (result as Promise<boolean>).then(report, () => report(false));
      return;
    }
    report();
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
    ...props,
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
    onCreateCalendarBreedings: createCalendarBreedings,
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
    canPromptInstall,
    isInstalled,
    isIos,
    promptInstall,
    googleTokenDraft,
    setGoogleTokenDraft,
    calendarImportOpen,
    calendarImportSample,
    calendarImportNotice,
    calendarImportEvents,
    setCalendarImportEvents,
    reviewGoogleCalendarEvents,
    setCalendarImportSample,
    openCalendarImport,
    startSampleCalendarImport,
    setCalendarImportOpen,
    googleEvents,
    setGoogleEvents,
    googleEventsBusy,
    setGoogleEventsBusy,
    googleEventsError,
    setGoogleEventsError,
    externalLinkNotice,
    googleCalendarNotice,
    downloadGoogleCalendarIcs,
    importGoogleCalendarEvents,
    subunitOpen,
    setSubunitOpen,
    workspaceName,
    setWorkspaceName,
    saveIdentityPreferences,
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
    setPreferredUnit: savePreferredUnit,
    currencyCode,
    setCurrencyCode: saveCurrencyCode,
    defaultSpecies,
    setDefaultSpecies: saveDefaultSpecies,
    pinnedLandingSpecies,
    setPinnedLandingSpecies: savePinnedLandingSpecies,
    defaultGenerations,
    setDefaultGenerations: saveDefaultGenerations,
    imageOptimizationPreset,
    setImageOptimizationPreset: saveImageOptimizationPreset,
    showHomeSummaryGrid,
    setShowHomeSummaryGrid: saveShowHomeSummaryGrid,
    includePhotoOnPedigree,
    setIncludePhotoOnPedigree: saveIncludePhotoOnPedigree,
    showShowBreederTerms,
    setShowShowBreederTerms: saveShowShowBreederTerms,
    breederLogoDataUrl,
    setBreederLogoDataUrl,
    logoUploading,
    setLogoUploading,
    logoError,
    setLogoError,
    autoOffloadRetiredToOpfs,
    setAutoOffloadRetiredToOpfs: saveAutoOffloadRetiredToOpfs,
    enableJudgeNotebook,
    setEnableJudgeNotebook: saveEnableJudgeNotebook,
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
    activeJumpSection,
    logoInputRef,
    saveNoticeTimerRef,
    platformBridge,
    smartInstallEnv,
    isDark,
    customColors,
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
    colorPickersForMode,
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

export type SettingsSyncBindings = ReturnType<typeof useSettingsSyncBindings>;
