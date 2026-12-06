/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Read a calendar file in, see which chores became pairings the app recognised, and
 * fix the ones it could not place — without leaving the page or losing an entry.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Calendar import review dialog.
 *
 * It reads a chosen `.ics` file through `parseIcsEvents`, matches every event through
 * `matchCalendarEvents`, and shows the result as an editable list:
 *
 * - Matched rows appear by default, because that is the answer to "did it understand my calendar?".
 * - Unmatched, unknown-code and unreadable rows stay hidden behind "Show every calendar entry", which
 *   is the checkbox a keeper ticks when something is missing and they want to find their typo.
 * - A row whose animal did not match offers a picker of that species' animals, preselected with the
 *   suggestion, so the keeper can accept or correct it without retyping the title.
 *
 * Nothing is written here yet: the dialog reports what it matched. Creating the pairings is the next
 * slice, and keeping the review read-only until then means a wrong match cannot become a record.
 */
import { useEffect, useMemo, useState } from 'react';
import type { Animal, SpeciesProfile } from '../domain/models';
import {
  matchCalendarEvents,
  type CalendarImportRow,
} from '../domain/calendarImportMatching';
import type { CalendarImportSettings } from '../domain/calendarImportSettings';
import { parseIcsEvents } from '../features/ics-calendar/icsReader';
import { ModuleBadge } from './ModuleBadgeInspector';

interface CalendarImportModalProps {
  open: boolean;
  onClose: () => void;
  speciesProfiles: SpeciesProfile[];
  animals: Animal[];
  settings?: CalendarImportSettings;
  /** Text to review without a file picker; used by tests and by a caller that already has the bytes. */
  initialIcsText?: string;
}

interface ManualPick {
  sireId: string;
  damId: string;
}

function animalLabel(animal: Animal | undefined): string {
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
}: CalendarImportModalProps) {
  const rowsFor = (text: string): CalendarImportRow[] =>
    matchCalendarEvents({
      events: parseIcsEvents(text).map((event, index) => ({
        eventId: event.uid || `event-${index}`,
        summary: event.summary,
        dateIso: event.startIso,
        allDay: event.allDay,
      })),
      speciesProfiles,
      animals,
      settings,
    });

  const [rows, setRows] = useState<CalendarImportRow[]>(() =>
    initialIcsText ? rowsFor(initialIcsText) : []
  );
  const [fileName, setFileName] = useState(initialIcsText ? 'Sample calendar' : '');
  const [showAll, setShowAll] = useState(false);
  const [picks, setPicks] = useState<Record<string, ManualPick>>({});

  // A caller can reopen the dialog with a different built-in calendar (the Settings sample): seeding it
  // on open is what makes "load the sample" work more than once, since this component stays mounted.
  useEffect(() => {
    if (!open || !initialIcsText) return;
    setRows(rowsFor(initialIcsText));
    setFileName('Sample calendar');
    setPicks({});
    setShowAll(false);
    // rowsFor closes over animals/settings; re-seeding on every render of those would wipe manual picks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialIcsText]);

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

  const matchedCount = rows.filter(rowMatched).length;
  const visibleRows = showAll ? rows : rows.filter(rowMatched);

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setFileName(file.name);
    setPicks({});
    setRows(
      matchCalendarEvents({
        events: parseIcsEvents(text).map((event, index) => ({
          eventId: event.uid || `event-${index}`,
          summary: event.summary,
          dateIso: event.startIso,
          allDay: event.allDay,
        })),
        speciesProfiles,
        animals,
        settings,
      })
    );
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="calendar-import-title"
    >
      <div className="relative w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] p-5 space-y-4">
        <ModuleBadge moduleId="ics-calendar" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="calendar-import-title"
              className="text-base font-bold text-[var(--workspace-ink)]"
            >
              Import from a calendar file
            </h2>
            <p className="text-[11px] text-[var(--workspace-muted)] mt-1 leading-relaxed">
              Entries look like <code>RAB - bred Buck x Dam</code>. Nothing is written to your records
              here — this is the review of what matched.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 rounded-lg border border-[var(--workspace-border)] text-xs font-semibold"
          >
            Close
          </button>
        </div>

        <label className="block text-[11px] font-semibold text-[var(--workspace-ink)]" htmlFor="calendar-import-file">
          Calendar file (.ics)
        </label>
        <input
          id="calendar-import-file"
          type="file"
          accept=".ics,text/calendar"
          onChange={(event) => void readFile(event.target.files?.[0])}
          className="block w-full text-xs"
        />

        {rows.length > 0 && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--workspace-muted)]">
              <span>
                {rows.length} entr{rows.length === 1 ? 'y' : 'ies'}
                {fileName ? ` in ${fileName}` : ''} · {matchedCount} matched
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

            <ul className="space-y-2">
              {visibleRows.map((row) => {
                const speciesAnimals = animals.filter(
                  (animal) => animal.species === row.speciesName && !animal.archived
                );
                const matched = rowMatched(row);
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
                        {row.summary}
                      </span>
                      <span className="text-[11px] text-[var(--workspace-muted)]">
                        {row.dateIso || 'no date'}
                      </span>
                    </div>
                    {matched ? (
                      <p className="text-[11px] text-[var(--workspace-muted)]">
                        {row.speciesName}: {animalLabel(animalsById.get(rowConfirmedSire(row)))} ×{' '}
                        {animalLabel(animalsById.get(rowConfirmedDam(row)))}
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        <p className="text-[11px] text-[var(--workspace-terracotta)]">
                          {row.note || 'Not matched.'}
                        </p>
                        {row.speciesName && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <label className="text-[11px] text-[var(--workspace-muted)]">
                              Sire
                              <select
                                value={rowSire(row)}
                                onChange={(event) => setPick(row, 'sireId', event.target.value)}
                                className="mt-1 w-full min-h-[36px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
                              >
                                <option value="">Choose an animal…</option>
                                {speciesAnimals.map((animal) => (
                                  <option key={animal.id} value={animal.id}>
                                    {animalLabel(animal)}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <label className="text-[11px] text-[var(--workspace-muted)]">
                              Dam
                              <select
                                value={rowDam(row)}
                                onChange={(event) => setPick(row, 'damId', event.target.value)}
                                className="mt-1 w-full min-h-[36px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
                              >
                                <option value="">Choose an animal…</option>
                                {speciesAnimals.map((animal) => (
                                  <option key={animal.id} value={animal.id}>
                                    {animalLabel(animal)}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {!showAll && visibleRows.length === 0 && (
              <p className="text-[11px] text-[var(--workspace-muted)]">
                Nothing matched. Tick “Show every calendar entry” to see what the file contained.
              </p>
            )}

            <p className="text-[11px] text-[var(--workspace-muted)] border-t border-[var(--workspace-border)] pt-2">
              Creating pairings from these rows is the next step; this review writes nothing.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
