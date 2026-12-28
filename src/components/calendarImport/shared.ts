/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared types, limits and small helpers for the calendar import review dialog.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared calendar-import types, constants, class strings and pure helpers.
 *
 * Moved verbatim from `src/components/CalendarImportModal.tsx`.
 */
import type { Animal, BreedingStatus } from '../../domain/models';

/** A calendar entry from a fetched account, shaped like one VEVENT so both paths match alike. */
export interface CalendarImportSourceEvent {
  id: string;
  summary: string;
  dateIso: string;
  allDay?: boolean;
}

/**
 * One confirmed row, ready to become a breeding record. A side is either a herd animal or the name
 * the title carried, which the host saves before it writes the pairing.
 */
export interface CalendarImportApplyRow {
  eventId: string;
  speciesName: string;
  sire: Animal | null;
  sireName: string;
  dam: Animal | null;
  damName: string;
  /** The calendar entry's own date, which becomes the bred date. */
  bredDateIso: string;
  /** `Bred` when the title says bred; `Planned` when it names a pairing without saying it happened. */
  status: BreedingStatus;
}

export const ICS_READ_TIMEOUT_MS = 30_000;
export const MAX_ICS_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_ICS_LINES = 10_000;
export const MAX_ICS_EVENTS = 1_000;

export function icsRefusal(fileName: string, problem: string): string {
  return `“${fileName}” ${problem} Pick a smaller .ics file.`;
}

export function icsTextCapRefusal(text: string, fileName: string): string | null {
  if (!text) return null;
  let lines = 1;
  let events = 0;
  let lineStart = 0;
  for (let i = 0; i <= text.length; i += 1) {
    const atEnd = i === text.length;
    const code = atEnd ? -1 : text.charCodeAt(i);
    if (!atEnd && code !== 10 && code !== 13) continue;
    if (text.slice(lineStart, i).trim().toUpperCase() === 'BEGIN:VEVENT') {
      events += 1;
      if (events > MAX_ICS_EVENTS) return icsRefusal(fileName, 'has over 1,000 events, so it was not opened.');
    }
    if (atEnd) break;
    if (code === 13 && text.charCodeAt(i + 1) === 10) i += 1;
    lines += 1;
    if (lines > MAX_ICS_LINES) return icsRefusal(fileName, 'has over 10,000 lines, so it was not opened.');
    lineStart = i + 1;
  }
  return null;
}

export interface ManualPick {
  sireId: string;
  damId: string;
}

export type EmptyCalendarKind = 'calendar-no-events' | 'not-calendar';

export function emptyCalendarKindFor(text: string): EmptyCalendarKind {
  return /\bBEGIN:VCALENDAR\b/i.test(text) ? 'calendar-no-events' : 'not-calendar';
}

export function formatCalendarAnimalLabel(animal: Animal | undefined): string {
  if (!animal) return '';
  const tattoo = animal.tattoo ? ` · ${animal.tattoo}` : '';
  return `${animal.name || '(unnamed)'}${tattoo}`;
}
