/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Decides whether the app is online or offline, runs the Manual Offline Mode switch and the connection probe, and tracks clock skew.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Manual Offline Mode toggle, connectivity probe, clock-skew recording and the connectivity React
 * hooks. Split unchanged out of `storageProtection.ts`, which re-exports every public symbol.
 */

import { useCallback, useEffect, useState } from 'react';
import {
  getCoreClockSkewMs,
  nowEpochMs,
  nowIsoUtc,
  setCoreClockSkewMs,
} from '../../domain/models';
import { scopeStorageKey } from '../storageNamespace';
import { readStored, writeStored } from './shared';

// Manual Offline Mode Toggle & Timed Connectivity Probe
const MANUAL_OFFLINE_STORAGE_KEY = scopeStorageKey('pedigree_manual_offline_v1');
/** Skew above this is surfaced to the user as a clock warning. */
export const CLOCK_DRIFT_WARNING_THRESHOLD_MS = 5 * 60_000; // 5 minutes
/** Device clocks off by more than this get the keeper clock-wrong warning on the first screen. */
export const CLOCK_WRONG_WARNING_THRESHOLD_MS = 60 * 60_000; // 1 hour

/** Why the app considers itself online or offline. */
type ConnectivityReason =
  | 'online'
  | 'manual_offline'
  | 'navigator_offline'
  | 'captive_or_unreachable';

/** Effective connectivity plus the reason and any probe detail. */
export interface ConnectivityStatusSnapshot {
  navigatorOnline: boolean;
  manualOffline: boolean;
  probeStatus: 'idle' | 'probing' | 'reachable' | 'unreachable';
  probeDetail: string;
  lastProbeAtIso: string | null;
  clockSkewMs: number | null;
  clockDriftWarning: boolean;
  isEffectivelyOnline: boolean;
  reason: ConnectivityReason;
}

let manualOfflineControllerHookAttached = false;
let manualOfflineState: boolean = readStored(MANUAL_OFFLINE_STORAGE_KEY) === 'true';
notifyServiceWorkerManualOffline(manualOfflineState);
let probeStatusState: ConnectivityStatusSnapshot['probeStatus'] = 'idle';
let probeDetailState = '';
let lastProbeAtIsoState: string | null = null;
// A reload starts with no trusted skew: the old persisted reading could be stale after a clock
// change or a long sleep. The next server Date header measures it fresh.
let clockSkewMsState: number | null = null;
setCoreClockSkewMs(clockSkewMsState);

const connectivityListeners = new Set<() => void>();
let browserConnectivityHooksAttached = false;

function computeConnectivityReason(
  navigatorOnline: boolean,
  manualOffline: boolean,
  probeStatus: ConnectivityStatusSnapshot['probeStatus']
): ConnectivityReason {
  if (manualOffline) return 'manual_offline';
  if (!navigatorOnline) return 'navigator_offline';
  if (probeStatus === 'unreachable') return 'captive_or_unreachable';
  return 'online';
}

/** Returns the recorded skew, or null when no server date has been seen. */
export function getRecordedClockSkewMs(): number | null {
  return clockSkewMsState;
}

/** Current epoch ms adjusted for the recorded clock skew. */
export function getAdjustedNowMs(): number {
  const skew = clockSkewMsState;
  if (skew === null || !Number.isFinite(skew)) return Date.now();
  return nowEpochMs();
}

/** Current time as ISO-8601 UTC, adjusted for clock skew. */
export function getAdjustedNowIsoUtc(): string {
  if (clockSkewMsState !== getCoreClockSkewMs()) {
    setCoreClockSkewMs(clockSkewMsState);
  }
  return nowIsoUtc();
}

/** Human-readable skew such as `26 minutes off` or `5 minutes ahead`. */
export function formatClockSkewHuman(skewMs: number | null | undefined): string {
  if (skewMs === null || skewMs === undefined || !Number.isFinite(skewMs)) {
    return '0 minutes';
  }
  const absMins = Math.round(Math.abs(skewMs) / 60_000);
  const direction = skewMs > 0 ? 'off' : 'ahead';
  if (absMins >= 120) {
    const hours = (absMins / 60).toFixed(1).replace(/\.0$/, '');
    return `${hours} hours ${direction}`;
  }
  const mins = Math.max(1, absMins);
  return `${mins} ${mins === 1 ? 'minute' : 'minutes'} ${direction}`;
}

/** Records skew from an HTTP Date header and forwards it to the domain clock. */
export function recordServerDateHeaderSkew(
  dateHeader: string | null | undefined,
  localNowMs: number = Date.now()
): number | null {
  if (!dateHeader || typeof dateHeader !== 'string') return null;
  const parsedServerMs = Date.parse(dateHeader);
  if (!Number.isFinite(parsedServerMs) || parsedServerMs <= 0) return null;
  const skewMs = parsedServerMs - localNowMs;
  clockSkewMsState = skewMs;
  setCoreClockSkewMs(skewMs);
  notifyConnectivityListeners();
  return skewMs;
}

/**
 * Records clock skew from an accepted HTTP response's `Date` header.
 *
 * One rule for every caller (NETWORK-GAIN-LOSS-1-N, NETWORK-GAIN-LOSS-1-X): call it only after
 * the status and payload are accepted. A non-OK response never sets the clock skew.
 */
export function recordAcceptedResponseDateSkew(
  response: Pick<Response, 'ok' | 'headers'> | null | undefined
): number | null {
  if (!response?.ok) return null;
  if (probeStatusState === 'unreachable') {
    probeStatusState = 'idle';
    probeDetailState = '';
    notifyConnectivityListeners();
  }
  return recordServerDateHeaderSkew(response.headers?.get?.('date'));
}

/** Snapshot of effective connectivity, manual offline mode and probe state. */
export function getConnectivitySnapshot(): ConnectivityStatusSnapshot {
  let simulatedOffline = false;
  // Admin simulation only. Vite folds this block out of a keeper build.
  if (
    (typeof __PEDIGREE_ADMIN_STATUS__ === 'string' && __PEDIGREE_ADMIN_STATUS__ === 'active') ||
    import.meta.env.MODE === 'test'
  ) {
    const bridge = (
      globalThis as {
        __PEDIGREE_SIMULATED_FAULTS__?: { isActive?: (id: string) => boolean };
      }
    ).__PEDIGREE_SIMULATED_FAULTS__;
    simulatedOffline = bridge?.isActive?.('offline') === true;
  }
  const navigatorOnline = simulatedOffline
    ? false
    : typeof navigator !== 'undefined'
      ? navigator.onLine !== false
      : true;
  const reason = computeConnectivityReason(navigatorOnline, manualOfflineState, probeStatusState);
  const clockDriftWarning =
    clockSkewMsState !== null &&
    Number.isFinite(clockSkewMsState) &&
    Math.abs(clockSkewMsState) >= CLOCK_DRIFT_WARNING_THRESHOLD_MS;
  return {
    navigatorOnline,
    manualOffline: manualOfflineState,
    probeStatus: probeStatusState,
    probeDetail: probeDetailState,
    lastProbeAtIso: lastProbeAtIsoState,
    clockSkewMs: clockSkewMsState,
    clockDriftWarning,
    isEffectivelyOnline: reason === 'online',
    reason,
  };
}

function notifyConnectivityListeners(): void {
  for (const listener of connectivityListeners) {
    listener();
  }
}

/** True when the user forced offline mode. */
/** Online only when the browser is online and manual offline mode is off. */
/** One shared keeper sentence for every refused outside link while offline. */
export const MANUAL_OFFLINE_LINK_MESSAGE = 'Turn off Manual Offline Mode to open links.';
export const GOOGLE_CALENDAR_OFFLINE_MESSAGE = 'Turn off Manual Offline Mode to sync Calendar.';
export const MANUAL_OFFLINE_OCR_MESSAGE = 'Turn off Manual Offline Mode to download the scan engine.';

export function getEffectiveOnlineStatus(): boolean {
  return getConnectivitySnapshot().isEffectivelyOnline;
}

/** NETWORK-GAIN-LOSS-1-T: honour effective connectivity, including Manual Offline Mode. */
export function isOfflineNow(): boolean {
  return !getEffectiveOnlineStatus();
}

/** True while the browser has a connection, even with Manual Offline Mode on (keeper click paths). */
export function getBrowserOnlineStatus(): boolean {
  return getConnectivitySnapshot().navigatorOnline;
}

/** Marks the network unreachable after a request failed while the browser still says online. */
export function markNetworkUnreachable(): void {
  if (manualOfflineState || probeStatusState === 'unreachable') return;
  probeStatusState = 'unreachable';
  probeDetailState = 'Request failed — local.';
  notifyConnectivityListeners();
}

/** Tells the controlling service worker whether Manual Offline Mode is on (OFFLINE-NET-1). */
function notifyServiceWorkerManualOffline(enabled: boolean): void {
  const sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
  if (!sw) return;
  // A toggle with no controller yet must not be dropped: re-send once the worker claims
  // the page (Helium 7-7).
  if (!manualOfflineControllerHookAttached && typeof sw.addEventListener === 'function') {
    manualOfflineControllerHookAttached = true;
    sw.addEventListener('controllerchange', () => {
      notifyServiceWorkerManualOffline(manualOfflineState);
    });
  }
  if (sw.controller) sw.controller.postMessage({ type: 'OFFLINE', on: enabled });
}

/** Toggles manual offline mode for the session and notifies subscribers. */
export function setManualOfflineMode(enabled: boolean): void {
  manualOfflineState = Boolean(enabled);
  writeStored(MANUAL_OFFLINE_STORAGE_KEY, manualOfflineState ? 'true' : 'false');
  if (manualOfflineState) {
    probeDetailState = 'Manual App Offline Mode active.';
  } else {
    if (probeStatusState === 'unreachable') {
      probeStatusState = 'idle';
    }
    // NETWORK-GAIN-LOSS-1: turning the switch off clears the active-mode notice even when no
    // probe ran in between, so the screen never keeps saying manual offline is still active.
    probeDetailState = '';
  }
  notifyServiceWorkerManualOffline(manualOfflineState);
  notifyConnectivityListeners();
}

/** Resets manual offline and probe state between tests. */
export function resetConnectivityStateForTests(): void {
  manualOfflineState = false;
  probeStatusState = 'idle';
  probeDetailState = '';
  lastProbeAtIsoState = null;
  clockSkewMsState = null;
  setCoreClockSkewMs(0);
  connectivityListeners.clear();
  writeStored(MANUAL_OFFLINE_STORAGE_KEY);
}

/** Actively probes connectivity with a bounded request, honouring manual offline. */
export async function probeNetworkConnectivity(options?: {
  timeoutMs?: number;
  probeUrl?: string;
  fetchImpl?: typeof fetch;
}): Promise<ConnectivityStatusSnapshot> {
  const snapBefore = getConnectivitySnapshot();
  if (snapBefore.manualOffline) {
    probeStatusState = 'idle';
    probeDetailState = 'Skipped probe.';
    notifyConnectivityListeners();
    return getConnectivitySnapshot();
  }
  if (!snapBefore.navigatorOnline) {
    probeStatusState = 'unreachable';
    probeDetailState = 'No connection.';
    lastProbeAtIsoState = getAdjustedNowIsoUtc();
    notifyConnectivityListeners();
    return getConnectivitySnapshot();
  }

  const fetchFn = options?.fetchImpl ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  if (!fetchFn) {
    probeStatusState = 'unreachable';
    probeDetailState = 'Fetch API unavailable.';
    notifyConnectivityListeners();
    return getConnectivitySnapshot();
  }

  probeStatusState = 'probing';
  probeDetailState = 'Checking...';
  notifyConnectivityListeners();

  const timeoutMs = Math.max(500, options?.timeoutMs ?? 3500);
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    // Resolve the manifest from the app base, never beside the current page: `./version.json`
    // on `/herd/` asks for `/herd/version.json` and a 404 reads as a captive portal.
    const appBase = import.meta.env?.BASE_URL || '/';
    const defaultProbeUrl = `${appBase.endsWith('/') ? appBase : `${appBase}/`}version.json`;
    const baseProbeUrl = options?.probeUrl || defaultProbeUrl;
    const sep = baseProbeUrl.includes('?') ? '&' : '?';
    const res = await fetchFn(`${baseProbeUrl}${sep}_probe=${nowEpochMs()}`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller?.signal,
    });

    if (!res.ok) {
      probeStatusState = 'unreachable';
      probeDetailState = `HTTP ${res.status} — offline or captive portal.`;
    } else {
      const contentType = res.headers?.get?.('content-type') || '';
      if (contentType && !/json|text\/plain/i.test(contentType)) {
        probeStatusState = 'unreachable';
        probeDetailState = 'Unexpected captive portal.';
      } else {
        await res.json();
        recordAcceptedResponseDateSkew(res);
        probeStatusState = 'reachable';
        probeDetailState = 'Live app manifest reachable.';
      }
    }
  } catch (err) {
    // Recorded via probeStatusState='unreachable' returned to caller.
    probeStatusState = 'unreachable';
    const isAbort = err instanceof Error && err.name === 'AbortError';
    probeDetailState = isAbort
      ? `Probe timed out after ${timeoutMs}ms.`
      : 'Unreachable — holding edits locally.';
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
    lastProbeAtIsoState = getAdjustedNowIsoUtc();
    notifyConnectivityListeners();
  }

  return getConnectivitySnapshot();
}

/** React hook over the connectivity snapshot. */
export function useConnectivityStatus(): ConnectivityStatusSnapshot & {
  setManualOffline: (enabled: boolean) => void;
  probeNow: (options?: { timeoutMs?: number }) => Promise<ConnectivityStatusSnapshot>;
} {
  const [snap, setSnap] = useState<ConnectivityStatusSnapshot>(getConnectivitySnapshot);

  useEffect(() => {
    const syncConnectivitySnapshot = () => setSnap(getConnectivitySnapshot());
    connectivityListeners.add(syncConnectivitySnapshot);

    if (!browserConnectivityHooksAttached && typeof window !== 'undefined') {
      browserConnectivityHooksAttached = true;
      const handleBrowserOnline = () => {
        if (probeStatusState === 'unreachable') {
          probeStatusState = 'idle';
          probeDetailState = '';
        }
        notifyConnectivityListeners();
      };
      const handleBrowserOffline = () => {
        notifyConnectivityListeners();
      };
      window.addEventListener('online', handleBrowserOnline);
      window.addEventListener('offline', handleBrowserOffline);
      // NETWORK-GAIN-LOSS-1-V: another tab toggled Manual Offline Mode. The `storage` event is
      // the only notice this tab gets, so follow it, tell the worker and wake the subscribers.
      window.onstorage = (event) => {
        if (event.key === MANUAL_OFFLINE_STORAGE_KEY) {
          setManualOfflineMode(event.newValue === 'true');
        }
      };
    }

    window.addEventListener('online', syncConnectivitySnapshot);
    window.addEventListener('offline', syncConnectivitySnapshot);
    syncConnectivitySnapshot();

    return () => {
      connectivityListeners.delete(syncConnectivitySnapshot);
      window.removeEventListener('online', syncConnectivitySnapshot);
      window.removeEventListener('offline', syncConnectivitySnapshot);
    };
  }, []);

  const probeNow = useCallback(
    (opts?: { timeoutMs?: number }) => probeNetworkConnectivity(opts),
    []
  );

  return {
    ...snap,
    setManualOffline: setManualOfflineMode,
    probeNow,
  };
}

/** React hook returning effective online status. */
export function useOnlineStatus(): boolean {
  return useConnectivityStatus().isEffectivelyOnline;
}

// One probe at start and on every reload: a warm cached app behind a sign-in portal
// marks the network unreachable and shows the banner without the keeper doing anything.
if (import.meta.env.MODE !== 'test' && !manualOfflineState) void probeNetworkConnectivity();
