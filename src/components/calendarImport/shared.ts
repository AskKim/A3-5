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
import type { Animal, BreedingStatus, TaskCategory } from '../../domain/models';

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

/**
 * One dated chore the keeper confirmed in the review, ready for the task writer. It carries the
 * species and the animal the title named, so the task lands on the same animal the row showed.
 */
export interface CalendarImportTaskApplyRow {
  eventId: string;
  title: string;
  speciesName: string;
  dueDateIso: string;
  category?: TaskCategory;
  linkedAnimalId: string;
  linkedAnimalName: string;
  /** A saved task on the same day and title; the row starts on Skip, and the writer refuses it. */
  existingTaskId: string;
}

export const ICS_READ_TIMEOUT_MS = 30_000;
export { MAX_ICS_FILE_BYTES } from '../../domain/inputSanitization';
export const MAX_ICS_LINES = 10_000;
export const MAX_ICS_EVENTS = 1_000;

export type CalendarImportPlan = ReturnType<typeof import('../../domain/calendarImportApply').resolveCalendarImportPlan>;
export type CalendarImportSkippedRow = CalendarImportPlan['skipped'][number];

export interface ManualPick {
  sireId: string;
  damId: string;
}

export type EmptyCalendarKind = 'calendar-no-events' | 'not-calendar';
