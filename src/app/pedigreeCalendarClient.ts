/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Google Calendar client this app uses. It supplies this app's client ID, session keys, redirect URI and online check to the reusable calendar engine.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Domain Google Calendar Client Binding (`@app/pedigreeCalendarClient.ts`).
 *
 * Layer 3 wrapper binding `WorkspaceTask` and `CalendarSyncSettings` to the stateless
 * `@features/google-calendar` transport. Owns the build client-ID variable, the `'cpcal_'` state
 * prefix, the session keys, the browser location and desktop-shell bridges, and the in-memory
 * access token and user. App wiring registers its hooks loader in `pedigreeAppWiring.ts`; the hooks
 * resolve when a screen asks this binding to act.
 */

import { detectDesktopShellType, type DesktopHostLike } from '@engine/bridge/desktopBridgeAdapter';
import {
  createGoogleCalendarTransport,
  GOOGLE_CALENDAR_OAUTH_SCOPES,
  GOOGLE_CALENDAR_SCOPES,
  type GoogleCalendarDataSnapshot,
  type GoogleCalendarEventRecord,
  type GoogleCalendarEventSummary,
  type GoogleCalendarOAuthCallbackResult,
  type GoogleCalendarOAuthOptions,
  type GoogleCalendarOption,
  type GoogleCalendarPushResult,
  type GoogleCalendarUser,
} from '@features/google-calendar';
import { shareTextFileOrDownload } from '@utils/webFileActions';
import { getSafeSessionStorage } from './ports/storageProbes';
import {
  buildGenericIcsCalendarFromEvents,
  buildGoogleCalendarEventPayload,
  type CalendarExportContext,
  type GenericIcsEventExportOutput,
} from '../domain/calendarExport';
import type { WorkspaceTask, CalendarSyncSettings } from '../domain/models';
import {
  getDefaultPedigreeBridge,
  loadGoogleCalendarClientHooks,
  type GoogleCalendarClientHooks,
} from './pedigreeAppWiring';

declare global {
  /**
   * Build-time public configuration this file reads. A Google OAuth client ID is public by design —
   * it appears in every consent URL — so a release carries it in the bundle and a self-hosted build
   * overrides it with its own.
   */
  interface ImportMetaEnv {
    readonly VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID?: string;
  }
}

let calendarClientHooks: GoogleCalendarClientHooks = {};
let cachedAccessToken: string | null = null;
let cachedUser: GoogleCalendarUser | null = null;

/** Plain keeper sentence used by the read paths and the sign-in callback while offline. */
export const GOOGLE_CALENDAR_OFFLINE_MESSAGE = 'Turn off Manual Offline Mode to sync Calendar.';

const GOOGLE_CALENDAR_PKCE_PENDING_SS_KEY = 'app.calendarPkcePending.v1';
const GOOGLE_CALENDAR_CONSENTED_SS_KEY = 'app.calendarConsented.v1';
const GOOGLE_CALENDAR_SILENT_FAILED_SS_KEY = 'app.calendarSilentAuthFailed.v1';
const GOOGLE_CALENDAR_OAUTH_STATE_PREFIX = 'cpcal_';

/** App wiring's loader resolves on demand; explicit configure calls stay on top for tests and hosts. */
function currentCalendarClientHooks(): GoogleCalendarClientHooks {
  return { ...loadGoogleCalendarClientHooks(), ...calendarClientHooks };
}

function assertGoogleCalendarOnline(): void {
  const hooks = currentCalendarClientHooks();
  if (hooks.isOnline && !hooks.isOnline()) {
    throw new Error(GOOGLE_CALENDAR_OFFLINE_MESSAGE);
  }
}

export function configureGoogleCalendarClient(hooks: GoogleCalendarClientHooks): void {
  calendarClientHooks = { ...calendarClientHooks, ...hooks };
}

export function resetGoogleCalendarClientConfiguration(): void {
  calendarClientHooks = {};
  cachedAccessToken = null;
}

export { GOOGLE_CALENDAR_SCOPES, GOOGLE_CALENDAR_OAUTH_SCOPES };

export type {
  GoogleCalendarDataSnapshot,
  GoogleCalendarEventRecord,
  GoogleCalendarEventSummary,
  GoogleCalendarOAuthCallbackResult,
  GoogleCalendarOAuthOptions,
  GoogleCalendarOption,
  GoogleCalendarPushResult,
  GoogleCalendarUser,
};

/** True only for a loopback IPv4 callback with an explicit port. */
function isLoopbackOAuthRedirectUri(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'http:' &&
      url.hostname === '127.0.0.1' &&
      /^[1-9]\d{0,4}$/.test(url.port) &&
      Number(url.port) <= 65535
    );
  } catch {
    // Capability probe: an unparsable configured URI is ignored and the page URI is used.
    return false;
  }
}

/** Vite's deployment base with one leading and trailing slash: `/`, `/subpath/` or `/A3-5/`. */
function webOAuthRedirectPath(): string {
  const raw = import.meta.env?.BASE_URL;
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed || trimmed === '.' || trimmed === './') return '/';
  const stripped = trimmed.replace(/^\/+/, '').replace(/\/+$/, '');
  return stripped ? `/${stripped}/` : '/';
}

/**
 * Resolves the OAuth redirect URI: the Tauri shell's configured loopback URI when the shell
 * injects one, otherwise the Android wrapper's custom scheme when app wiring says so, otherwise
 * this build's origin and deployment base. A browser build is unchanged.
 */
function resolveGoogleCalendarRedirectUri(
  host: DesktopHostLike | undefined = typeof window !== 'undefined'
    ? (window as unknown as DesktopHostLike)
    : undefined
): string {
  if (typeof window === 'undefined') return '';
  if (detectDesktopShellType(host) === 'desktop-tauri') {
    const config = (
      window as unknown as { __PEDIGREE_DESKTOP_CONFIG__?: { oauthLoopbackRedirectUri?: string } }
    ).__PEDIGREE_DESKTOP_CONFIG__;
    const configured =
      typeof config?.oauthLoopbackRedirectUri === 'string'
        ? config.oauthLoopbackRedirectUri.trim()
        : '';
    if (configured && isLoopbackOAuthRedirectUri(configured)) return configured;
  }
  // A page opened at `/A3-5/settings/` or `/A3-5/index.html` returns to the registered deployment
  // URL `/A3-5/`, so the redirect does not depend on which screen started sign-in.
  const webRedirectUri = `${window.location.origin}${webOAuthRedirectPath()}`;
  const hooks = currentCalendarClientHooks();
  return hooks.resolveOAuthRedirectUri ? hooks.resolveOAuthRedirectUri(webRedirectUri) : webRedirectUri;
}

/** The URI Google returns to: the shell loopback URI in desktop, the Android scheme in the wrapper, this page in a browser. */
export function getGoogleCalendarRedirectUri(): string {
  return resolveGoogleCalendarRedirectUri();
}

/**
 * The OAuth client this build ships, so an end user never has to create one. A client ID is public by
 * design — it travels in every consent URL — so carrying it in the bundle is normal; it is never a
 * secret and never grants anything by itself.
 */
export function getShippedGoogleCalendarClientId(): string {
  const raw = import.meta.env?.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID;
  return typeof raw === 'string' ? raw.trim() : '';
}

export function hasShippedGoogleCalendarClientId(): boolean {
  return getShippedGoogleCalendarClientId().length > 0;
}

/** The Client ID saved in settings wins; otherwise the one this build ships. */
export function resolveGoogleCalendarClientId(settingsValue?: string | null): string {
  const typed = (settingsValue || '').trim();
  return typed || getShippedGoogleCalendarClientId();
}

const googleCalendarTransport = createGoogleCalendarTransport({
  oauthStatePrefix: GOOGLE_CALENDAR_OAUTH_STATE_PREFIX,
  pendingSessionKey: GOOGLE_CALENDAR_PKCE_PENDING_SS_KEY,
  consentedSessionKey: GOOGLE_CALENDAR_CONSENTED_SS_KEY,
  silentFailedSessionKey: GOOGLE_CALENDAR_SILENT_FAILED_SS_KEY,
  readSessionItem: (key) => getSafeSessionStorage()?.getItem(key) ?? null,
  writeSessionItem: (key, value) => {
    const ss = getSafeSessionStorage();
    if (!ss) throw new Error('Session storage is blocked here');
    ss.setItem(key, value);
  },
  removeSessionItem: (key) => {
    getSafeSessionStorage()?.removeItem(key);
  },
  readLocationHref: () => (typeof window === 'undefined' ? null : window.location.href),
  replaceLocationUrl: (nextUrl) => {
    window.history.replaceState({}, '', nextUrl);
  },
  assignLocation: (url) => {
    window.location.assign(url);
  },
  startDesktopOAuth: async (authUrl, pendingKey) => {
    const desktopStart = (
      window as unknown as {
        __pOAuth?: (url: string, pendingKey: string) => Promise<boolean>;
      }
    ).__pOAuth;
    return Boolean(await desktopStart?.(authUrl, pendingKey));
  },
  resolveRedirectUri: () => resolveGoogleCalendarRedirectUri(),
  setAccessToken: (accessToken) => {
    cachedAccessToken = accessToken;
  },
  setUser: (user) => {
    cachedUser = user;
  },
  assertOnline: assertGoogleCalendarOnline,
  onServerDateHeader: (dateHeader) => currentCalendarClientHooks().onServerDateHeader?.(dateHeader),
});

export function initGoogleCalendarAuth(
  _onAuthSuccess?: (user: GoogleCalendarUser, token: string) => void,
  onAuthFailure?: (user: GoogleCalendarUser | null) => void
): () => void {
  cachedAccessToken = null;
  onAuthFailure?.(null);
  return () => {};
}

export async function signInGoogleCalendar(): Promise<{
  user: GoogleCalendarUser;
  accessToken: string;
}> {
  currentCalendarClientHooks().onDiagnosticEvent?.({
    level: 'info',
    category: 'runtime',
    message:
      'Corrective action: Direct Google Calendar sign-in unavailable (Firebase removed) — use offline .ICS export or calendar web links',
  });
  throw new Error(
    'Direct Google Calendar sign-in is disabled (Firebase removed). Use offline .ICS export or browser calendar links instead.'
  );
}

export async function signOutGoogleCalendar(): Promise<void> {
  cachedAccessToken = null;
  cachedUser = null;
}

export function getGoogleCalendarAccessToken(): string | null {
  return cachedAccessToken;
}

export function getCurrentGoogleCalendarUser(): GoogleCalendarUser | null {
  return cachedUser;
}

/** Accepts a short-lived access token pasted by the owner (the fallback for a blocked redirect). */
export function setGoogleCalendarAccessToken(accessToken: string): void {
  const clean = (accessToken || '').trim();
  if (!clean) throw new Error('Paste a Google OAuth access token first.');
  cachedAccessToken = clean;
  cachedUser = null;
}

export const {
  shouldTrySilentGoogleCalendarAuth,
  startGoogleCalendarOAuthRedirect,
  consumeGoogleCalendarOAuthCallback,
  listWritableGoogleCalendars,
  pushGenericTasksToGoogleCalendar,
  fetchUpcomingGoogleCalendarEvents,
  listGoogleCalendars,
  fetchAllGoogleCalendarData,
} = googleCalendarTransport;

/** Builds one standard `.ics` file from the events the connected account fetched. */
export function buildGoogleCalendarIcsExport(params: {
  events: GoogleCalendarEventRecord[];
  calendarName?: string;
  dtStampIso?: string;
}): GenericIcsEventExportOutput {
  return buildGenericIcsCalendarFromEvents(
    params.events.map((event) => ({
      uid: `${event.id}@${event.calendarId}`,
      title: event.summary,
      description: event.description,
      location: event.location,
      url: event.htmlLink,
      allDay: event.allDay,
      startDateIso: event.startDate,
      endDateIso: event.endDate,
      startDateTime: event.startDateTime,
      endDateTime: event.endDateTime,
    })),
    {
      calendarName: params.calendarName || 'Google Calendar',
      prodId: '-//Pedigree//Google Calendar Export//EN',
      uidDomain: 'google.calendar',
      dtStampIso: params.dtStampIso,
    }
  );
}

/** Hands the locally built `.ics` to the phone share sheet or download fallback. */
export async function shareGoogleCalendarIcsFile(params: {
  filename: string;
  content: string;
}): Promise<'shared' | 'downloaded' | 'cancelled'> {
  return shareTextFileOrDownload({
    filename: params.filename,
    content: params.content,
    mimeType: 'text/calendar',
    title: 'Google Calendar',
    text: 'Import your Google Calendar into a calendar app',
  });
}

export async function pushTasksToGoogleCalendar(params: {
  accessToken: string;
  calendarId: string;
  tasks: WorkspaceTask[];
  config: Partial<CalendarSyncSettings>;
  workspaceName: string;
  context?: CalendarExportContext;
}): Promise<GoogleCalendarPushResult> {
  getDefaultPedigreeBridge();
  return pushGenericTasksToGoogleCalendar({
    accessToken: params.accessToken,
    calendarId: params.calendarId,
    tasks: params.tasks,
    config: params.config,
    calendarLabel: params.workspaceName,
    buildPayload: (task, config, calendarLabel, timeZone) =>
      buildGoogleCalendarEventPayload(task, config, calendarLabel, timeZone, params.context),
  });
}
