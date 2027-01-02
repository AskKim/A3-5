/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Settings screen's calendar integration: calendar sync settings, `.ics` import, Google Calendar connect, preview and download.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useSettingsSyncBindings` so the Settings bindings hook does not pull the calendar
 * client, import writer, import settings and sample modules in. Behaviour, messages and state are unchanged.
 */

import { isAppRouteEnabled } from '@app/ModuleHider';
import {
  buildGoogleCalendarIcsExport,
  fetchAllGoogleCalendarData,
  fetchUpcomingGoogleCalendarEvents,
  getGoogleCalendarAccessToken,
  GOOGLE_SIGN_IN_BLOCKED,
  hasShippedGoogleCalendarClientId,
  setGoogleCalendarAccessToken,
  shareGoogleCalendarIcsFile,
  type GoogleCalendarEventRecord,
  type GoogleCalendarEventSummary,
} from '@app/pedigreeCalendarClient';
import { buildCalendarImportBreedingWriter, buildCalendarImportTaskWriter } from '../calendarImportWrite';
import { normalizeCalendarImportSettings } from '../../domain/calendarImportSettings';
import {
  buildCalendarImportSample,
  calendarImportSampleGuidance,
} from '../../domain/calendarImportSample';
import {
  type CalendarSyncSettings,
  normalizeCalendarAlarmList,
  normalizeCalendarSyncSettings,
} from '../../domain/models';
import type { SettingsAndSyncScreenProps } from './settingsSyncTypes';
import { useSettingsCalendarImportState } from './useSettingsCalendarImportState';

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
  const message = err instanceof Error ? err.message : '';
  if (message === 'GOOGLE_AUTH_EXPIRED')
    return 'The Google session expired; reconnect or paste a fresh access token.';
  if (/session storage|sign-in memory/i.test(message))
    return GOOGLE_SIGN_IN_BLOCKED;
  return `${fallback} Check your connection or download .ICS.`;
}

type SettingsCalendarIntegrationInput = SettingsAndSyncScreenProps;

export function useSettingsCalendarIntegration({
  snapshot,
  onUpdateSettings,
  saveCalendarAnimal,
  writeCalendarBreeding,
  saveCalendarTask,
  onConnectGoogleCalendar,
}: SettingsCalendarIntegrationInput) {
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
  // The same review also writes the dated chores the keeper confirmed, through the store's own task
  // door, so a task saved here is the same record the Tasks page shows.
  const createCalendarTasks = buildCalendarImportTaskWriter({ saveTask: saveCalendarTask });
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

  const [
    googleTokenDraft, setGoogleTokenDraft, calendarImportOpen, setCalendarImportOpen,
    calendarImportSample, setCalendarImportSample, calendarImportNotice, setCalendarImportNotice,
    calendarImportEvents, setCalendarImportEvents, googleEvents, setGoogleEvents,
    googleEventsBusy, setGoogleEventsBusy, googleEventsError, setGoogleEventsError,
    googleCalendarNotice, setGoogleCalendarNotice,
  ] = useSettingsCalendarImportState();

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
  const connectGoogleCalendarNow = async (clientId?: string) => {
    if (!onConnectGoogleCalendar) return;
    await onConnectGoogleCalendar(clientId);
  };

  const applyGoogleTokenDraft = async () => {
    const clean = googleTokenDraft.trim();
    if (!clean) return;

    try {
      setGoogleCalendarAccessToken(clean);
    } catch {
      // Reported, not swallowed: the failure reaches the owner and the draft is kept.
      setGoogleEventsError(
        'That token could not be used. Paste a fresh token.'
      );
      return;
    }
    setGoogleTokenDraft('');
    setGoogleEventsError(null);
    await connectGoogleCalendarNow();
  };

  const runGoogleCalendarAction = async (
    fallback: string,
    action: (token: string) => Promise<void>
  ) => {
    const token = getGoogleCalendarAccessToken();
    if (!token) {
      setGoogleEventsError('Connect Google Calendar first.');
      return;
    }
    setGoogleEventsBusy(true);
    setGoogleEventsError(null);
    try {
      await action(token);
    } catch (err) {
      // Reported in the panel below the button, which is the only place the owner reads it.
      setGoogleEventsError(formatGoogleCalendarError(err, fallback));
    } finally {
      setGoogleEventsBusy(false);
    }
  };

  const readUpcomingGoogleEvents = () =>
    runGoogleCalendarAction('Could not read Google Calendar.', async (token) => {
      const events = await fetchUpcomingGoogleCalendarEvents({
        accessToken: token,
        calendarId: calendarSync.googleCalendarId,
        days: 14,
      });
      setGoogleEvents(events);
    });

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

  const downloadGoogleCalendarIcs = () =>
    runGoogleCalendarAction('Could not download Google Calendar.', async (token) => {
      setGoogleCalendarNotice(null);
      const data = await fetchAllGoogleCalendarData({ accessToken: token });
      setGoogleEvents(toGoogleEventSummaries(data.events));
      const ics = buildGoogleCalendarIcsExport({ events: data.events });
      const outcome = await shareGoogleCalendarIcsFile({
        filename: ics.suggestedFilename,
        content: ics.icsText,
      });
      if (outcome === 'cancelled') {
        setGoogleCalendarNotice('Google Calendar download canceled.');
        return;
      }
      setGoogleCalendarNotice(
        `${outcome === 'shared' ? 'Shared' : 'Saved'} ${data.events.length} Google Calendar event${
          data.events.length === 1 ? '' : 's'
        } as an .ics file.`
      );
    });

  const importGoogleCalendarEvents = () =>
    runGoogleCalendarAction('Could not read Google Calendar.', async (token) => {
      setGoogleCalendarNotice(null);
      const data = await fetchAllGoogleCalendarData({ accessToken: token });
      const summaries = toGoogleEventSummaries(data.events);
      setGoogleEvents(summaries);
      reviewGoogleCalendarEventsFrom(summaries);
    });

  return {
    calendarSync,
    shippedGoogleClientId,
    calendarModuleEnabled,
    tasksEnabled,
    cloudFoldersEnabled,
    peerSyncModuleEnabled,
    selectedAlarmOffsets,
    updateCalendarSync,
    calendarImport,
    updateCalendarImport,
    createCalendarBreedings,
    createCalendarTasks,
    openCalendarImport,
    startSampleCalendarImport,
    toggleAlarmOffset,
    googleTokenDraft,
    setGoogleTokenDraft,
    calendarImportOpen,
    setCalendarImportOpen,
    calendarImportSample,
    setCalendarImportSample,
    calendarImportNotice,
    setCalendarImportNotice,
    calendarImportEvents,
    setCalendarImportEvents,
    googleEvents,
    setGoogleEvents,
    googleEventsBusy,
    setGoogleEventsBusy,
    googleEventsError,
    setGoogleEventsError,
    googleCalendarNotice,
    setGoogleCalendarNotice,
    connectGoogleCalendarNow,
    applyGoogleTokenDraft,
    readUpcomingGoogleEvents,
    reviewGoogleCalendarEvents,
    downloadGoogleCalendarIcs,
    importGoogleCalendarEvents,
  };
}
