/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The incoming calendar import card: file or Google Calendar review, species fallback and task export entries.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the calendar import controls and modal wiring from the calendar section props.
 */
import { CLASSES } from '../settingsClasses';

import { CalendarImportModal } from '../../CalendarImportModal';
import {
  calendarImportFallbackSpecies,
  type CalendarImportSettings,
} from '../../../domain/calendarImportSettings';

import { CalendarPlus } from 'lucide-react';

import type { CalendarSectionProps, H } from './shared';

export function CalendarSectionPart3(props: CalendarSectionProps & H) {
  const {
    activeSpeciesName, calendarImport, calendarImportEvents, calendarImportNotice,
    calendarImportOpen, calendarImportSample, calendarSync, deleteCalendarTask,
    deleteCalendarTasks, onCreateCalendarBreedings, onExportTasksToCalendar, openCalendarImport,
    openDatedTasks, setCalendarImportEvents, setCalendarImportOpen, setCalendarImportSample,
    snapshot, speciesProfiles, startSampleCalendarImport, updateCalendarImport, updateCalendarSync,
    tasksEnabled, speciesChoices,
  } = props;

  return (
    <>
      {/* Reading a calendar back in is its own job, with its own heading: the card above
          only sends chores out, and a keeper looking for the import found it there. */}
      <div className={`p-3.5 ${CLASSES.j} border ${CLASSES.J} text-xs`}>
        <div className={CLASSES.c}>
          Calendar import &mdash; incoming
        </div>
        <p className={`text-xs ${CLASSES.r}`}>
          Reads pairings from Google Calendar or a file. Titles like{' '}
          <code>RAB - bred Buck x Dam</code>, <code>Bred - Buck x Dam</code> or{' '}
          <code>Due - Buck x Dam</code> become breeding records; other dated titles stay unread.
        </p>
        <div className="space-y-2">
          <div className={`text-xs ${CLASSES.c}`}>
            Matching
          </div>
          <p className={`text-xs ${CLASSES.r}`}>
            Species codes are set on each species page.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className={CLASSES.b}>
              Entries name animals by
              <select
                value={calendarImport.identifierField}
                onChange={(e) =>
                  updateCalendarImport({
                    identifierField: e.target
                      .value as CalendarImportSettings['identifierField'],
                  })
                }
                className={`mt-1 w-full min-h-[44px] px-2 rounded-lg border ${CLASSES.e} text-xs`}
              >
                <option value="name">Animal name</option>
                <option value="tattoo">Number / tattoo</option>
                <option value="full">Full name and number</option>
              </select>
            </label>
            <label className={CLASSES.b}>
              Pairing order
              <select
                value={calendarImport.pairOrder}
                onChange={(e) =>
                  updateCalendarImport({
                    pairOrder: e.target.value as CalendarImportSettings['pairOrder'],
                  })
                }
                className={`mt-1 w-full min-h-[44px] px-2 rounded-lg border ${CLASSES.e} text-xs`}
              >
                <option value="either">Either — read the sexes</option>
                <option value="sire-first">Sire first</option>
                <option value="dam-first">Dam first</option>
              </select>
            </label>
            <label className="flex items-start gap-2 text-xs text-[var(--workspace-ink)] sm:col-span-2">
              <input
                id="calendar-import-no-code-toggle"
                type="checkbox"
                checked={calendarImport.titlesHaveNoSpeciesCode}
                onChange={(e) =>
                  updateCalendarImport({ titlesHaveNoSpeciesCode: e.target.checked })
                }
              />
              <span>
                <span className="font-semibold block">
                  My calendar titles have no species code
                </span>
                <span className={`${CLASSES.B} mt-0.5 leading-relaxed`}>
                  Entries like <code>Bred - Daisy x Buck</code> or{' '}
                  <code>Due - Daisy x Buck</code>. Species comes from both herd animals, or this pick when a name is missing.
                </span>
              </span>
            </label>
            {calendarImport.titlesHaveNoSpeciesCode && (
              <label className={`${CLASSES.b} sm:col-span-2`}>
                Species for titles without a code
                <select
                  value={calendarImportFallbackSpecies(calendarImport, speciesChoices)}
                  onChange={(e) =>
                    updateCalendarImport({ defaultSpeciesName: e.target.value })
                  }
                  className={`mt-1 w-full min-h-[44px] px-2 rounded-lg border ${CLASSES.e} text-xs`}
                >
                  <option value="">Choose a species…</option>
                  {speciesChoices.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="pt-1 space-y-1.5">
            <div className={`text-xs ${CLASSES.c}`}>
              Use a calendar file (.ics or .cal)
            </div>
            <p className={`text-xs ${CLASSES.r}`}>
              To get a file out of Google Calendar: open Google Calendar settings → Export and
              download the .ics zip. Google Tasks are not in that zip.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCalendarImport()}
            className={`${CLASSES.g} ${CLASSES.F} border ${CLASSES.z} font-semibold`}
          >
            Review a calendar file (.ics or .cal)…
          </button>

          <div className="mt-1.5 rounded-lg border border-dashed border-[var(--workspace-border)] p-2.5 space-y-1.5">
            <div className={`text-xs ${CLASSES.c}`}>
              Test the import
            </div>
            <p className={`text-xs ${CLASSES.r}`}>
              Loads a small sample calendar from your herd to walk the review without a file. Nothing is saved.
            </p>
            <button
              type="button"
              onClick={startSampleCalendarImport}
              className={`${CLASSES.g} min-h-[44px] px-3 py-2 ${CLASSES.n} border ${CLASSES.z} font-semibold`}
            >
              Load the sample calendar
            </button>
          </div>
        </div>

        <CalendarImportModal
          open={calendarImportOpen}
          onClose={() => {
            setCalendarImportOpen(false);
            setCalendarImportSample(undefined);
            setCalendarImportEvents(undefined);
          }}
          notice={calendarImportNotice}
          speciesProfiles={speciesProfiles}
          animals={snapshot.animals}
          settings={calendarImport}
          initialIcsText={calendarImportSample}
          initialEvents={calendarImportEvents}
          onCreateBreedings={onCreateCalendarBreedings}
          tasks={snapshot.tasks}
          breedings={snapshot.breedings}
          onDeleteTask={deleteCalendarTask}
          onDeleteTasks={deleteCalendarTasks}
          onOpenCalendarSettings={() => {
            setCalendarImportOpen(false);
            setCalendarImportSample(undefined);
            setCalendarImportEvents(undefined);
            window.setTimeout(() => {
              const toggle = document.getElementById('calendar-import-no-code-toggle');
              toggle?.scrollIntoView?.({ block: 'center' });
              toggle?.focus();
            }, 0);
          }}
        />

      </div>

      {/* Task Naming & Live Preview */}
      {tasksEnabled && (
      <div className={`p-3.5 ${CLASSES.j} border ${CLASSES.J} text-xs`}>
        <div className={CLASSES.c}>
          Task Naming Conventions
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={calendarSync.includeAnimalName}
              onChange={(e) => updateCalendarSync({ includeAnimalName: e.target.checked })}
            />
            <span>Include animal name in titles (uncheck to show ID only)</span>
          </label>

          <div className="pl-6 border-l-2 border-[var(--workspace-border)]">
            <label
              className={`flex items-center gap-2.5 ${
                calendarSync.includeAnimalName
                  ? 'cursor-pointer'
                  : 'opacity-50 cursor-not-allowed'
              }`}
            >
              <input
                type="checkbox"
                checked={calendarSync.includeAnimalPrefix}
                disabled={!calendarSync.includeAnimalName}
                onChange={(e) =>
                  updateCalendarSync({ includeAnimalPrefix: e.target.checked })
                }
              />
              <span>Include configured species / herd prefix</span>
            </label>
          </div>
        </div>

        {/* Live Preview Box */}
        <div className={`p-3 rounded-xl ${CLASSES.t} ${CLASSES.o} space-y-1`}>
          {(() => {
            const activeSp = speciesProfiles.find(
              (sp) => sp.name.toLowerCase() === activeSpeciesName.toLowerCase()
            );
            const spLabel = activeSp?.name || activeSpeciesName || 'Species';
            const samplePrefix = (activeSp?.defaultAnimalPrefix || '').trim() || 'Copper Creek';
            const sampleDam = !calendarSync.includeAnimalName
              ? 'NZR-102'
              : calendarSync.includeAnimalPrefix
                ? `${samplePrefix} Briar`
                : 'Briar';
            const sampleSire = !calendarSync.includeAnimalName
              ? 'NZR-051'
              : calendarSync.includeAnimalPrefix
                ? `${samplePrefix} Marshal`
                : 'Marshal';
            const appSample = `Palpation Check: ${sampleDam} (× ${sampleSire})`;
            return (
              <>
                <div>
                  <span className="text-[var(--workspace-muted)]">App preview:</span>{' '}
                  <span className="font-mono text-[var(--workspace-ink)] font-semibold">
                    {appSample}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--workspace-muted)]">Calendar preview:</span>{' '}
                  <span className="font-mono text-[var(--workspace-ink)] font-semibold">
                    {`${appSample} [${spLabel}]`}
                  </span>
                </div>
              </>
            );
          })()}
        </div>
      </div>
      )}

      {/* Bulk Export Tasks Button */}
      {tasksEnabled && onExportTasksToCalendar && (
        <div className={`flex flex-wrap ${CLASSES.m} gap-2 pt-2 ${CLASSES.f}`}>
          <span className={CLASSES.b}>
            {openDatedTasks.length === 0
              ? 'No open task has a date yet, so add a date to a task in Tasks, then come back to export the calendar.'
              : `${openDatedTasks.length} open dated ${openDatedTasks.length === 1 ? 'task' : 'tasks'} available`}
          </span>
          <button
            type="button"
            disabled={openDatedTasks.length === 0}
            onClick={() => onExportTasksToCalendar(openDatedTasks, 'open-pedigree-tasks')}
            className={`${CLASSES.g} gap-1.5 min-h-[44px] px-4 py-2 rounded-xl ${CLASSES.a} ${CLASSES.M} ${CLASSES.h} disabled:opacity-50 transition-colors`}
          >
            <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Export {openDatedTasks.length} Open Tasks (.ICS)
            </span>
          </button>
        </div>
      )}
    </>
  );
}
