/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Decides when an app update is applied, and checks the published version file without any cache.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Manual Service Worker Update Governor (`auto` / `notify` / `pinned`),
 * Uncached `version.json` / `status.json` Upgrade Gate & controllerchange Single-Reload Handshake.
 *
 * Replaces blind `autoUpdate` reloads so cached PWA updates never swap chunks under
 * an open editing modal, never install revoked releases, and respect pinned hold policies.
 */

import { useEffect, useState } from 'react';
import { isDesktopTauriShell } from '@engine/bridge/desktopBridgeAdapter';
import { CURRENT_BACKUP_SCHEMA_VERSION, nowEpochMs } from '../domain/models';
import {
  CURRENT_APP_VERSION,
  evaluateUpgradeGate,
  parseStatusManifestJson,
  parseVersionManifestJson,
  StatusManifest,
  UpgradeGateDecision,
  VersionManifest,
} from '../domain/upgradeGate';
import { freshReloadNowMs, withFreshReloadMarker } from '@utils/freshShellReload';
import { NETWORK_RECOVERY_RECHECK_MS } from '@utils/timingConstants';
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
  getObservedDatabaseSchema,
  isDatabaseReloadRequired,
  isDatabaseWritePending,
  resetDatabaseWriteStateForTests,
  subscribeDatabaseReloadRequired,
  subscribeDatabaseWriteState,
} from './databaseChange';
import { getSafeLocalStorage } from './storageProbes';
import { clearDeploymentWorkerAndCaches, scopeStorageKey } from './storageNamespace';
import {
  clearStorageFullKnown,
  getAdjustedNowIsoUtc,
  getConnectivitySnapshot,
  getEffectiveOnlineStatus,
  isQuotaExceededError,
  markNetworkUnreachable,
  recordAcceptedResponseDateSkew,
  reportStorageWriteFailure,
} from './storageProtection';

export type PwaUpdatePolicy = 'auto' | 'notify' | 'pinned';

const PWA_UPDATE_POLICY_KEY = scopeStorageKey('pedigree_pwa_update_policy_v1');

/**
 * How long a dismissed "update ready" notice stays quiet.
 *
 * `dismissed` used to be permanent: a keeper who tapped "Later" on a train never heard about that
 * waiting worker again, because only `onNeedRefresh` sets and only a reload clears the flag. The
 * update then arrived silently at some later launch with nothing saying so. Six hours keeps the
 * dismissal meaningful without letting the notice disappear for good.
 */
export const UPDATE_NOTICE_REARM_MS = 6 * 60 * 60 * 1000;

export const APPLY_UPDATE_TIMEOUT_MS = 10_000;
const UPDATE_CHECK_TIMEOUT_MS = 8_000;
/** How often an open page asks the served build manifest whether a newer build is deployed. */
const DEPLOYED_BUILD_CHECK_INTERVAL_MS = 15_000;
const APPLY_UPDATE_FAILED_MESSAGE = 'Update did not finish. Try again.';
const APPLY_UPDATE_OFFLINE_MESSAGE = 'Go online, then try again.';

interface PwaUpdateState {
  updateAvailable: boolean;
  offlineReady: boolean;
  /** Browser downloaded a newer helper while Manual Offline Mode held the app's own checks. */
  offlineHelperDownloaded: boolean;
  applying: boolean;
  applyError: string | null;
  dismissed: boolean;
  policy: PwaUpdatePolicy;
  checking: boolean;
  lastCheckedAtIso: string | null;
  remoteVersion: VersionManifest | null;
  remoteStatus: StatusManifest | null;
  gateDecision: UpgradeGateDecision | null;
  preUpgradeBackupVerified: boolean;
}

type RegisterSwFn = (options?: {
  immediate?: boolean;
  onNeedRefresh?: () => void;
  onOfflineReady?: () => void;
  onRegisteredSW?: (swUrl: string, registration: ServiceWorkerRegistration | undefined) => void;
}) => (reloadPage?: boolean) => Promise<void>;

function readPersistedUpdatePolicy(): PwaUpdatePolicy {
  try {
    const ls = getSafeLocalStorage();
    if (!ls) return 'auto';
    const raw = ls.getItem(PWA_UPDATE_POLICY_KEY);
    if (raw === 'auto' || raw === 'notify' || raw === 'pinned') {
      return raw;
    }
  } catch {
    // Ignore restricted storage access
  }
  return 'auto';
}

const listeners = new Set<() => void>();

let currentState: PwaUpdateState = {
  updateAvailable: false,
  offlineReady: false,
  offlineHelperDownloaded: false,
  applying: false,
  applyError: null,
  dismissed: false,
  policy: readPersistedUpdatePolicy(),
  checking: false,
  lastCheckedAtIso: null,
  remoteVersion: null,
  remoteStatus: null,
  gateDecision: null,
  preUpgradeBackupVerified: false,
};

let dismissedAtMs = 0;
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
let networkRecoveryTimer: ReturnType<typeof setTimeout> | null = null;
let deployedBuildTimer: ReturnType<typeof setInterval> | null = null;
let deployedBuildCheckInFlight = false;
/** The notice came from `/build.json`, so no worker is waiting yet: Apply tears down to a fresh shell. */
let deployedBuildNotice = false;
const AUTO_APPLY_RETRY_MS = 250;
const OFFLINE_HELPER_MARKER_CACHE = MANUAL_OFFLINE_CACHE_NAME;
const OFFLINE_HELPER_MARKER_FILE = '__offline-helper-downloaded';
const OFFLINE_HELPER_MARKER_RECHECK_MS = 2_000;

function notifyPwaUpdateSubscribers(): void {
  for (const listener of listeners) {
    listener();
  }
}

function setState(patch: Partial<PwaUpdateState>): void {
  currentState = { ...currentState, ...patch };
  notifyPwaUpdateSubscribers();
}

export function getPwaUpdateState(): PwaUpdateState {
  return currentState;
}

export function getPwaUpdatePolicy(): PwaUpdatePolicy {
  return currentState.policy;
}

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
    dismissed: policy === 'pinned' ? currentState.dismissed : false,
  });
  if (policy === 'auto' && currentState.updateAvailable) {
    scheduleAutoApplyCheck();
  }
}

function observedDatabaseSchemaParams(): {
  databaseUserVersion?: number;
  supportedDatabaseSchemaVersion?: number;
} {
  const observed = getObservedDatabaseSchema();
  if (!observed) return {};
  return {
    databaseUserVersion: observed.userVersion,
    supportedDatabaseSchemaVersion: observed.supportedVersion,
  };
}

export function markPreUpgradeBackupVerified(verified: boolean): void {
  const nextDecision =
    currentState.remoteVersion || currentState.remoteStatus || isDatabaseReloadRequired()
      ? evaluateUpgradeGate({
          currentAppVersion: CURRENT_APP_VERSION,
          currentSchemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
          ...observedDatabaseSchemaParams(),
          remoteVersion: currentState.remoteVersion,
          remoteStatus: currentState.remoteStatus,
          backupVerifiedForTarget: verified,
        })
      : currentState.gateDecision;

  setState({
    preUpgradeBackupVerified: verified,
    gateDecision: nextDecision,
  });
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
  currentState = {
    updateAvailable: false,
    offlineReady: false,
    offlineHelperDownloaded: false,
    applying: false,
    applyError: null,
    dismissed: false,
    policy: 'auto',
    checking: false,
    lastCheckedAtIso: null,
    remoteVersion: null,
    remoteStatus: null,
    gateDecision: null,
    preUpgradeBackupVerified: false,
  };
  dismissedAtMs = 0;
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

function hasActiveFormEditor(): boolean {
  if (typeof document === 'undefined') return false;
  const active = document.activeElement as HTMLElement | null;
  const tag = active?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active?.isContentEditable === true;
}

function isAutoUpdateIdle(): boolean {
  return !isDatabaseWritePending() && !hasBlockingModalOpen() && !hasActiveFormEditor();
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
  if (currentState.policy !== 'auto' || !currentState.updateAvailable || currentState.applying) {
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
  // IMP-618 D: only a takeover that replaces a worker has something newer behind it. A first
  // install claiming an uncontrolled page — a first visit, or site data just cleared — leaves
  // nothing newer behind, so reloading there is a flash with no update and no log line. Once the
  // page has a controller, a later waiting-worker takeover replaces build A (NETWORK-GAIN-LOSS-1-H).
  let hasController = Boolean(swContainer.controller);
  swContainer.addEventListener('controllerchange', () => {
    if (!hasController) {
      hasController = true;
      return;
    }
    if (refreshing) return;
    // A new worker can take over from another tab or the automatic path, so this tab's own
    // apply flag may be false. Defer the reload in every tab while a write, dialog or editor is
    // open; otherwise an old tab reloads mid-edit and drops the keeper's unsaved typing.
    if (!isAutoUpdateIdle()) {
      deferredReloadFn = reloadFn;
      scheduleAutoApplyRetry();
      return;
    }
    refreshing = true;
    reloadFn();
  });
}

/**
 * Asks the worker to drop the precache this shell answers from, then refills it from the origin.
 *
 * IMP-618 A: the page calls this when a route chunk the deploy removed has proved the shell stale.
 * The worker deletes its Workbox caches and updates its registration (the new build installs and
 * precaches again); this side purges too, in case the worker is missing or does not answer. The
 * keeper's rows are never in Cache Storage, so nothing here can touch them.
 */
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
  // ADMIN-DEV-BULLETPROOF-1 option 4: never purge here as a fallback. When the device reports
  // online but the network is unreachable, the old precache is the only app copy; the worker keeps
  // it until a fresh worker installs and fills the new precache. A missing worker or a timed-out
  // answer leaves the cache untouched; the `?fresh` navigation still asks the origin first.
  if (cleared < 0) cleared = 0;
  try {
    if (triggerSwUpdate) await triggerSwUpdate(true);
  } catch {
    // A worker that cannot update is covered by the network-first navigation; the old precache
    // stays, and -1 says the update was not proven.
    return cleared > 0 ? cleared : -1;
  }
  return cleared;
}

/**
 * Where the two published manifests live: beside `index.html` at the build root, never beside the
 * page being read. `fetch('./version.json')` on `/herd/` asks for `/herd/version.json`, gets a 404
 * and the gate answers "unavailable", so a keeper who never sits on the root never hears about an
 * update. `BASE_URL` is the deployment base (`/`, `/Pedigree/`, `/A3-5/`) and ends with a slash.
 */
function manifestUrl(file: 'version.json' | 'status.json'): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : `${base}/`}${file}`;
}

function clearNetworkRecoveryTimer(): void {
  if (networkRecoveryTimer) {
    clearTimeout(networkRecoveryTimer);
    networkRecoveryTimer = null;
  }
}

/**
 * While a failed manifest poll has marked the app unreachable, keep asking on a short timer so a
 * real network recovery clears the unreachable mark without a keeper probe or reload.
 */
function scheduleNetworkRecoveryRecheck(fetchFn: typeof fetch): void {
  if (networkRecoveryTimer) return;
  networkRecoveryTimer = setTimeout(() => {
    networkRecoveryTimer = null;
    if (getConnectivitySnapshot().reason !== 'captive_or_unreachable') return;
    // fetchJsonNoStore catches every network failure, so this timer promise does not reject.
    void fetchUpgradeGateDecision({ fetchImpl: fetchFn });
  }, NETWORK_RECOVERY_RECHECK_MS);
}

async function fetchJsonNoStore(
  url: string,
  fetchFn: typeof fetch
): Promise<unknown | null> {
  const sep = url.includes('?') ? '&' : '?';
  const requestUrl = `${url}${sep}_ts=${nowEpochMs()}`;
  for (let attempt = 0; ; attempt += 1) {
    try {
      const res = await fetchFn(requestUrl, {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const contentType = res.headers?.get?.('content-type') || '';
      // A sign-in page or other HTML answer where JSON was expected is not a usable network.
      if (contentType && !/json|text\/plain/i.test(contentType)) throw 0;
      const json = await res.json();
      recordAcceptedResponseDateSkew(res);
      return json;
    } catch {
      // A failed request is not a decision yet: retry once before marking the app unreachable.
      if (attempt === 0) {
        await new Promise<void>((resolve) => setTimeout(resolve, AUTO_APPLY_RETRY_MS));
        continue;
      }
      // One failed poll is not enough: only a failed request and a failed retry mark the app
      // unreachable, so saves say the work stays on this device and the offline banner can show.
      markNetworkUnreachable();
      scheduleNetworkRecoveryRecheck(fetchFn);
      return null;
    }
  }
}

interface UpgradeGateDecisionRead {
  decision: UpgradeGateDecision | null;
  /** True only when at least one manifest read parsed; a cached decision is not a remote check. */
  manifestsRead: boolean;
}

async function readUpgradeGateDecision(options?: {
  fetchImpl?: typeof fetch;
  currentAppVersion?: string;
  currentSchemaVersion?: number;
}): Promise<UpgradeGateDecisionRead> {
  const fetchFn =
    options?.fetchImpl ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  if (!fetchFn) return { decision: null, manifestsRead: false };

  const [rawVersion, rawStatus] = await Promise.all([
    fetchJsonNoStore(manifestUrl('version.json'), fetchFn),
    fetchJsonNoStore(manifestUrl('status.json'), fetchFn),
  ]);

  const remoteVersion = parseVersionManifestJson(rawVersion);
  const remoteStatus = parseStatusManifestJson(rawStatus);

  if (!remoteVersion && !remoteStatus) {
    return { decision: currentState.gateDecision, manifestsRead: false };
  }

  const decision = evaluateUpgradeGate({
    currentAppVersion: options?.currentAppVersion ?? CURRENT_APP_VERSION,
    currentSchemaVersion: options?.currentSchemaVersion ?? CURRENT_BACKUP_SCHEMA_VERSION,
    ...observedDatabaseSchemaParams(),
    remoteVersion,
    remoteStatus,
    backupVerifiedForTarget: currentState.preUpgradeBackupVerified,
  });

  setState({
    remoteVersion: remoteVersion ?? currentState.remoteVersion,
    remoteStatus: remoteStatus ?? currentState.remoteStatus,
    gateDecision: decision,
    lastCheckedAtIso: getAdjustedNowIsoUtc(),
  });

  return { decision, manifestsRead: true };
}

export async function fetchUpgradeGateDecision(options?: {
  fetchImpl?: typeof fetch;
  currentAppVersion?: string;
  currentSchemaVersion?: number;
}): Promise<UpgradeGateDecision | null> {
  return (await readUpgradeGateDecision(options)).decision;
}

export async function checkForPwaUpdateNow(options?: {
  force?: boolean;
  fetchImpl?: typeof fetch;
}): Promise<'checked' | 'pinned' | 'offline' | 'blocked' | 'unreachable' | 'unavailable'> {
  if (currentState.policy === 'pinned' && !options?.force) {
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
      if (waitingRegistration.waiting && !currentState.updateAvailable) {
        setState({ updateAvailable: true, dismissed: false });
      }
      scheduleAutoApplyCheck();
      return 'checked';
    }
    // A failed manifest read returned the cached decision. Report that the server was not
    // reached instead of letting the panel print the remote verification sentence.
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

/**
 * Unregister this deployment's service worker and delete its precaches, so the next reload asks
 * the network for the new build. A sibling deployment on the same origin is left alone
 * (audit #1 finding 5). Best-effort: the caller decides how to report a blocked browser.
 */
export async function unregisterServiceWorkersAndClearCaches(): Promise<void> {
  await clearDeploymentWorkerAndCaches(true, true);
}

/**
 * Drop this deployment's Workbox precache and runtime-cache entries, returning how many caches
 * were removed. The worker stays registered; only its build output goes.
 *
 * A chunk that has vanished means the page is running a build the origin replaced. Reloading is not
 * enough on its own when the replacement service worker also failed to install (its precache fetch
 * hit those same missing assets mid-deploy, so the install was rejected): the old worker keeps its
 * old precache, serves the old entry from it, and every reload lands on the same broken build. These
 * caches hold build output only — keeper data lives in SQLite/IndexedDB — so clearing them is safe.
 */
export async function purgePrecacheCaches(): Promise<number> {
  return (await clearDeploymentWorkerAndCaches(false, true))[0];
}

export function initPwaUpdater(registerSWImpl: RegisterSwFn): void {
  if (initialized) return;
  initialized = true;

  // The Windows Tauri shell serves its embedded dist/ from the shell's own protocol, where a
  // service worker cannot own the shell's assets. Do not register the worker there: the shell's
  // own updater is the update path in that build. Browser builds keep the worker path unchanged.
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
      if (currentState.policy !== 'auto') return;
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
    if (isDatabaseReloadRequired()) markPreUpgradeBackupVerified(currentState.preUpgradeBackupVerified);
  });
  const stopLifecycle = teardownLifecycleListeners;
  teardownLifecycleListeners = () => {
    stopLifecycle?.();
    stopSchemaWatcher();
  };
  if (isDatabaseReloadRequired()) markPreUpgradeBackupVerified(currentState.preUpgradeBackupVerified);
}

function markOfflineHelperStateDownloaded(): void {
  if (getEffectiveOnlineStatus() || currentState.offlineHelperDownloaded) return;
  setState({ offlineHelperDownloaded: true });
}

/**
 * OFFLINE-SW-BROWSER-UPDATE-1: with Manual Offline Mode on the browser still checks `/sw.js` for the
 * existing registration. `initPwaUpdater` does not register the worker then, so nothing watched that
 * registration. The worker records a marker in its small cache before the deferred install throws;
 * this side reads the marker and also watches the existing registration, so a download seen before
 * or after the page booted sets the keeper sentence.
 */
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
  if (!initialized || currentState.policy === 'pinned') return false;
  if (currentState.updateAvailable || currentState.applying) return false;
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
    if (!stale || currentState.updateAvailable) return false;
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

        if (currentState.policy === 'auto' && getEffectiveOnlineStatus()) {
          void checkForPwaUpdateNow();
        }
      },
    });
  } catch {
    // Non-fatal in restricted/private environments without Service Worker support
  }
}

export function dismissPwaUpdateBanner(): void {
  dismissedAtMs = Date.now();
  setState({ dismissed: true, applyError: null });
}

/**
 * Brings a dismissed notice back once the quiet window has passed and the worker is still waiting.
 *
 * Called from the same focus/visibility hook that re-checks for updates, so the notice returns the
 * next time the keeper looks at the app rather than never. Returns whether it re-armed, which the
 * tests use to pin the boundary; it is not a state read.
 */
export function rearmDismissedUpdateNotice(nowMs: number = Date.now()): boolean {
  if (!currentState.dismissed || !currentState.updateAvailable) return false;
  if (nowMs - dismissedAtMs < UPDATE_NOTICE_REARM_MS) return false;
  dismissedAtMs = 0;
  setState({ dismissed: false });
  return true;
}

export function hasBlockingModalOpen(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(document.querySelector('[role="dialog"]'));
}

interface ApplyPwaUpdateOptions {
  fetchImpl?: typeof fetch;
  /** Seam for tests: the precache purge. Defaults to `purgePrecacheCaches`. */
  purgeImpl?: () => Promise<number>;
  /**
   * Seam for tests: called once the new worker has been asked to take over, so a test can look at
   * the shell on the far side of the reload. Production passes nothing — the controllerchange
   * handshake attached in `initPwaUpdater` is what reloads a keeper's page.
   */
  reloadImpl?: () => void;
  /** Seam for tests: unregistering a stuck worker. Defaults to the browser registration list. */
  unregisterImpl?: () => Promise<number>;
  /** Internal automatic path: refuse to swap while a database write or dialog is open. */
  requireIdle?: boolean;
}

/**
 * Drops the build caches and the worker, then reloads — the last resort when nothing is waiting.
 *
 * `purgePrecacheCaches` removes build output only (Workbox / precache caches); the keeper's rows live
 * in SQLite / IndexedDB and are not in Cache Storage at all. A reload with the old worker still in
 * charge would land on the same stale shell, which is why the registration goes too.
 */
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
  if (currentState.applying) return false;
  if (currentState.policy === 'pinned') return false;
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
    // A worker activating after the timeout still reloads only through the
    // controllerchange idle guard, never mid-edit (Helium 7-4).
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
      : currentState.gateDecision;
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

    // IMP-618 / UPDATE-PRECACHE-EMPTY-1: a waiting worker already installed its precache for the
    // new build. Purging here deleted that fresh copy, leaving the reload online-only. Keep it.
    if (waiting) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
      return finishSwap();
    }
    if (triggerSwUpdate && !deployedBuildNotice) {
      await triggerSwUpdate(true);
      return finishSwap();
    }
    // Only the destructive path waits for evidence: with an update flagged and nothing waiting, a
    // stuck worker has to go, or the reload answers from its old precache. With no update at all,
    // tearing the worker down would make the app online-only for a press that had nothing to apply.
    if (currentState.updateAvailable) {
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
  const [state, setLocalState] = useState<PwaUpdateState>(currentState);

  useEffect(() => {
    const syncUpdateSubscriber = () => setLocalState(currentState);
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
