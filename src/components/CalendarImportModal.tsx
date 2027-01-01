/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Read a calendar file in, see which chores became pairings the app recognized, and
 * fix the ones it could not place — without leaving the page or losing an entry.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Calendar import review dialog.
 *
 * It reads a chosen `.ics` file through `parseIcsEvents`, matches every event through
 * `matchCalendarEvents`, and shows the result as an editable list:
 *
 * - Matched rows and pairing rows still waiting on a keeper decision appear by default, including
 *   ones whose species or animal is unresolved, so the keeper can see what needs a look.
 * - Rows that are not a pairing or carry no readable date stay hidden behind "Show every calendar entry", which
 *   is the checkbox a keeper ticks when something is missing and they want to find their typo.
 * - Every row offers three answers: use an animal already in the herd, create the animal the title
 *   names, or skip. A skipped row is named in the closing count, never dropped in silence — that
 *   count is what turns a stranded calendar entry into a decision the keeper can see.
 * - A herd answer offers a picker of that species' animals, preselected with the suggestion, so the
 *   keeper can accept or correct it without retyping the title.
 *
 * The dialog never touches storage itself. Writing the pairings is an injected callback prop
 * (`onCreateBreedings`), and only rows the keeper confirmed are handed to it — a suggestion nobody
 * confirmed can never become a record. Without that prop the review stays read-only.
 *
 * The header states the scope: only a pairing title shaped like `RAB - bred Buck x Dam` or
 * `Bred - Buck x Dam` becomes a breeding record, and a dated title that is not a pairing (a chore, a
 * vet visit) is left unread and never becomes a task. When no row can become a pairing, the summary
 * says what was read and why each kind of title stayed skipped, in plain words. `notice` is the
 * one-off sentence a caller shows when there is nothing to review.
 *
 * The dialog pieces live under `src/components/calendarImport/`: shared constants and types, the
 * parsers and file read, the plan and summary builders, the shell, date window, file picker,
 * status messages, review list and apply panel. This file keeps the exported component and its props.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { todayDateIso, type Animal, type BreedingRecord, type SpeciesProfile, type WorkspaceTask } from '../domain/models';
import { calendarImportDateWindowPreset, countCalendarImportEventsLeftOut, isCalendarImportDateInWindow, isCalendarImportDateUnreadable, matchCalendarEvents, matchCalendarTaskEvents, type CalendarImportDateWindow, type CalendarImportEventInput, type CalendarImportRow, type CalendarImportTaskRow } from '../domain/calendarImportMatching';
import { CALENDAR_IMPORT_DUPLICATE_REASON, findExistingBreeding, resolveCalendarImportPlan, type CalendarImportRowAnswer, type CalendarImportRowChoice } from '../domain/calendarImportApply';
import { selectOutdatedTasks } from '../domain/calendarImportTasks';
import type { CalendarImportSettings } from '../domain/calendarImportSettings';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { parseIcsEntries } from '@features/ics-calendar/icsReader';
import { sanitizeFileName } from '../domain/inputSanitization';
import renderCalendarImportDialog, { emptyCalendarKindFor, icsRefusal, icsTextCapRefusal } from './calendarImport/CalendarImportSections';
import { buildCalendarImportTaskPlans } from './calendarImport/tasks';

import { ICS_READ_TIMEOUT_MS, MAX_ICS_EVENTS, MAX_ICS_FILE_BYTES, type CalendarImportApplyRow, type CalendarImportSourceEvent, type CalendarImportTaskApplyRow, type EmptyCalendarKind, type ManualPick } from './calendarImport/shared';

export { MAX_ICS_EVENTS, MAX_ICS_FILE_BYTES } from './calendarImport/shared';
export type { CalendarImportApplyRow, CalendarImportSourceEvent } from './calendarImport/shared';

interface CalendarImportModalProps {
  open: boolean;
  onClose: () => void;
  speciesProfiles: SpeciesProfile[];
  animals: Animal[];
  settings?: CalendarImportSettings;
  /** Text to review without a file picker; used by tests and by a caller that already has the bytes. */
  initialIcsText?: string;
  /**
   * Entries a caller already fetched (the Google account path), reviewed through the same matcher as
   * an `.ics` file. Reading them never performs a network call of its own.
   */
  initialEvents?: CalendarImportSourceEvent[];
  /**
   * Writes the keeper's confirmed rows and resolves with how many were created. Injected by the host
   * panel so this dialog owns no storage path; when it is absent the review is read-only.
   */
  onCreateBreedings?: (rows: CalendarImportApplyRow[]) => Promise<number>;
  /**
   * Writes the dated chores the keeper confirmed, and resolves with how many tasks were created.
   * Injected by the host panel, so this dialog owns no storage path; when it is absent the task
   * section is read-only.
   */
  onCreateTasks?: (rows: CalendarImportTaskApplyRow[]) => Promise<number>;
  /**
   * The workspace's chores. A chore already on that animal and that day is linked by the row and
   * skipped by the write, so an import never doubles one the keeper already has.
   */
  tasks?: WorkspaceTask[];
  /** Saved breedings, so a repeat import shows a likely match and starts that row on Skip. */
  breedings?: BreedingRecord[];
  /** The calendar day used for the default window and the outdated-task count; tests pin it. */
  todayIso?: string;
  /** Deletes one outdated task from the import review's clear button. */
  onDeleteTask?: (taskId: string) => Promise<void> | void;
  /** Deletes the outdated tasks in one store write; when absent the review deletes them one by one. */
  onDeleteTasks?: (taskIds: string[]) => Promise<boolean | void> | void;
  /**
   * A sentence to show at the top when there is nothing to review yet — the Settings sample in a
   * workspace that cannot match anything names the missing species code and where to set it.
   */
  notice?: string;
}

export function CalendarImportModal({
  open,
  onClose,
  speciesProfiles,
  animals,
  settings,
  initialIcsText,
  initialEvents,
  onCreateBreedings,
  onCreateTasks,
  tasks = [],
  breedings = [],
  todayIso,
  onDeleteTask,
  onDeleteTasks,
  notice,
}: CalendarImportModalProps) {
  const today = todayIso ?? todayDateIso();
  // One parser for both sources: a VEVENT and a fetched account entry become the same review row,
  // so a spelling the `.ics` path understands is understood here too.
  const eventsFromSource = useCallback(
    (events: CalendarImportSourceEvent[]): CalendarImportEventInput[] =>
      events.map((event, index) => ({
        eventId: event.id || `event-${index}`,
        summary: event.summary,
        dateIso: event.dateIso,
        allDay: event.allDay ?? false,
      })),
    []
  );

  const eventsFromIcs = useCallback(
    (text: string): CalendarImportEventInput[] =>
      parseIcsEntries(text).map((entry, index) =>
        entry.kind === 'event'
          ? {
              eventId: entry.uid || `event-${index}`,
              summary: entry.summary,
              dateIso: entry.startIso,
              allDay: entry.allDay,
            }
          : {
              eventId: entry.uid || `event-${index}`,
              summary: '',
              dateIso: entry.startIso,
              allDay: entry.allDay,
              skipReason: 'This calendar entry has no title, so there is nothing to save.',
            }
      ),
    []
  );

  const seedLabel = initialIcsText ? 'Sample calendar' : initialEvents ? 'Google Calendar' : '';
  const seedRefusal = (() => {
    if (!seedLabel) return null;
    if (initialIcsText) {
      if (initialIcsText.length > MAX_ICS_FILE_BYTES) return icsRefusal(seedLabel, 'is over the 2 MB calendar file limit.');
      return icsTextCapRefusal(initialIcsText, seedLabel);
    }
    if (initialEvents && initialEvents.length > MAX_ICS_EVENTS) return icsRefusal(seedLabel, 'has over 1,000 events, so it was not opened.');
    return null;
  })();

  const [sourceEvents, setSourceEvents] = useState<CalendarImportEventInput[]>(() => {
    if (seedRefusal) return [];
    if (initialIcsText) return eventsFromIcs(initialIcsText);
    if (initialEvents) return eventsFromSource(initialEvents);
    return [];
  });
  const [dateWindow, setDateWindow] = useState<CalendarImportDateWindow>(() =>
    calendarImportDateWindowPreset('recent', today)
  );
  const [fileName, setFileName] = useState(seedLabel);
  const [showAll, setShowAll] = useState(false);
  const [picks, setPicks] = useState<Record<string, ManualPick>>({});
  const [choices, setChoices] = useState<Record<string, CalendarImportRowChoice>>({});
  // The task list has its own answers, so a chore is never confused with a pairing row.
  const [taskChoices, setTaskChoices] = useState<Record<string, CalendarImportRowChoice>>({});
  const [taskSpecies, setTaskSpecies] = useState<Record<string, string>>({});
  const [applyBusy, setApplyBusy] = useState(false);
  const [applyMessage, setApplyMessage] = useState('');
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [clearBusy, setClearBusy] = useState(false);
  const [clearMessage, setClearMessage] = useState('');
  const [readBusy, setReadBusy] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(seedRefusal);
  const [emptyCalendarKind, setEmptyCalendarKind] = useState<EmptyCalendarKind | null>(() =>
    !seedRefusal && initialIcsText && sourceEvents.length === 0
      ? emptyCalendarKindFor(initialIcsText)
      : null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const readRequestId = useRef(0);
  const rows = useMemo(
    () =>
      matchCalendarEvents({
        events: sourceEvents,
        speciesProfiles,
        animals,
        settings,
        dateWindow,
      }),
    [sourceEvents, speciesProfiles, animals, settings, dateWindow]
  );

  // A caller can reopen the dialog with a different built-in calendar (the Settings sample): seeding it
  // on open is what makes "load the sample" work more than once, since this component stays mounted.
  // Every open starts a fresh review: with no seed the rows and the file name are cleared, so a second
  // open never shows the previous file's rows beside an empty file box.
  useEffect(() => {
    if (!open) return;
    const seeded = !!(initialIcsText || initialEvents);
    const seededEvents = seedRefusal
      ? []
      : initialIcsText
        ? eventsFromIcs(initialIcsText)
        : eventsFromSource(initialEvents ?? []);
    setSourceEvents(seededEvents);
    setEmptyCalendarKind(
      initialIcsText && !seedRefusal && seededEvents.length === 0
        ? emptyCalendarKindFor(initialIcsText)
        : null
    );
    setDateWindow(calendarImportDateWindowPreset('recent', today));
    setFileName(seeded ? (initialIcsText ? 'Sample calendar' : 'Google Calendar') : '');
    setPicks({});
    setChoices({});
    setTaskChoices({});
    setTaskSpecies({});
    setShowAll(false);
    setApplyMessage('');
    setClearConfirmOpen(false);
    setClearMessage('');
    readRequestId.current += 1;
    setReadBusy(null);
    setReadError(seedRefusal);
    // Re-seed only when the dialog opens or its seed inputs change, never on every render.
  }, [open, initialIcsText, initialEvents, today, eventsFromIcs, eventsFromSource, seedRefusal]);

  // Focus into the dialog, a real Tab trap, Escape, the inert page behind it, and focus back to the
  // button that opened it — all from the house dialog hook, so this dialog behaves like the others.
  const dialogRef = useAccessibleDialog<HTMLDivElement>({ isOpen: open, onClose });

  const animalsById = useMemo(() => {
    const map = new Map<string, Animal>();
    animals.forEach((animal) => map.set(animal.id, animal));
    return map;
  }, [animals]);

  const recentWindow = useMemo(
    () => calendarImportDateWindowPreset('recent', today),
    [today]
  );
  const widerWindow = useMemo(
    () => calendarImportDateWindowPreset('wider', today),
    [today]
  );
  const leftOutCount = useMemo(
    () => countCalendarImportEventsLeftOut(sourceEvents, dateWindow),
    [sourceEvents, dateWindow]
  );
  const leftOutMessage =
    leftOutCount === 0
      ? 'The date window left out no entries.'
      : `The date window left out ${leftOutCount} ${leftOutCount === 1 ? 'entry' : 'entries'}.`;
  // The sentence above says how many entries the window left out; this list says which ones, so
  // the keeper can widen the window knowingly instead of guessing.
  const leftOutEvents = useMemo(
    () =>
      sourceEvents.filter(
        (event) =>
          !isCalendarImportDateUnreadable(event.dateIso) &&
          !isCalendarImportDateInWindow(event.dateIso, dateWindow)
      ),
    [sourceEvents, dateWindow]
  );
  // The pairing titles that name an animal not in the herd all stay skipped; this is the list of
  // those names (each name once), so the keeper can add them or choose Create instead.
  const unknownAnimalNames = useMemo(() => {
    const names = new Map<string, string>();
    for (const row of rows) {
      if (row.status !== 'species-unknown' || row.skipKind !== 'species-not-settled') continue;
      for (const query of [row.sireQuery, row.damQuery]) {
        const name = query.trim();
        if (!name) continue;
        const key = name.toLowerCase();
        if (!names.has(key)) names.set(key, name);
      }
    }
    return [...names.values()].sort((a, b) => a.localeCompare(b));
  }, [rows]);
  const outdatedTasks = useMemo(() => selectOutdatedTasks(tasks, today), [tasks, today]);


  // The dated chores the pairing matcher leaves alone, read from the same entries and the same date
  // window. They are candidates only: the review decides, and nothing here is written.
  const taskRows = useMemo(
    () =>
      matchCalendarTaskEvents({
        events: sourceEvents,
        speciesProfiles,
        animals,
        settings,
        dateWindow,
        existingTasks: tasks.map((task) => ({
          id: task.id,
          title: task.title,
          dueDateIso: task.dueDateIso,
          species: task.species,
        })),
      }),
    [sourceEvents, speciesProfiles, animals, settings, dateWindow, tasks]
  );
  // A title that named no species waits for the keeper's pick, so the row starts on Skip until one
  // is chosen; a chore the herd already has on that day starts on Skip too.
  const taskSpeciesFor = (row: CalendarImportTaskRow): string =>
    (row.speciesName || taskSpecies[row.eventId] || '').trim();
  const taskRowChoice = (row: CalendarImportTaskRow): CalendarImportRowChoice =>
    taskChoices[row.eventId] ??
    (row.existingTaskId || !taskSpeciesFor(row) ? 'skip' : 'create');
  // Without a task writer the list is a read-only view: it is shown, but nothing is offered for
  // writing, so the Create button can never promise a task it cannot save.
  const pendingTaskRows: CalendarImportTaskApplyRow[] = (onCreateTasks ? taskRows : []).flatMap((row) => {
    if (taskRowChoice(row) !== 'create') return [];
    const speciesName = taskSpeciesFor(row);
    if (!speciesName) return [];
    return [
      {
        eventId: row.eventId,
        title: row.title,
        speciesName,
        dueDateIso: row.dateIso,
        linkedAnimalId: row.animalId,
        linkedAnimalName: row.animalId
          ? (animalsById.get(row.animalId)?.name ?? row.animalHint)
          : '',
        existingTaskId: row.existingTaskId,
      },
    ];
  });


  const { plan, savedMatchByEvent } = useMemo(() => {
    // The keeper's three answers become pairings and a named skip list. A row with no species, no date,
    // or an answer whose animals do not resolve is reported rather than silently left out. A row
    // whose pairing and bred date match a saved breeding starts on Skip unless the keeper chooses to
    // import it again (K3, repeat import keeps the keeper in the decision).
    const answers: Record<string, CalendarImportRowAnswer> = {};
    for (const [eventId, choice] of Object.entries(choices)) {
      const pick = picks[eventId];
      answers[eventId] = {
        choice,
        ...(pick?.sireId ? { sireId: pick.sireId } : {}),
        ...(pick?.damId ? { damId: pick.damId } : {}),
      };
    }
    const build = (a: Record<string, CalendarImportRowAnswer>) =>
      resolveCalendarImportPlan({ rows, answers: a, animals, speciesProfiles, dateWindow });
    const first = build(answers);
    const savedMatchByEvent = new Map<string, string>();
    for (const pairing of first.pairings) {
      const found = breedings.length ? findExistingBreeding(breedings, pairing) : undefined;
      if (found) savedMatchByEvent.set(pairing.eventId, found.bredDateIso);
    }
    if (savedMatchByEvent.size === 0) return { plan: first, savedMatchByEvent };
    const skipSaved: Record<string, CalendarImportRowAnswer> = { ...answers };
    for (const eventId of savedMatchByEvent.keys()) {
      if (!choices[eventId]) skipSaved[eventId] = { ...skipSaved[eventId], choice: 'skip' };
    }
    return { plan: build(skipSaved), savedMatchByEvent };
  }, [rows, choices, picks, animals, speciesProfiles, dateWindow, breedings]);

  // What a write would create: each pairing, with a herd animal where the keeper chose one and the
  // title's own name where the animal has to be created first.
  const pendingRows = plan.pairings.map((pairing) => ({
    eventId: pairing.eventId,
    speciesName: pairing.speciesName,
    bredDateIso: pairing.bredDateIso,
    status: pairing.status,
    sire: animalsById.get(pairing.sire.animalId) ?? null,
    sireName: pairing.sire.name,
    dam: animalsById.get(pairing.dam.animalId) ?? null,
    damName: pairing.dam.name,
  }));
  const skippedRows = plan.skipped;

  const taskPlans = useMemo(
    () => buildCalendarImportTaskPlans(plan, speciesProfiles, tasks, animals),
    [plan, speciesProfiles, tasks, animals]
  );

  const applyConfirmed = async () => {
    const writesPairings = !!onCreateBreedings && pendingRows.length > 0;
    const writesTasks = !!onCreateTasks && pendingTaskRows.length > 0;
    if (applyBusy || (!writesPairings && !writesTasks)) return;
    setApplyBusy(true);
    setApplyMessage('');
    // Each kind is written and counted on its own, so a refused pairing never reads as a refused
    // task, and the closing line names exactly what was created.
    const notes: string[] = [];
    const failed: string[] = [];
    let pairingsCreated = 0;
    let tasksCreated = 0;
    if (writesPairings) {
      try {
        pairingsCreated = await onCreateBreedings(pendingRows);
        if (pairingsCreated >= pendingRows.length) {
          const applied = new Set(pendingRows.map((row) => row.eventId));
          // A Bred entry's matching Due entry (or a repeated title on the same day) is skipped as a
          // duplicate of a row that is now saved. Remove it too, or re-planning the rows left in the
          // dialog would see it as the first of its pairing and offer to create it a second time.
          const duplicateIds = new Set(
            plan.skipped
              .filter((skipped) => skipped.reason === CALENDAR_IMPORT_DUPLICATE_REASON)
              .map((skipped) => skipped.eventId)
          );
          const consumed = new Set([...applied, ...duplicateIds]);
          setSourceEvents((current) => current.filter((event) => !consumed.has(event.eventId)));
          setPicks((current) => {
            const next = { ...current };
            consumed.forEach((eventId) => delete next[eventId]);
            return next;
          });
          setChoices((current) => {
            const next = { ...current };
            consumed.forEach((eventId) => delete next[eventId]);
            return next;
          });
        }
        notes.push(
          pairingsCreated === 1
            ? 'Created 1 breeding record'
            : pairingsCreated >= pendingRows.length
              ? `Created ${pairingsCreated} breeding records`
              : `Created ${pairingsCreated} of ${pendingRows.length} breeding records`
        );
      } catch {
        // Silent by design: the store already reports a persistence failure to the keeper, and the
        // status line below is this dialog's whole error surface.
        failed.push('the pairings');
      }
    }
    if (writesTasks) {
      try {
        tasksCreated = await onCreateTasks(pendingTaskRows);
        if (tasksCreated >= pendingTaskRows.length && tasksCreated > 0) {
          const consumed = new Set(pendingTaskRows.map((row) => row.eventId));
          setSourceEvents((current) => current.filter((event) => !consumed.has(event.eventId)));
          setTaskChoices((current) => {
            const next = { ...current };
            consumed.forEach((eventId) => delete next[eventId]);
            return next;
          });
        }
        notes.push(
          tasksCreated === 1
            ? 'created 1 task'
            : tasksCreated >= pendingTaskRows.length
              ? `created ${tasksCreated} tasks`
              : `created ${tasksCreated} of ${pendingTaskRows.length} tasks`
        );
      } catch {
        // Silent by design: the store reports the persistence failure itself, and the status line
        // below is this dialog's whole error surface.
        failed.push('the tasks');
      }
    }
    // The closing count names the rows that stayed behind: a skipped entry is reported here, never
    // dropped in silence.
    const skippedNote =
      skippedRows.length === 0
        ? ''
        : ` ${skippedRows.length} entr${skippedRows.length === 1 ? 'y' : 'ies'} skipped.`;
    const written = notes.length > 0 ? `${notes.join(' and ')}.` : '';
    const refused =
      failed.length === 0
        ? ''
        : ` Nothing was written because ${failed.join(' and ')} could not be created. Try again.`;
    setApplyMessage(`${written}${refused}${skippedNote}`.trim());
    setApplyBusy(false);
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    const requestId = ++readRequestId.current;
    const safeName = sanitizeFileName(file.name);
    setFileName(safeName);
    setPicks({});
    setChoices({});
    setTaskChoices({});
    setTaskSpecies({});
    setClearMessage('');
    setEmptyCalendarKind(null);
    setSourceEvents([]);
    if (file.size > MAX_ICS_FILE_BYTES) {
      setReadBusy(null);
      setReadError(icsRefusal(safeName, 'is over the 2 MB calendar file limit.'));
      return;
    }
    setReadBusy(safeName);
    setReadError(null);
    let timedOut = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const text = await Promise.race([
        file.text(),
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(() => {
            timedOut = true;
            reject(new Error('Calendar file read timed out'));
          }, ICS_READ_TIMEOUT_MS);
        }),
      ]);
      if (requestId !== readRequestId.current) return;
      const refusal =
        text.length > MAX_ICS_FILE_BYTES
          ? icsRefusal(safeName, 'is over the 2 MB calendar file limit.')
          : icsTextCapRefusal(text, safeName);
      if (refusal) {
        setReadError(refusal);
        setSourceEvents([]);
        setEmptyCalendarKind(null);
        return;
      }
      // A renamed phone calendar may carry any extension, so the file's own text can prove it.
      const namedCalendar =
        /\.(?:ics|cal)$/i.test(file.name) || /^text\/calendar$/i.test(file.type.trim());
      if (!namedCalendar && !/BEGIN:VCALENDAR/i.test(text)) {
        setReadError(`“${safeName}” is not a calendar file. Choose an .ics or .cal calendar export.`);
        setSourceEvents([]);
        setEmptyCalendarKind(null);
        return;
      }
      const entries = eventsFromIcs(text);
      setSourceEvents(entries);
      setEmptyCalendarKind(entries.length === 0 ? emptyCalendarKindFor(text) : null);
    } catch {
      // The read failure is shown in this dialog's own readError line, never silently dropped.
      if (requestId !== readRequestId.current) return;
      setReadError(
        timedOut
          ? `“${safeName}” took too long to read. Choose the calendar file again.`
          : `Could not read “${safeName}”. Choose another calendar file, or check that this one is an .ics or .cal export.`
      );
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      if (requestId === readRequestId.current) setReadBusy(null);
    }
  };

  if (!open) return null;

  return renderCalendarImportDialog(
    dialogRef, onClose, notice, dateWindow, setDateWindow, recentWindow, widerWindow, sourceEvents, leftOutMessage, leftOutEvents, outdatedTasks, onDeleteTask, onDeleteTasks, clearBusy, clearConfirmOpen, setClearConfirmOpen, setClearBusy, setClearMessage, clearMessage, fileInputRef, readBusy, readFile, readError, fileName, applyMessage, emptyCalendarKind, rows, pendingRows, skippedRows, showAll, setShowAll, unknownAnimalNames, animals, animalsById, picks, savedMatchByEvent, choices, setChoices, setPicks, taskPlans, onCreateBreedings, applyBusy, applyConfirmed,
    {
      rows: taskRows,
      choices: taskChoices,
      setChoices: setTaskChoices,
      species: taskSpecies,
      setSpecies: setTaskSpecies,
      speciesOptions: speciesProfiles.map((profile) => profile.name),
      rowChoice: taskRowChoice,
      speciesFor: taskSpeciesFor,
      pending: pendingTaskRows,
      onCreateTasks,
    }
  );
}
