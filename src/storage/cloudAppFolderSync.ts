/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The browser side of optional cloud sync, including holding sign-in tokens in memory only.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Browser Transport, Memory-Only OAuth Token Store & Sync Coordinator for
 * Optional Cloud App-Folder Sync (`src/storage/cloudAppFolderSync.ts`).
 *
 * Security & Offline-First Guarantees:
 * - Zero mandatory cloud dependencies; disabled by default.
 * - OAuth Bearer access tokens live STRICTLY in JavaScript memory (`memoryTokensByProvider`)
 *   and are NEVER written to `localStorage`, `sessionStorage`, `IndexedDB`, or `OPFS`.
 * - Cloud failures — including HTTP 403 / 507 quota errors — NEVER block, delay, or roll
 *   back local IndexedDB / SQLite writes.
 */

import {
  buildCloudRollingBackupEnvelope,
  buildRollingCloudBackupFileName,
  classifyCloudHttpResponse,
  CLOUD_SYNC_PROVIDER_DESCRIPTORS,
  CloudDeltaChunkBundle,
  CloudHttpClassification,
  CloudQuotaCircuitBreakerState,
  CloudRemoteFileEntry,
  CloudSyncPersistedState,
  CloudSyncProvider,
  CloudSyncSettings,
  createDefaultCloudSyncState,
  dismissCloudCircuitBreakerWarning,
  isCloudDeltaChunkFileName,
  isRollingCloudBackupFileName,
  MAX_PERSISTED_UPLOADED_OP_IDS,
  normalizeCloudSyncPersistedState,
  normalizeCloudSyncSettings,
  planIncrementalCloudDeltaChunks,
  resetCloudQuotaCircuitBreaker,
  selectRollingCloudBackupsToPrune,
  shouldRunAutomatedCloudSync,
  tripCloudQuotaCircuitBreaker,
} from '../domain/cloudAppFolderSync';
import type { NativeOAuthRedirectResult } from '@engine/bridge/nativeOAuth';
import { toBase64Url } from '@engine/binaryEncoding';

/** Mirrors the Android wrapper's custom scheme; `npm run verify:android` checks all copies agree. */
const JSON_CONTENT_TYPE = 'Content-Type: application/json; charset=UTF-8';
const NATIVE_OAUTH_REDIRECT_URI = 'org.askkim.wrapper.oauth:/oauth2redirect';
import type { DeviceCapabilityTierNumber } from '../domain/deviceCapability';
import { isValidSyncOperation, MAX_DELTA_JSON_BYTES } from '../domain/inputSanitization';
import { isLoopbackOAuthRedirectUri, webOAuthRedirectPath } from '../utils/loopbackOAuthRedirect';
import { WorkspaceSnapshot } from '../domain/models';
import { nowEpochMs } from '../domain/models/helpers';
import { SyncOperation } from '../domain/syncOutbox';
import { isDocumentHidden } from './backgroundFreezeCoordinator';
import { emitAsyncErrorToast, logDiagnosticEvent } from './crashLogger';
import { detectCurrentDeviceCapability } from './deviceCapabilityDetector';
import { utf8ByteLength, withCrossTabLock } from './localSyncChannels';
import { getSafeLocalStorage, getSafeSessionStorage } from './storageProbes';
import { scopeStorageKey } from './storageNamespace';
import {
  checkStorageStatus,
  clearStorageFullKnown,
  getAdjustedNowIsoUtc,
  getEffectiveOnlineStatus,
  isQuotaExceededError,
  recordAcceptedResponseDateSkew,
  reportStorageWriteFailure,
  StorageProtectionStatus,
} from './storageProtection';

// Deployment-scoped (Helium 6.4): a preview deployment on the same origin must not
// share cloud state, PKCE records or the sync lock with the live app.
const CLOUD_SYNC_STATE_LS_KEY = scopeStorageKey('pedigree.cloudSyncState.v1');
const CLOUD_PKCE_PENDING_SS_KEY = scopeStorageKey('pedigree.cloudPkcePending.v1');
const CLOUD_OAUTH_STATE_PREFIX = 'cpcloud_';
const CLOUD_SYNC_CROSS_TAB_LOCK = scopeStorageKey('pedigree_cloud_appfolder_sync_v1');
const CLOUD_REQUEST_TIMEOUT_MS = 20_000;

/**
 * Strictly memory-only access tokens. Cleared on page reload, disconnect, 401, or factory reset.
 */
const memoryTokensByProvider: Partial<Record<CloudSyncProvider, string>> = {};
const seenRemoteChunkNamesByProvider: Record<CloudSyncProvider, Set<string>> = {
  google_drive: new Set<string>(),
  onedrive: new Set<string>(),
};
const MAX_SEEN_REMOTE_CHUNK_NAMES = 2000;

function rememberSeenRemoteChunkName(provider: CloudSyncProvider, fileName: string): void {
  const set = seenRemoteChunkNamesByProvider[provider];
  if (set.has(fileName)) return;
  if (set.size >= MAX_SEEN_REMOTE_CHUNK_NAMES) {
    const oldest = set.values().next().value;
    if (typeof oldest === 'string') {
      set.delete(oldest);
    }
  }
  set.add(fileName);
}

export interface CloudSyncClientState extends CloudSyncPersistedState {
  hasMemoryTokenByProvider: Record<CloudSyncProvider, boolean>;
}

export class CloudSyncTransportError extends Error {
  readonly classification: CloudHttpClassification;
  readonly provider: CloudSyncProvider;

  constructor(provider: CloudSyncProvider, classification: CloudHttpClassification) {
    super(classification.reason);
    this.name = 'CloudSyncTransportError';
    this.provider = provider;
    this.classification = classification;
  }
}

export interface CloudSyncTransport {
  readonly provider: CloudSyncProvider;
  listFiles(): Promise<CloudRemoteFileEntry[]>;
  downloadFileText(file: CloudRemoteFileEntry): Promise<string>;
  uploadJsonFile(
    fileName: string,
    jsonText: string,
    existingFileId?: string
  ): Promise<CloudRemoteFileEntry>;
  deleteFile(file: CloudRemoteFileEntry): Promise<void>;
}

export function setCloudSyncMemoryToken(provider: CloudSyncProvider, token: string): boolean {
  const trimmed = token.trim();
  if (!trimmed) {
    delete memoryTokensByProvider[provider];
    return false;
  }
  memoryTokensByProvider[provider] = trimmed;
  return true;
}

export function getCloudSyncMemoryToken(provider: CloudSyncProvider): string | null {
  return memoryTokensByProvider[provider] ?? null;
}

export function hasCloudSyncMemoryToken(provider: CloudSyncProvider): boolean {
  const token = memoryTokensByProvider[provider];
  return typeof token === 'string' && token.length > 0;
}

export function clearCloudSyncMemoryToken(provider?: CloudSyncProvider): void {
  if (provider) {
    delete memoryTokensByProvider[provider];
    return;
  }
  delete memoryTokensByProvider.google_drive;
  delete memoryTokensByProvider.onedrive;
}

function readPersistedCloudSyncState(): CloudSyncPersistedState {
  try {
    const ls = getSafeLocalStorage();
    if (!ls) return createDefaultCloudSyncState();
    const raw = ls.getItem(CLOUD_SYNC_STATE_LS_KEY);
    if (!raw) return createDefaultCloudSyncState();
    return normalizeCloudSyncPersistedState(JSON.parse(raw));
  } catch (err) {
    // A corrupt or unreadable entry is not the same as "never connected": say so, then start
    // from defaults so the screen still renders.
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: 'Cloud sync state could not be read; starting from defaults',
      error: err,
    });
    return createDefaultCloudSyncState();
  }
}

function writePersistedCloudSyncState(state: CloudSyncPersistedState): void {
  try {
    const ls = getSafeLocalStorage();
    if (!ls) return;
    ls.setItem(CLOUD_SYNC_STATE_LS_KEY, JSON.stringify(state));
    clearStorageFullKnown();
  } catch (err) {
    // Private mode and quota-full localStorage refuse the write; without this entry the app
    // reads as "not connected" after a reload.
    if (isQuotaExceededError(err)) reportStorageWriteFailure('save cloud sync state', err);
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: 'Cloud sync state could not be saved',
      error: err,
    });
  }
}

export function getCloudSyncClientState(): CloudSyncClientState {
  const persisted = readPersistedCloudSyncState();
  return {
    ...persisted,
    hasMemoryTokenByProvider: {
      google_drive: hasCloudSyncMemoryToken('google_drive'),
      onedrive: hasCloudSyncMemoryToken('onedrive'),
    },
  };
}

export function updatePersistedCloudSyncSettings(
  patch: Partial<CloudSyncSettings>
): CloudSyncClientState {
  const current = readPersistedCloudSyncState();
  const nextSettings = normalizeCloudSyncSettings({
    ...current.settings,
    ...patch,
  });
  const nextState: CloudSyncPersistedState = {
    ...current,
    settings: nextSettings,
  };
  writePersistedCloudSyncState(nextState);
  return getCloudSyncClientState();
}

export function acknowledgeCloudCircuitBreakerWarning(): CloudSyncClientState {
  const current = readPersistedCloudSyncState();
  const next: CloudSyncPersistedState = {
    ...current,
    circuitBreaker: dismissCloudCircuitBreakerWarning(
      current.circuitBreaker,
      getAdjustedNowIsoUtc()
    ),
  };
  writePersistedCloudSyncState(next);
  return getCloudSyncClientState();
}

export function resetPersistedCloudCircuitBreaker(): CloudSyncClientState {
  const current = readPersistedCloudSyncState();
  const next: CloudSyncPersistedState = {
    ...current,
    circuitBreaker: resetCloudQuotaCircuitBreaker(),
    status: {
      ...current.status,
      lastError: null,
    },
  };
  writePersistedCloudSyncState(next);
  return getCloudSyncClientState();
}

export function clearAllCloudSyncState(): void {
  clearCloudSyncMemoryToken();
  seenRemoteChunkNamesByProvider.google_drive.clear();
  seenRemoteChunkNamesByProvider.onedrive.clear();
  try {
    const ls = getSafeLocalStorage();
    ls?.removeItem(CLOUD_SYNC_STATE_LS_KEY);
  } catch {
    // Deliberately silent: disconnect already discarded the in-memory state, so there is no
    // record left to lose and nothing to report.
  }
  try {
    const ss = getSafeSessionStorage();
    ss?.removeItem(CLOUD_PKCE_PENDING_SS_KEY);
  } catch {
    // Deliberately silent: the PKCE pending record is single-use and already consumed by the
    // callback, so a failed cleanup loses nothing.
  }
}

function appendUploadedOpIds(
  state: CloudSyncPersistedState,
  provider: CloudSyncProvider,
  newOpIds: string[]
): CloudSyncPersistedState {
  if (newOpIds.length === 0) return state;
  const existing = state.uploadedOpIdsByProvider[provider] ?? [];
  const seen = new Set(existing);
  const merged = [...existing];
  for (const id of newOpIds) {
    if (id && !seen.has(id)) {
      seen.add(id);
      merged.push(id);
    }
  }
  const capped =
    merged.length > MAX_PERSISTED_UPLOADED_OP_IDS
      ? merged.slice(merged.length - MAX_PERSISTED_UPLOADED_OP_IDS)
      : merged;
  return {
    ...state,
    uploadedOpIdsByProvider: {
      ...state.uploadedOpIdsByProvider,
      [provider]: capped,
    },
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = CLOUD_REQUEST_TIMEOUT_MS
): Promise<Response> {
  if (typeof fetch !== 'function') {
    throw new Error('Fetch API is unavailable in this runtime.');
  }
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer =
    controller !== null
      ? setTimeout(() => {
          try {
            controller.abort();
          } catch {
            // Ignore abort error
          }
        }, timeoutMs)
      : null;

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller?.signal,
    });
    return res;
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
}

async function assertCloudResponseOk(
  provider: CloudSyncProvider,
  res: Response,
  isWriteOperation: boolean
): Promise<void> {
  if (res.ok) return;
  let bodyText = '';
  try {
    bodyText = await res.text();
  } catch {
    // Deliberately silent: the status code still classifies the failure; an unreadable body
    // only costs the message detail.
    bodyText = '';
  }
  const classification = classifyCloudHttpResponse({
    status: res.status,
    bodyText,
    isWriteOperation,
  });
  throw new CloudSyncTransportError(provider, classification);
}

function requireCloudSyncToken(
  provider: CloudSyncProvider,
  getAccessToken: () => string | null,
  reason: string
): string {
  const token = getAccessToken();
  if (!token) {
    throw new CloudSyncTransportError(provider, {
      status: 401,
      kind: 'auth_expired_401',
      isQuotaBreakerTrigger: false,
      isAuthExpired: true,
      breakerStatusCode: null,
      reason,
    });
  }
  return token;
}

/** Follow a provider's paging past its 200-file page, bounded against a looping cursor. */
async function listPagedFiles(
  provider: CloudSyncProvider,
  requireToken: () => string,
  firstUrl: string,
  parse: (data: Record<string, unknown>, url: string) => { entries: CloudRemoteFileEntry[]; next?: string }
): Promise<CloudRemoteFileEntry[]> {
  const out: CloudRemoteFileEntry[] = [];
  let url: string | undefined = firstUrl;
  for (let page = 0; page < 50 && url; page += 1) {
    const res = await fetchWithTimeout(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${requireToken()}` },
    });
    await assertCloudResponseOk(provider, res, false);
    const parsed = parse((await res.json()) as Record<string, unknown>, url);
    recordAcceptedResponseDateSkew(res);
    out.push(...parsed.entries);
    url = parsed.next && parsed.next !== url ? parsed.next : undefined;
  }
  return out;
}

export function createGoogleDriveAppFolderTransport(
  getAccessToken: () => string | null = () => getCloudSyncMemoryToken('google_drive')
): CloudSyncTransport {
  const requireToken = () =>
    requireCloudSyncToken('google_drive', getAccessToken, 'Google Drive AppFolder access token is missing.');

  return {
    provider: 'google_drive',
    listFiles: () =>
      listPagedFiles(
        'google_drive',
        requireToken,
        'https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=nextPageToken,files(id,name,size,modifiedTime)&pageSize=200&orderBy=modifiedTime%20desc',
        (data, url) => {
          const files = (data.files ?? []) as Array<{ id?: string; name?: string; size?: string; modifiedTime?: string }>;
          const token = data.nextPageToken as string | undefined;
          return {
            entries: files.filter((f) => f.id && f.name).map((f) => ({ id: f.id!, name: f.name!, sizeBytes: f.size ? Number(f.size) || undefined : undefined, modifiedAtIso: f.modifiedTime })),
            next: token ? `${url.split('&pageToken=')[0]}&pageToken=${encodeURIComponent(token)}` : undefined,
          };
        }
      ),

    async downloadFileText(file: CloudRemoteFileEntry): Promise<string> {
      const token = requireToken();
      const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`;
      const res = await fetchWithTimeout(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      await assertCloudResponseOk('google_drive', res, false);
      const text = await res.text();
      recordAcceptedResponseDateSkew(res);
      return text;
    },

    async uploadJsonFile(
      fileName: string,
      jsonText: string,
      existingFileId?: string
    ): Promise<CloudRemoteFileEntry> {
      const token = requireToken();
      if (existingFileId) {
        const url = `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
          existingFileId
        )}?uploadType=media&fields=id,name,size,modifiedTime`;
        const res = await fetchWithTimeout(url, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: jsonText,
        });
        await assertCloudResponseOk('google_drive', res, true);
        const created = (await res.json()) as {
          id?: string;
          name?: string;
          size?: string;
          modifiedTime?: string;
        };
        recordAcceptedResponseDateSkew(res);
        return {
          id: created.id || existingFileId,
          name: created.name || fileName,
          sizeBytes: created.size ? Number(created.size) || undefined : undefined,
          modifiedAtIso: created.modifiedTime,
        };
      }

      const boundary = `cp_drive_boundary_${nowEpochMs().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
      const metadata = JSON.stringify({
        name: fileName,
        parents: ['appDataFolder'],
        mimeType: 'application/json',
      });
      const multipartBody = [
        `--${boundary}`,
        JSON_CONTENT_TYPE,
        '',
        metadata,
        `--${boundary}`,
        JSON_CONTENT_TYPE,
        '',
        jsonText,
        `--${boundary}--`,
      ].join('\r\n');

      const res = await fetchWithTimeout(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,modifiedTime',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': `multipart/related; boundary=${boundary}`,
          },
          body: multipartBody,
        }
      );
      await assertCloudResponseOk('google_drive', res, true);
      const created = (await res.json()) as {
        id?: string;
        name?: string;
        size?: string;
        modifiedTime?: string;
      };
      recordAcceptedResponseDateSkew(res);
      return {
        id: created.id || fileName,
        name: created.name || fileName,
        sizeBytes: created.size ? Number(created.size) || undefined : undefined,
        modifiedAtIso: created.modifiedTime,
      };
    },

    async deleteFile(file: CloudRemoteFileEntry): Promise<void> {
      const token = requireToken();
      const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}`;
      const res = await fetchWithTimeout(url, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      await assertCloudResponseOk('google_drive', res, false);
      recordAcceptedResponseDateSkew(res);
    },
  };
}

export function createOneDriveAppRootTransport(
  getAccessToken: () => string | null = () => getCloudSyncMemoryToken('onedrive')
): CloudSyncTransport {
  const requireToken = () =>
    requireCloudSyncToken('onedrive', getAccessToken, 'OneDrive AppRoot access token is missing.');

  return {
    provider: 'onedrive',
    listFiles: () =>
      listPagedFiles(
        'onedrive',
        requireToken,
        'https://graph.microsoft.com/v1.0/me/drive/special/approot/children?$select=id,name,size,lastModifiedDateTime&$top=200',
        (data) => {
          const files = (data.value ?? []) as Array<{ id?: string; name?: string; size?: number; lastModifiedDateTime?: string }>;
          const next = data['@odata.nextLink'] as string | undefined;
          return {
            entries: files.filter((f) => f.id && f.name).map((f) => ({ id: f.id!, name: f.name!, sizeBytes: typeof f.size === 'number' ? f.size : undefined, modifiedAtIso: f.lastModifiedDateTime })),
            // Only ever follow a nextLink back to Graph, so the token cannot leak to another host.
            next: next?.startsWith('https://graph.microsoft.com/') ? next : undefined,
          };
        }
      ),

    async downloadFileText(file: CloudRemoteFileEntry): Promise<string> {
      const token = requireToken();
      const url = `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(
        file.id
      )}/content`;
      const res = await fetchWithTimeout(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      await assertCloudResponseOk('onedrive', res, false);
      const text = await res.text();
      recordAcceptedResponseDateSkew(res);
      return text;
    },

    async uploadJsonFile(
      fileName: string,
      jsonText: string
    ): Promise<CloudRemoteFileEntry> {
      const token = requireToken();
      const url = `https://graph.microsoft.com/v1.0/me/drive/special/approot:/${encodeURIComponent(
        fileName
      )}:/content`;
      const res = await fetchWithTimeout(url, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: jsonText,
      });
      await assertCloudResponseOk('onedrive', res, true);
      const created = (await res.json()) as {
        id?: string;
        name?: string;
        size?: number;
        lastModifiedDateTime?: string;
      };
      recordAcceptedResponseDateSkew(res);
      return {
        id: created.id || fileName,
        name: created.name || fileName,
        sizeBytes: typeof created.size === 'number' ? created.size : undefined,
        modifiedAtIso: created.lastModifiedDateTime,
      };
    },

    async deleteFile(file: CloudRemoteFileEntry): Promise<void> {
      const token = requireToken();
      const url = `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(file.id)}`;
      const res = await fetchWithTimeout(url, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      await assertCloudResponseOk('onedrive', res, false);
      recordAcceptedResponseDateSkew(res);
    },
  };
}

function createCloudSyncTransport(provider: CloudSyncProvider): CloudSyncTransport {
  return provider === 'onedrive'
    ? createOneDriveAppRootTransport()
    : createGoogleDriveAppFolderTransport();
}

function isAndroidWrapperHost(): boolean {
  if (typeof window === 'undefined') return false;
  const native = (window as unknown as { pedigreeNative?: { postMessage?: unknown } }).pedigreeNative;
  return Boolean(native && typeof native.postMessage === 'function');
}

/**
 * Resolves the cloud OAuth redirect URI: the Tauri shell's configured loopback URI when the shell
 * injects one, otherwise this build's origin and deployment base. A browser build is unchanged.
 *
 * The host probe below matches detectDesktopShellType in @engine/bridge/desktopBridgeAdapter; it is
 * written inline here so storage-sync does not gain a static edge into the entry chunk.
 */
export function resolveCloudOAuthRedirectUri(): string {
  if (typeof window === 'undefined') return '';
  if (isAndroidWrapperHost()) return NATIVE_OAUTH_REDIRECT_URI;
  const host = window as unknown as {
    __TAURI_INTERNALS__?: unknown;
    __TAURI__?: unknown;
    __PEDIGREE_DESKTOP_CONFIG__?: { oauthLoopbackRedirectUri?: string };
  };
  if (host.__TAURI_INTERNALS__ || host.__TAURI__) {
    const configured =
      typeof host.__PEDIGREE_DESKTOP_CONFIG__?.oauthLoopbackRedirectUri === 'string'
        ? host.__PEDIGREE_DESKTOP_CONFIG__.oauthLoopbackRedirectUri.trim()
        : '';
    if (configured && isLoopbackOAuthRedirectUri(configured)) return configured;
  }
  // Sign-in can start from `/subpath/settings/` or `/subpath/import-export/`; every browser
  // route returns to the registered deployment URL for this build.
  return `${window.location.origin}${webOAuthRedirectPath()}`;
}

/**
 * Initiates optional client-side OAuth2 PKCE redirect (no popups / window.open,
 * no Firebase, no embedded client secret) using user-supplied OAuth Client ID.
 */
export async function startCloudOAuthPkceRedirect(
  provider: CloudSyncProvider,
  clientId: string
): Promise<void> {
  const cleanClientId = clientId.trim();
  if (!cleanClientId) {
    throw new Error('Enter your OAuth Client ID first, or paste a memory-only access token.');
  }
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('Browser WebCrypto PKCE is unavailable; paste a memory-only access token instead.');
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
  const state = `${CLOUD_OAUTH_STATE_PREFIX}${toBase64Url(stateBytes)}`;
  const redirectUri = resolveCloudOAuthRedirectUri();

  try {
    const ss = getSafeSessionStorage();
    if (!ss) {
      throw new Error('Session storage unavailable');
    }
    ss.setItem(
      CLOUD_PKCE_PENDING_SS_KEY,
      JSON.stringify({ provider, clientId: cleanClientId, codeVerifier, state, redirectUri })
    );
  } catch {
    throw new Error('Session storage is blocked in this browser; paste a memory-only access token instead.');
  }

  const scope = CLOUD_SYNC_PROVIDER_DESCRIPTORS[provider].scope;
  const authBase =
    provider === 'onedrive'
      ? 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize'
      : 'https://accounts.google.com/o/oauth2/v2/auth';
  const params = new URLSearchParams({
    client_id: cleanClientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });
  const authUrl = `${authBase}?${params.toString()}`;
  const desktopStart = (
    window as unknown as {
      __pOAuth?: (url: string, pendingKey: string) => Promise<boolean>;
    }
  ).__pOAuth;
  if (await desktopStart?.(authUrl, CLOUD_PKCE_PENDING_SS_KEY)) return;
  window.location.assign(authUrl);
}

/**
 * Finishes the OAuth PKCE redirect from the browser URL or the Android wrapper's `OAUTH_RESULT`.
 * A canceled or mismatched state clears the pending record and explains what to do next.
 */
export async function consumeCloudOAuthPkceCallback(
  nativeResult?: NativeOAuthRedirectResult
): Promise<{
  handled: boolean;
  provider?: CloudSyncProvider;
  error?: string;
}> {
  // A result whose state carries another flow's prefix (for example `cpcal_`) belongs to that
  // consumer; ignore it and leave this flow's pending request untouched.
  if (
    typeof window === 'undefined' ||
    (nativeResult?.state && !nativeResult.state.startsWith(CLOUD_OAUTH_STATE_PREFIX))
  ) {
    return { handled: false };
  }
  const ss = getSafeSessionStorage();
  if (!ss) return { handled: false };
  let rawPending: string | null = null;
  try {
    rawPending = ss.getItem(CLOUD_PKCE_PENDING_SS_KEY);
  } catch {
    // Capability probe: blocked sessionStorage means no pending PKCE redirect.
    return { handled: false };
  }
  let state: string | null = (nativeResult && nativeResult.state) || null;
  if (state && !state.startsWith(CLOUD_OAUTH_STATE_PREFIX)) {
    return { handled: false };
  }
  if (!rawPending) {
    if (state) {
      return { handled: true, error: 'Sign-in expired or was already used. Press Connect to try again.' };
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
    state = url.searchParams.get('state');
    code = url.searchParams.get('code');
    oauthError = url.searchParams.get('error');
    if (!state || !state.startsWith(CLOUD_OAUTH_STATE_PREFIX)) {
      return { handled: false };
    }
  }

  try {
    ss.removeItem(CLOUD_PKCE_PENDING_SS_KEY);
  } catch {
    // Ignore
  }

  // Clean URL immediately when the result came from the browser address bar.
  if (url) {
    try {
      url.searchParams.delete('code');
      url.searchParams.delete('state');
      url.searchParams.delete('scope');
      url.searchParams.delete('error');
      url.searchParams.delete('error_description');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Ignore history cleanup errors
    }
  }

  let parsed: {
    provider?: CloudSyncProvider;
    clientId?: string;
    codeVerifier?: string;
    state?: string;
    redirectUri?: string;
  } = {};
  try {
    parsed = JSON.parse(rawPending);
  } catch {
    // Returned error string surfaces corrupted PKCE state to caller.
    return { handled: true, error: 'The saved sign-in request could not be read. Press Connect to try again.' };
  }

  if (nativeResult && nativeResult.outcome === 'error') {
    if (nativeResult.error === 'sign_in_expired') {
      return { handled: true, provider: parsed.provider, error: 'Sign-in expired. Press Connect to try again.' };
    }
    if (nativeResult.error === 'state_mismatch') {
      return { handled: true, provider: parsed.provider, error: 'Sign-in did not match this request. Press Connect to try again.' };
    }
    if (nativeResult.error === 'missing_code') {
      return { handled: true, provider: parsed.provider, error: 'Sign-in did not return a code. Press Connect to try again.' };
    }
    return { handled: true, provider: parsed.provider, error: 'Sign-in could not be completed. Press Connect to try again.' };
  }

  if (parsed.state !== state || !parsed.provider || !parsed.clientId || !parsed.codeVerifier) {
    return { handled: true, error: 'Sign-in did not match this request. Press Connect to try again.' };
  }

  if ((nativeResult && nativeResult.outcome === 'cancelled') || oauthError === 'access_denied') {
    return { handled: true, provider: parsed.provider, error: 'Sign-in was canceled. Press Connect to try again.' };
  }
  if (oauthError) {
    return { handled: true, provider: parsed.provider, error: `Sign-in was refused (${oauthError}). Press Connect to try again.` };
  }
  if (!code) {
    return { handled: true, provider: parsed.provider, error: 'Sign-in did not return a code. Press Connect to try again.' };
  }

  try {
    const tokenEndpoint =
      parsed.provider === 'onedrive'
        ? 'https://login.microsoftonline.com/common/oauth2/v2.0/token'
        : 'https://oauth2.googleapis.com/token';
    const body = new URLSearchParams({
      client_id: parsed.clientId,
      code,
      code_verifier: parsed.codeVerifier,
      redirect_uri: parsed.redirectUri || resolveCloudOAuthRedirectUri(),
      grant_type: 'authorization_code',
    });
    const res = await fetchWithTimeout(tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (!res.ok) {
      return {
        handled: true,
        provider: parsed.provider,
        error: `OAuth token exchange failed (HTTP ${res.status}).`,
      };
    }
    const tokenJson = (await res.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return {
        handled: true,
        provider: parsed.provider,
        error: 'OAuth token exchange succeeded without access_token.',
      };
    }
    recordAcceptedResponseDateSkew(res);
    setCloudSyncMemoryToken(parsed.provider, tokenJson.access_token);
    updatePersistedCloudSyncSettings({ enabled: true, provider: parsed.provider });
    return { handled: true, provider: parsed.provider };
  } catch (err) {
    // Returned error string surfaces OAuth token exchange failure to caller.
    return {
      handled: true,
      provider: parsed.provider,
      error: err instanceof Error ? err.message : 'OAuth token exchange failed.',
    };
  }
}

interface RunCloudAppFolderSyncParams {
  trigger: 'auto_background' | 'manual';
  deviceId: string;
  loadLocalSyncOperations: () => Promise<SyncOperation[]>;
  getSnapshotForRollingBackup: () => Promise<WorkspaceSnapshot | null>;
  onMergeRemoteOperations: (ops: SyncOperation[]) => Promise<void>;
  uploadRollingBackup?: boolean;
  transport?: CloudSyncTransport;
  getStorageStatus?: () => Promise<StorageProtectionStatus>;
  getDeviceTier?: () => DeviceCapabilityTierNumber;
  isOnline?: () => boolean;
  isHidden?: () => boolean;
  nowIso?: () => string;
}

export interface RunCloudAppFolderSyncResult {
  ok: boolean;
  skipped: boolean;
  skipReason?: string;
  circuitBreakerTripped: boolean;
  prunedRollingCount: number;
  pulledOpsCount: number;
  uploadedOpsCount: number;
  uploadedChunksCount: number;
  uploadedRollingBackupName: string | null;
  chunkStrategy: 'normal' | 'tight_storage_incremental';
  error?: string;
  state: CloudSyncClientState;
}

async function pruneOldestRollingBackupsBestEffort(
  transport: CloudSyncTransport,
  remoteFiles: CloudRemoteFileEntry[],
  keepCount: number
): Promise<number> {
  const toDelete = selectRollingCloudBackupsToPrune(remoteFiles, keepCount);
  let deleted = 0;
  for (const file of toDelete) {
    try {
      await transport.deleteFile(file);
      deleted += 1;
    } catch {
      // Best-effort pruning; continue trying remaining older backups
    }
  }
  return deleted;
}

/**
 * Executes an isolated AppFolder / AppRoot cloud sync cycle inside a cross-tab lock.
 * Always protects local IndexedDB state: cloud failures or HTTP 403/507 quota errors
 * immediately trip the circuit breaker and prune oldest rolling cloud backups without
 * blocking or rolling back local IndexedDB writes.
 */
export async function runCloudAppFolderSync(
  params: RunCloudAppFolderSyncParams
): Promise<RunCloudAppFolderSyncResult> {
  const initialState = readPersistedCloudSyncState();
  const provider = initialState.settings.provider;
  const nowFn = params.nowIso ?? getAdjustedNowIsoUtc;
  const isOnline = params.isOnline ?? getEffectiveOnlineStatus;
  const isHidden = params.isHidden ?? isDocumentHidden;

  if (params.trigger === 'auto_background') {
    if (isHidden()) {
      return {
        ok: false,
        skipped: true,
        skipReason: 'Document is hidden/backgrounded.',
        circuitBreakerTripped: initialState.circuitBreaker.tripped,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: initialState.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
    const autoCheck = shouldRunAutomatedCloudSync({
      settings: initialState.settings,
      circuitBreaker: initialState.circuitBreaker,
      isOnline: isOnline(),
      hasToken: Boolean(params.transport) || hasCloudSyncMemoryToken(provider),
    });
    if (!autoCheck.allowed) {
      return {
        ok: false,
        skipped: true,
        skipReason: autoCheck.skipReason,
        circuitBreakerTripped: initialState.circuitBreaker.tripped,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: initialState.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
  } else {
    // Manual sync check
    if (!initialState.settings.enabled) {
      return {
        ok: false,
        skipped: true,
        skipReason: 'Enable Optional Cloud App-Folder Sync first.',
        circuitBreakerTripped: initialState.circuitBreaker.tripped,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: initialState.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
    if (initialState.circuitBreaker.tripped || initialState.circuitBreaker.pausedAutomatedSync) {
      return {
        ok: false,
        skipped: true,
        skipReason: `Quota circuit breaker is active (HTTP ${
          initialState.circuitBreaker.statusCode ?? '403/507'
        }). Reset the circuit breaker before retrying.`,
        circuitBreakerTripped: true,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: initialState.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
    if (!isOnline()) {
      return {
        ok: false,
        skipped: true,
        skipReason: 'Device appears offline — local workspace edits remain safely queued.',
        circuitBreakerTripped: false,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: initialState.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
    if (!params.transport && !hasCloudSyncMemoryToken(provider)) {
      return {
        ok: false,
        skipped: true,
        skipReason: 'Connect an in-memory cloud access token first.',
        circuitBreakerTripped: false,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: initialState.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
  }

  try {
    return await withCrossTabLock(CLOUD_SYNC_CROSS_TAB_LOCK, async () => {
    let workingState = readPersistedCloudSyncState();
    // Re-check inside the lock (Helium 6.5): another tab may have disabled sync or
    // tripped the quota breaker while this run waited its turn.
    if (!workingState.settings.enabled || workingState.circuitBreaker.tripped || workingState.circuitBreaker.pausedAutomatedSync) {
      return {
        ok: false,
        skipped: true,
        skipReason: workingState.settings.enabled
          ? 'Quota circuit breaker is active. Reset the circuit breaker before retrying.'
          : 'Enable Optional Cloud App-Folder Sync first.',
        circuitBreakerTripped: workingState.circuitBreaker.tripped,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: workingState.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
    const activeProvider = workingState.settings.provider;
    const transport = params.transport ?? createCloudSyncTransport(activeProvider);
    const attemptIso = nowFn();

    const getStorage = params.getStorageStatus ?? checkStorageStatus;
    const getTier: () => DeviceCapabilityTierNumber =
      params.getDeviceTier ?? (() => detectCurrentDeviceCapability().tier);

    let storagePercentUsed: number | null = null;
    try {
      const storageStatus = await getStorage();
      if (storageStatus.supported && storageStatus.quotaBytes > 0) {
        storagePercentUsed = storageStatus.percentUsed;
      }
    } catch {
      // Capability probe: navigator.storage.estimate failure leaves usage null.
      storagePercentUsed = null;
    }

    const deviceTier = getTier();
    let pulledOpsCount = 0;
    let uploadedOpsCount = 0;
    let uploadedChunksCount = 0;
    let uploadedRollingBackupName: string | null = null;
    let prunedRollingCount = 0;
    let lastStrategy: 'normal' | 'tight_storage_incremental' =
      workingState.status.lastChunkStrategy;
    let remoteFilesSnapshot: CloudRemoteFileEntry[] = [];

    try {
      // Phase 1: List remote app-folder files & pull unseen remote delta chunks
      remoteFilesSnapshot = await transport.listFiles();
      const localOps = await params.loadLocalSyncOperations();
      const localOpIds = new Set(localOps.map((op) => op.op_id));

      const seenNames = seenRemoteChunkNamesByProvider[activeProvider];
      const safeLocalDeviceSlug = params.deviceId
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40);

      const remoteDeltaFiles = remoteFilesSnapshot.filter((f) => isCloudDeltaChunkFileName(f.name));
      const collectedRemoteOps: SyncOperation[] = [];
      const collectedChunkNames: string[] = [];

      for (const file of remoteDeltaFiles) {
        // Exact device segment + timestamp: dev-1 must not claim dev-10's chunks.
        const isOwnChunk =
          safeLocalDeviceSlug.length > 0 &&
          new RegExp(`^cp-delta-${safeLocalDeviceSlug}-\\d{8}T\\d{6}Z-c\\d+\\.json$`).test(file.name);
        if (isOwnChunk && localOps.length > 0) {
          continue;
        }
        if (seenNames.has(file.name) || collectedChunkNames.includes(file.name)) {
          continue;
        }
        if (typeof file.sizeBytes === 'number' && file.sizeBytes > MAX_DELTA_JSON_BYTES) {
          logDiagnosticEvent({ level: 'warn', category: 'storage', message: `Skipped oversized remote delta chunk ${file.name} (${file.sizeBytes} bytes).` });
          rememberSeenRemoteChunkName(activeProvider, file.name);
          continue;
        }
        const rawText = await transport.downloadFileText(file);
        if (utf8ByteLength(rawText) > MAX_DELTA_JSON_BYTES) {
          logDiagnosticEvent({ level: 'warn', category: 'storage', message: `Skipped oversized remote delta chunk ${file.name} after download.` });
          rememberSeenRemoteChunkName(activeProvider, file.name);
          continue;
        }
        try {
          const parsed = JSON.parse(rawText) as Partial<CloudDeltaChunkBundle>;
          if (Array.isArray(parsed.operations)) {
            for (const op of parsed.operations) {
              if (isValidSyncOperation(op) && !localOpIds.has(op.op_id)) {
                collectedRemoteOps.push(op);
              }
            }
          }
          collectedChunkNames.push(file.name); // seen only after merge succeeds
        } catch {
          // Poisoned chunk: log and mark seen so it is not re-downloaded every sync.
          logDiagnosticEvent({ level: 'warn', category: 'storage', message: `Skipped malformed remote delta chunk ${file.name}; it will not be retried this session.` });
          rememberSeenRemoteChunkName(activeProvider, file.name);
        }
      }

      if (collectedRemoteOps.length === 0) {
        collectedChunkNames.forEach((n) => rememberSeenRemoteChunkName(activeProvider, n));
      }
      if (collectedRemoteOps.length > 0) {
        pulledOpsCount = collectedRemoteOps.length;
        await params.onMergeRemoteOperations(collectedRemoteOps);
        collectedChunkNames.forEach((n) => rememberSeenRemoteChunkName(activeProvider, n));
        workingState = appendUploadedOpIds(
          workingState,
          activeProvider,
          collectedRemoteOps.map((op) => op.op_id)
        );
        writePersistedCloudSyncState(workingState);
      }

      // Phase 2: Plan & upload unseen incremental delta chunks (shrinks on tight storage)
      const latestOpsAfterMerge =
        collectedRemoteOps.length > 0 ? await params.loadLocalSyncOperations() : localOps;
      const chunkPlan = planIncrementalCloudDeltaChunks({
        deviceId: params.deviceId,
        operations: latestOpsAfterMerge,
        alreadyUploadedOpIds: workingState.uploadedOpIdsByProvider[activeProvider] ?? [],
        storagePercentUsed,
        storageTightThresholdPercent: workingState.settings.storageTightThresholdPercent,
        deviceTier,
        createdAtIso: attemptIso,
      });
      lastStrategy = chunkPlan.strategy;

      for (const item of chunkPlan.chunks) {
        const uploadedEntry = await transport.uploadJsonFile(
          item.fileName,
          JSON.stringify(item.bundle)
        );
        remoteFilesSnapshot = [uploadedEntry, ...remoteFilesSnapshot];
        rememberSeenRemoteChunkName(activeProvider, uploadedEntry.name);
        uploadedChunksCount += 1;
        uploadedOpsCount += item.bundle.operations.length;

        // Checkpoint uploaded op_ids immediately after each chunk so tight storage / quota errors retain progress
        workingState = appendUploadedOpIds(
          workingState,
          activeProvider,
          item.bundle.operations.map((op) => op.op_id)
        );
        writePersistedCloudSyncState(workingState);
      }

      // Phase 3: Upload compact rolling cloud backup (if requested / snapshot present) and prune excess
      const shouldUploadRolling =
        params.uploadRollingBackup !== false &&
        (params.trigger === 'manual' ||
          uploadedChunksCount > 0 ||
          !remoteFilesSnapshot.some((f) => isRollingCloudBackupFileName(f.name)));

      if (shouldUploadRolling) {
        const snap = await params.getSnapshotForRollingBackup();
        if (snap) {
          const envelope = buildCloudRollingBackupEnvelope({
            snapshot: snap,
            deviceId: params.deviceId,
            createdAtIso: attemptIso,
          });
          const rollingName = buildRollingCloudBackupFileName({
            deviceId: params.deviceId,
            createdAtIso: attemptIso,
          });
          const uploadedRolling = await transport.uploadJsonFile(
            rollingName,
            JSON.stringify(envelope)
          );
          uploadedRollingBackupName = uploadedRolling.name;
          remoteFilesSnapshot = [uploadedRolling, ...remoteFilesSnapshot];
          prunedRollingCount = await pruneOldestRollingBackupsBestEffort(
            transport,
            remoteFilesSnapshot,
            workingState.settings.rollingBackupRetentionCount
          );
        }
      }

      const doneIso = nowFn();
      workingState = {
        ...workingState,
        status: {
          lastSyncAttemptAtIso: attemptIso,
          lastSuccessfulSyncAtIso: doneIso,
          lastChunkStrategy: lastStrategy,
          lastUploadedOpsCount: uploadedOpsCount,
          lastPulledOpsCount: pulledOpsCount,
          lastUploadedChunksCount: uploadedChunksCount,
          lastUploadedRollingBackupName:
            uploadedRollingBackupName ?? workingState.status.lastUploadedRollingBackupName,
          lastError: null,
        },
      };
      writePersistedCloudSyncState(workingState);

      return {
        ok: true,
        skipped: false,
        circuitBreakerTripped: workingState.circuitBreaker.tripped,
        prunedRollingCount,
        pulledOpsCount,
        uploadedOpsCount,
        uploadedChunksCount,
        uploadedRollingBackupName,
        chunkStrategy: lastStrategy,
        state: getCloudSyncClientState(),
      };
    } catch (err) {
      const transportErr = err instanceof CloudSyncTransportError ? err : null;

      if (transportErr?.classification.isAuthExpired) {
        clearCloudSyncMemoryToken(activeProvider);
      }

      if (transportErr?.classification.isQuotaBreakerTrigger && transportErr.classification.breakerStatusCode) {
        const statusCode = transportErr.classification.breakerStatusCode;
        // Refresh remote listing if needed so we prune stale rolling backups aggressively
        if (remoteFilesSnapshot.length === 0) {
          try {
            remoteFilesSnapshot = await transport.listFiles();
          } catch {
            // Best-effort only
          }
        }
        const keepAfterQuota = 1; // never prune the last cloud backup, whatever the error
        prunedRollingCount = await pruneOldestRollingBackupsBestEffort(
          transport,
          remoteFilesSnapshot,
          keepAfterQuota
        );

        const nextBreaker: CloudQuotaCircuitBreakerState = tripCloudQuotaCircuitBreaker(
          workingState.circuitBreaker,
          {
            provider: activeProvider,
            statusCode,
            reason: transportErr.classification.reason,
            nowIso: attemptIso,
            prunedCount: prunedRollingCount,
          }
        );

        workingState = {
          ...workingState,
          circuitBreaker: nextBreaker,
          status: {
            ...workingState.status,
            lastSyncAttemptAtIso: attemptIso,
            lastChunkStrategy: lastStrategy,
            lastError: nextBreaker.reason,
          },
        };
        writePersistedCloudSyncState(workingState);

        logDiagnosticEvent({
          level: 'error',
          category: 'storage',
          message: `Cloud sync HTTP ${statusCode} quota circuit breaker tripped (${activeProvider}, prunedRollingBackups=${prunedRollingCount})`,
          error: transportErr,
        });
        emitAsyncErrorToast({
          title: `Cloud Sync is paused because your storage is full. Free up space, then try again.`,
          detail: `Automated cloud sync paused${
            prunedRollingCount > 0
              ? ` and pruned ${prunedRollingCount} old cloud backup(s)`
              : ''
          }. Local IndexedDB saves continue uninterrupted.`,
          severity: 'error',
          sticky: true,
          category: 'storage',
        });

        return {
          ok: false,
          skipped: false,
          circuitBreakerTripped: true,
          prunedRollingCount,
          pulledOpsCount,
          uploadedOpsCount,
          uploadedChunksCount,
          uploadedRollingBackupName,
          chunkStrategy: lastStrategy,
          error: nextBreaker.reason ?? transportErr.message,
          state: getCloudSyncClientState(),
        };
      }

      const errorMessage = err instanceof Error ? err.message : 'Cloud sync failed.';
      workingState = {
        ...workingState,
        status: {
          ...workingState.status,
          lastSyncAttemptAtIso: attemptIso,
          lastChunkStrategy: lastStrategy,
          lastError: errorMessage,
        },
      };
      writePersistedCloudSyncState(workingState);

      logDiagnosticEvent({
        level: 'warn',
        category: 'runtime',
        message: `Optional cloud app-folder sync warning (${activeProvider}${
          transportErr ? `, HTTP ${transportErr.classification.status}` : ''
        }): ${errorMessage}`,
        error: err,
      });

      return {
        ok: false,
        skipped: false,
        circuitBreakerTripped: workingState.circuitBreaker.tripped,
        prunedRollingCount: 0,
        pulledOpsCount,
        uploadedOpsCount,
        uploadedChunksCount,
        uploadedRollingBackupName,
        chunkStrategy: lastStrategy,
        error: errorMessage,
        state: getCloudSyncClientState(),
      };
    }
  }, { timeoutMs: CLOUD_REQUEST_TIMEOUT_MS + 5_000 });
  } catch (err) {
    // Lock not granted in time: another tab is syncing. Skip, never run unlocked.
    if (err instanceof Error && err.name === 'CrossTabLockError') {
      const state = readPersistedCloudSyncState();
      return {
        ok: false,
        skipped: true,
        skipReason: 'Another tab is already syncing; this run was skipped.',
        circuitBreakerTripped: state.circuitBreaker.tripped,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: state.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
    throw err;
  }
}
