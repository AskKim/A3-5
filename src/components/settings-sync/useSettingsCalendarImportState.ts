/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the settings screen's Google Calendar import and event preview state.
 * PART 2 — FOR AI / DEVELOPERS: The calendar-import state concern split out of useSettingsSyncBindings (R11 cluster A).
 */

import { useState } from 'react';
import type { GoogleCalendarEventSummary } from '@app/pedigreeCalendarClient';
import type { CalendarImportSourceEvent } from '../CalendarImportModal';

export function useSettingsCalendarImportState() {
  const [googleTokenDraft, setGoogleTokenDraft] = useState('');
  const [calendarImportOpen, setCalendarImportOpen] = useState(false);
  const [calendarImportSample, setCalendarImportSample] = useState<string | undefined>(undefined);
  // Set when the sample button was pressed in a state that cannot match; shown in the dialog.
  const [calendarImportNotice, setCalendarImportNotice] = useState('');
  const [calendarImportEvents, setCalendarImportEvents] = useState<
    CalendarImportSourceEvent[] | undefined
  >(undefined);
  // Code drafts are kept as typed so a single character is visible while it is being entered; the
  // settings update normalizes (upper-case, 2–3 alphanumerics) when the field is left.
  const [googleEvents, setGoogleEvents] = useState<GoogleCalendarEventSummary[]>([]);
  const [googleEventsBusy, setGoogleEventsBusy] = useState(false);
  const [googleEventsError, setGoogleEventsError] = useState<string | null>(null);
  const [googleCalendarNotice, setGoogleCalendarNotice] = useState<string | null>(null);

  return [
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
  ] as const;
}
