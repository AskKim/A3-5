/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds Google Calendar events and web links for herd tasks.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Deterministic event ids, event payloads and external calendar web URLs for tasks.
 */

import { sha256HexPure } from '@engine/primitives/crypto';
import { addDaysIso, Animal, WorkspaceTask, CalendarSyncSettings, isSameSpecies, normalizeCalendarSyncSettings } from '../models';
import { loadQuietHoursPrefs, parseTimeMinutes, resolveEffectiveReminderTime } from '../quietHours';
import { localOccurrenceToUtcMs, formatUtcIsoDateTime, getEffectiveCalendarAlarmOffsets, CalendarExportContext } from './taskTitlesAndDeepLinks';
import { isRealIsoCalendarDate, resolveAnimalDisplayToken, buildTaskAppDeepLink, formatExternalCalendarTaskSummary } from './taskTitlesAndDeepLinks';

interface GoogleCalendarEventPayload {
  /** Deterministic Google Calendar base32hex event ID (`[a-v0-9]`, 5–1024 chars) to deduplicate retries/updates. */
  id?: string;
  summary: string;
  description: string;
  start: { dateTime?: string; date?: string; timeZone?: string };
  end: { dateTime?: string; date?: string; timeZone?: string };
  reminders: {
    useDefault: boolean;
    overrides?: Array<{ method: 'popup'; minutes: number }>;
  };
  source?: { title: string; url: string };
}

/**
 * Generates a deterministic Google Calendar API v3 compatible event `id` strictly using
 * lowercase base32hex characters (`[a-v0-9]`, 36 chars long) derived from `task.id`.
 */
export function buildDeterministicGoogleCalendarEventId(taskId: string): string {
  const hashHex = sha256HexPure(`pedigree-task:${String(taskId || '').trim()}`);
  return `cped${hashHex.slice(0, 32).toLowerCase()}`;
}

function buildTaskCalendarMetadata(
  task: WorkspaceTask,
  config: CalendarSyncSettings,
  workspaceName: string,
  context?: CalendarExportContext
): {
  summaryText: string;
  descriptionText: string;
  taskDeepLink: string;
  startDateIso: string;
  endDateIso: string;
  startUtcIso: string;
  endUtcIso: string;
} {
  const effectiveReminderTime = resolveEffectiveReminderTime(
    config.reminderTimeLocal,
    context?.quietHours ?? loadQuietHoursPrefs()
  );
  const isAllDay = effectiveReminderTime === 'VALUE=DATE';
  const effectiveMinutes = isAllDay ? null : parseTimeMinutes(effectiveReminderTime);
  const startHour = effectiveMinutes !== null ? Math.floor(effectiveMinutes / 60) : 8;
  const startMin = effectiveMinutes !== null ? effectiveMinutes % 60 : 0;
  const startMs = localOccurrenceToUtcMs(task.dueDateIso, startHour, startMin);
  const endMs = startMs + 30 * 60_000;

  const endDateIso = isAllDay ? addDaysIso(task.dueDateIso, 1) : task.dueDateIso;

  const summaryText = formatExternalCalendarTaskSummary(task, config, context);
  const speciesProfile = context?.speciesProfiles?.find((sp) =>
    isSameSpecies(sp.name, task.species)
  );
  const prefix = (speciesProfile?.defaultAnimalPrefix || '').trim();
  const linkedAnimal = context?.animals?.find((a) => a.id === task.linkedAnimalId);

  const animalLine = (() => {
    if (!linkedAnimal && !task.linkedAnimalName) return '';
    const resolved = resolveAnimalDisplayToken(
      task.linkedAnimalName || linkedAnimal?.name || '',
      linkedAnimal,
      config,
      prefix
    );
    if (!config.includeAnimalName && linkedAnimal?.tattoo?.trim()) {
      return `Animal ID: ${resolved}`;
    }
    return resolved ? `Animal: ${resolved}` : '';
  })();

  const taskDeepLink = buildTaskAppDeepLink(context?.appBaseUrl, task);
  const descParts = [
    workspaceName ? `Workspace: ${workspaceName}` : '',
    `Species: ${task.species}`,
    `Category: ${task.category}`,
    `Priority: ${task.priority}`,
    animalLine,
    task.linkedBreedingId ? 'Source: Breeding milestone cascade' : 'Source: Manual task',
    taskDeepLink ? `Open Task in App: ${taskDeepLink}` : '',
  ].filter(Boolean);

  return {
    summaryText,
    descriptionText: descParts.join('\n'),
    taskDeepLink,
    startDateIso: task.dueDateIso,
    endDateIso,
    startUtcIso: isAllDay ? '' : formatUtcIsoDateTime(startMs),
    endUtcIso: isAllDay ? '' : formatUtcIsoDateTime(endMs),
  };
}

/**
 * Builds a Google Calendar v3 event payload for a dated `WorkspaceTask`.
 * Returns `null` if the task does not have a valid `YYYY-MM-DD` due date.
 */
export function buildGoogleCalendarEventPayload(
  task: WorkspaceTask,
  rawConfig?: Partial<CalendarSyncSettings>,
  workspaceName: string = 'pedigree',
  timeZone: string = 'UTC',
  context?: CalendarExportContext
): GoogleCalendarEventPayload | null {
  if (!isRealIsoCalendarDate(task.dueDateIso)) return null;
  const config = normalizeCalendarSyncSettings(rawConfig);
  const isAllDay = config.reminderTimeLocal === 'VALUE=DATE';
  const meta = buildTaskCalendarMetadata(task, config, workspaceName, context);
  if (!meta.endDateIso) return null;
  void timeZone; // Reminder times are exported in UTC and labelled UTC, whatever zone the device uses.
  const alarmOffsets = getEffectiveCalendarAlarmOffsets(config);

  return {
    id: buildDeterministicGoogleCalendarEventId(task.id),
    summary: meta.summaryText,
    description: meta.descriptionText,
    start: isAllDay
      ? { date: meta.startDateIso }
      : {
          dateTime: meta.startUtcIso,
          timeZone: 'UTC',
        },
    end: isAllDay
      ? { date: meta.endDateIso }
      : {
          dateTime: meta.endUtcIso,
          timeZone: 'UTC',
        },
    reminders: config.alarmEnabled
      ? {
          useDefault: false,
          overrides: alarmOffsets.slice(0, 5).map((minutes) => ({
            method: 'popup' as const,
            minutes,
          })),
        }
      : {
          useDefault: false,
          overrides: [],
        },
    ...(meta.taskDeepLink
      ? {
          source: {
            title: 'Open Task in The Free Pedigree Project',
            url: meta.taskDeepLink,
          },
        }
      : {}),
  };
}

/**
 * Builds prefilled external web calendar URLs (Google Calendar web + Outlook web)
 * for quick browser open when online, complementing `.ics` offline/desktop app handoff.
 */
export function buildExternalCalendarWebUrls(
  task: WorkspaceTask,
  rawConfig?: Partial<CalendarSyncSettings>,
  workspaceName: string = 'pedigree',
  context?: CalendarExportContext
): { googleWebUrl: string; outlookWebUrl: string } | null {
  if (!isRealIsoCalendarDate(task.dueDateIso)) return null;
  const config = normalizeCalendarSyncSettings(rawConfig);
  const isAllDay = config.reminderTimeLocal === 'VALUE=DATE';
  const meta = buildTaskCalendarMetadata(task, config, workspaceName, context);
  if (!meta.endDateIso) return null;

  const gStart = isAllDay
    ? meta.startDateIso.replace(/-/g, '')
    : meta.startUtcIso.replace(/[-:]/g, '');
  const gEnd = isAllDay
    ? meta.endDateIso.replace(/-/g, '')
    : meta.endUtcIso.replace(/[-:]/g, '');
  const googleWebUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    meta.summaryText
  )}&dates=${gStart}/${gEnd}${isAllDay ? '' : '&ctz=UTC'}&details=${encodeURIComponent(meta.descriptionText)}`;

  const outlookWebUrl = isAllDay
    ? `https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&subject=${encodeURIComponent(
        meta.summaryText
      )}&startdt=${encodeURIComponent(meta.startDateIso)}&enddt=${encodeURIComponent(
        meta.endDateIso
      )}&allday=true&body=${encodeURIComponent(meta.descriptionText)}`
    : `https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&subject=${encodeURIComponent(
        meta.summaryText
      )}&startdt=${encodeURIComponent(meta.startUtcIso)}&enddt=${encodeURIComponent(
        meta.endUtcIso
      )}&body=${encodeURIComponent(meta.descriptionText)}`;

  return { googleWebUrl, outlookWebUrl };
}
