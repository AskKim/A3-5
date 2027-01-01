/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Remote update checks, service-worker registration, offline helper watch and update apply paths of the manual service-worker update governor.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `pwaUpdateManager.ts`: uncached manifest polls, upgrade gate reads, deployed build
 * check, worker registration and precache purge, reload handshake and the React status hook.
 * Shared state, policy and guards live in `pwaUpdateManagerState.ts`.
 */

import { useEffect, useState } from 'react';
import { isDesktopTauriShell } from '@engine/bridge/desktopBridgeAdapter';
import { nowEpochMs } from '../domain/models';
import { freshReloadNowMs, withFreshReloadMarker } from '@utils/freshShellReload';
import {
  compareShellBuild,
  runningShellCommit,
  runningShellEntry,
  shellManifestUrl,
} from '@utils/staleShell';
import {
  FRESH_PRECACHE_DONE,
  FRESH_PRECACHE_REQUEST,
  MANUAL_OFFLINE_CACHE_NAME,
} from '../domain/freshShellReloadKeys';
import { markCleanSessionExit } from './crashLogger';
import {
  isDatabaseReloadRequired,
  resetDatabaseWriteStateForTests,
  subscribeDatabaseReloadRequired,
  subscribeDatabaseWriteState,
} from './databaseChange';
import { getSafeLocalStorage } from './storageProbes';
import { clearDeploymentWorkerAndCaches } from './storageNamespace';
import {
  clearStorageFullKnown,
  getAdjustedNowIsoUtc,
  getEffectiveOnlineStatus,
  isQuotaExceededError,
  reportStorageWriteFailure,
} from './storageProtection';
import {
  AUTO_APPLY_RETRY_MS,
  PWA_UPDATE_POLICY_KEY,
  PwaUpdatePolicy,
  PwaUpdateState,
  RegisterSwFn,
  clearNetworkRecoveryTimer,
  dismissPwaUpdateBanner,
  fetchUpgradeGateDecision,
  readUpgradeGateDecision,
  getPwaUpdateState,
  isAutoUpdateIdle,
  listeners,
  markPreUpgradeBackupVerified,
  rearmDismissedUpdateNotice,
  resetPwaUpdateStateForTests,
  setState,
} from './pwaUpdateManagerState';

export const APPLY_UPDATE_TIMEOUT_MS = 10_000;
const UPDATE_CHECK_TIMEOUT_MS = 8_000;
/** Poll interval for the served build manifest. */
const DEPLOYED_BUILD_CHECK_INTERVAL_MS = 15_000;
const APPLY_UPDATE_FAILED_MESSAGE = 'Update did not finish. Try again.';
const APPLY_UPDATE_OFFLINE_MESSAGE = 'Go online, then try again.';

let triggerSwUpdate: ((reloadPage?: boolean) => Promise<void>) | null = null;
let deferredRegisterSW: RegisterSwFn | null = null;
let waitingRegistration: ServiceWorkerRegistration | null = null;
let controllerChangeAttached = false;
let refreshing = false;
let initialized = false;
let teardownLifecycleListeners: (() => void) | null = null;
let autoApplyNowTimer: ReturnType<typeof setTimeout> | null = null;
let autoApplyRetryTimer: ReturnType<typeof setTimeout> | null = null;
let applyTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
let teardownIdleWatchers: (() => void) | null = null;
let deferredReloadFn: (() => void) | null = null;
let offlineHelperMarkerTimer: ReturnType<typeof setTimeout> | null = null;
let deployedBuildTimer: ReturnType<typeof setInterval> | null = null;
let deployedBuildCheckInFlight = false;
/** The notice came from `/build.json`, so no worker is waiting yet: Apply tears down to a fresh shell. */
let deployedBuildNotice = false;
const OFFLINE_HELPER_MARKER_CACHE = MANUAL_OFFLINE_CACHE_NAME;
const OFFLINE_HELPER_MARKER_FILE = '__offline-helper-downloaded';
const OFFLINE_HELPER_MARKER_RECHECK_MS = 2_000;

export function setPwaUpdatePolicy(policy: PwaUpdatePolicy): void {
  try {
    const ls = getSafeLocalStorage();
    if (ls) {
      ls.setItem(PWA_UPDATE_POLICY_KEY, policy);
      clearStorageFullKnown();
    }
  } catch (err) {
    // Ignore storage restriction
    if (isQuotaExceededError(err)) reportStorageWriteFailure('save update settings', err);
  }
  setState({
    policy,
    dismissed: policy === 'pinned' ? getPwaUpdateState().dismissed : false,
  });
  if (policy === 'auto' && getPwaUpdateState().updateAvailable) {
    scheduleAutoApplyCheck();
  }
}

export function resetPwaUpdateManagerForTests(): void {
  if (teardownLifecycleListeners) {
    teardownLifecycleListeners();
    teardownLifecycleListeners = null;
  }
  clearAutoApplyTimers();
  clearApplyTimeout();
  clearNetworkRecoveryTimer();
  if (deployedBuildTimer !== null) {
    clearInterval(deployedBuildTimer);
    deployedBuildTimer = null;
  }
  deployedBuildCheckInFlight = false;
  deployedBuildNotice = false;
  if (offlineHelperMarkerTimer !== null) {
    clearTimeout(offlineHelperMarkerTimer);
    offlineHelperMarkerTimer = null;
  }
  if (teardownIdleWatchers) {
    teardownIdleWatchers();
    teardownIdleWatchers = null;
  }
  try {
    const ls = getSafeLocalStorage();
    if (ls) {
      ls.removeItem(PWA_UPDATE_POLICY_KEY);
    }
  } catch {
    // Ignore
  }
  resetPwaUpdateStateForTests();
  triggerSwUpdate = null;
  deferredRegisterSW = null;
  waitingRegistration = null;
  controllerChangeAttached = false;
  refreshing = false;
  initialized = false;
  deferredReloadFn = null;
  resetDatabaseWriteStateForTests();
  listeners.clear();
}

function clearApplyTimeout(): void {
  if (applyTimeoutTimer !== null) {
    clearTimeout(applyTimeoutTimer);
    applyTimeoutTimer = null;
  }
}

function clearAutoApplyTimers(): void {
  if (autoApplyNowTimer !== null) {
    clearTimeout(autoApplyNowTimer);
    autoApplyNowTimer = null;
  }
  if (autoApplyRetryTimer !== null) {
    clearTimeout(autoApplyRetryTimer);
    autoApplyRetryTimer = null;
  }
}

function scheduleAutoApplyCheck(): void {
  if (!initialized || autoApplyNowTimer !== null) return;
  autoApplyNowTimer = setTimeout(() => {
    autoApplyNowTimer = null;
    runAutoApplyChecks();
  }, 0);
}

function scheduleAutoApplyRetry(): void {
  if (!initialized || autoApplyRetryTimer !== null) return;
  autoApplyRetryTimer = setTimeout(() => {
    autoApplyRetryTimer = null;
    runAutoApplyChecks();
  }, AUTO_APPLY_RETRY_MS);
}

function maybeRunDeferredReload(): boolean {
  if (!deferredReloadFn) return false;
  if (!isAutoUpdateIdle()) {
    scheduleAutoApplyRetry();
    return true;
  }
  const reload = deferredReloadFn;
  deferredReloadFn = null;
  clearAutoApplyTimers();
  refreshing = true;
  reload();
  return true;
}

function runAutoApplyChecks(): void {
  if (maybeRunDeferredReload()) return;
  tryAutoApplyUpdate();
}

function tryAutoApplyUpdate(): void {
  if (!initialized) return;
  if (
    getPwaUpdateState().policy !== 'auto' ||
    !getPwaUpdateState().updateAvailable ||
    getPwaUpdateState().applying
  ) {
    if (!deferredReloadFn) clearAutoApplyTimers();
    return;
  }
  if (!isAutoUpdateIdle()) {
    scheduleAutoApplyRetry();
    return;
  }
  if (autoApplyRetryTimer !== null) {
    clearTimeout(autoApplyRetryTimer);
    autoApplyRetryTimer = null;
  }
  void applyPwaUpdateNow({ requireIdle: true });
}

function ensureIdleWatchers(): void {
  if (teardownIdleWatchers) return;
  const stopWrites = subscribeDatabaseWriteState(() => scheduleAutoApplyCheck());
  teardownIdleWatchers = () => {
    stopWrites();
  };
}

function hardReload(): boolean {
  if (typeof window === 'undefined' || !window.location) return false;
  markCleanSessionExit();
  const loc = window.location;
  try {
    if (getEffectiveOnlineStatus() && typeof loc.href === 'string' && loc.href && typeof loc.replace === 'function') {
      loc.replace.call(loc, withFreshReloadMarker(loc.href, freshReloadNowMs()));
      return true;
    }
  } catch {
    // Fall through to a plain reload when replace is unavailable or blocked.
  }
  if (typeof loc.reload === 'function') {
    loc.reload();
    return true;
  }
  return false;
}

export function attachControllerChangeReloadGuard(
  swContainer:
    | {
        controller?: unknown;
        addEventListener: (event: 'controllerchange', fn: () => void) => void;
      }
    | undefined = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined,
  reloadFn: () => void = hardReload
): void {
  if (!swContainer || controllerChangeAttached) return;
  controllerChangeAttached = true;
  // Only a takeover that replaces a worker has something newer; a first install has nothing to reload for.
  let hasController = Boolean(swContainer.controller);
  swContainer.addEventListener('controllerchange', () => {
    if (!hasController) {
      hasController = true;
      return;
    }
    if (refreshing) return;
    // Defer reload in every tab while a write, dialog or editor is open so an old tab never drops unsaved typing.
    if (!isAutoUpdateIdle()) {
      deferredReloadFn = reloadFn;
      scheduleAutoApplyRetry();
      return;
    }
    refreshing = true;
    reloadFn();
  });
}

/** IMP-618 A: stale route chunk recovery. Ask the worker to refill its precache, then purge here too if needed. Keeper rows are never in Cache Storage. */
export async function refreshPrecacheThroughServiceWorker(timeoutMs = 1_500): Promise<number> {
  if (waitingRegistration?.waiting) {
    if (!triggerSwUpdate) return 0;
    try {
      await triggerSwUpdate(true);
      return 0;
    } catch {
      // Surfaced as -1 so the recovery reload is not mistaken for a proven fresh shell.
      return -1;
    }
  }
  const clearAsk = new Promise<number>((resolve) => {
    const sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
    const controller = sw?.controller as
      | { postMessage(message: unknown, transfer?: Transferable[]): void }
      | undefined
      | null;
    if (!controller || typeof controller.postMessage !== 'function') {
      resolve(-1);
      return;
    }
    let settled = false;
    const resolveUpdateCleared = (cleared: number) => {
      if (settled) return;
      settled = true;
      resolve(cleared);
    };
    const timer = setTimeout(() => resolveUpdateCleared(-1), timeoutMs);
    try {
      const channel = typeof MessageChannel === 'function' ? new MessageChannel() : null;
      if (!channel) {
        controller.postMessage({ type: FRESH_PRECACHE_REQUEST });
        return;
      }
      channel.port1.onmessage = (event: MessageEvent) => {
        const data = event.data as { type?: string; cleared?: number } | undefined;
        if (data?.type !== FRESH_PRECACHE_DONE) return;
        clearTimeout(timer);
        resolveUpdateCleared(typeof data.cleared === 'number' ? data.cleared : 0);
      };
      controller.postMessage({ type: FRESH_PRECACHE_REQUEST }, [channel.port2]);
    } catch {
      // A worker port that cannot take the message answers the same as no worker: keep the old cache.
      clearTimeout(timer);
      resolveUpdateCleared(-1);
    }
  });

  let cleared = await clearAsk;
  // ADMIN-DEV-BULLETPROOF-1: never purge here as a fallback; when "online" but unreachable, the old precache is the only app copy.
  if (cleared < 0) cleared = 0;
  try {
    if (triggerSwUpdate) await triggerSwUpdate(true);
  } catch {
    // A worker that cannot update is covered by network-first navigation; the old precache stays and -1 means not proven.
    return cleared > 0 ? cleared : -1;
  }
  return cleared;
}

export async function checkForPwaUpdateNow(options?: {
  force?: boolean;
  fetchImpl?: typeof fetch;
}): Promise<'checked' | 'pinned' | 'offline' | 'blocked' | 'unreachable' | 'unavailable'> {
  if (getPwaUpdateState().policy === 'pinned' && !options?.force) {
    return 'pinned';
  }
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
    if (bridge?.isActive?.('update-check-failure') === true) {
      setState({ checking: false, lastCheckedAtIso: getAdjustedNowIsoUtc() });
      return 'unavailable';
    }
  }
  if (!getEffectiveOnlineStatus()) {
    return 'offline';
  }
  if (deferredRegisterSW) {
    startServiceWorker(deferredRegisterSW);
  }

  setState({ checking: true });
  try {
    const { decision, manifestsRead } = await readUpgradeGateDecision({
      fetchImpl: options?.fetchImpl,
    });
    if (
      decision &&
      (decision.status === 'blocked_revoked' ||
        decision.status === 'blocked_paused' ||
        decision.status === 'blocked_newer_database')
    ) {
      return 'blocked';
    }
    if (waitingRegistration && typeof waitingRegistration.update === 'function') {
      let updateTimer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          waitingRegistration.update(),
          new Promise<never>((_, reject) => {
            updateTimer = setTimeout(
              () => reject(new Error('Update check timed out.')),
              UPDATE_CHECK_TIMEOUT_MS
            );
          }),
        ]);
      } finally {
        clearTimeout(updateTimer);
      }
      if (waitingRegistration.waiting && !getPwaUpdateState().updateAvailable) {
        setState({ updateAvailable: true, dismissed: false });
      }
      scheduleAutoApplyCheck();
      return 'checked';
    }
    // A failed manifest read returned the cached decision; report the server as unreachable.
    if (!manifestsRead) {
      return decision ? 'unreachable' : 'unavailable';
    }
    return decision ? 'checked' : 'unavailable';
  } catch {
    // Capability probe: update check failure reports 'unavailable'.
    return 'unavailable';
  } finally {
    setState({ checking: false, lastCheckedAtIso: getAdjustedNowIsoUtc() });
  }
}

/** Unregister this deployment's worker and delete its precaches; sibling deployments stay. Best-effort. */
export async function unregisterServiceWorkersAndClearCaches(): Promise<void> {
  await clearDeploymentWorkerAndCaches(true, true);
}

/** Drop this deployment's Workbox precaches; the worker stays registered. Stale missing chunks can leave the old worker serving old assets forever, and these caches hold no keeper data. */
export async function purgePrecacheCaches(): Promise<number> {
  return (await clearDeploymentWorkerAndCaches(false, true))[0];
}

export function initPwaUpdater(registerSWImpl: RegisterSwFn): void {
  if (initialized) return;
  initialized = true;

  // Tauri shell serves embedded dist/ from its own protocol, so no service worker there; the shell updater handles updates.
  if (isDesktopTauriShell()) {
    triggerSwUpdate = null;
    waitingRegistration = null;
    return;
  }

  attachControllerChangeReloadGuard();

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'hidden') return;
      // Independent of policy: a pinned keeper still dismissed the notice and still deserves it back.
      rearmDismissedUpdateNotice();
      if (getPwaUpdateState().policy !== 'auto') return;
      if (!getEffectiveOnlineStatus()) return;
      void checkForPwaUpdateNow();
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    teardownLifecycleListeners = () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }

  if (getEffectiveOnlineStatus()) {
    startServiceWorker(registerSWImpl);
  } else {
    deferredRegisterSW = registerSWImpl;
    watchOfflineHelperDownload();
  }
  ensureIdleWatchers();
  if (deployedBuildTimer === null) {
    deployedBuildTimer = setInterval(() => {
      void checkDeployedBuildForUpdate();
    }, DEPLOYED_BUILD_CHECK_INTERVAL_MS);
  }
  const stopSchemaWatcher = subscribeDatabaseReloadRequired(() => {
    if (isDatabaseReloadRequired()) {
      markPreUpgradeBackupVerified(getPwaUpdateState().preUpgradeBackupVerified);
    }
  });
  const stopLifecycle = teardownLifecycleListeners;
  teardownLifecycleListeners = () => {
    stopLifecycle?.();
    stopSchemaWatcher();
  };
  if (isDatabaseReloadRequired()) {
    markPreUpgradeBackupVerified(getPwaUpdateState().preUpgradeBackupVerified);
  }
}

function markOfflineHelperStateDownloaded(): void {
  if (getEffectiveOnlineStatus() || getPwaUpdateState().offlineHelperDownloaded) return;
  setState({ offlineHelperDownloaded: true });
}

/** OFFLINE-SW-BROWSER-UPDATE-1: with Manual Offline Mode the worker is not registered, so read the worker marker and watch the existing registration for downloads. */
function watchOfflineHelperDownload(): void {
  const markerKey = () =>
    new URL(
      OFFLINE_HELPER_MARKER_FILE,
      new URL(
        import.meta.env.BASE_URL || '/',
        typeof location !== 'undefined' ? location.origin : 'http://localhost/'
      )
    ).toString();
  const checkMarker = async (): Promise<void> => {
    if (typeof caches === 'undefined' || typeof caches.match !== 'function') return;
    try {
      const hit = await caches.match(markerKey(), { cacheName: OFFLINE_HELPER_MARKER_CACHE });
      if (hit) markOfflineHelperStateDownloaded();
    } catch {
      // Cache Storage unavailable: the registration watcher below still covers a live page.
    }
  };
  void checkMarker();
  if (offlineHelperMarkerTimer === null) {
    offlineHelperMarkerTimer = setTimeout(() => {
      offlineHelperMarkerTimer = null;
      void checkMarker();
    }, OFFLINE_HELPER_MARKER_RECHECK_MS);
  }
  const sw =
    typeof navigator !== 'undefined'
      ? (navigator.serviceWorker as
          | {
              getRegistration?: () => Promise<ServiceWorkerRegistration | undefined>;
            }
          | undefined)
      : undefined;
  if (!sw?.getRegistration) return;
  void sw
    .getRegistration()
    .then((registration) => {
      if (!registration) return;
      if (registration.installing) markOfflineHelperStateDownloaded();
      registration.addEventListener?.('updatefound', () => {
        markOfflineHelperStateDownloaded();
      });
    })
    .catch(() => undefined);
}

async function checkDeployedBuildForUpdate(): Promise<boolean> {
  if (!initialized || getPwaUpdateState().policy === 'pinned') return false;
  if (getPwaUpdateState().updateAvailable || getPwaUpdateState().applying) return false;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return false;
  if (!getEffectiveOnlineStatus()) return false;
  if (deployedBuildCheckInFlight) return false;
  const fetchFn = typeof fetch === 'function' ? fetch.bind(globalThis) : null;
  if (!fetchFn) return false;
  deployedBuildCheckInFlight = true;
  try {
    const response = await fetchFn(`${shellManifestUrl()}?_=${nowEpochMs()}`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!response?.ok) return false;
    const contentType = response.headers?.get?.('content-type') ?? '';
    if (contentType && !/json|text\/plain/i.test(contentType)) return false;
    const manifest = await response.json();
    const stale =
      compareShellBuild(manifest, {
        commit: runningShellCommit(),
        entry: runningShellEntry(),
      }) === 'stale';
    if (!stale || getPwaUpdateState().updateAvailable) return false;
    deployedBuildNotice = true;
    setState({ updateAvailable: true, dismissed: false, applyError: null });
    return true;
  } catch {
    // Offline, a captive answer or a missing manifest cannot prove a newer build is served.
    return false;
  } finally {
    deployedBuildCheckInFlight = false;
  }
}

function startServiceWorker(registerSWImpl: RegisterSwFn): void {
  deferredRegisterSW = null;
  try {
    triggerSwUpdate = registerSWImpl({
      immediate: true,
      onNeedRefresh() {
        setState({ updateAvailable: true, applyError: null, dismissed: false });
        scheduleAutoApplyCheck();
      },
      onOfflineReady() {
        setState({ offlineReady: true });
      },
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        waitingRegistration = registration;
        if (registration.waiting) {
          setState({ updateAvailable: true, dismissed: false });
          scheduleAutoApplyCheck();
        }
        registration.addEventListener?.('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker?.controller) {
              setState({ updateAvailable: true, dismissed: false });
              scheduleAutoApplyCheck();
            }
          });
        });

        if (getPwaUpdateState().policy === 'auto' && getEffectiveOnlineStatus()) {
          void checkForPwaUpdateNow();
        }
      },
    });
  } catch {
    // Non-fatal in restricted/private environments without Service Worker support
  }
}

interface ApplyPwaUpdateOptions {
  fetchImpl?: typeof fetch;
  /** Test seam for precache purge. */
  purgeImpl?: () => Promise<number>;
  /** Test seam called after the new worker is asked to take over; production reloads through the controllerchange handshake. */
  reloadImpl?: () => void;
  /** Test seam for unregistering a stuck worker. */
  unregisterImpl?: () => Promise<number>;
  /** Internal automatic path: refuse to swap while a database write or dialog is open. */
  requireIdle?: boolean;
}

/** Last resort with nothing waiting: drop build caches and the worker, then reload. Keeper rows are not in Cache Storage; keeping the old worker would reload the same stale shell. */
async function reloadOntoFreshShell(options?: ApplyPwaUpdateOptions): Promise<boolean> {
  const unregister =
    options?.unregisterImpl ??
    (async () => (await clearDeploymentWorkerAndCaches(true, true))[1]);
  try {
    await unregister();
  } catch {
    // A browser that refuses to unregister still gets the reload below.
  }
  try {
    await (options?.purgeImpl ?? purgePrecacheCaches)();
  } catch {
    // Best-effort cleanup: a purge failure must not stop the reload.
  }
  if (options?.reloadImpl) {
    options.reloadImpl();
    return true;
  }
  return hardReload();
}

export async function applyPwaUpdateNow(options?: ApplyPwaUpdateOptions): Promise<boolean> {
  if (getPwaUpdateState().applying) return false;
  if (getPwaUpdateState().policy === 'pinned') return false;
  const requireIdle = Boolean(options?.requireIdle);
  if (requireIdle && !isAutoUpdateIdle()) {
    scheduleAutoApplyRetry();
    return false;
  }
  let timedOut = false;
  clearApplyTimeout();
  applyTimeoutTimer = setTimeout(() => {
    timedOut = true;
    applyTimeoutTimer = null;
    // A worker activating after the timeout reloads only through the controllerchange idle guard, never mid-edit.
    setState({ applying: false, applyError: APPLY_UPDATE_FAILED_MESSAGE });
  }, APPLY_UPDATE_TIMEOUT_MS);
  setState({ applying: true, applyError: null });

  const stop = (patch: Partial<PwaUpdateState> = {}): false => {
    if (!timedOut) {
      clearApplyTimeout();
      setState({ applying: false, ...patch });
    }
    return false;
  };
  const finishSwap = (): boolean => {
    if (timedOut) return false;
    if (options?.reloadImpl) {
      stop({ applyError: null });
      options.reloadImpl();
    }
    return true;
  };

  try {
    const fetchImpl = options?.fetchImpl;
    const preflightDecision = getEffectiveOnlineStatus() || fetchImpl
      ? await fetchUpgradeGateDecision({ fetchImpl })
      : getPwaUpdateState().gateDecision;
    if (timedOut) return false;

    if (preflightDecision && !preflightDecision.canProceedWithDirectSwSwap) {
      return stop({ gateDecision: preflightDecision });
    }

    if (requireIdle && !isAutoUpdateIdle()) {
      stop();
      scheduleAutoApplyRetry();
      return false;
    }

    const waiting = waitingRegistration?.waiting ?? null;

    // IMP-618 / UPDATE-PRECACHE-EMPTY-1: keep a waiting worker's fresh precache; purging it made the reload online-only.
    if (waiting) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
      return finishSwap();
    }
    if (triggerSwUpdate && !deployedBuildNotice) {
      await triggerSwUpdate(true);
      return finishSwap();
    }
    // Destructive path waits for evidence: remove a stuck worker only when an update is flagged; with no update, tearing it down would leave the app online-only.
    if (getPwaUpdateState().updateAvailable) {
      if (requireIdle) {
        // The automatic path never tears down a worker without a waiting one; leave it for Apply.
        return stop();
      }
      if (!getEffectiveOnlineStatus()) {
        return stop({ applyError: APPLY_UPDATE_OFFLINE_MESSAGE });
      }
      if (timedOut) return false;
      clearApplyTimeout();
      const reloaded = await reloadOntoFreshShell(options);
      deployedBuildNotice = false;
      setState({
        applying: false,
        applyError: reloaded ? null : APPLY_UPDATE_FAILED_MESSAGE,
      });
      return reloaded;
    }

    return stop({ applyError: 'No update is ready. Reload.' });
  } catch {
    // Any apply failure clears busy state and shows the retry/reload fallback.
    return stop({ applyError: APPLY_UPDATE_FAILED_MESSAGE });
  }
}

export function usePwaUpdateStatus(): {
  state: PwaUpdateState;
  applyUpdate: () => Promise<boolean>;
  dismissUpdate: () => void;
  setPolicy: (policy: PwaUpdatePolicy) => void;
  checkNow: (force?: boolean) => Promise<'checked' | 'pinned' | 'offline' | 'blocked' | 'unreachable' | 'unavailable'>;
  markBackupVerified: (verified: boolean) => void;
} {
  const [state, setLocalState] = useState<PwaUpdateState>(getPwaUpdateState());

  useEffect(() => {
    const syncUpdateSubscriber = () => setLocalState(getPwaUpdateState());
    listeners.add(syncUpdateSubscriber);
    syncUpdateSubscriber();
    return () => {
      listeners.delete(syncUpdateSubscriber);
    };
  }, []);

  return {
    state,
    applyUpdate: () => applyPwaUpdateNow(),
    dismissUpdate: dismissPwaUpdateBanner,
    setPolicy: setPwaUpdatePolicy,
    checkNow: (force?: boolean) => checkForPwaUpdateNow({ force }),
    markBackupVerified: markPreUpgradeBackupVerified,
  };
}
