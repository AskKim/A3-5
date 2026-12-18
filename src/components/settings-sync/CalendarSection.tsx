/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One panel of the settings screen, moved out verbatim so the screen is a
 * composition of the panels it renders.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597; the bindings slice this panel reads is its props type.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Preferences, calendar setup, appearance, and the buttons that launch backups and tools.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Workspace Preferences, Calendar Integration, Appearance Studio & Backup/Tool Launchers (`Settings`).
 * Logically organized with a default-open Top Navigation & Status Hub plus 6 collapsible subunits
 * (all defaulting to collapsed until expanded individually or via "Open All"):
 * - Top Unit (Open by default): Title, "Open All / Collapse All" control, unified Quick Launchers
 *   (Backup Hub, Health Library, Help Guides, Developer, About, Prompts), Jump-to-Section nav,
 *   and Live Status strip.
 * 1. Farm & Breeder Details (Workspace name, Breeder name, Logo, Contact & Address with 100% Local Privacy)
 * 2. Species & Pedigree Standards (Merged Species Setup + Units, Currency & Pedigree)
 * 3. Appearance & Custom Color Studio (Theme mode, Warm presets, Custom color pickers)
 * 4. Calendar Integration & Task Alarms (Destination modes, Google calendar, Automated dispatch, Alarms)
 * 5. Device Storage, Photos & Memory (Storage meter, Compression presets, OPFS auto-offload, Device tier)
 * 6. Backup, Sync, Install & Shortcuts (Merged Backup/Sync/Install/Health + Keyboard Shortcuts)
 */

import {
  Bell,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  LogOut,
  RefreshCw,
} from 'lucide-react';

import {
  CALENDAR_ALARM_LEAD_OPTIONS,
  formatCalendarAlarmSummary,
} from '../../domain/calendarExport';
import { CalendarDeliveryMode } from '../../domain/models';
import { CalendarImportModal } from '.././CalendarImportModal';
import {
  calendarImportFallbackSpecies,
  type CalendarImportSettings,
} from '../../domain/calendarImportSettings';

import { isAppRouteEnabled } from '@app/ModuleHider';
import type { SettingsSyncBindings } from './useSettingsSyncBindings';

export type CalendarSectionProps = Pick<
  SettingsSyncBindings,
  | 'activeSpeciesName'
  | 'applyGoogleTokenDraft'
  | 'baseId'
  | 'calendarImport'
  | 'calendarImportEvents'
  | 'calendarImportNotice'
  | 'calendarImportOpen'
  | 'calendarImportSample'
  | 'calendarSync'
  | 'connectGoogleCalendarNow'
  | 'deleteCalendarTask'
  | 'downloadGoogleCalendarIcs'
  | 'googleAuthConnected'
  | 'googleCalendarNotice'
  | 'googleCalendars'
  | 'googleEvents'
  | 'googleEventsBusy'
  | 'googleEventsError'
  | 'googleSyncBusy'
  | 'googleTokenDraft'
  | 'googleUserEmail'
  | 'importGoogleCalendarEvents'
  | 'onDisconnectGoogleCalendar'
  | 'onCreateCalendarBreedings'
  | 'onExportTasksToCalendar'
  | 'onRefreshGoogleCalendars'
  | 'onUpdateSettings'
  | 'openCalendarImport'
  | 'openDatedTasks'
  | 'readUpcomingGoogleEvents'
  | 'reviewGoogleCalendarEvents'
  | 'selectedAlarmOffsets'
  | 'setCalendarImportEvents'
  | 'setCalendarImportOpen'
  | 'setCalendarImportSample'
  | 'setGoogleTokenDraft'
  | 'shippedGoogleClientId'
  | 'snapshot'
  | 'speciesProfiles'
  | 'startSampleCalendarImport'
  | 'subunitOpen'
  | 'toggleAlarmOffset'
  | 'toggleSubunit'
  | 'updateCalendarImport'
  | 'updateCalendarSync'
>;

export function CalendarSection(props: CalendarSectionProps) {
  const { activeSpeciesName, applyGoogleTokenDraft, baseId, calendarImport, calendarImportEvents, calendarImportNotice, calendarImportOpen, calendarImportSample, calendarSync, connectGoogleCalendarNow, deleteCalendarTask, downloadGoogleCalendarIcs, googleAuthConnected, googleCalendarNotice, googleCalendars, googleEvents, googleEventsBusy, googleEventsError, googleSyncBusy, googleTokenDraft, googleUserEmail, importGoogleCalendarEvents, onDisconnectGoogleCalendar, onCreateCalendarBreedings, onExportTasksToCalendar, onRefreshGoogleCalendars, onUpdateSettings, openCalendarImport, openDatedTasks, readUpcomingGoogleEvents, reviewGoogleCalendarEvents, selectedAlarmOffsets, setCalendarImportEvents, setCalendarImportOpen, setCalendarImportSample, setGoogleTokenDraft, shippedGoogleClientId, snapshot, speciesProfiles, startSampleCalendarImport, subunitOpen, toggleAlarmOffset, toggleSubunit, updateCalendarImport, updateCalendarSync } = props;

  const tasksEnabled = isAppRouteEnabled('tasks');
  // The species the herd actually holds: a workspace keeps every preset in its profiles, so the
  // profiles alone would never look like one species and the picker would never pre-pick.
  const herdSpeciesNames = Array.from(
    new Set(
      snapshot.animals
        .filter((animal) => !animal.archived && animal.species)
        .map((animal) => animal.species)
    )
  );
  // An empty herd still needs a pickable list, so the profiles stand in until the first animal lands.
  const speciesChoices =
    herdSpeciesNames.length > 0 ? herdSpeciesNames : speciesProfiles.map((profile) => profile.name);

  return (
    <>
            <section
              id={`${baseId}-section-calendar`}
              aria-labelledby={`${baseId}-heading-calendar`}
              className="scroll-mt-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.calendar}
                aria-controls={`${baseId}-panel-calendar`}
                onClick={() => toggleSubunit('calendar')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-heading-calendar`}
                      className="font-display text-lg font-bold text-[var(--workspace-ink)] flex items-center gap-2"
                    >
                      <CalendarPlus className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                      <span>Calendar Integration &amp; Task Alarms</span>
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]">
                        Two-way
                      </span>
                    </h2>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
                      {calendarSync.reminderTimeLocal} ·{' '}
                      {calendarSync.alarmEnabled
                        ? `${selectedAlarmOffsets.length} alarm${selectedAlarmOffsets.length === 1 ? '' : 's'}`
                        : 'Alarms off'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    The app can read events from Google Calendar and send calendar events with alarms
                    out. The alarm rings only once you import the file or connect Google Calendar.
                  </p>
                </div>
                <span className="inline-flex items-center shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-1">
                  {subunitOpen.calendar ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.calendar && (
                <div
                  id={`${baseId}-panel-calendar`}
                  className="space-y-5 pt-4 border-t border-[var(--workspace-border)]"
                >
                  {/* Delivery Modes */}
                  <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-xs">
                    <div className="font-semibold text-[var(--workspace-ink)]">
                      Calendar Destination Mode
                    </div>

                    <div className="space-y-2">
                      {(
                        [
                          {
                            id: 'google_calendar' as CalendarDeliveryMode,
                            title: 'Google Calendar Web Links + .ICS Fallback',
                            desc: 'Preview chores with quick online event links, and automatically fall back to offline .ICS files.',
                          },
                          {
                            id: 'external_app_or_ics' as CalendarDeliveryMode,
                            title: 'External / Desktop Calendar App (Outlook, Apple, Android)',
                            desc: 'Hands off .ICS directly to your device calendar app without requiring cloud connections.',
                          },
                          {
                            id: 'offline_ics' as CalendarDeliveryMode,
                            title: 'Offline .ICS File Download Only',
                            desc: 'Always download standard .ICS calendar files locally with zero external accounts.',
                          },
                        ] as const
                      ).map((mode) => (
                        <label
                          key={mode.id}
                          className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                            calendarSync.deliveryMode === mode.id
                              ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]/45'
                              : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)]'
                          }`}
                        >
                          <input
                            type="radio"
                            name="calendar-delivery-mode"
                            checked={calendarSync.deliveryMode === mode.id}
                            onChange={() => updateCalendarSync({ deliveryMode: mode.id })}
                            className="w-4 h-4 mt-0.5 accent-[var(--workspace-sage)] shrink-0"
                          />
                          <span>
                            <span className="font-semibold text-[var(--workspace-ink)] block">
                              {mode.title}
                            </span>
                            <span className="text-[11px] text-[var(--workspace-muted)] block mt-0.5">
                              {mode.desc}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Reading a calendar back in is its own job, with its own heading: the card above
                      only sends chores out, and a keeper looking for the import found it there. */}
                  <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-xs">
                    <div className="font-semibold text-[var(--workspace-ink)]">
                      Calendar import &mdash; incoming
                    </div>
                    <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                      Reads pairings from a calendar file into your herd. Pairing titles like{' '}
                      <code>RAB - bred Buck x Dam</code>, <code>Bred - Buck x Dam</code> or{' '}
                      <code>Due - Buck x Dam</code> become breeding records; other dated titles, such as
                      chores and vet visits, stay unread for now.
                    </p>
                    <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                      To get a file out of Google Calendar: open Google Calendar settings → Export and
                      download the zip of .ics files. Google Tasks are not in that zip.
                    </p>
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold text-[var(--workspace-ink)]">
                        Matching
                      </div>
                      <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                        Each species code is set on its own species page, beside the name. This is only
                        how an entry is matched once a code has identified the species.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <label className="text-[11px] text-[var(--workspace-muted)]">
                          Entries name animals by
                          <select
                            value={calendarImport.identifierField}
                            onChange={(e) =>
                              updateCalendarImport({
                                identifierField: e.target
                                  .value as CalendarImportSettings['identifierField'],
                              })
                            }
                            className="mt-1 w-full min-h-[36px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
                          >
                            <option value="name">Animal name</option>
                            <option value="tattoo">Number / tattoo</option>
                            <option value="full">Full name and number</option>
                          </select>
                        </label>
                        <label className="text-[11px] text-[var(--workspace-muted)]">
                          Pairing order
                          <select
                            value={calendarImport.pairOrder}
                            onChange={(e) =>
                              updateCalendarImport({
                                pairOrder: e.target.value as CalendarImportSettings['pairOrder'],
                              })
                            }
                            className="mt-1 w-full min-h-[36px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
                          >
                            <option value="either">Either — read the sexes</option>
                            <option value="sire-first">Sire first</option>
                            <option value="dam-first">Dam first</option>
                          </select>
                        </label>
                        <label className="flex items-start gap-2 text-[11px] text-[var(--workspace-ink)] sm:col-span-2">
                          <input
                            type="checkbox"
                            checked={calendarImport.titlesHaveNoSpeciesCode}
                            onChange={(e) =>
                              updateCalendarImport({ titlesHaveNoSpeciesCode: e.target.checked })
                            }
                            className="w-4 h-4 mt-0.5 accent-[var(--workspace-sage)] shrink-0"
                          />
                          <span>
                            <span className="font-semibold block">
                              My calendar titles have no species code
                            </span>
                            <span className="text-[var(--workspace-muted)] block mt-0.5 leading-relaxed">
                              Entries like <code>Bred - Daisy x Buck</code> or{' '}
                              <code>Due - Daisy x Buck</code>. The species is settled from the two
                              animals when both are in your herd; the species you pick here is used
                              when a name is missing from the herd.
                            </span>
                          </span>
                        </label>
                        {calendarImport.titlesHaveNoSpeciesCode && (
                          <label className="text-[11px] text-[var(--workspace-muted)] sm:col-span-2">
                            Species for titles without a code
                            <select
                              value={calendarImportFallbackSpecies(calendarImport, speciesChoices)}
                              onChange={(e) =>
                                updateCalendarImport({ defaultSpeciesName: e.target.value })
                              }
                              className="mt-1 w-full min-h-[36px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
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
                      <button
                        type="button"
                        onClick={() => openCalendarImport()}
                        className="inline-flex items-center min-h-[40px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-semibold"
                      >
                        Review a calendar file (.ics)…
                      </button>

                      <div className="mt-1.5 rounded-lg border border-dashed border-[var(--workspace-border)] p-2.5 space-y-1.5">
                        <div className="text-[11px] font-semibold text-[var(--workspace-ink)]">
                          Test the import
                        </div>
                        <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                          Loads a small sample calendar built from your own herd — one pairing that
                          matches, one misspelt name, one entry under an unknown code and one that is
                          not a pairing — so you can walk the whole review without a file. Nothing is
                          saved. It needs an animal in the herd and a species code assigned, so it can
                          match something.
                        </p>
                        <button
                          type="button"
                          onClick={startSampleCalendarImport}
                          className="inline-flex items-center min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-semibold"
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
                      onDeleteTask={deleteCalendarTask}
                    />

                    {calendarSync.deliveryMode === 'google_calendar' && (
                      <div className="mt-2 p-3.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-3">
                        {!googleAuthConnected ? (
                          <div className="space-y-2.5">
                            <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                              Connect your own Google account. There is no Firebase, no server and no
                              background sync: nothing leaves this device until you press a button, and
                              the offline .ics file and calendar links below keep working whether or
                              not you ever connect.
                            </p>
                            <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                              What Google sees, only when you send or fetch: the chore titles, dates and
                              reminders you send, and your calendar list. That happens under your own
                              account — the consent is yours to give, the token stays in this tab, and
                              signing out forgets it.
                            </p>
                            {shippedGoogleClientId ? (
                              <p className="text-[11px] font-semibold text-[var(--workspace-ink)]">
                                This build ships its own Google client — press Connect and pick your
                                account. You never need to find or paste a key.
                              </p>
                            ) : (
                              <>
                                <label
                                  htmlFor="google-oauth-client-id"
                                  className="text-[11px] font-semibold text-[var(--workspace-ink)] block"
                                >
                                  Google OAuth Client ID (Web application)
                                </label>
                                <input
                                  id="google-oauth-client-id"
                                  type="text"
                                  value={calendarSync.googleCalendarOAuthClientId}
                                  onChange={(e) =>
                                    updateCalendarSync({ googleCalendarOAuthClientId: e.target.value })
                                  }
                                  placeholder="1234-abcd.apps.googleusercontent.com"
                                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
                                />
                                <p className="text-[11px] text-[var(--workspace-muted)]">
                                  Only a build without a shipped client needs this.
                                </p>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                void connectGoogleCalendarNow(
                                  calendarSync.googleCalendarOAuthClientId || undefined
                                )
                              }
                              disabled={
                                googleSyncBusy ||
                                (!calendarSync.googleCalendarOAuthClientId.trim() &&
                                  !shippedGoogleClientId)
                              }
                              className="inline-flex items-center min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-50"
                            >
                              Connect Google Calendar
                            </button>
                            <details className="pt-1 border-t border-[var(--workspace-border)]">
                              <summary className="text-[11px] font-semibold text-[var(--workspace-ink)] cursor-pointer">
                                Advanced: paste a short-lived access token
                              </summary>
                              <div className="mt-1.5 space-y-1.5">
                                <p className="text-[11px] text-[var(--workspace-muted)]">
                                  For a wrapped build whose origin cannot complete the redirect.
                                </p>
                                <input
                                  id="google-access-token"
                                  type="text"
                                  value={googleTokenDraft}
                                  onChange={(e) => setGoogleTokenDraft(e.target.value)}
                                  placeholder="ya29.…"
                                  aria-label="Google access token"
                                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={() => void applyGoogleTokenDraft()}
                                  disabled={googleSyncBusy || !googleTokenDraft.trim()}
                                  className="inline-flex items-center min-h-[40px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-semibold disabled:opacity-50"
                                >
                                  Use access token
                                </button>
                              </div>
                            </details>
                            {googleEventsError && (
                              <p className="text-[11px] text-[var(--workspace-terracotta)]">
                                {googleEventsError}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--workspace-sage)]">
                                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>
                                  Connected{googleUserEmail ? ` as ${googleUserEmail}` : ' to Google Calendar'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {onRefreshGoogleCalendars && (
                                  <button
                                    type="button"
                                    onClick={() => void onRefreshGoogleCalendars()}
                                    disabled={googleSyncBusy}
                                    className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)]"
                                  >
                                    <RefreshCw className="w-3 h-3" aria-hidden="true" />
                                    Refresh
                                  </button>
                                )}
                                {onDisconnectGoogleCalendar && (
                                  <button
                                    type="button"
                                    onClick={() => void onDisconnectGoogleCalendar()}
                                    disabled={googleSyncBusy}
                                    className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)]"
                                  >
                                    <LogOut className="w-3 h-3" aria-hidden="true" />
                                    Sign out
                                  </button>
                                )}
                              </div>
                            </div>

                            {googleCalendars.length > 1 && (
                              <div className="space-y-1">
                                <label
                                  htmlFor="google-target-calendar"
                                  className="text-[11px] font-semibold text-[var(--workspace-ink)] block"
                                >
                                  Target Google Calendar
                                </label>
                                <select
                                  id="google-target-calendar"
                                  value={calendarSync.googleCalendarId}
                                  onChange={(e) => {
                                    const picked = googleCalendars.find((c) => c.id === e.target.value);
                                    updateCalendarSync({
                                      googleCalendarId: e.target.value,
                                      googleCalendarName: picked?.summary || 'Google Calendar',
                                    });
                                  }}
                                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
                                >
                                  {googleCalendars.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.summary}
                                      {c.primary ? ' (Primary)' : ''}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            <div className="p-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] space-y-2">
                              <div className="font-semibold text-[11px] text-[var(--workspace-ink)]">
                                Get your Google Calendar out
                              </div>
                              <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                                Reads every calendar and every event in this account, expands repeating
                                entries, and builds one standard .ics file on this device.
                              </p>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => void downloadGoogleCalendarIcs()}
                                  disabled={googleEventsBusy || googleSyncBusy}
                                  className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold disabled:opacity-50"
                                >
                                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                  {googleEventsBusy
                                    ? 'Preparing Google Calendar…'
                                    : 'Download my Google Calendar (.ics)'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void importGoogleCalendarEvents()}
                                  disabled={googleEventsBusy || googleSyncBusy}
                                  className="inline-flex items-center min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
                                >
                                  Import from Google Calendar…
                                </button>
                              </div>
                              {googleCalendarNotice && (
                                <p className="text-[11px] text-[var(--workspace-sage)]">
                                  {googleCalendarNotice}
                                </p>
                              )}
                            </div>

                            <div className="pt-2 border-t border-[var(--workspace-border)] space-y-2">
                              <button
                                type="button"
                                onClick={() => void readUpcomingGoogleEvents()}
                                disabled={googleEventsBusy}
                                className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
                              >
                                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                                {googleEventsBusy ? 'Reading Google Calendar…' : 'Fetch next 14 days'}
                              </button>
                              {googleEventsError && (
                                <p className="text-[11px] text-[var(--workspace-terracotta)]">
                                  {googleEventsError}
                                </p>
                              )}
                              {googleEvents.length > 0 && (
                                <button
                                  type="button"
                                  onClick={reviewGoogleCalendarEvents}
                                  className="inline-flex items-center min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)]"
                                >
                                  Review these entries…
                                </button>
                              )}
                              {googleEvents.length > 0 && (
                                <ul
                                  role="region"
                                  tabIndex={0}
                                  aria-label="Upcoming Google Calendar events"
                                  className="space-y-1 text-[11px] text-[var(--workspace-muted)] max-h-40 overflow-y-auto scrollbar-themed"
                                >
                                  {googleEvents.map((event) => (
                                    <li
                                      key={event.id}
                                      className="flex items-center justify-between gap-2"
                                    >
                                      <span className="truncate text-[var(--workspace-ink)]">
                                        {event.summary}
                                      </span>
                                      <span className="font-mono tabular-nums shrink-0">
                                        {event.allDay
                                          ? event.startIso
                                          : event.startIso.slice(0, 16).replace('T', ' ')}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Automatic Task Dispatch Toggles (task records belong to the tasks module) */}
                  {tasksEnabled && (
                  <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3 text-xs">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={calendarSync.autoAddNewTasks}
                        onChange={(e) => updateCalendarSync({ autoAddNewTasks: e.target.checked })}
                        className="w-4 h-4 mt-0.5 accent-[var(--workspace-sage)] shrink-0 rounded"
                      />
                      <span>
                        <span className="font-semibold text-[var(--workspace-ink)] block">
                          Automatically send newly added tasks to calendar
                        </span>
                        <span className="text-[11px] text-[var(--workspace-muted)] block mt-0.5">
                          New dated chores use your selected calendar mode above.
                        </span>
                      </span>
                    </label>

                    <div className="pl-6 space-y-2 border-l-2 border-[var(--workspace-border)]">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={calendarSync.includeBreedingTasks}
                          onChange={(e) =>
                            updateCalendarSync({ includeBreedingTasks: e.target.checked })
                          }
                          className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                        />
                        <span>Include chores auto-generated from new breeding events</span>
                      </label>

                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={calendarSync.includeManualTasks}
                          onChange={(e) =>
                            updateCalendarSync({ includeManualTasks: e.target.checked })
                          }
                          className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                        />
                        <span>Include manually created chores</span>
                      </label>
                    </div>
                  </div>
                  )}

                  {/* Time & Multi-Alarm Lead Times */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1.5">
                      <label
                        htmlFor="calendar-reminder-time"
                        className="font-semibold text-[var(--workspace-ink)] block"
                      >
                        Scheduled local time on due date
                      </label>
                      <input
                        id="calendar-reminder-time"
                        type="time"
                        value={calendarSync.reminderTimeLocal}
                        onChange={(e) =>
                          updateCalendarSync({
                            reminderTimeLocal: e.target.value || '08:00',
                          })
                        }
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-sm font-mono"
                      />
                      <p className="text-[11px] text-[var(--workspace-muted)]">
                        Uses your device clock (30-minute chore block).
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5">
                      <label className="flex items-center gap-2 cursor-pointer font-semibold text-[var(--workspace-ink)]">
                        <input
                          type="checkbox"
                          checked={calendarSync.alarmEnabled}
                          onChange={(e) => updateCalendarSync({ alarmEnabled: e.target.checked })}
                          className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                        />
                        <Bell className="w-3.5 h-3.5 text-[var(--workspace-terracotta)]" aria-hidden="true" />
                        <span>Calendar event with an alarm</span>
                      </label>

                      <div
                        role="group"
                        aria-label="Alarm lead times before scheduled task"
                        className="grid grid-cols-2 gap-1.5"
                      >
                        {CALENDAR_ALARM_LEAD_OPTIONS.map((opt) => {
                          const checked = selectedAlarmOffsets.includes(opt.minutes);
                          return (
                            <label
                              key={opt.minutes}
                              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] transition-colors ${
                                !calendarSync.alarmEnabled
                                  ? 'opacity-50 cursor-not-allowed bg-[var(--workspace-surface)] border-[var(--workspace-border)]'
                                  : checked
                                  ? 'cursor-pointer bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] font-semibold text-[var(--workspace-ink)]'
                                  : 'cursor-pointer bg-[var(--workspace-surface)] border-[var(--workspace-border)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={!calendarSync.alarmEnabled}
                                onChange={() => toggleAlarmOffset(opt.minutes)}
                                className="w-3.5 h-3.5 accent-[var(--workspace-sage)] shrink-0 rounded"
                              />
                              <span className="truncate">{opt.label}</span>
                            </label>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-[var(--workspace-muted)]">
                        {formatCalendarAlarmSummary(calendarSync)}
                      </p>
                    </div>
                  </div>

                  {/* Task Naming & Live Preview */}
                  {tasksEnabled && (
                  <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-xs">
                    <div className="font-semibold text-[var(--workspace-ink)]">
                      Task Naming Conventions
                    </div>

                    <div className="space-y-2">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={calendarSync.includeAnimalName}
                          onChange={(e) => updateCalendarSync({ includeAnimalName: e.target.checked })}
                          className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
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
                            className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                          />
                          <span>Include configured species / herd prefix</span>
                        </label>
                      </div>
                    </div>

                    {/* Live Preview Box */}
                    <div className="p-3 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[11px] space-y-1">
                      {(() => {
                        const activeSp = speciesProfiles.find(
                          (sp) => sp.name.toLowerCase() === activeSpeciesName.toLowerCase()
                        );
                        const spLabel = activeSp?.name || activeSpeciesName || 'Rabbit';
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
                              <span className="text-[var(--workspace-muted)] mr-1.5">App preview:</span>
                              <span className="font-mono text-[var(--workspace-ink)] font-semibold">
                                {appSample}
                              </span>
                            </div>
                            <div>
                              <span className="text-[var(--workspace-muted)] mr-1.5">Calendar preview:</span>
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
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--workspace-border)]">
                      <span className="text-[11px] text-[var(--workspace-muted)]">
                        {openDatedTasks.length === 0
                          ? 'No open chore has a date yet, so add a date to a chore in Tasks, then come back to export the calendar.'
                          : `${openDatedTasks.length} open dated ${openDatedTasks.length === 1 ? 'task' : 'tasks'} available`}
                      </span>
                      <button
                        type="button"
                        disabled={openDatedTasks.length === 0}
                        onClick={() => onExportTasksToCalendar(openDatedTasks, 'open-pedigree-tasks')}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold disabled:opacity-50 transition-colors"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          Export {openDatedTasks.length} Open Tasks (.ICS)
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
    </>
  );
}
