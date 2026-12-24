/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Calendar sync settings, calendar import state, and the open task list.
 * PART 2 — FOR AI / DEVELOPERS: Sub-hook of `useSettingsSyncBindings` (calendar and tasks).
 */

import { useState } from 'react';
import {
  CalendarSyncSettings,
  normalizeCalendarAlarmList,
  normalizeCalendarSyncSettings,
  selectOpenTasks,
} from '../../domain/models';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { hasShippedGoogleCalendarClientId } from '@app/pedigreeCalendarClient';
import type { CalendarImportSourceEvent } from '../CalendarImportModal';
import { buildCalendarImportBreedingWriter } from '../calendarImportWrite';
import { normalizeCalendarImportSettings } from '../../domain/calendarImportSettings';
import {
  buildCalendarImportSample,
  calendarImportSampleGuidance,
} from '../../domain/calendarImportSample';
import type { SettingsAndSyncScreenProps } from './settingsSyncTypes';

export function useCalendarImportBindings(props: SettingsAndSyncScreenProps) {
  const { snapshot, onUpdateSettings, writeCalendarBreeding, saveCalendarAnimal } = props;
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

  const [calendarImportOpen, setCalendarImportOpen] = useState(false);
  const [calendarImportSample, setCalendarImportSample] = useState<string | undefined>(undefined);
  // Set when the sample button was pressed in a state that cannot match; shown in the dialog.
  const [calendarImportNotice, setCalendarImportNotice] = useState('');
  const [calendarImportEvents, setCalendarImportEvents] = useState<
    CalendarImportSourceEvent[] | undefined
  >(undefined);

  const openDatedTasks = tasksEnabled
    ? selectOpenTasks(snapshot.tasks, { requireRealDueDate: true })
    : [];

  return {
    calendarSync,
    shippedGoogleClientId,
    calendarModuleEnabled,
    cloudFoldersEnabled,
    peerSyncModuleEnabled,
    selectedAlarmOffsets,
    updateCalendarSync,
    onCreateCalendarBreedings: createCalendarBreedings,
    calendarImport,
    updateCalendarImport,
    toggleAlarmOffset,
    calendarImportOpen,
    calendarImportSample,
    calendarImportNotice,
    calendarImportEvents,
    setCalendarImportEvents,
    setCalendarImportNotice,
    setCalendarImportSample,
    openCalendarImport,
    startSampleCalendarImport,
    setCalendarImportOpen,
    openDatedTasks,
  };
}
