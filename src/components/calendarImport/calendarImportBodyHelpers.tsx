/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The calendar import dialog render: modal shell and chrome, date window, file picker, status and empty states, review list and apply panel.
 * The thin entry `CalendarImportSections.tsx` re-exports this body.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Calendar-import UI sections moved verbatim from `src/components/CalendarImportModal.tsx`.
 * The class constants stay together here so the minifier reads each template string once.
 */
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { collectSampleManagedAnimalIds, type Animal, type WorkspaceTask } from '../../domain/models';
import type {
  CalendarImportDateWindow,
  CalendarImportEventInput,
  CalendarImportRow,
  CalendarImportTaskRow,
} from '../../domain/calendarImportMatching';
import { defaultCalendarImportChoice, type CalendarImportRowChoice } from '../../domain/calendarImportApply';
import type { CalendarImportTaskPlan } from '../../domain/calendarImportTasks';
import { DialogShell } from '../DialogShell';
import { ModuleBadge } from '@/src/components/ModuleBadgeInspectorHost';
import { MAX_ICS_EVENTS, MAX_ICS_LINES, type CalendarImportApplyRow, type CalendarImportPlan, type CalendarImportSkippedRow, type CalendarImportTaskApplyRow, type EmptyCalendarKind, type ManualPick } from './shared';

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

export function emptyCalendarKindFor(text: string): EmptyCalendarKind {
  return /\bBEGIN:VCALENDAR\b/i.test(text) ? 'calendar-no-events' : 'not-calendar';
}

function formatCalendarAnimalLabel(animal: Animal | undefined): string {
  if (!animal) return '';
  const tattoo = animal.tattoo ? ` · ${animal.tattoo}` : '';
  return `${animal.name || '(unnamed)'}${tattoo}`;
}

const MUTED_11 = 'text-[11px] text-[var(--workspace-muted)]';
const SEMIBOLD_11 = 'text-[11px] font-semibold text-[var(--workspace-ink)]';
const WB = 'border-[var(--workspace-border)]';
const WI = 'text-[var(--workspace-ink)]';
const WM = 'text-[var(--workspace-muted)]';
const WS = 'bg-[var(--workspace-surface)]';
const WC = 'bg-[var(--workspace-canvas)]';
const T11 = 'text-[11px]';
const FS = 'font-semibold';
const IC = 'items-center';
const SAGE_BUTTON = `inline-flex ${IC} min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs ${FS} disabled:opacity-60`;
const ROW_BETWEEN = `flex flex-wrap ${IC} justify-between gap-2`;

/**
 * The dated-task half of the review: the chore rows read from the same entries, the keeper's answer
 * for each, and the writer the host injected. Passed as one object so the pairing signature stays
 * readable.
 */
export interface CalendarImportTaskReview {
  rows: CalendarImportTaskRow[];
  choices: Record<string, CalendarImportRowChoice>;
  setChoices: Dispatch<SetStateAction<Record<string, CalendarImportRowChoice>>>;
  species: Record<string, string>;
  setSpecies: Dispatch<SetStateAction<Record<string, string>>>;
  speciesOptions: string[];
  rowChoice: (row: CalendarImportTaskRow) => CalendarImportRowChoice;
  speciesFor: (row: CalendarImportTaskRow) => string;
  pending: CalendarImportTaskApplyRow[];
  onCreateTasks: ((rows: CalendarImportTaskApplyRow[]) => Promise<number>) | undefined;
}

export default (
  dialogRef: RefObject<HTMLDivElement | null>,
  onClose: () => void,
  notice: string | undefined,
  dateWindow: CalendarImportDateWindow,
  setDateWindow: Dispatch<SetStateAction<CalendarImportDateWindow>>,
  recentWindow: CalendarImportDateWindow,
  widerWindow: CalendarImportDateWindow,
  sourceEvents: CalendarImportEventInput[],
  leftOutMessage: string,
  leftOutEvents: CalendarImportEventInput[],
  outdatedTasks: WorkspaceTask[],
  onDeleteTask: ((taskId: string) => Promise<void> | void) | undefined,
  onDeleteTasks: ((taskIds: string[]) => Promise<boolean | void> | void) | undefined,
  clearBusy: boolean,
  clearConfirmOpen: boolean,
  setClearConfirmOpen: Dispatch<SetStateAction<boolean>>,
  setClearBusy: Dispatch<SetStateAction<boolean>>,
  setClearMessage: Dispatch<SetStateAction<string>>,
  clearMessage: string,
  fileInputRef: RefObject<HTMLInputElement | null>,
  readBusy: string | null,
  readFile: (file: File | undefined) => Promise<void>,
  readError: string | null,
  fileName: string,
  applyMessage: string,
  emptyCalendarKind: EmptyCalendarKind | null,
  rows: CalendarImportRow[],
  pendingRows: CalendarImportApplyRow[],
  skippedRows: CalendarImportSkippedRow[],
  showAll: boolean,
  setShowAll: Dispatch<SetStateAction<boolean>>,
  unknownAnimalNames: string[],
  animals: Animal[],
  animalsById: Map<string, Animal>,
  picks: Record<string, ManualPick>,
  savedMatchByEvent: Map<string, string>,
  choices: Record<string, CalendarImportRowChoice>,
  setChoices: Dispatch<SetStateAction<Record<string, CalendarImportRowChoice>>>,
  setPicks: Dispatch<SetStateAction<Record<string, ManualPick>>>,
  taskPlans: Map<string, CalendarImportTaskPlan>,
  onCreateBreedings: ((rows: CalendarImportApplyRow[]) => Promise<number>) | undefined,
  applyBusy: boolean,
  applyConfirmed: () => Promise<void>,
  taskReview: CalendarImportTaskReview
) => {
  const outdatedLabel = `${outdatedTasks.length} outdated ${outdatedTasks.length === 1 ? 'task' : 'tasks'}`;
  // What the picker shows: the confirmed animal, else the suggestion, so a near miss is one click
  // from right. What counts as matched: only a real match or the keeper's own pick — a suggestion
  // that nobody confirmed must not be reported as a match.
  const rowConfirmedSire = (row: CalendarImportRow): string =>
    picks[row.eventId]?.sireId || row.sireId;
  const rowConfirmedDam = (row: CalendarImportRow): string =>
    picks[row.eventId]?.damId || row.damId;
  const rowMatched = (row: CalendarImportRow): boolean =>
    !!(rowConfirmedSire(row) && rowConfirmedDam(row));
  // Sample-parent guard: a pairing matched to a sample animal is flagged in the review, so the
  // keeper picks a different animal or Skip instead of landing offspring that are sample data
  // without ever being told (audit #4 finding 1, calendar variant).
  const sampleManagedIds = collectSampleManagedAnimalIds(animals);

  const rowLabel = (row: CalendarImportRow): string => row.summary || 'Entry with no title';
  const rowChoice = (row: CalendarImportRow): CalendarImportRowChoice =>
    choices[row.eventId] ?? defaultCalendarImportChoice(row);

  // Show every pairing row by default (matched, animal-unmatched, species-unknown) and a row
  // answered `create`. A species-unknown row stays skipped and its Create/Herd controls stay
  // disabled, so no parent or mate is guessed for it. Rows that are not a pairing or carry no
  // readable date (`unparsed`) stay behind the tick.
  const visibleRows = showAll
    ? rows
    : rows.filter((row) => row.status !== 'unparsed' || rowChoice(row) === 'create');
  // With no pairing rows the old "0 matched · 0 ready · N skipped" line read like the app had
  // failed. Say what was read and why each kind of title stayed behind instead (CAL-UNPREFIXED-1).
  const noPairingSummaryLines: string[] = [];
  if (pendingRows.length === 0 && rows.length > 0) {
    const counts = {
      missingTitle: 0,
      unreadableDate: 0,
      notPairing: 0,
      speciesNotSettled: 0,
      twoSpecies: 0,
      codeUnassigned: 0,
      animalUnmatched: 0,
      skippedByYou: 0,
      savedMatch: 0,
      other: 0,
    };
    for (const row of rows) {
      if (row.status === 'unparsed') {
        if (row.skipKind === 'missing-title') counts.missingTitle += 1;
        else if (row.skipKind === 'unreadable-date') counts.unreadableDate += 1;
        else counts.notPairing += 1;
      } else if (row.status === 'species-unknown') {
        if (row.skipKind === 'two-species') counts.twoSpecies += 1;
        else if (row.skipKind === 'code-unassigned' || row.speciesCode) counts.codeUnassigned += 1;
        else counts.speciesNotSettled += 1;
      } else if (row.status === 'animal-unmatched') counts.animalUnmatched += 1;
      else if (row.status === 'matched') {
        const effectiveChoice =
          savedMatchByEvent.has(row.eventId) && !choices[row.eventId] ? 'skip' : rowChoice(row);
        if (savedMatchByEvent.has(row.eventId) && !choices[row.eventId]) counts.savedMatch += 1;
        else if (effectiveChoice === 'skip') counts.skippedByYou += 1;
        else counts.other += 1;
      }
    }
    if (counts.missingTitle > 0) {
      noPairingSummaryLines.push(
        `${counts.missingTitle} calendar ${counts.missingTitle === 1 ? 'entry has' : 'entries have'} no title and ${counts.missingTitle === 1 ? 'stays' : 'stay'} skipped.`
      );
    }
    if (counts.unreadableDate > 0) {
      noPairingSummaryLines.push(
        `${counts.unreadableDate} calendar ${counts.unreadableDate === 1 ? 'entry has' : 'entries have'} a date that could not be read and ${counts.unreadableDate === 1 ? 'stays' : 'stay'} skipped.`
      );
    }
    if (counts.notPairing > 0) {
      noPairingSummaryLines.push(
        `${counts.notPairing} ${counts.notPairing === 1 ? 'title is' : 'titles are'} not a pairing (tasks, shows and notes) and stay skipped.`
      );
    }
    if (counts.speciesNotSettled > 0) {
      noPairingSummaryLines.push(
        `${counts.speciesNotSettled} pairing ${counts.speciesNotSettled === 1 ? 'title names' : 'titles name'} an animal that is not in your herd, so the species could not be read from the title; ${counts.speciesNotSettled === 1 ? 'it stays' : 'they stay'} skipped. Tick “My calendar titles have no species code” in Settings to import these under one species.`
      );
    }
    if (counts.twoSpecies > 0) {
      noPairingSummaryLines.push(
        `${counts.twoSpecies} pairing ${counts.twoSpecies === 1 ? 'title names' : 'titles name'} animals from two species, so ${counts.twoSpecies === 1 ? 'it stays' : 'they stay'} skipped — add a species code to the title.`
      );
    }
    if (counts.codeUnassigned > 0) {
      noPairingSummaryLines.push(
        `${counts.codeUnassigned} ${counts.codeUnassigned === 1 ? 'title uses' : 'titles use'} a species code that is not assigned yet; ${counts.codeUnassigned === 1 ? 'it stays' : 'they stay'} skipped.`
      );
    }
    if (counts.animalUnmatched > 0) {
      noPairingSummaryLines.push(
        `${counts.animalUnmatched} ${counts.animalUnmatched === 1 ? 'title names' : 'titles name'} a species, but the herd does not match both animals; ${counts.animalUnmatched === 1 ? 'it stays' : 'they stay'} skipped.`
      );
    }
    if (counts.savedMatch > 0) {
      noPairingSummaryLines.push(
        `${counts.savedMatch} ${counts.savedMatch === 1 ? 'entry matches' : 'entries match'} a saved breeding and ${counts.savedMatch === 1 ? 'starts' : 'start'} on Skip.`
      );
    }
    if (counts.skippedByYou > 0) {
      noPairingSummaryLines.push(
        `${counts.skippedByYou} ${counts.skippedByYou === 1 ? 'entry you marked' : 'entries you marked'} Skip.`
      );
    }
    if (counts.other > 0) {
      noPairingSummaryLines.push(
        `${counts.other} ${counts.other === 1 ? 'entry could' : 'entries could'} not be saved as a pairing and ${counts.other === 1 ? 'stays' : 'stay'} skipped.`
      );
    }
  }
  // The two bulk answers for the task list: Skip all, and Select new (every chore the herd does not
  // already have on that day, leaving the duplicates on Skip).
  const skipAllTasks = () => {
    taskReview.setChoices(() => {
      const next: Record<string, CalendarImportRowChoice> = {};
      for (const taskRow of taskReview.rows) next[taskRow.eventId] = 'skip';
      return next;
    });
  };
  const selectNewTasks = () => {
    taskReview.setChoices(() => {
      const next: Record<string, CalendarImportRowChoice> = {};
      for (const taskRow of taskReview.rows) {
        next[taskRow.eventId] = taskRow.existingTaskId ? 'skip' : 'create';
      }
      return next;
    });
  };
  const taskReadyCount = taskReview.pending.length;
  // The button says exactly what it will write, and stays a plain Create when neither list has a
  // confirmed row (it is disabled then, so it can never write nothing by surprise).
  const createCounts = [
    pendingRows.length > 0 ? `${pendingRows.length} pairing${pendingRows.length === 1 ? '' : 's'}` : '',
    taskReadyCount > 0 ? `${taskReadyCount} task${taskReadyCount === 1 ? '' : 's'}` : '',
  ].filter(Boolean);

  return (
    <DialogShell
      dialogRef={dialogRef}
      className={`fixed inset-0 z-(--z-modal) flex ${IC} justify-center p-4 bg-black/50`}
      ariaLabelledBy="calendar-import-title"
    >
      <div className={`relative w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl ${WS} border ${WB} p-5 space-y-4 scrollbar-themed`}>
        <ModuleBadge moduleId="ics-calendar" />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="calendar-import-title"
              className={`text-base font-bold ${WI}`}
            >
              Import from a calendar file
            </h2>
            <p className={`${T11} ${WM} mt-1 leading-relaxed`}>
              Pairing titles — like <code>RAB - bred Buck x Dam</code>,{' '}
              <code>Bred - Dam x Sire</code>, <code>Due - Dam x Sire</code> or{' '}
              <code>T033 - Due (Jake)</code> — become breeding records. A dated title that is not a
              pairing, such as <code>Palpation Check: Briar</code>, can become a task on that day in
              the Dated tasks list below. Shows, kindled notes and pen labels stay out of both
              lists. Missing animals can be added when you choose Create. Nothing is written to
              your records here until you press Create or Clear.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`shrink-0 min-h-11 px-3 rounded-lg border ${WB} text-xs ${FS}`}
          >
            Close
          </button>
        </div>

        {notice && (
          <p
            role="status"
            className={`rounded-xl border border-[var(--workspace-terracotta)]/40 ${WC} p-3 ${T11} leading-relaxed ${WI}`}
          >
            {notice}
          </p>
        )}

        <div className={`rounded-xl border ${WB} ${WC} p-3 space-y-2.5`}>
          <div>
            <h3 className={`text-xs ${FS} ${WI}`}>Date window</h3>
            <p className={`${T11} leading-relaxed ${WM}`}>
              Only entries dated from {dateWindow.fromIso || 'the first date'} to{' '}
              {dateWindow.toIso || 'the last date'} come into the review. Entries outside the window,
              and entries with no date, are left out.
            </p>
          </div>
          <div role="group" aria-label="Date window presets" className="flex flex-wrap gap-2">
            {[
              { preset: recentWindow, label: 'Recent: 4 months back, 3 months ahead' },
              { preset: widerWindow, label: 'Wider: 12 months back, 3 months ahead' },
            ].map(({ preset, label }) => (
              <button
                key={label}
                type="button"
                aria-pressed={
                  dateWindow.fromIso === preset.fromIso && dateWindow.toIso === preset.toIso
                }
                onClick={() => setDateWindow(preset)}
                className={`min-h-11 px-3 rounded-lg border ${WB} ${WS} text-xs ${FS} ${WI}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(['fromIso', 'toIso'] as const).map((key) => (
              <label key={key} className={`${T11} ${FS} ${WM}`}>
                {key === 'fromIso' ? 'From date' : 'To date'}
                <input
                  type="date"
                  value={dateWindow[key]}
                  onChange={(event) =>
                    setDateWindow((current) => ({ ...current, [key]: event.target.value }))
                  }
                  className={`mt-1 w-full min-h-11 px-2 rounded-lg border ${WB} ${WS} text-xs ${WI}`}
                />
              </label>
            ))}
          </div>
          {sourceEvents.length > 0 && (
            <p className={SEMIBOLD_11}>{leftOutMessage}</p>
          )}
          {leftOutEvents.length > 0 && (
            <details className={MUTED_11}>
              <summary className={`cursor-pointer inline-flex ${IC} min-h-11 ${FS} ${WI}`}>
                Entries left out by the date window ({leftOutEvents.length})
              </summary>
              <ul className="mt-1 space-y-0.5">
                {leftOutEvents.map((event) => (
                  <li key={event.eventId}>
                    {event.dateIso || 'no date'} — {event.summary || 'Entry with no title'}
                  </li>
                ))}
              </ul>
            </details>
          )}
          <div className={`rounded-lg border ${WB} ${WS} p-2.5 space-y-2`}>
            <div className={ROW_BETWEEN}>
              <p className={MUTED_11}>
                {outdatedTasks.length === 0
                  ? 'No outdated open tasks (due before today).'
                  : `${outdatedLabel} due before today.`}
              </p>
              <button
                type="button"
                onClick={() => setClearConfirmOpen(true)}
                disabled={outdatedTasks.length === 0 || (!onDeleteTask && !onDeleteTasks) || clearBusy}
                className={`min-h-11 px-3 py-1.5 rounded-lg border ${WB} text-xs ${FS} ${WI} disabled:opacity-50`}
              >
                Clear outdated and overdue tasks
              </button>
            </div>
            {clearConfirmOpen && (
              <div
                role="group"
                aria-label="Confirm clear outdated and overdue tasks"
                className={`rounded-lg border border-[var(--workspace-terracotta)]/40 ${WC} p-2 space-y-2`}
              >
                <p className={`${T11} ${WI}`}>
                  {`Clear ${outdatedTasks.length} outdated (overdue) ${outdatedTasks.length === 1 ? 'task' : 'tasks'}? ${outdatedTasks.length === 1 ? 'It' : 'They'} will be deleted.`}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                          if ((!onDeleteTask && !onDeleteTasks) || outdatedTasks.length === 0 || clearBusy) return;
                          setClearBusy(true);
                          setClearMessage('');
                          try {
                            if (onDeleteTasks) {
                              await onDeleteTasks(outdatedTasks.map((task) => task.id));
                            } else if (onDeleteTask) {
                              for (const task of outdatedTasks) {
                                await onDeleteTask(task.id);
                              }
                            }
                            setClearMessage(`Cleared ${outdatedLabel}.`);
                          } catch {
                            // The clear button reports the failure in its own line; no store notice is duplicated here.
                            setClearMessage('Could not clear all outdated tasks. Try again.');
                          } finally {
                            setClearBusy(false);
                            setClearConfirmOpen(false);
                          }

                        }}
                    disabled={clearBusy}
                    className={`min-h-11 px-3 py-1.5 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-xs ${FS} disabled:opacity-60`}
                  >
                    {clearBusy ? 'Clearing…' : `Clear ${outdatedTasks.length} ${outdatedTasks.length === 1 ? 'task' : 'tasks'}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setClearConfirmOpen(false)}
                    className={`min-h-11 px-3 py-1.5 rounded-lg border ${WB} text-xs ${FS}`}
                  >
                    Keep tasks
                  </button>
                </div>
              </div>
            )}
            {clearMessage && (
              <p className={SEMIBOLD_11}>{clearMessage}</p>
            )}
          </div>
        </div>

        <div className={`flex flex-wrap ${IC} gap-2`}>
          <label htmlFor="calendar-import-file" className="sr-only">
            Calendar file (.ics)
          </label>
          <input
            ref={fileInputRef}
            id="calendar-import-file"
            type="file"
            accept=".ics,text/calendar"
            tabIndex={-1}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              void readFile(file);
            }}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={!!readBusy}
            className={SAGE_BUTTON}
          >
            Choose calendar file
          </button>
          <span className={MUTED_11}>
            Pick a .ics export from your calendar app.
          </span>
        </div>

        {readBusy && (
          <p role="status" className={SEMIBOLD_11}>
            {`Reading ${readBusy}… This can take a moment for a large calendar.`}
          </p>
        )}

        {readError && (
          <p role="alert" className={SEMIBOLD_11}>
            {readError}
          </p>
        )}

        {/* A chosen file that holds no readable entry says so: the count line below only exists
            when there is something to count, and a blank panel reads as a file that was ignored. */}
        {fileName && !readBusy && !readError && !applyMessage && sourceEvents.length === 0 && rows.length === 0 && (
          <p role="status" className={SEMIBOLD_11}>
            {emptyCalendarKind === 'not-calendar'
              ? `“${fileName}” is not a calendar export, so pick a .ics calendar file from your calendar app.`
              : `“${fileName}” is a calendar file with no events, so pick a calendar file that has events.`}
          </p>
        )}

        {fileName && !readBusy && !readError && !applyMessage && sourceEvents.length > 0 && rows.length === 0 && (
          <p role="status" className={SEMIBOLD_11}>
            {`No entries in “${fileName}” are inside the date window. Widen the dates to review them.`}
          </p>
        )}

        {rows.length > 0 && (
          <div className="space-y-2">
            <div className={`space-y-1 ${T11} ${WM}`}>
              <div className={ROW_BETWEEN}>
                <span>
                  {pendingRows.length === 0
                    ? `Read ${rows.length} entr${rows.length === 1 ? 'y' : 'ies'}${fileName ? ` in ${fileName}` : ''} — no breeding pairings ready.`
                    : `${rows.length} entr${rows.length === 1 ? 'y' : 'ies'}${fileName ? ` in ${fileName}` : ''} · ${rows.filter(rowMatched).length} matched · ${pendingRows.length} ready · ${skippedRows.length} skipped`}
                </span>
                <label className={`min-h-11 inline-flex ${IC} gap-1.5`}>
                  <input
                    type="checkbox"
                    checked={showAll}
                    onChange={(event) => setShowAll(event.target.checked)}
                    className="w-4 h-4 accent-[var(--workspace-sage)]"
                  />
                  Show every calendar entry
                </label>
              </div>
              {noPairingSummaryLines.length > 0 && (
                <div className="space-y-0.5">
                  {noPairingSummaryLines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              )}
              {unknownAnimalNames.length > 0 && (
                <details className={MUTED_11}>
                  <summary className={`cursor-pointer inline-flex ${IC} min-h-11 ${FS} ${WI}`}>
                    Names not in your herd ({unknownAnimalNames.length})
                  </summary>
                  <p className="mt-1">
                    These names appear in pairing titles but are not in your herd yet. Add them to
                    the herd, or choose “Create the animals the title names” on a row.
                  </p>
                  <ul className="mt-1 flex flex-wrap gap-1.5">
                    {unknownAnimalNames.map((name) => (
                      <li
                        key={name}
                        className="px-1.5 py-0.5 rounded bg-[var(--workspace-subtle)] font-mono"
                      >
                        {name}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>

            <ul className="space-y-2">
              {visibleRows.map((row) => {
                const speciesAnimals = animals.filter(
                  (animal) => animal.species === row.speciesName && !animal.archived
                );
                const matched = rowMatched(row);
                const savedDate = savedMatchByEvent.get(row.eventId);
                const choice = savedDate && !choices[row.eventId] ? 'skip' : rowChoice(row);
                const taskPlan = taskPlans.get(row.eventId);
                const sampleParentNames = [rowConfirmedSire(row), rowConfirmedDam(row)]
                  .filter((id) => id && (sampleManagedIds.has(id) || id.startsWith('seed-')))
                  .map((id) => animalsById.get(id)?.name || id);
                return (
                  <li
                    key={row.eventId}
                    className={`rounded-xl border p-3 space-y-1.5 ${
                      matched
                        ? 'border-[var(--workspace-border)] bg-[var(--workspace-surface)]'
                        : 'border-[var(--workspace-terracotta)]/40 bg-[var(--workspace-canvas)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className={`text-xs ${FS} ${WI}`}>
                        {rowLabel(row)}
                      </span>
                      <span className={MUTED_11}>
                        {row.dateIso || 'no date'}
                      </span>
                    </div>
                    <p className={MUTED_11}>
                      {row.speciesName || 'No species assigned'}
                      {row.note ? ` · ${row.note}` : ''}
                    </p>
                    {row.dateKind === 'due' && (
                      <p className={MUTED_11}>
                        Due date entry — the bred date is worked back from the species&rsquo;
                        gestation.
                      </p>
                    )}
                    {choice !== 'skip' && sampleParentNames.length > 0 && (
                      <p className={`${T11} text-[var(--workspace-terracotta)]`}>
                        Sample parent warning: {sampleParentNames.join(', ')}{' '}
                        {sampleParentNames.length === 1 ? 'is a sample animal' : 'are sample animals'}
                        , so offspring will be sample data too. Pick another animal, Skip, or import knowingly.
                      </p>
                    )}
                    {savedDate && (
                      <p className={`${T11} text-[var(--workspace-terracotta)]`}>
                        Already saved as a breeding for {savedDate}. Starts on Skip; choose Use an
                        animal in the herd or Create the animals the title names to import it again.
                      </p>
                    )}
                    <div
                      className="flex flex-wrap gap-x-3 gap-y-1.5"
                      role="group"
                      aria-label={`Decision for ${rowLabel(row)}`}
                    >
                      {(['herd', 'create', 'skip'] as const).map((option) => (
                        <label
                          key={option}
                          className={`min-h-11 inline-flex ${IC} gap-1.5 px-2 ${T11} ${WI}`}
                        >
                          <input
                            type="radio"
                            name={`calendar-import-choice-${row.eventId}`}
                            checked={choice === option}
                            disabled={
                              (!row.speciesName && option !== 'skip') ||
                              (option === 'create' && row.skipKind === 'unknown-parent')
                            }
                            onChange={() => setChoices((current) => ({ ...current, [row.eventId]: option }))}
                            className="w-4 h-4 accent-[var(--workspace-sage)]"
                          />
                          {option === 'herd'
                            ? 'Use an animal in the herd'
                            : option === 'create'
                              ? 'Create the animals the title names'
                              : 'Skip'}
                        </label>
                      ))}
                    </div>
                    {choice === 'skip' && (
                      <p className={MUTED_11}>
                        Skipped — counted at the end, never dropped.
                      </p>
                    )}
                    {choice === 'create' && (
                      <p className={MUTED_11}>
                        {row.sireId
                          ? `${row.sireQuery} is already in the herd.`
                          : `Adds ${row.sireQuery} as a sire.`}{' '}
                        {row.damId
                          ? `${row.damQuery} is already in the herd.`
                          : `Adds ${row.damQuery} as a dam.`}
                      </p>
                    )}
                    {choice !== 'skip' && taskPlan && (
                      <div className="space-y-0.5">
                        {taskPlan.create.length > 0 && (
                          <p className={MUTED_11}>
                            Adds {taskPlan.create.length} task
                            {taskPlan.create.length === 1 ? '' : 's'}:{' '}
                            {taskPlan.create
                              .map((task) => `${task.title} (${task.dueDateIso})`)
                              .join(', ')}
                          </p>
                        )}
                        {taskPlan.linked.map((linked) => (
                          <p
                            key={`${linked.existingId}-${linked.dueDateIso}`}
                            className={MUTED_11}
                          >
                            {linked.title} is already on {linked.dueDateIso} — linked, not added.
                          </p>
                        ))}
                      </div>
                    )}
                    {choice === 'herd' &&
                      (matched ? (
                        <p className={MUTED_11}>
                          {row.speciesName}: {formatCalendarAnimalLabel(animalsById.get(rowConfirmedSire(row)))} ×{' '}
                          {formatCalendarAnimalLabel(animalsById.get(rowConfirmedDam(row)))}
                        </p>
                      ) : row.speciesName ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {(['sireId', 'damId'] as const).map((side) => (
                              <label
                                key={side}
                                className={MUTED_11}
                              >
                                {side === 'sireId' ? 'Sire' : 'Dam'}
                                <select
                                  value={side === 'sireId' ? picks[row.eventId]?.sireId || row.sireId || row.sireSuggestionId : picks[row.eventId]?.damId || row.damId || row.damSuggestionId}
                                  onChange={(event) =>
                                  setPicks((current) => ({
                                    ...current,
                                    [row.eventId]: {
                                      sireId: current[row.eventId]?.sireId || row.sireId || row.sireSuggestionId,
                                      damId: current[row.eventId]?.damId || row.damId || row.damSuggestionId,
                                      ...{ [side]: event.target.value },
                                    },
                                  }))
                                }
                                  className={`mt-1 w-full min-h-11 px-2 rounded-lg border ${WB} ${WC} text-xs`}
                                >
                                  <option value="">Choose an animal…</option>
                                  {speciesAnimals.map((animal) => (
                                    <option key={animal.id} value={animal.id}>
                                      {formatCalendarAnimalLabel(animal)}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            ))}
                          </div>
                        ) : null)}
                  </li>
                );
              })}
            </ul>

            {taskReview.rows.length > 0 && (
              <div className={`space-y-2 border-t ${WB} pt-2`} aria-label="Dated tasks in the calendar">
                <div className={ROW_BETWEEN}>
                  <h3 className={`text-xs ${FS} ${WI}`}>
                    Dated tasks ({taskReadyCount} ready of {taskReview.rows.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={skipAllTasks}
                      className={`min-h-11 px-3 rounded-lg border ${WB} ${WS} text-xs ${FS} ${WI}`}
                    >
                      Skip all
                    </button>
                    <button
                      type="button"
                      onClick={selectNewTasks}
                      className={`min-h-11 px-3 rounded-lg border ${WB} ${WS} text-xs ${FS} ${WI}`}
                    >
                      Select new
                    </button>
                  </div>
                </div>
                <p className={MUTED_11}>
                  A dated title that is not a pairing can become a task on that day. The chore keeps
                  the title, the day it names and the animal it names. Nothing is written until you
                  press Create.
                </p>
                <ul className="space-y-2">
                  {taskReview.rows.map((taskRow) => {
                    const taskChoice = taskReview.rowChoice(taskRow);
                    const settledSpecies = taskReview.speciesFor(taskRow);
                    return (
                      <li
                        key={taskRow.eventId}
                        className={`rounded-xl border ${WB} ${WS} p-3 space-y-1.5`}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className={`text-xs ${FS} ${WI}`}>{taskRow.title}</span>
                          <span className={MUTED_11}>{taskRow.dateIso}</span>
                        </div>
                        <p className={MUTED_11}>
                          {settledSpecies || 'No species yet'}
                          {taskRow.animalHint ? ` · ${taskRow.animalHint}` : ''}
                          {taskRow.note ? ` · ${taskRow.note}` : ''}
                        </p>
                        {taskRow.existingTaskId && (
                          <p className={`${T11} text-[var(--workspace-terracotta)]`}>
                            A task with this title is already on this day. It starts on Skip;
                            choose Create task to add a second one.
                          </p>
                        )}
                        {!taskRow.speciesName && taskReview.speciesOptions.length > 1 && (
                          <label className={MUTED_11}>
                            Species
                            <select
                              value={taskReview.species[taskRow.eventId] ?? ''}
                              onChange={(event) =>
                                taskReview.setSpecies((current) => ({
                                  ...current,
                                  [taskRow.eventId]: event.target.value,
                                }))
                              }
                              className={`mt-1 w-full min-h-11 px-2 rounded-lg border ${WB} ${WC} text-xs`}
                            >
                              <option value="">Choose a species…</option>
                              {taskReview.speciesOptions.map((name) => (
                                <option key={name} value={name}>
                                  {name}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            aria-pressed={taskChoice === 'create'}
                            onClick={() =>
                              taskReview.setChoices((current) => ({
                                ...current,
                                [taskRow.eventId]: 'create',
                              }))
                            }
                            className={`min-h-11 px-3 rounded-lg border ${WB} text-xs ${FS} ${
                              taskChoice === 'create' ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]' : `${WS} ${WI}`
                            }`}
                          >
                            Create task
                          </button>
                          <button
                            type="button"
                            aria-pressed={taskChoice === 'skip'}
                            onClick={() =>
                              taskReview.setChoices((current) => ({
                                ...current,
                                [taskRow.eventId]: 'skip',
                              }))
                            }
                            className={`min-h-11 px-3 rounded-lg border ${WB} text-xs ${FS} ${
                              taskChoice === 'skip' ? 'bg-[var(--workspace-subtle)] ' + WI : `${WS} ${WI}`
                            }`}
                          >
                            Skip
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {!showAll && visibleRows.length === 0 && (
              <p className={MUTED_11}>
                Tick “Show every calendar entry” to see each title and its reason.
              </p>
            )}

            {onCreateBreedings || taskReview.onCreateTasks ? (
              <div className={`space-y-2 border-t ${WB} pt-2`}>
                <button
                  type="button"
                  onClick={applyConfirmed}
                  disabled={applyBusy || (pendingRows.length === 0 && taskReadyCount === 0)}
                  className={SAGE_BUTTON}
                >
                  {applyBusy
                    ? 'Creating…'
                    : createCounts.length > 0
                      ? `Create ${createCounts.join(' and ')}`
                      : 'Create'}
                </button>
                <p className={MUTED_11}>
                  Only the rows you confirmed are written. A pairing takes the calendar
                  entry&rsquo;s date as the bred date, the title&rsquo;s verb as the status and the
                  species profile&rsquo;s gestation as the due date. A task keeps the title, the day
                  and the animal it names, so the same chore is never saved twice.
                </p>
                {skippedRows.length > 0 && (
                  <ul aria-label="Skipped calendar entries" className="space-y-1">
                    {skippedRows.map((skipped) => (
                      <li
                        key={skipped.eventId}
                        className={MUTED_11}
                      >
                        Skipped <span className={`${FS}`}>{skipped.summary || 'Entry with no title'}</span> —{' '}
                        {skipped.reason}
                      </li>
                    ))}
                  </ul>
                )}
                {applyMessage && (
                  <p role="status" className={SEMIBOLD_11}>
                    {applyMessage}
                  </p>
                )}
              </div>
            ) : (
              <p className={`${T11} ${WM} border-t ${WB} pt-2`}>
                Creating records from these rows is the next step; nothing is written here until
                you press Clear.
              </p>
            )}
          </div>
        )}

        {applyMessage && rows.length === 0 && (
          <p role="status" className={SEMIBOLD_11}>
            {applyMessage}
          </p>
        )}
      </div>
    </DialogShell>
  );
}
