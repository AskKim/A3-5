/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared task titles, alarm offsets and app deep links for calendar exports.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Calendar export context types, alarm formatting, UTC helpers, species display tokens and deep-link builders.
 */

import { formatIcsAlarmTrigger } from '@engine/codecs/textFormats';
import { escapeRegExp } from '@engine/primitives/sanitization';
import { Animal, WorkspaceTask, BreedingRecord, CalendarSyncSettings, isSameSpecies, ShowEvent, normalizeCalendarAlarmList, normalizeCalendarSyncSettings, SpeciesProfile, stripAnimalNamePrefix, YMD_DATE } from '../models';
import { type QuietHoursPrefs } from '../quietHours';

export const CALENDAR_ALARM_LEAD_OPTIONS: Array<{ minutes: number; label: string }> = [
  { minutes: 0, label: 'At scheduled task time' },
  { minutes: 15, label: '15 minutes before' },
  { minutes: 30, label: '30 minutes before' },
  { minutes: 60, label: '1 hour before' },
  { minutes: 120, label: '2 hours before' },
  { minutes: 1440, label: '1 day before' },
  { minutes: 2880, label: '2 days before' },
];

export interface CalendarExportContext {
  animals?: Animal[];
  breedings?: BreedingRecord[];
  speciesProfiles?: SpeciesProfile[];
  /** Show dates and entry deadlines join the feed beside the chores, when supplied. */
  shows?: ShowEvent[];
  appBaseUrl?: string;
  /** Optional Quiet Hours override; defaults to saved localStorage prefs when omitted. */
  quietHours?: QuietHoursPrefs;
}

export interface PendingGoogleCalendarSync {
  tasks: WorkspaceTask[];
  filenameHint?: string;
}

export { formatIcsAlarmTrigger };

export function getEffectiveCalendarAlarmOffsets(config: CalendarSyncSettings): number[] {
  return normalizeCalendarAlarmList(config.alarmMinutesBeforeList, config.alarmMinutesBefore);
}

function formatCalendarAlarmShortLabel(minutesBefore: number): string {
  const m = Math.max(0, Math.round(Number(minutesBefore) || 0));
  if (m === 0) return 'at time';
  if (m % 1440 === 0) {
    const days = m / 1440;
    return `${days}d before`;
  }
  if (m % 60 === 0) {
    const hrs = m / 60;
    return `${hrs}h before`;
  }
  return `${m}m before`;
}

export function formatCalendarAlarmSummary(config: CalendarSyncSettings): string {
  if (!config.alarmEnabled) return 'No alarm';
  const offsets = getEffectiveCalendarAlarmOffsets(config);
  return offsets.map(formatCalendarAlarmShortLabel).join(' + ');
}

/** Reads a calendar date plus wall-clock hour/minute as the device's local instant, in epoch ms. */
export function localOccurrenceToUtcMs(dateIso: string, hour: number, minute: number): number {
  const [year, month, day] = dateIso.split('-').map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}

/** Formats an epoch instant as an RFC 5545 UTC DATE-TIME (`YYYYMMDDTHHMMSSZ`). */
export function formatUtcCompactDateTime(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
    d.getUTCHours()
  )}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

/** Formats an epoch instant as an ISO-8601 UTC timestamp with whole seconds (`YYYY-MM-DDTHH:MM:SSZ`). */
export function formatUtcIsoDateTime(ms: number): string {
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Builds a deep link URL pointing directly to the task entry inside the app's Species Dashboard.
 */
export function buildTaskAppDeepLink(
  appBaseUrl: string | undefined,
  task: Pick<WorkspaceTask, 'id' | 'species'>
): string {
  const cleanBase = (appBaseUrl || '').trim().split(/[?#]/)[0];
  if (!cleanBase) return '';
  return `${cleanBase}?route=dashboard&species=${encodeURIComponent(
    task.species
  )}&taskId=${encodeURIComponent(task.id)}`;
}

/**
 * A due date the calendar can actually carry: the shape a form and an import both write, and a real
 * day on the calendar. `2026-13-01` and `2026-02-30` match the shape but emit `DTSTART:20261301` /
 * `DTSTART:20260230`, which a client drops without telling anyone the chore is missing.
 */
export function isRealIsoCalendarDate(iso: string | undefined): iso is string {
  const value = iso || '';
  if (!YMD_DATE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1) return false;
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year && utc.getUTCMonth() === month - 1 && utc.getUTCDate() === day
  );
}

export function resolveAnimalDisplayToken(
  rawName: string,
  animal: Animal | undefined,
  config: CalendarSyncSettings,
  prefix: string
): string {
  const cleanName = (rawName || animal?.name || '').trim();
  const ear = (animal?.tattoo || '').trim();
  if (!config.includeAnimalName) {
    if (ear) return ear;
    return config.includeAnimalPrefix
      ? cleanName
      : stripAnimalNamePrefix(cleanName, prefix);
  }
  if (!config.includeAnimalPrefix) {
    return stripAnimalNamePrefix(cleanName, prefix);
  }
  return cleanName;
}

interface FormattedTaskTitleResult {
  title: string;
  matchedAnyInTitle: boolean;
  dam: Animal | undefined;
  prefix: string;
  config: CalendarSyncSettings;
}

function formatTaskTitleCore(
  task: WorkspaceTask,
  rawConfig?: Partial<CalendarSyncSettings>,
  context?: CalendarExportContext
): FormattedTaskTitleResult {
  const config = normalizeCalendarSyncSettings(rawConfig);
  const speciesProfile = context?.speciesProfiles?.find((sp) =>
    isSameSpecies(sp.name, task.species)
  );
  const prefix = (speciesProfile?.defaultAnimalPrefix || '').trim();

  const animalById = new Map<string, Animal>();
  for (const a of context?.animals || []) {
    animalById.set(a.id, a);
  }

  const breeding = task.linkedBreedingId
    ? context?.breedings?.find((b) => b.id === task.linkedBreedingId)
    : undefined;

  const dam =
    (breeding?.damId ? animalById.get(breeding.damId) : undefined) ||
    (task.linkedAnimalId ? animalById.get(task.linkedAnimalId) : undefined);
  const sire = breeding?.sireId ? animalById.get(breeding.sireId) : undefined;

  const replacementMap = new Map<string, string>();
  const registerReplacement = (rawName: string, animal: Animal | undefined) => {
    const key = (rawName || '').trim();
    if (!key) return;
    const token = resolveAnimalDisplayToken(key, animal, config, prefix);
    if (token) {
      replacementMap.set(key.toLowerCase(), token);
    }
  };

  if (dam) {
    registerReplacement(dam.name, dam);
  }
  if (breeding?.damName) {
    registerReplacement(breeding.damName, dam);
  }
  if (task.linkedAnimalName) {
    registerReplacement(task.linkedAnimalName, dam);
  }
  if (sire) {
    registerReplacement(sire.name, sire);
  }
  if (breeding?.sireName) {
    registerReplacement(breeding.sireName, sire);
  }

  let formattedTitle = (task.title || '').trim();
  const rawNames = new Set<string>();
  for (const candidate of [
    dam?.name,
    breeding?.damName,
    task.linkedAnimalName,
    sire?.name,
    breeding?.sireName,
  ]) {
    const clean = (candidate || '').trim();
    if (clean) rawNames.add(clean);
  }

  let matchedAnyInTitle = false;
  if (rawNames.size > 0 && formattedTitle) {
    const sortedNames = Array.from(rawNames).sort((a, b) => b.length - a.length);
    const pattern = new RegExp(
      sortedNames.map((n) => escapeRegExp(n)).join('|'),
      'gi'
    );
    formattedTitle = formattedTitle.replace(pattern, (match) => {
      matchedAnyInTitle = true;
      return replacementMap.get(match.toLowerCase()) || match;
    });
  }

  return {
    title: formattedTitle,
    matchedAnyInTitle,
    dam,
    prefix,
    config,
  };
}

/**
 * Formats an in-app `WorkspaceTask.title` according to user preferences across the system:
 * - Optionally excludes the animal's name prefix (`includeAnimalPrefix: false`)
 * - Optionally excludes the animal's name entirely and uses its ear number/tattoo (`includeAnimalName: false`)
 * Note: Canonical stored `WorkspaceTask.title` values stay intact so toggling preferences updates
 * existing and future tasks non-destructively.
 */
export function formatSystemTaskTitle(
  task: WorkspaceTask,
  rawConfig?: Partial<CalendarSyncSettings>,
  context?: CalendarExportContext
): string {
  return formatTaskTitleCore(task, rawConfig, context).title;
}

/**
 * Formats an external calendar task summary according to user preferences:
 * - Optionally excludes the animal's name prefix (`includeAnimalPrefix: false`)
 * - Optionally excludes the animal's name entirely and uses its ear number/tattoo (`includeAnimalName: false`)
 * - Always appends `[Species]` at the end of the external calendar task title
 */
export function formatExternalCalendarTaskSummary(
  task: WorkspaceTask,
  rawConfig?: Partial<CalendarSyncSettings>,
  context?: CalendarExportContext
): string {
  const {
    title,
    matchedAnyInTitle,
    dam,
    prefix,
    config,
  } = formatTaskTitleCore(task, rawConfig, context);

  let formattedTitle = title;

  // If a manual chore is linked to an animal whose name wasn't typed in the chore title,
  // append the configured animal identifier (name, unprefixed name, or ear number).
  if (!matchedAnyInTitle && (dam || task.linkedAnimalName)) {
    const fallbackRaw = dam?.name || task.linkedAnimalName || '';
    const refToken = resolveAnimalDisplayToken(fallbackRaw, dam, config, prefix);
    if (refToken && !formattedTitle.toLowerCase().includes(refToken.toLowerCase())) {
      formattedTitle = formattedTitle ? `${formattedTitle} — ${refToken}` : refToken;
    }
  }

  const speciesLower = (task.species || '').trim().toLowerCase();
  if (speciesLower) {
    const endsWithBracketSpecies = formattedTitle
      .toLowerCase()
      .endsWith(`[${speciesLower}]`);
    const endsWithParenSpecies = formattedTitle
      .toLowerCase()
      .endsWith(`(${speciesLower})`);
    if (!endsWithBracketSpecies && !endsWithParenSpecies) {
      formattedTitle = formattedTitle
        ? `${formattedTitle} [${task.species}]`
        : `[${task.species}]`;
    }
  }

  return formattedTitle;
}