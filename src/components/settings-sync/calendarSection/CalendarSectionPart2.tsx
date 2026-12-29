/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Google Calendar connect, calendar list, event fetch and disconnect controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the Google connection state, token draft and event-fetch actions from the calendar section props.
 */
import { CLASSES } from '../settingsClasses';
import {
  CheckCircle2,
  Download,
  LogOut,
  RefreshCw,
} from 'lucide-react';

import { GoogleSignInNotice } from '../../ActionNotice';

import type { CalendarSectionProps, H } from './shared';

export function CalendarSectionPart2(props: CalendarSectionProps & H) {
  const {
    applyGoogleTokenDraft, calendarSync, connectGoogleCalendarNow, downloadGoogleCalendarIcs,
    googleAuthConnected, googleCalendarNotice, googleCalendars, googleEvents, googleEventsBusy,
    googleEventsError, googleSyncBusy, googleTokenDraft, googleUserEmail,
    importGoogleCalendarEvents, onDisconnectGoogleCalendar, onRefreshGoogleCalendars,
    readUpcomingGoogleEvents, reviewGoogleCalendarEvents, setGoogleTokenDraft,
    shippedGoogleClientId, updateCalendarSync,
  } = props;

  return (
    <>
      {calendarSync.deliveryMode === 'google_calendar' && (
        <div className={`p-3.5 ${CLASSES.j} border ${CLASSES.S} text-xs`}>
          <div className={CLASSES.c}>
            Google Calendar — connect and fetch
          </div>
          {!googleAuthConnected ? (
            <div className="space-y-2.5">
              <p className={`text-[11px] ${CLASSES.r}`}>
                Connect your Google account; nothing leaves this device until you press a button.
              </p>
              <p className={`text-[11px] ${CLASSES.r}`}>
                Google sees task titles, dates, reminders and your calendar list only when you send or fetch. The token stays in this tab.
              </p>
              {!shippedGoogleClientId && <GoogleSignInNotice />}
              {shippedGoogleClientId ? (
                <p className={`text-[11px] ${CLASSES.c}`}>
                  This build ships its own Google client — press Connect.
                </p>
              ) : (
                <>
                  <label
                    htmlFor="google-oauth-client-id"
                    className={`text-[11px] ${CLASSES.c} block`}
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
                    placeholder="apps.googleusercontent.com"
                    title="1234-abcd.apps.googleusercontent.com"
                    className={`w-full ${CLASSES.I} border ${CLASSES.e} text-xs`}
                  />
                  <p className={CLASSES.b}>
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
                className={`${CLASSES.g} min-h-[44px] px-3 py-2 ${CLASSES.s} ${CLASSES.h} disabled:opacity-50`}
              >
                Connect Google Calendar
              </button>
              <details className={`pt-1 ${CLASSES.f}`}>
                <summary className={`min-h-[44px] text-[11px] ${CLASSES.c} cursor-pointer`}>
                  Advanced: paste a short-lived access token
                </summary>
                <div className="mt-1.5 space-y-1.5">
                  <p className={CLASSES.b}>
                    For wrapped builds whose redirect fails.
                  </p>
                  <input
                    id="google-access-token"
                    type="text"
                    value={googleTokenDraft}
                    onChange={(e) => setGoogleTokenDraft(e.target.value)}
                    placeholder="ya29.…"
                    aria-label="Google access token"
                    className={`w-full ${CLASSES.I} border ${CLASSES.e} text-xs font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() => void applyGoogleTokenDraft()}
                    disabled={googleSyncBusy || !googleTokenDraft.trim()}
                    className={`${CLASSES.g} ${CLASSES.F} border ${CLASSES.z} font-semibold disabled:opacity-50`}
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
              <div className={`flex flex-wrap ${CLASSES.m} gap-2`}>
                <div className={`flex ${CLASSES.v} ${CLASSES.w} text-[var(--workspace-sage)]`}>
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Connected{googleUserEmail ? ` as ${googleUserEmail}` : ' to Google Calendar'}
                  </span>
                </div>
                <div className={`flex ${CLASSES.v}`}>
                  {onRefreshGoogleCalendars && (
                    <button
                      type="button"
                      onClick={() => void onRefreshGoogleCalendars()}
                      disabled={googleSyncBusy}
                      className={`${CLASSES.g} gap-1 min-h-[44px] px-2.5 py-1 rounded-lg ${CLASSES.a} ${CLASSES.P}`}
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
                      className={`${CLASSES.g} gap-1 min-h-[44px] px-2.5 py-1 rounded-lg ${CLASSES.a} ${CLASSES.P}`}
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
                    className={`text-[11px] ${CLASSES.c} block`}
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
                    className={`w-full ${CLASSES.I} border ${CLASSES.e} text-xs`}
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

              <div className={`p-3 rounded-xl border ${CLASSES.k} space-y-2`}>
                <div className="font-semibold text-[11px] text-[var(--workspace-ink)]">
                  Get your Google Calendar out
                </div>
                <p className={`text-[11px] ${CLASSES.r}`}>
                  Reads every calendar and event in this account and builds one .ics file on this device.
                </p>
                <div className={`flex ${CLASSES.C}`}>
                  <button
                    type="button"
                    onClick={() => void downloadGoogleCalendarIcs()}
                    disabled={googleEventsBusy || googleSyncBusy}
                    className={`${CLASSES.g} gap-1 min-h-[44px] px-3 py-1.5 ${CLASSES.s} ${CLASSES.w} disabled:opacity-50`}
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
                    className={`${CLASSES.g} ${CLASSES.I} border ${CLASSES.o} font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50`}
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

              <div className={`pt-2 ${CLASSES.f} space-y-2`}>
                <button
                  type="button"
                  onClick={() => void readUpcomingGoogleEvents()}
                  disabled={googleEventsBusy}
                  className={`${CLASSES.g} gap-1 min-h-[44px] px-2.5 py-1 rounded-lg ${CLASSES.a} ${CLASSES.P} disabled:opacity-50`}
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
                    className={`${CLASSES.g} min-h-[44px] px-2.5 py-1 rounded-lg ${CLASSES.a} ${CLASSES.P}`}
                  >
                    Review these entries…
                  </button>
                )}
                {googleEvents.length > 0 && (
                  <ul
                    role="region"
                    tabIndex={0}
                    aria-label="Upcoming Google Calendar events"
                    className={`space-y-1 ${CLASSES.b} max-h-40 overflow-y-auto scrollbar-themed`}
                  >
                    {googleEvents.map((event) => (
                      <li
                        key={event.id}
                        className={`flex ${CLASSES.m} gap-2`}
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

    </>
  );
}
