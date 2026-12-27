/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the optional cloud sync settings and sign-in tokens, and starts the sign-in page.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Client-state and memory-only OAuth token helpers for optional Cloud App-Folder Sync
 * (`src/storage/cloudAppFolderSyncClientState.ts`).
 *
 * These small helpers are split out of `cloudAppFolderSync.ts` so the boot hook and workspace
 * store do not pull the whole transport module into the boot closure. `cloudAppFolderSync.ts`
 * re-exports every public name here for its existing callers.
 *
 * Security & Offline-First Guarantees:
 * - OAuth Bearer access tokens live STRICTLY in JavaScript memory (`memoryTokensByProvider`)
 *   and are NEVER written to `localStorage`, `sessionStorage`, `IndexedDB`, or `OPFS`.
 */

import {
  CLOUD_SYNC_PROVIDER_DESCRIPTORS,
  CloudSyncPersistedState,
  CloudSyncProvider,
  CloudSyncSettings,
  createDefaultCloudSyncState,
  dismissCloudCircuitBreakerWarning,
  normalizeCloudSyncPersistedState,
  normalizeCloudSyncSettings,
  resetCloudQuotaCircuitBreaker,
} from '../domain/cloudAppFolderSync';
import { toBase64Url } from '@engine/binaryEncoding';
import { isLoopbackOAuthRedirectUri, webOAuthRedirectPath } from '../utils/loopbackOAuthRedirect';
import { logDiagnosticEvent } from './crashLogger';
import { getSafeLocalStorage, getSafeSessionStorage } from './storageProbes';
import { scopeStorageKey } from './storageNamespace';
import {
  clearStorageFullKnown,
  getAdjustedNowIsoUtc,
  isQuotaExceededError,
  reportStorageWriteFailure,
} from './storageProtection';

/** Mirrors the Android wrapper's custom scheme; `npm run verify:android` checks all copies agree. */
const NATIVE_OAUTH_REDIRECT_URI = 'org.askkim.wrapper.oauth:/oauth2redirect';

// Deployment-scoped (Helium 6.4): a preview deployment on the same origin must not
// share cloud state or PKCE records with the live app.
const CLOUD_SYNC_STATE_LS_KEY = scopeStorageKey('pedigree.cloudSyncState.v1');
export const CLOUD_PKCE_PENDING_SS_KEY = scopeStorageKey('pedigree.cloudPkcePending.v1');
export const CLOUD_OAUTH_STATE_PREFIX = 'cpcloud_';

/**
 * Strictly memory-only access tokens. Cleared on page reload, disconnect, 401, or factory reset.
 */
const memoryTokensByProvider: Partial<Record<CloudSyncProvider, string>> = {};
export const seenRemoteChunkNamesByProvider: Record<CloudSyncProvider, Set<string>> = {
  google_drive: new Set<string>(),
  onedrive: new Set<string>(),
};
const MAX_SEEN_REMOTE_CHUNK_NAMES = 2000;

export function rememberSeenRemoteChunkName(provider: CloudSyncProvider, fileName: string): void {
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

export function readPersistedCloudSyncState(): CloudSyncPersistedState {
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

export function writePersistedCloudSyncState(state: CloudSyncPersistedState): void {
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
