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
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  Animal,
  BreedingRecord,
  BreedingStatus,
  SpeciesProfile,
  WorkspaceTask,
} from '../domain/models';
import {
  addDaysIso,
  collectSampleManagedAnimalIds,
  resolveSpeciesProfile,
  todayDateIso,
} from '../domain/models';
import {
  calendarImportDateWindowPreset,
  countCalendarImportEventsLeftOut,
  isCalendarImportDateInWindow,
  isCalendarImportDateUnreadable,
  matchCalendarEvents,
  type CalendarImportDateWindow,
  type CalendarImportEventInput,
  type CalendarImportRow,
} from '../domain/calendarImportMatching';
import {
  CALENDAR_IMPORT_DUPLICATE_REASON,
  defaultCalendarImportChoice,
  findExistingBreeding,
  resolveCalendarImportPlan,
  type CalendarImportRowAnswer,
  type CalendarImportRowChoice,
} from '../domain/calendarImportApply';
import {
  planCalendarImportTasks,
  selectOutdatedTasks,
  type CalendarImportTaskPlan,
} from '../domain/calendarImportTasks';
import type { CalendarImportSettings } from '../domain/calendarImportSettings';
import { parseIcsEntries } from '@features/ics-calendar/icsReader';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';
import { ModuleBadge } from './ModuleBadgeInspector';

const MUTED_11 = 'text-[11px] text-[var(--workspace-muted)]';
const SEMIBOLD_11 = 'text-[11px] font-semibold text-[var(--workspace-ink)]';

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

const ICS_READ_TIMEOUT_MS = 30_000;
export const MAX_ICS_FILE_BYTES = 2 * 1024 * 1024;
const MAX_ICS_LINES = 10_000;
export const MAX_ICS_EVENTS = 1_000;

function icsFileSizeRefusal(fileName: string): string {
  return `“${fileName}” is over the 2 MB calendar file limit. Pick a smaller .ics calendar file.`;
}

function icsLineRefusal(fileName: string): string {
  return `“${fileName}” has over 10,000 lines, so it was not opened. Pick a smaller .ics calendar file.`;
}

function icsEventRefusal(fileName: string): string {
  return `“${fileName}” has over 1,000 events, so it was not opened. Pick a smaller .ics calendar file.`;
}

function icsTextCapRefusal(text: string, fileName: string): string | null {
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
      if (events > MAX_ICS_EVENTS) return icsEventRefusal(fileName);
    }
    if (atEnd) break;
    if (code === 13 && text.charCodeAt(i + 1) === 10) i += 1;
    lines += 1;
    if (lines > MAX_ICS_LINES) return icsLineRefusal(fileName);
    lineStart = i + 1;
  }
  return null;
}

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

interface ManualPick {
  sireId: string;
  damId: string;
}

type EmptyCalendarKind = 'calendar-no-events' | 'not-calendar';

function emptyCalendarKindFor(text: string): EmptyCalendarKind {
  return /\bBEGIN:VCALENDAR\b/i.test(text) ? 'calendar-no-events' : 'not-calendar';
}

function formatCalendarAnimalLabel(animal: Animal | undefined): string {
  if (!animal) return '';
  const tattoo = animal.tattoo ? ` · ${animal.tattoo}` : '';
  return `${animal.name || '(unnamed)'}${tattoo}`;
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
      if (initialIcsText.length > MAX_ICS_FILE_BYTES) return icsFileSizeRefusal(seedLabel);
      return icsTextCapRefusal(initialIcsText, seedLabel);
    }
    if (initialEvents && initialEvents.length > MAX_ICS_EVENTS) return icsEventRefusal(seedLabel);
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
    const seeded = Boolean(initialIcsText || initialEvents);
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

  // What the picker shows: the confirmed animal, else the suggestion, so a near miss is one click
  // from right. What counts as matched: only a real match or the keeper's own pick — a suggestion
  // that nobody confirmed must not be reported as a match.
  const rowSire = (row: CalendarImportRow): string =>
    picks[row.eventId]?.sireId || row.sireId || row.sireSuggestionId;
  const rowDam = (row: CalendarImportRow): string =>
    picks[row.eventId]?.damId || row.damId || row.damSuggestionId;
  const rowConfirmedSire = (row: CalendarImportRow): string =>
    picks[row.eventId]?.sireId || row.sireId;
  const rowConfirmedDam = (row: CalendarImportRow): string =>
    picks[row.eventId]?.damId || row.damId;
  const rowMatched = (row: CalendarImportRow): boolean =>
    Boolean(rowConfirmedSire(row) && rowConfirmedDam(row));
  // Sample-parent guard: a pairing matched to a sample animal is flagged in the review, so the
  // keeper picks a different animal or Skip instead of landing offspring that are sample data
  // without ever being told (audit #4 finding 1, calendar variant).
  const sampleManagedIds = collectSampleManagedAnimalIds(animals);
  const rowSampleParentNames = (row: CalendarImportRow): string[] =>
    [rowConfirmedSire(row), rowConfirmedDam(row)]
      .filter((id) => id && (sampleManagedIds.has(id) || id.startsWith('seed-')))
      .map((id) => animalsById.get(id)?.name || id);

  const rowLabel = (row: CalendarImportRow): string => row.summary || 'Entry with no title';
  const rowChoice = (row: CalendarImportRow): CalendarImportRowChoice =>
    choices[row.eventId] ?? defaultCalendarImportChoice(row);
  const setChoice = (row: CalendarImportRow, choice: CalendarImportRowChoice) =>
    setChoices((current) => ({ ...current, [row.eventId]: choice }));

  const matchedCount = rows.filter(rowMatched).length;
  // Show every pairing row by default (matched, animal-unmatched, species-unknown) and a row
  // answered `create`. A species-unknown row stays skipped and its Create/Herd controls stay
  // disabled, so no parent or mate is guessed for it. Rows that are not a pairing or carry no
  // readable date (`unparsed`) stay behind the tick.
  const visibleRows = showAll
    ? rows
    : rows.filter((row) => row.status !== 'unparsed' || rowChoice(row) === 'create');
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
  const outdatedLabel = `${outdatedTasks.length} outdated ${outdatedTasks.length === 1 ? 'task' : 'tasks'}`;

  const clearCalendarOutdatedTasks = async () => {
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
  };

  // The keeper's three answers become pairings and a named skip list. A row with no species, no date,
  // or an answer whose animals do not resolve is reported rather than silently left out. A row
  // whose pairing and bred date match a saved breeding starts on Skip unless the keeper chooses to
  // import it again (K3, repeat import keeps the keeper in the decision).
  const { plan, savedMatchByEvent } = useMemo(() => {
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
  const pendingRows: CalendarImportApplyRow[] = plan.pairings.map((pairing) => ({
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

  // The chores each pairing implies, split into the ones it adds and the ones the keeper already has.
  // The dates come from the same generator the Breeding page uses, so the review cannot promise a
  // chore the write would not make.
  const taskPlans = useMemo(() => {
    const map = new Map<string, CalendarImportTaskPlan>();
    for (const pairing of plan.pairings) {
      const profile = resolveSpeciesProfile(pairing.speciesName, speciesProfiles);
      const breeding: BreedingRecord = {
        id: '',
        species: pairing.speciesName,
        sireId: pairing.sire.animalId,
        damId: pairing.dam.animalId,
        sireName: pairing.sire.name,
        damName: pairing.dam.name,
        bredDateIso: pairing.bredDateIso,
        expectedDueDateIso: addDaysIso(pairing.bredDateIso, profile.gestationDays),
        actualBirthDateIso: '',
        projectedCoiPercent: 0,
        liveCount: 0,
        stillbornCount: 0,
        fosteredCount: 0,
        weanedCount: 0,
        offspringCreated: false,
        status: pairing.status,
        notes: '',
        createdAt: '',
        updatedAt: '',
      };
      map.set(
        pairing.eventId,
        planCalendarImportTasks({ breeding, speciesProfile: profile, existingTasks: tasks })
      );
    }
    return map;
  }, [plan, speciesProfiles, tasks]);

  const applyConfirmed = async () => {
    if (!onCreateBreedings || applyBusy || pendingRows.length === 0) return;
    setApplyBusy(true);
    setApplyMessage('');
    try {
      const created = await onCreateBreedings(pendingRows);
      if (created >= pendingRows.length) {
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
      // The closing count names the rows that stayed behind: a skipped entry is reported here, never
      // dropped in silence.
      const skippedNote =
        skippedRows.length === 0
          ? ''
          : ` ${skippedRows.length} entr${skippedRows.length === 1 ? 'y' : 'ies'} skipped.`;
      setApplyMessage(
        (created === 1
          ? 'Created 1 breeding record.'
          : created >= pendingRows.length
            ? `Created ${created} breeding records.`
            : `Created ${created} of ${pendingRows.length} breeding records.`) + skippedNote
      );
    } catch {
      // Silent by design: the store already reports a persistence failure to the keeper, and the
      // status line below is this dialog's whole error surface.
      setApplyMessage('Nothing was written because the pairings could not be created. Try again.');
    } finally {
      setApplyBusy(false);
    }
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    const requestId = ++readRequestId.current;
    setFileName(file.name);
    setPicks({});
    setChoices({});
    setClearMessage('');
    setEmptyCalendarKind(null);
    setSourceEvents([]);
    if (file.size > MAX_ICS_FILE_BYTES) {
      setReadBusy(null);
      setReadError(icsFileSizeRefusal(file.name));
      return;
    }
    setReadBusy(file.name);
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
          ? icsFileSizeRefusal(file.name)
          : icsTextCapRefusal(text, file.name);
      if (refusal) {
        setReadError(refusal);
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
          ? `“${file.name}” took too long to read. Choose the calendar file again.`
          : `Could not read “${file.name}”. Choose another calendar file, or check that this one is a .ics export.`
      );
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      if (requestId === readRequestId.current) setReadBusy(null);
    }
  };

  const setPick = (row: CalendarImportRow, side: 'sireId' | 'damId', value: string) => {
    setPicks((current) => ({
      ...current,
      [row.eventId]: {
        sireId: current[row.eventId]?.sireId || row.sireId || row.sireSuggestionId,
        damId: current[row.eventId]?.damId || row.damId || row.damSuggestionId,
        ...{ [side]: value },
      },
    }));
  };

  if (!open) return null;

  return (
    <DialogShell
      dialogRef={dialogRef}
      className="fixed inset-0 z-(--z-modal) flex items-center justify-center p-4 bg-black/50"
      ariaLabelledBy="calendar-import-title"
    >
      <div className="relative w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] p-5 space-y-4 scrollbar-themed">
        <ModuleBadge moduleId="ics-calendar" />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="calendar-import-title"
              className="text-base font-bold text-[var(--workspace-ink)]"
            >
              Import from a calendar file
            </h2>
            <p className="text-[11px] text-[var(--workspace-muted)] mt-1 leading-relaxed">
              Only pairing titles — like <code>RAB - bred Buck x Dam</code>,{' '}
              <code>Bred - Dam x Sire</code>, <code>Due - Dam x Sire</code> or{' '}
              <code>T033 - Due (Jake)</code> — can become breeding records. Other dated titles —
              tasks such as <code>Palpation Check: …</code>, vet visits, shows and kindled notes —
              stay unread for now and are not imported as tasks. Missing animals can be added when
              you choose Create. Nothing is written to your records here until you press Create
              or Clear.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 min-h-[36px] px-3 rounded-lg border border-[var(--workspace-border)] text-xs font-semibold"
          >
            Close
          </button>
        </div>

        {notice && (
          <p
            role="status"
            className="rounded-xl border border-[var(--workspace-terracotta)]/40 bg-[var(--workspace-canvas)] p-3 text-[11px] leading-relaxed text-[var(--workspace-ink)]"
          >
            {notice}
          </p>
        )}

        <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-2.5">
          <div>
            <h3 className="text-xs font-semibold text-[var(--workspace-ink)]">Date window</h3>
            <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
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
                className="min-h-[36px] px-3 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold text-[var(--workspace-ink)]"
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(['fromIso', 'toIso'] as const).map((key) => (
              <label key={key} className="text-[11px] font-semibold text-[var(--workspace-muted)]">
                {key === 'fromIso' ? 'From date' : 'To date'}
                <input
                  type="date"
                  value={dateWindow[key]}
                  onChange={(event) =>
                    setDateWindow((current) => ({ ...current, [key]: event.target.value }))
                  }
                  className="mt-1 w-full min-h-[36px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs text-[var(--workspace-ink)]"
                />
              </label>
            ))}
          </div>
          {sourceEvents.length > 0 && (
            <p className={SEMIBOLD_11}>{leftOutMessage}</p>
          )}
          {leftOutEvents.length > 0 && (
            <details className={MUTED_11}>
              <summary className="cursor-pointer font-semibold text-[var(--workspace-ink)]">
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
          <div className="rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={MUTED_11}>
                {outdatedTasks.length === 0
                  ? 'No outdated open tasks (due before today).'
                  : `${outdatedLabel} due before today.`}
              </p>
              <button
                type="button"
                onClick={() => setClearConfirmOpen(true)}
                disabled={outdatedTasks.length === 0 || (!onDeleteTask && !onDeleteTasks) || clearBusy}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-semibold text-[var(--workspace-ink)] disabled:opacity-50"
              >
                Clear outdated and overdue tasks
              </button>
            </div>
            {clearConfirmOpen && (
              <div
                role="group"
                aria-label="Confirm clear outdated and overdue tasks"
                className="rounded-lg border border-[var(--workspace-terracotta)]/40 bg-[var(--workspace-canvas)] p-2 space-y-2"
              >
                <p className="text-[11px] text-[var(--workspace-ink)]">
                  {`Clear ${outdatedTasks.length} outdated (overdue) ${outdatedTasks.length === 1 ? 'task' : 'tasks'}? ${outdatedTasks.length === 1 ? 'It' : 'They'} will be deleted.`}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void clearCalendarOutdatedTasks()}
                    disabled={clearBusy}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {clearBusy ? 'Clearing…' : `Clear ${outdatedTasks.length} ${outdatedTasks.length === 1 ? 'task' : 'tasks'}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setClearConfirmOpen(false)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-semibold"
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

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="calendar-import-file" className="sr-only">
            Calendar file (.ics)
          </label>
          <input
            ref={fileInputRef}
            id="calendar-import-file"
            type="file"
            accept=".ics,text/calendar"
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
            disabled={Boolean(readBusy)}
            className="inline-flex items-center min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60"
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
            <div className="space-y-1 text-[11px] text-[var(--workspace-muted)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {pendingRows.length === 0
                    ? `Read ${rows.length} entr${rows.length === 1 ? 'y' : 'ies'}${fileName ? ` in ${fileName}` : ''} — no breeding pairings ready.`
                    : `${rows.length} entr${rows.length === 1 ? 'y' : 'ies'}${fileName ? ` in ${fileName}` : ''} · ${matchedCount} matched · ${pendingRows.length} ready · ${skippedRows.length} skipped`}
                </span>
                <label className="inline-flex items-center gap-1.5">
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
                  <summary className="cursor-pointer font-semibold text-[var(--workspace-ink)]">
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
                      <span className="text-xs font-semibold text-[var(--workspace-ink)]">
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
                    {choice !== 'skip' && rowSampleParentNames(row).length > 0 && (
                      <p className="text-[11px] text-[var(--workspace-terracotta)]">
                        Sample parent warning: {rowSampleParentNames(row).join(', ')}{' '}
                        {rowSampleParentNames(row).length === 1 ? 'is a sample animal' : 'are sample animals'}
                        , so offspring will be sample data too. Pick another animal, Skip, or import knowingly.
                      </p>
                    )}
                    {savedDate && (
                      <p className="text-[11px] text-[var(--workspace-terracotta)]">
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
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-2 text-[11px] text-[var(--workspace-ink)]"
                        >
                          <input
                            type="radio"
                            name={`calendar-import-choice-${row.eventId}`}
                            checked={choice === option}
                            disabled={
                              (!row.speciesName && option !== 'skip') ||
                              (option === 'create' && row.skipKind === 'unknown-parent')
                            }
                            onChange={() => setChoice(row, option)}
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
                                  value={side === 'sireId' ? rowSire(row) : rowDam(row)}
                                  onChange={(event) => setPick(row, side, event.target.value)}
                                  className="mt-1 w-full min-h-[36px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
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

            {!showAll && visibleRows.length === 0 && (
              <p className={MUTED_11}>
                Tick “Show every calendar entry” to see each title and its reason.
              </p>
            )}

            {onCreateBreedings ? (
              <div className="space-y-2 border-t border-[var(--workspace-border)] pt-2">
                <button
                  type="button"
                  onClick={() => void applyConfirmed()}
                  disabled={applyBusy || pendingRows.length === 0}
                  className="inline-flex items-center min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60"
                >
                  {applyBusy
                    ? 'Creating…'
                    : `Create ${pendingRows.length} pairing${pendingRows.length === 1 ? '' : 's'}`}
                </button>
                <p className={MUTED_11}>
                  Only the rows you confirmed become breeding records: the calendar entry&rsquo;s date
                  is the bred date, the title&rsquo;s verb sets the status, and the species
                  profile&rsquo;s gestation sets the due date.
                </p>
                {skippedRows.length > 0 && (
                  <ul aria-label="Skipped calendar entries" className="space-y-1">
                    {skippedRows.map((skipped) => (
                      <li
                        key={skipped.eventId}
                        className={MUTED_11}
                      >
                        Skipped <span className="font-semibold">{skipped.summary || 'Entry with no title'}</span> —{' '}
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
              <p className="text-[11px] text-[var(--workspace-muted)] border-t border-[var(--workspace-border)] pt-2">
                Creating pairings from these rows is the next step; nothing is written here
                until you press Clear.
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
