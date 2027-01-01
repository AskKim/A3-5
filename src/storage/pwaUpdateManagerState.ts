/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: State, policy and idle-guard core of the manual service-worker update governor (auto, notify or pinned).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `pwaUpdateManager.ts`: the update state record, subscriber set, persisted policy,
 * upgrade-gate backup flag, dismiss/rearm notice and idle guards. The remote checks and apply
 * paths live in `pwaUpdateManagerRemote.ts`, which imports this module.
 */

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
import { NETWORK_RECOVERY_RECHECK_MS } from '@utils/timingConstants';
import {
  getObservedDatabaseSchema,
  isDatabaseReloadRequired,
  isDatabaseWritePending,
} from './databaseChange';
import { getSafeLocalStorage } from './storageProbes';
import { scopeStorageKey } from './storageNamespace';
import {
  getAdjustedNowIsoUtc,
  getConnectivitySnapshot,
  markNetworkUnreachable,
  recordAcceptedResponseDateSkew,
} from './storageProtection';

export type PwaUpdatePolicy = 'auto' | 'notify' | 'pinned';

export const PWA_UPDATE_POLICY_KEY = scopeStorageKey('pedigree_pwa_update_policy_v1');

/** How long a dismissed update notice stays quiet; six hours keeps "Later" meaningful. */
export const UPDATE_NOTICE_REARM_MS = 6 * 60 * 60 * 1000;
export const AUTO_APPLY_RETRY_MS = 250;

export interface PwaUpdateState {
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

export type RegisterSwFn = (options?: {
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

export const listeners = new Set<() => void>();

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

function notifyPwaUpdateSubscribers(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function setState(patch: Partial<PwaUpdateState>): void {
  currentState = { ...currentState, ...patch };
  notifyPwaUpdateSubscribers();
}

export function getPwaUpdateState(): PwaUpdateState {
  return currentState;
}

export function getPwaUpdatePolicy(): PwaUpdatePolicy {
  return currentState.policy;
}

export function observedDatabaseSchemaParams(): {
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

let networkRecoveryTimer: ReturnType<typeof setTimeout> | null = null;

/** Published manifests live beside index.html at the build root; a nested route fetch would 404. BASE_URL ends with a slash. */
function manifestUrl(file: 'version.json' | 'status.json'): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : `${base}/`}${file}`;
}

export function clearNetworkRecoveryTimer(): void {
  if (networkRecoveryTimer) {
    clearTimeout(networkRecoveryTimer);
    networkRecoveryTimer = null;
  }
}

/** Short retry timer while a failed manifest poll has marked the app unreachable, so recovery clears it without a reload. */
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
      // One failed poll is not enough: only a failed request and retry mark the app unreachable.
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

export async function readUpgradeGateDecision(options?: {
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

export function resetPwaUpdateStateForTests(): void {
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
}

function hasActiveFormEditor(): boolean {
  if (typeof document === 'undefined') return false;
  const active = document.activeElement as HTMLElement | null;
  const tag = active?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active?.isContentEditable === true;
}

export function isAutoUpdateIdle(): boolean {
  return !isDatabaseWritePending() && !hasBlockingModalOpen() && !hasActiveFormEditor();
}

export function dismissPwaUpdateBanner(): void {
  dismissedAtMs = Date.now();
  setState({ dismissed: true, applyError: null });
}

/** Bring a dismissed notice back after the quiet window while the worker still waits. */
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
