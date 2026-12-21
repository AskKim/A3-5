/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Talks to Google Calendar when you ask it to, and works without it otherwise.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Client-Side Google Calendar API Helpers & Offline-First Fallback.
 *
 * - Firebase Auth has been removed so the app has zero external auth/cloud SDK dependencies.
 * - Callers fall back cleanly to offline `.ics` generation and web calendar links built in `src/domain/calendarExport.ts`.
 */

import { detectDesktopShellType, type DesktopHostLike } from '@engine/bridge/desktopBridgeAdapter';
import type { NativeOAuthRedirectResult } from '@engine/bridge/nativeOAuth';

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

interface GoogleCalendarClientHooks {
  onDiagnosticEvent?: (entry: {
    level: 'info' | 'warn' | 'error';
    category: 'runtime' | 'storage' | 'memory';
    message: string;
    error?: unknown;
  }) => void;
  onServerDateHeader?: (dateHeader: string | null | undefined) => void;
  /** App wiring supplies the Android wrapper's custom-scheme redirect URI when hosted natively. */
  resolveOAuthRedirectUri?: (webRedirectUri: string) => string;
  /** App wiring supplies the existing Manual Offline Mode switch; absent means online. */
  isOnline?: () => boolean;
}

let calendarClientHooks: GoogleCalendarClientHooks = {};

/** Plain keeper sentence used by the read paths and the sign-in callback while offline. */
export const GOOGLE_CALENDAR_OFFLINE_MESSAGE = 'Turn off Manual Offline Mode to sync Calendar.';

function assertGoogleCalendarOnline(): void {
  if (calendarClientHooks.isOnline && !calendarClientHooks.isOnline()) {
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

export const GOOGLE_CALENDAR_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  // Least read scope that returns every event on every calendar; older grants get it on next consent.
  'https://www.googleapis.com/auth/calendar.events.readonly',
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
] as const;

/** Identity scopes used only by the redirect flow, so the connected account can be named. */
const GOOGLE_CALENDAR_IDENTITY_SCOPES = ['openid', 'email'] as const;

/** Every scope the no-Firebase redirect asks for. */
export const GOOGLE_CALENDAR_OAUTH_SCOPES: readonly string[] = [
  ...GOOGLE_CALENDAR_SCOPES,
  ...GOOGLE_CALENDAR_IDENTITY_SCOPES,
];

const GOOGLE_CALENDAR_PKCE_PENDING_SS_KEY = 'app.calendarPkcePending.v1';
const GOOGLE_CALENDAR_CONSENTED_SS_KEY = 'app.calendarConsented.v1';
const GOOGLE_CALENDAR_SILENT_FAILED_SS_KEY = 'app.calendarSilentAuthFailed.v1';
const GOOGLE_CALENDAR_OAUTH_STATE_PREFIX = 'cpcal_';
const GOOGLE_CALENDAR_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';

export interface GoogleCalendarUser {
  uid?: string;
  email?: string | null;
  displayName?: string | null;
}

interface CalendarTaskRecord {
  dueDateIso?: string;
}

interface GenericGoogleCalendarEventPayload {
  id?: string;
}

type CalendarEventPayloadBuilder<TTask extends CalendarTaskRecord, TConfig> = (
  task: TTask,
  config: TConfig,
  calendarLabel: string,
  timeZone: string
) => GenericGoogleCalendarEventPayload | null;

let cachedAccessToken: string | null = null;
let cachedUser: GoogleCalendarUser | null = null;

export interface GoogleCalendarOption {
  id: string;
  summary: string;
  primary: boolean;
  timeZone?: string;
  accessRole?: string;
}

export interface GoogleCalendarPushResult {
  createdCount: number;
  failedCount: number;
  htmlLinks: string[];
  authExpired: boolean;
  errorMessage?: string;
}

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
  calendarClientHooks.onDiagnosticEvent?.({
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

export async function listWritableGoogleCalendars(
  accessToken: string
): Promise<GoogleCalendarOption[]> {
  assertGoogleCalendarOnline();
  const res = await fetch(
    'https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=writer',
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('GOOGLE_AUTH_EXPIRED');
  }
  if (!res.ok) {
    throw new Error(`Could not load Google calendars (${res.status}).`);
  }
  const json = (await res.json()) as {
    items?: Array<{
      id?: string;
      summary?: string;
      primary?: boolean;
      timeZone?: string;
    }>;
  };
  calendarClientHooks.onServerDateHeader?.(res.headers?.get?.('date'));
  const items = Array.isArray(json.items) ? json.items : [];
  return items
    .filter((c) => typeof c.id === 'string' && c.id.length > 0)
    .map((c) => ({
      id: c.id!,
      summary: c.summary || (c.primary ? 'Primary Calendar' : c.id!),
      primary: Boolean(c.primary),
      timeZone: c.timeZone,
    }));
}

export async function pushGenericTasksToGoogleCalendar<
  TTask extends CalendarTaskRecord,
  TConfig = Record<string, unknown>,
>(params: {
  accessToken: string;
  calendarId: string;
  tasks: TTask[];
  config: TConfig;
  calendarLabel: string;
  buildPayload: CalendarEventPayloadBuilder<TTask, TConfig>;
}): Promise<GoogleCalendarPushResult> {
  const { accessToken, calendarId, tasks, config, calendarLabel, buildPayload } = params;
  const timeZone =
    (typeof Intl !== 'undefined' &&
      Intl.DateTimeFormat().resolvedOptions().timeZone) ||
    'UTC';

  const datedTasks = tasks.filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(t.dueDateIso || ''));
  let createdCount = 0;
  let failedCount = 0;
  const htmlLinks: string[] = [];
  let authExpired = false;
  let errorMessage: string | undefined;

  const targetId = encodeURIComponent(calendarId || 'primary');

  for (const task of datedTasks) {
    const payload = buildPayload(task, config, calendarLabel, timeZone);
    if (!payload) continue;

    try {
      let res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${targetId}/events`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }
      );
      // Deterministic event ID already exists on Google Calendar -> update in place (prevents duplicates)
      if (res.status === 409 && payload.id) {
        res = await fetch(
          `https://www.googleapis.com/calendar/v3/calendars/${targetId}/events/${encodeURIComponent(payload.id)}`,
          {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
          }
        );
      }

      if (res.status === 401 || res.status === 403) {
        cachedAccessToken = null;
        authExpired = true;
        failedCount += datedTasks.length - createdCount - failedCount;
        errorMessage = 'Google Calendar session expired. Please sign in again.';
        break;
      }

      if (!res.ok) {
        failedCount += 1;
        errorMessage = `Google Calendar returned status ${res.status}.`;
        continue;
      }

      const data = (await res.json()) as { htmlLink?: string };
      calendarClientHooks.onServerDateHeader?.(res.headers?.get?.('date'));
      createdCount += 1;
      if (data.htmlLink) {
        htmlLinks.push(data.htmlLink);
      }
    } catch (err) {
      // Recorded in errorMessage returned to caller.
      failedCount += datedTasks.length - createdCount - failedCount;
      errorMessage = err instanceof Error ? err.message : 'Network connection failed.';
      break;
    }
  }

  return {
    createdCount,
    failedCount,
    htmlLinks,
    authExpired,
    errorMessage,
  };
}

/* -------------------------------------------------------------------------------------------- *
 * No-Firebase Google sign-in: OAuth2 authorization-code flow with PKCE, public client, no secret.
 *
 * The browser is sent to Google's consent screen and comes back to this app's own origin with
 * `?code=…&state=…`. Only a short-lived access token is kept, in memory, for this tab — there is no
 * refresh token and no background sync, because the app only needs it for a one-click send or fetch.
 * A build that cannot complete the redirect (an Android WebView whose origin is not registered, for
 * instance) can hand in a short-lived token through `setGoogleCalendarAccessToken` instead.
 * -------------------------------------------------------------------------------------------- */

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Reads an id_token's claims; only used to label the connected account. */
function decodeJwtClaims(idToken: string | undefined): Record<string, unknown> | null {
  if (!idToken) return null;
  const part = idToken.split('.')[1];
  if (!part) return null;
  try {
    const padded = part
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(part.length / 4) * 4, '=');
    return JSON.parse(atob(padded)) as Record<string, unknown>;
  } catch {
    // Deliberately silent: an unreadable label claim costs the account name, never the token.
    return null;
  }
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

function readSessionFlag(key: string): boolean {
  try {
    return window.sessionStorage.getItem(key) === '1';
  } catch {
    // Deliberately silent: a blocked session storage only costs the shortcut, never the flow.
    return false;
  }
}

function writeSessionFlag(key: string, on: boolean): void {
  try {
    if (on) window.sessionStorage.setItem(key, '1');
    else window.sessionStorage.removeItem(key);
  } catch {
    // Deliberately silent: the flag is an optimisation for this tab, not state the app depends on.
  }
}

/**
 * Whether this tab already completed a consent, so the next connect can ask Google without any UI
 * first. Cleared when a silent attempt fails, so the following press of Connect opens the screen.
 */
export function shouldTrySilentGoogleCalendarAuth(): boolean {
  return readSessionFlag(GOOGLE_CALENDAR_CONSENTED_SS_KEY) && !readSessionFlag(GOOGLE_CALENDAR_SILENT_FAILED_SS_KEY);
}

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
export function resolveGoogleCalendarRedirectUri(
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
  return calendarClientHooks.resolveOAuthRedirectUri
    ? calendarClientHooks.resolveOAuthRedirectUri(webRedirectUri)
    : webRedirectUri;
}

/** The URI Google returns to: the shell loopback URI in desktop, the Android scheme in the wrapper, this page in a browser. */
export function getGoogleCalendarRedirectUri(): string {
  return resolveGoogleCalendarRedirectUri();
}

/** Accepts a short-lived access token pasted by the owner (the fallback for a blocked redirect). */
export function setGoogleCalendarAccessToken(accessToken: string): void {
  const clean = (accessToken || '').trim();
  if (!clean) throw new Error('Paste a Google OAuth access token first.');
  cachedAccessToken = clean;
  cachedUser = null;
}

export interface GoogleCalendarOAuthOptions {
  /**
   * `none` asks Google for a token with no UI at all; omit it for the account picker and consent
   * screen. Only a click ever passes `none`, so no launch or reload triggers network traffic.
   */
  prompt?: 'none' | 'consent' | 'select_account';
}

/**
 * Starts the consent redirect for the app's Web OAuth Client ID.
 * `access_type=online` is deliberate: no refresh token, so nothing syncs in the background.
 */
export async function startGoogleCalendarOAuthRedirect(
  clientId: string,
  options: GoogleCalendarOAuthOptions = {}
): Promise<void> {
  const cleanClientId = (clientId || '').trim();
  if (!cleanClientId) {
    throw new Error(
      'This build has no Google OAuth Client ID. Set one in Settings (self-hosted builds) or paste an access token.'
    );
  }
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('WebCrypto PKCE is unavailable here; paste an access token instead.');
  }

  const verifierBytes = new Uint8Array(32);
  window.crypto.getRandomValues(verifierBytes);
  const codeVerifier = toBase64Url(verifierBytes);
  const digest = await window.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(codeVerifier)
  );
  const codeChallenge = toBase64Url(new Uint8Array(digest));
  const stateBytes = new Uint8Array(16);
  window.crypto.getRandomValues(stateBytes);
  const state = `${GOOGLE_CALENDAR_OAUTH_STATE_PREFIX}${toBase64Url(stateBytes)}`;
  const redirectUri = getGoogleCalendarRedirectUri();

  try {
    window.sessionStorage.setItem(
      GOOGLE_CALENDAR_PKCE_PENDING_SS_KEY,
      JSON.stringify({ clientId: cleanClientId, codeVerifier, state, redirectUri, prompt: options.prompt })
    );
  } catch {
    throw new Error(
      'Session storage is blocked here, so the redirect cannot be verified; paste an access token instead.'
    );
  }

  const params = new URLSearchParams({
    client_id: cleanClientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: GOOGLE_CALENDAR_OAUTH_SCOPES.join(' '),
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    access_type: 'online',
    include_granted_scopes: 'true',
  });
  if (options.prompt) params.set('prompt', options.prompt);
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  const desktopStart = (
    window as unknown as {
      __pOAuth?: (url: string, pendingKey: string) => Promise<boolean>;
    }
  ).__pOAuth;
  if (await desktopStart?.(authUrl, GOOGLE_CALENDAR_PKCE_PENDING_SS_KEY)) return;
  window.location.assign(authUrl);
}

export interface GoogleCalendarOAuthCallbackResult {
  handled: boolean;
  error?: string;
  /** A silent attempt was refused; the next press of Connect should open the consent screen. */
  needsInteraction?: boolean;
  user?: GoogleCalendarUser;
}

/**
 * Finishes the redirect: verifies state, exchanges the code, and keeps the token in memory.
 * Accepts either the browser's `window.location` query or the Android wrapper's `OAUTH_RESULT`.
 * A cancelled or mismatched result clears the pending record and explains what to do next.
 */
export async function consumeGoogleCalendarOAuthCallback(
  nativeResult?: NativeOAuthRedirectResult
): Promise<GoogleCalendarOAuthCallbackResult> {
  // A result whose state carries another flow's prefix (for example `cpcloud_`) belongs to that
  // consumer; ignore it and leave this flow's pending request untouched.
  if (
    typeof window === 'undefined' ||
    (nativeResult?.state && !nativeResult.state.startsWith(GOOGLE_CALENDAR_OAUTH_STATE_PREFIX))
  ) {
    return { handled: false };
  }

  let rawPending: string | null = null;
  try {
    rawPending = window.sessionStorage.getItem(GOOGLE_CALENDAR_PKCE_PENDING_SS_KEY);
  } catch {
    // Deliberately silent: without session storage there is no pending redirect to finish.
    return { handled: false };
  }
  let returnedState: string | null = (nativeResult && nativeResult.state) || null;
  if (returnedState && !returnedState.startsWith(GOOGLE_CALENDAR_OAUTH_STATE_PREFIX)) {
    return { handled: false };
  }
  if (!rawPending) {
    if (returnedState) {
      return {
        handled: true,
        error: 'Google sign-in expired or was already used. Press Connect to try again.',
      };
    }
    return { handled: false };
  }

  let code: string | null = null;
  let oauthError: string | null = null;
  let url: URL | null = null;
  if (nativeResult) {
    code = nativeResult.code || null;
    if (nativeResult.outcome === 'cancelled' || nativeResult.outcome === 'error') {
      oauthError = nativeResult.error || (nativeResult.outcome === 'cancelled' ? 'access_denied' : null);
    }
  } else {
    url = new URL(window.location.href);
    returnedState = url.searchParams.get('state');
    if (!returnedState || !returnedState.startsWith(GOOGLE_CALENDAR_OAUTH_STATE_PREFIX)) {
      return { handled: false };
    }
    code = url.searchParams.get('code');
    oauthError = url.searchParams.get('error');
  }

  try {
    window.sessionStorage.removeItem(GOOGLE_CALENDAR_PKCE_PENDING_SS_KEY);
  } catch {
    // Deliberately silent: the pending record is single-use; a stale copy is harmless.
  }
  if (url) {
    try {
      url.searchParams.delete('code');
      url.searchParams.delete('state');
      url.searchParams.delete('scope');
      url.searchParams.delete('error');
      url.searchParams.delete('error_description');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Deliberately silent: URL cleanup is cosmetic when history is restricted.
    }
  }

  let pending: {
    clientId?: string;
    codeVerifier?: string;
    state?: string;
    redirectUri?: string;
    prompt?: string;
  } = {};
  try {
    pending = JSON.parse(rawPending) as typeof pending;
  } catch {
    // The failure becomes the returned error, so the caller still reports it.
    return { handled: true, error: 'The saved Google sign-in request could not be read. Press Connect to try again.' };
  }

  if (nativeResult && nativeResult.outcome === 'error') {
    if (pending.prompt === 'none' && (nativeResult.error === 'interaction_required' || nativeResult.error === 'access_denied')) {
      writeSessionFlag(GOOGLE_CALENDAR_SILENT_FAILED_SS_KEY, true);
      return { handled: true, needsInteraction: true };
    }
    if (nativeResult.error === 'sign_in_expired') {
      return { handled: true, error: 'Google sign-in expired. Press Connect to try again.' };
    }
    if (nativeResult.error === 'state_mismatch') {
      return { handled: true, error: 'The Google sign-in response did not match this request. Press Connect to try again.' };
    }
    if (nativeResult.error === 'missing_code') {
      return { handled: true, error: 'Google sign-in did not return a code. Press Connect to try again.' };
    }
    return { handled: true, error: 'Google sign-in could not be completed. Press Connect to try again.' };
  }
  if (nativeResult && nativeResult.outcome === 'cancelled') {
    if (pending.prompt === 'none') {
      writeSessionFlag(GOOGLE_CALENDAR_SILENT_FAILED_SS_KEY, true);
      return { handled: true, needsInteraction: true };
    }
    if (pending.state !== returnedState) {
      return { handled: true, error: 'The Google sign-in response did not match this request. Press Connect to try again.' };
    }
    return { handled: true, error: 'Google sign-in was cancelled. Press Connect to try again.' };
  }
  if (oauthError) {
    // A silent retry is expected to fail once the grant is gone; that is not an error to show.
    if (pending.prompt === 'none') {
      writeSessionFlag(GOOGLE_CALENDAR_SILENT_FAILED_SS_KEY, true);
      return { handled: true, needsInteraction: true };
    }
    if (oauthError === 'access_denied') {
      return { handled: true, error: 'Google sign-in was cancelled. Press Connect to try again.' };
    }
    return { handled: true, error: `Google sign-in was refused (${oauthError}).` };
  }
  if (!code || !pending.clientId || !pending.codeVerifier || pending.state !== returnedState) {
    return { handled: true, error: 'The Google sign-in response did not match this device. Press Connect to try again.' };
  }
  if (calendarClientHooks.isOnline && !calendarClientHooks.isOnline()) {
    return { handled: true, error: GOOGLE_CALENDAR_OFFLINE_MESSAGE };
  }

  const body = new URLSearchParams({
    client_id: pending.clientId,
    code,
    code_verifier: pending.codeVerifier,
    grant_type: 'authorization_code',
    redirect_uri: pending.redirectUri || getGoogleCalendarRedirectUri(),
  });

  const res = await fetch(GOOGLE_CALENDAR_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  if (!res.ok) {
    return { handled: true, error: `Google refused the token exchange (${res.status}).` };
  }

  const json = (await res.json()) as { access_token?: string; id_token?: string };
  if (!json.access_token) {
    return { handled: true, error: 'Google returned no access token.' };
  }
  calendarClientHooks.onServerDateHeader?.(res.headers?.get?.('date'));
  cachedAccessToken = json.access_token;
  writeSessionFlag(GOOGLE_CALENDAR_CONSENTED_SS_KEY, true);
  writeSessionFlag(GOOGLE_CALENDAR_SILENT_FAILED_SS_KEY, false);

  const claims = decodeJwtClaims(json.id_token);
  cachedUser = {
    uid: typeof claims?.sub === 'string' ? claims.sub : undefined,
    email: typeof claims?.email === 'string' ? claims.email : null,
    displayName: typeof claims?.name === 'string' ? claims.name : null,
  };
  return { handled: true, user: cachedUser };
}

/** One fetched event with the start/end values an `.ics` export needs. */
export interface GoogleCalendarEventRecord {
  id: string;
  calendarId: string;
  calendarSummary: string;
  summary: string;
  description?: string;
  location?: string;
  allDay: boolean;
  startDate?: string;
  endDate?: string;
  startDateTime?: string;
  endDateTime?: string;
  startTimeZone?: string;
  endTimeZone?: string;
  htmlLink?: string;
}

export interface GoogleCalendarDataSnapshot {
  calendars: GoogleCalendarOption[];
  events: GoogleCalendarEventRecord[];
}

/** One calendar event as the read-only preview shows it. */
export interface GoogleCalendarEventSummary {
  id: string;
  summary: string;
  startIso: string;
  endIso: string;
  allDay: boolean;
  htmlLink?: string;
}

/** Reads upcoming events for the read-only preview; callers never write to the calendar here. */
export async function fetchUpcomingGoogleCalendarEvents(params: {
  accessToken: string;
  calendarId: string;
  days?: number;
  maxResults?: number;
  timeMinIso?: string;
}): Promise<GoogleCalendarEventSummary[]> {
  assertGoogleCalendarOnline();
  const days = Math.min(90, Math.max(1, Math.round(params.days ?? 14)));
  const maxResults = Math.min(250, Math.max(1, Math.round(params.maxResults ?? 25)));
  const timeMinMs = params.timeMinIso ? Date.parse(params.timeMinIso) : Date.now();
  const timeMin = new Date(Number.isFinite(timeMinMs) ? timeMinMs : Date.now()).toISOString();
  const timeMax = new Date(Date.parse(timeMin) + days * 86400000).toISOString();
  const targetId = encodeURIComponent(params.calendarId || 'primary');
  const query = new URLSearchParams({
    timeMin,
    timeMax,
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: String(maxResults),
  });

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${targetId}/events?${query.toString()}`,
    { headers: { Authorization: `Bearer ${params.accessToken}` } }
  );
  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('GOOGLE_AUTH_EXPIRED');
  }
  if (!res.ok) {
    throw new Error(`Could not read Google Calendar events (${res.status}).`);
  }

  const json = (await res.json()) as {
    items?: Array<{
      id?: string;
      summary?: string;
      htmlLink?: string;
      start?: { date?: string; dateTime?: string };
      end?: { date?: string; dateTime?: string };
    }>;
  };
  calendarClientHooks.onServerDateHeader?.(res.headers?.get?.('date'));
  const items = Array.isArray(json.items) ? json.items : [];
  const events: GoogleCalendarEventSummary[] = [];
  for (const item of items) {
    if (typeof item.id !== 'string' || item.id.length === 0) continue;
    events.push({
      id: item.id,
      summary: item.summary || '(no title)',
      startIso: item.start?.dateTime || item.start?.date || '',
      endIso: item.end?.dateTime || item.end?.date || '',
      allDay: Boolean(item.start?.date),
      htmlLink: item.htmlLink,
    });
  }
  return events;
}

async function googleErrorDetail(res: Response): Promise<string> {
  try {
    if (typeof res.json !== 'function') return '';
    const body = (await res.json()) as {
      error?: { message?: string; errors?: Array<{ reason?: string }> };
    };
    const reason = body?.error?.errors?.[0]?.reason || '';
    const message = body?.error?.message || '';
    return `${reason} ${message}`.trim();
  } catch {
    // A non-JSON error body is reported by status code only.
    return '';
  }
}

async function throwForGoogleError(res: Response, fallbackMessage: string): Promise<never> {
  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('GOOGLE_AUTH_EXPIRED');
  }
  if (res.status === 403) {
    const detail = await googleErrorDetail(res);
    if (/accessNotConfigured|has not been used|not enabled|disabled/i.test(detail)) {
      throw new Error(
        'Google Calendar API is not enabled for this project. Enable the Google Calendar API in Google Cloud console, then sign in again.'
      );
    }
    if (/scope|insufficient|permission/i.test(detail)) {
      throw new Error(
        'Google Calendar did not grant permission for this read. Sign out and connect again, and allow calendar access.'
      );
    }
    cachedAccessToken = null;
    throw new Error('GOOGLE_AUTH_EXPIRED');
  }
  throw new Error(`${fallbackMessage} (${res.status}).`);
}

/** Lists every calendar in the connected account's calendar list, following every page token. */
export async function listGoogleCalendars(accessToken: string): Promise<GoogleCalendarOption[]> {
  assertGoogleCalendarOnline();
  const calendars: GoogleCalendarOption[] = [];
  const seenTokens = new Set<string>();
  let pageToken = '';
  do {
    const query = new URLSearchParams({ maxResults: '250' });
    if (pageToken) query.set('pageToken', pageToken);
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/users/me/calendarList?${query.toString()}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!res.ok) await throwForGoogleError(res, 'Could not load Google calendars');
    const json = (await res.json()) as {
      items?: Array<{
        id?: string;
        summary?: string;
        primary?: boolean;
        timeZone?: string;
        accessRole?: string;
      }>;
      nextPageToken?: string;
    };
    calendarClientHooks.onServerDateHeader?.(res.headers?.get?.('date'));
    const items = Array.isArray(json.items) ? json.items : [];
    for (const item of items) {
      if (typeof item.id !== 'string' || item.id.length === 0) continue;
      const option: GoogleCalendarOption = {
        id: item.id,
        summary: item.summary || (item.primary ? 'Primary Calendar' : item.id),
        primary: Boolean(item.primary),
      };
      if (item.timeZone) option.timeZone = item.timeZone;
      if (item.accessRole) option.accessRole = item.accessRole;
      calendars.push(option);
    }
    const next = typeof json.nextPageToken === 'string' ? json.nextPageToken.trim() : '';
    if (!next || seenTokens.has(next)) break;
    seenTokens.add(next);
    pageToken = next;
  } while (pageToken);
  return calendars;
}

async function fetchGoogleCalendarEventsForCalendar(params: {
  accessToken: string;
  calendar: GoogleCalendarOption;
  timeMinIso?: string;
  timeMaxIso?: string;
}): Promise<GoogleCalendarEventRecord[]> {
  assertGoogleCalendarOnline();
  const events: GoogleCalendarEventRecord[] = [];
  const seenTokens = new Set<string>();
  let pageToken = '';
  const targetId = encodeURIComponent(params.calendar.id || 'primary');
  do {
    const query = new URLSearchParams({
      singleEvents: 'true',
      orderBy: 'startTime',
      maxResults: '2500',
    });
    if (params.timeMinIso) query.set('timeMin', params.timeMinIso);
    if (params.timeMaxIso) query.set('timeMax', params.timeMaxIso);
    if (pageToken) query.set('pageToken', pageToken);
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${targetId}/events?${query.toString()}`,
      { headers: { Authorization: `Bearer ${params.accessToken}` } }
    );
    if (!res.ok) {
      await throwForGoogleError(res, `Could not read events from ${params.calendar.summary}`);
    }
    const json = (await res.json()) as {
      items?: Array<{
        id?: string;
        status?: string;
        summary?: string;
        description?: string;
        location?: string;
        htmlLink?: string;
        start?: { date?: string; dateTime?: string; timeZone?: string };
        end?: { date?: string; dateTime?: string; timeZone?: string };
      }>;
      nextPageToken?: string;
    };
    calendarClientHooks.onServerDateHeader?.(res.headers?.get?.('date'));
    const items = Array.isArray(json.items) ? json.items : [];
    for (const item of items) {
      if (item.status === 'cancelled') continue;
      if (typeof item.id !== 'string' || item.id.length === 0) continue;
      const startDate =
        typeof item.start?.date === 'string' && item.start.date ? item.start.date : undefined;
      const startDateTime =
        typeof item.start?.dateTime === 'string' && item.start.dateTime
          ? item.start.dateTime
          : undefined;
      if (!startDate && !startDateTime) continue;
      const record: GoogleCalendarEventRecord = {
        id: item.id,
        calendarId: params.calendar.id,
        calendarSummary: params.calendar.summary,
        summary: item.summary || '(no title)',
        allDay: Boolean(startDate && !startDateTime),
      };
      const endDate = typeof item.end?.date === 'string' && item.end.date ? item.end.date : undefined;
      const endDateTime =
        typeof item.end?.dateTime === 'string' && item.end.dateTime
          ? item.end.dateTime
          : undefined;
      if (item.description) record.description = item.description;
      if (item.location) record.location = item.location;
      if (startDate) record.startDate = startDate;
      if (endDate) record.endDate = endDate;
      if (startDateTime) record.startDateTime = startDateTime;
      if (endDateTime) record.endDateTime = endDateTime;
      const startTimeZone = item.start?.timeZone || params.calendar.timeZone;
      const endTimeZone = item.end?.timeZone || params.calendar.timeZone;
      if (startTimeZone) record.startTimeZone = startTimeZone;
      if (endTimeZone) record.endTimeZone = endTimeZone;
      if (item.htmlLink) record.htmlLink = item.htmlLink;
      events.push(record);
    }
    const next = typeof json.nextPageToken === 'string' ? json.nextPageToken.trim() : '';
    if (!next || seenTokens.has(next)) break;
    seenTokens.add(next);
    pageToken = next;
  } while (pageToken);
  return events;
}

/**
 * Reads every calendar and every event the connected account can list, expanding recurrences into
 * instances and following every nextPageToken. Nothing is written and nothing is cached.
 */
export async function fetchAllGoogleCalendarData(params: {
  accessToken: string;
  calendars?: GoogleCalendarOption[];
  timeMinIso?: string;
  timeMaxIso?: string;
}): Promise<GoogleCalendarDataSnapshot> {
  assertGoogleCalendarOnline();
  const calendars = params.calendars ?? (await listGoogleCalendars(params.accessToken));
  const events: GoogleCalendarEventRecord[] = [];
  for (const calendar of calendars) {
    const calendarEvents = await fetchGoogleCalendarEventsForCalendar({
      accessToken: params.accessToken,
      calendar,
      timeMinIso: params.timeMinIso,
      timeMaxIso: params.timeMaxIso,
    });
    events.push(...calendarEvents);
  }
  return { calendars, events };
}
