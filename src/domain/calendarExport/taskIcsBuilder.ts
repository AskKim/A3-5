/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the `.ics` calendar of tasks, breedings and shows.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Assembles task, breeding and show VEVENTs with alarms, quiet hours and deep links into one ICS file.
 */

import { escapeIcsText, foldIcsContentLines, formatIcsAlarmTrigger } from '@engine/codecs/textFormats';
import { formatUtcStamp } from '@engine/codecs/icsStamp';
import { slugifySegment } from '@engine/primitives/sanitization';
import { addDaysIso, Animal, WorkspaceTask, CalendarSyncSettings, isSameSpecies, ShowEvent, normalizeCalendarSyncSettings, nowIsoUtc, todayDateIso } from '../models';
import { loadQuietHoursPrefs, parseTimeMinutes, resolveEffectiveReminderTime } from '../quietHours';
import { localOccurrenceToUtcMs, formatUtcCompactDateTime, getEffectiveCalendarAlarmOffsets, CalendarExportContext } from './taskTitlesAndDeepLinks';
import { isRealIsoCalendarDate, resolveAnimalDisplayToken, formatExternalCalendarTaskSummary, buildTaskAppDeepLink, formatSystemTaskTitle } from './taskTitlesAndDeepLinks';

interface GeneratedCalendarIcs {
  icsContent: string;
  eventCount: number;
  filename: string;
  warnings: string[];
}

/**
 * Builds an RFC 5545 `.ics` calendar payload containing one `VEVENT` per dated `WorkspaceTask`
 * (plus, when `context.shows` is supplied, one per show date and one per entry deadline) with
 * optional `VALARM` display notification/alarm triggers and deep links back into the app.
 * Returns `null` when neither the tasks nor the supplied shows carry a valid `YYYY-MM-DD` date.
 */
export function buildIcsCalendarForTasks(
  tasks: WorkspaceTask[],
  rawConfig?: Partial<CalendarSyncSettings>,
  workspaceName: string = 'pedigree',
  filenameHint?: string,
  context?: CalendarExportContext
): GeneratedCalendarIcs | null {
  const config = normalizeCalendarSyncSettings(rawConfig);
  const effectiveReminderTime = resolveEffectiveReminderTime(
    config.reminderTimeLocal,
    context?.quietHours ?? loadQuietHoursPrefs()
  );
  const isAllDay = effectiveReminderTime === 'VALUE=DATE';
  const dateOk = (iso: string | undefined): iso is string =>
    isRealIsoCalendarDate(iso) && (!isAllDay || Boolean(addDaysIso(iso, 1)));
  const skippedTasks = tasks.filter(
    (t) => isRealIsoCalendarDate(t.dueDateIso) && !dateOk(t.dueDateIso)
  );
  const datedTasks = tasks.filter((t) => dateOk(t.dueDateIso));
  const datedShows = (context?.shows || []).filter((s) => dateOk(s.eventDateIso));
  if (!datedTasks.length && !datedShows.length && !skippedTasks.length) return null;
  const warnings = skippedTasks.map(
    (task) => `Skipped "${(task.title || '').trim() || 'Task'}": no next day.`
  );
  const effectiveMinutes = isAllDay ? null : parseTimeMinutes(effectiveReminderTime);
  const startHour = effectiveMinutes !== null ? Math.floor(effectiveMinutes / 60) : 8;
  const startMin = effectiveMinutes !== null ? effectiveMinutes % 60 : 0;
  const durationMinutes = 30;

  // One UTC span rule for every entry in the feed, so a show day is formatted exactly like a chore.
  const formatEventSpan = (dateIso: string): { dtStartLine: string; dtEndLine: string } => {
    const startMs = localOccurrenceToUtcMs(dateIso, startHour, startMin);
    const endMs = startMs + durationMinutes * 60_000;
    return {
      dtStartLine: isAllDay
        ? `DTSTART;VALUE=DATE:${dateIso.replace(/-/g, '')}`
        : `DTSTART:${formatUtcCompactDateTime(startMs)}`,
      dtEndLine: isAllDay
        ? `DTEND;VALUE=DATE:${addDaysIso(dateIso, 1).replace(/-/g, '')}`
        : `DTEND:${formatUtcCompactDateTime(endMs)}`,
    };
  };

  // A show title carries the same `[Species]` tag as a chore title, and never doubles it.
  const formatShowSummary = (show: ShowEvent, suffix = ''): string => {
    const base = `${(show.name || '').trim() || 'Show'}${suffix}`;
    const speciesLower = (show.species || '').trim().toLowerCase();
    if (!speciesLower) return base;
    const lower = base.toLowerCase();
    if (lower.endsWith(`[${speciesLower}]`) || lower.endsWith(`(${speciesLower})`)) return base;
    return `${base} [${show.species}]`;
  };

  const dtStamp = formatUtcStamp(nowIsoUtc());
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//pedigree//calendar//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-TIMEZONE:UTC',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`${workspaceName || 'pedigree'} Tasks`)}`,
  ];

  const animalById = new Map<string, Animal>();
  for (const a of context?.animals || []) {
    animalById.set(a.id, a);
  }

  for (const task of datedTasks) {
    const { dtStartLine, dtEndLine } = formatEventSpan(task.dueDateIso);

    const summaryText = formatExternalCalendarTaskSummary(task, config, context);
    const speciesProfile = context?.speciesProfiles?.find((sp) =>
      isSameSpecies(sp.name, task.species)
    );
    const prefix = (speciesProfile?.defaultAnimalPrefix || '').trim();
    const linkedAnimal = task.linkedAnimalId ? animalById.get(task.linkedAnimalId) : undefined;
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

    const icsPriority = task.priority === 'High' ? 1 : task.priority === 'Low' ? 9 : 5;

    lines.push(
      'BEGIN:VEVENT',
      `UID:pedigree-task-${task.id}@pedigree.local`,
      `DTSTAMP:${dtStamp}`,
      dtStartLine,
      dtEndLine,
      `SUMMARY:${escapeIcsText(summaryText)}`,
      `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
      ...(taskDeepLink ? [`URL;VALUE=URI:${taskDeepLink}`] : []),
      `CATEGORIES:${escapeIcsText(task.species)},${escapeIcsText(task.category)}`,
      `PRIORITY:${icsPriority}`,
      `STATUS:${task.completed ? 'COMPLETED' : 'CONFIRMED'}`
    );

    if (config.alarmEnabled) {
      const alarmOffsets = getEffectiveCalendarAlarmOffsets(config);
      for (const offsetMins of alarmOffsets) {
        lines.push(
          'BEGIN:VALARM',
          'ACTION:DISPLAY',
          `DESCRIPTION:${escapeIcsText(`Reminder: ${summaryText}`)}`,
          `TRIGGER:${formatIcsAlarmTrigger(offsetMins)}`,
          'END:VALARM'
        );
      }
    }

    lines.push('END:VEVENT');
  }

  let showEventCount = 0;
  for (const show of datedShows) {
    // No URL on a show entry: the app has no route that opens a show, so a link here would only
    // land the user on the dashboard. Task links keep theirs because `taskId` is honoured at boot.
    const entries: Array<{
      uid: string;
      dateIso: string;
      summary: string;
      description: string;
    }> = [
      {
        uid: `pedigree-show-${show.id}@pedigree.local`,
        dateIso: show.eventDateIso,
        summary: formatShowSummary(show),
        description: [
          workspaceName ? `Workspace: ${workspaceName}` : '',
          `Species: ${show.species}`,
          show.location ? `Location: ${show.location}` : '',
          show.sanctioningBody ? `Sanctioning Body: ${show.sanctioningBody}` : '',
          show.entryDeadlineIso ? `Entry Deadline: ${show.entryDeadlineIso}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      },
    ];
    // A show without an entry deadline is one calendar day; with one it is two, never zero.
    if (dateOk(show.entryDeadlineIso)) {
      entries.push({
        uid: `pedigree-show-${show.id}-entry@pedigree.local`,
        dateIso: show.entryDeadlineIso,
        summary: formatShowSummary(show, ' — Entry Deadline'),
        description: [
          workspaceName ? `Workspace: ${workspaceName}` : '',
          `Species: ${show.species}`,
          `Entry deadline for ${(show.name || '').trim() || 'the show'} on ${show.eventDateIso}`,
          show.location ? `Location: ${show.location}` : '',
          show.entryDeadlineIso ? `Entry Deadline: ${show.entryDeadlineIso}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      });
    }

    for (const entry of entries) {
      const { dtStartLine, dtEndLine } = formatEventSpan(entry.dateIso);
      lines.push(
        'BEGIN:VEVENT',
        `UID:${entry.uid}`,
        `DTSTAMP:${dtStamp}`,
        dtStartLine,
        dtEndLine,
        `SUMMARY:${escapeIcsText(entry.summary)}`,
        `DESCRIPTION:${escapeIcsText(entry.description)}`,
        `CATEGORIES:${escapeIcsText(show.species)},Show`,
        'STATUS:CONFIRMED'
      );

      if (config.alarmEnabled) {
        for (const offsetMins of getEffectiveCalendarAlarmOffsets(config)) {
          lines.push(
            'BEGIN:VALARM',
            'ACTION:DISPLAY',
            `DESCRIPTION:${escapeIcsText(`Reminder: ${entry.summary}`)}`,
            `TRIGGER:${formatIcsAlarmTrigger(offsetMins)}`,
            'END:VALARM'
          );
        }
      }

      lines.push('END:VEVENT');
      showEventCount++;
    }
  }

  lines.push('END:VCALENDAR');

  const stamp = todayDateIso();
  const singleShow = datedTasks.length === 0 && datedShows.length === 1 ? datedShows[0] : undefined;
  const feedSpecies = datedTasks.length > 0 ? datedTasks[0].species : datedShows[0]?.species || '';
  const filename =
    datedTasks.length === 1 && datedShows.length === 0
      ? `${slugifySegment(
          filenameHint || formatSystemTaskTitle(datedTasks[0], config, context),
          'pedigree-task',
          40
        )}-${datedTasks[0].dueDateIso}.ics`
      : singleShow
        ? `${slugifySegment(filenameHint || singleShow.name, 'pedigree-show', 40)}-${
            singleShow.eventDateIso
          }.ics`
        : `${slugifySegment(
            filenameHint || `${feedSpecies || 'pedigree'}-pedigree-tasks`,
            'pedigree-task',
            40
          )}-${stamp}.ics`;

  return {
    icsContent: `${foldIcsContentLines(lines).join('\r\n')}\r\n`,
    eventCount: datedTasks.length + showEventCount,
    filename,
    warnings,
  };
}
