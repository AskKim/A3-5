/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stores reminder opt-in, shows the notifications, and remembers what was already shown.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Web reminder delivery (`src/storage/reminderScheduler.ts`).
 *
 * Owns the persisted opt-in/permission state machine and the only browser delivery call in the app
 * (`ServiceWorkerRegistration.showNotification`). It deliberately knows nothing about the schedule
 * rules: callers hand it ready-made entries, because `src/storage` may not import `@features/*`.
 *
 * Rules:
 * - Denied/unsupported permission is a silent no-op, never an error path.
 * - A delivered key is recorded so a reopened tab cannot fire the same reminder twice.
 * - A frozen (backgrounded) document delivers nothing; the service worker or the next resume owns it.
 * - The delivered-key ring is capped so `localStorage` cannot grow without bound.
 */

import { detectDesktopShellType, type DesktopHostLike } from '@engine/bridge/desktopBridgeAdapter';
import { withCrossTabLock } from '@engine/storage/crossTabSync';
import { logDiagnosticEvent } from './crashLogger';
import { scopeStorageKey } from './storageNamespace';
import {
  clearStorageFullKnown,
  isQuotaExceededError,
  reportStorageWriteFailure,
} from './storageProtection';

interface TauriEventHost {
  __TAURI_INTERNALS__?: { invoke?: (cmd: string, args?: Record<string, unknown>) => Promise<unknown> };
  __TAURI__?: {
    core?: { invoke?: (cmd: string, args?: Record<string, unknown>) => Promise<unknown> };
    invoke?: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
  };
}

/** The shell's notification plugin invoke, or null in a browser or non-Tauri host. */
function getTauriNotificationInvoke():
  | ((cmd: string, args?: Record<string, unknown>) => Promise<unknown>)
  | null {
  if (typeof window === 'undefined') return null;
  const host = window as unknown as TauriEventHost;
  if (detectDesktopShellType(host as unknown as DesktopHostLike) !== 'desktop-tauri') return null;
  const internals = host.__TAURI_INTERNALS__;
  if (typeof internals?.invoke === 'function') return internals.invoke.bind(internals);
  const core = host.__TAURI__?.core;
  if (typeof core?.invoke === 'function') return core.invoke.bind(core);
  if (typeof host.__TAURI__?.invoke === 'function') return host.__TAURI__.invoke.bind(host.__TAURI__);
  return null;
}

export type ReminderPermissionState = 'unsupported' | 'default' | 'granted' | 'denied';

/** One reminder to display. A structural shape, not a feature-layer import (layering rule). */
export interface ReminderDeliveryEntry {
  key: string;
  title: string;
  detail: string;
  fireAtIso: string;
}

interface ReminderSnoozeEntry {
  key: string;
  untilIso: string;
}

/** Local opt-in reminder categories. Each is OFF until the keeper turns it on. */
export type ReminderCategory = 'backupCheckIn' | 'withdrawalHold';

export interface ReminderCategorySettings {
  backupCheckIn: boolean;
  withdrawalHold: boolean;
}

export const DEFAULT_REMINDER_CATEGORIES: ReminderCategorySettings = {
  backupCheckIn: false,
  withdrawalHold: false,
};

export interface ReminderPersistedState {
  enabled: boolean;
  snoozes: ReminderSnoozeEntry[];
  deliveredKeys: string[];
  deliveredAt?: Record<string, string>;
  lastRunIso?: string;
  categories?: ReminderCategorySettings;
  categorySnoozes?: Partial<Record<ReminderCategory, string>>;
}

export interface ReminderDeliveryResult {
  delivered: string[];
  /** Entries that were due but intentionally not shown (permission, freeze or already delivered). */
  skipped: number;
  permission: ReminderPermissionState;
}

const STORAGE_KEY = scopeStorageKey('pedigree.reminders.v1');
const DELIVERY_LOCK_NAME = scopeStorageKey('reminders.delivery');

const EMPTY_STATE: ReminderPersistedState = {
  enabled: false,
  snoozes: [],
  deliveredKeys: [],
};

function storageOrNull(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    // Capability probe: blocked localStorage returns null.
    return null;
  }
}

function safeParse(raw: string | null): ReminderPersistedState {
  if (!raw) return { ...EMPTY_STATE };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...EMPTY_STATE };
    const record = parsed as Record<string, unknown>;
    const snoozes = Array.isArray(record.snoozes)
      ? record.snoozes.filter(
          (entry): entry is ReminderSnoozeEntry =>
            !!entry &&
            typeof entry === 'object' &&
            typeof (entry as ReminderSnoozeEntry).key === 'string' &&
            typeof (entry as ReminderSnoozeEntry).untilIso === 'string'
        )
      : [];
    const deliveredKeys = Array.isArray(record.deliveredKeys)
      ? record.deliveredKeys.filter((key): key is string => typeof key === 'string')
      : [];
    const deliveredAt: Record<string, string> = {};
    if (record.deliveredAt && typeof record.deliveredAt === 'object') {
      for (const [key, stamp] of Object.entries(record.deliveredAt as Record<string, unknown>)) {
        if (typeof stamp === 'string' && Number.isFinite(Date.parse(stamp))) deliveredAt[key] = stamp;
      }
    }
    let categories: ReminderCategorySettings | undefined;
    if (record.categories && typeof record.categories === 'object') {
      const rawCategories = record.categories as Record<string, unknown>;
      categories = {
        backupCheckIn: rawCategories.backupCheckIn === true,
        withdrawalHold: rawCategories.withdrawalHold === true,
      };
    }
    const categorySnoozes: Partial<Record<ReminderCategory, string>> = {};
    if (record.categorySnoozes && typeof record.categorySnoozes === 'object') {
      for (const [category, stamp] of Object.entries(
        record.categorySnoozes as Record<string, unknown>
      )) {
        if (
          (category === 'backupCheckIn' || category === 'withdrawalHold') &&
          typeof stamp === 'string' &&
          Number.isFinite(Date.parse(stamp))
        ) {
          categorySnoozes[category] = stamp;
        }
      }
    }
    return {
      enabled: record.enabled === true,
      snoozes,
      deliveredKeys,
      ...(Object.keys(deliveredAt).length > 0 ? { deliveredAt } : {}),
      lastRunIso: typeof record.lastRunIso === 'string' ? record.lastRunIso : undefined,
      ...(categories ? { categories } : {}),
      ...(Object.keys(categorySnoozes).length > 0 ? { categorySnoozes } : {}),
    };
  } catch {
    // A malformed stored value is reset to defaults, but it is recorded: silently forgetting the
    // delivered keys re-fires every reminder that was already shown.
    logDiagnosticEvent({
      level: 'warn',
      category: 'lifecycle',
      message: 'Reminder state could not be parsed; reset to defaults',
    });
    return { ...EMPTY_STATE };
  }
}

/** Reads the persisted reminder state, falling back to defaults on any malformed value. */
export function loadReminderState(): ReminderPersistedState {
  const storage = storageOrNull();
  if (!storage) return { ...EMPTY_STATE };
  try {
    return safeParse(storage.getItem(STORAGE_KEY));
  } catch (err) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'lifecycle',
      message: 'Reminder state could not be read',
      error: err,
    });
    return { ...EMPTY_STATE };
  }
}

function persist(state: ReminderPersistedState): ReminderPersistedState {
  const storage = storageOrNull();
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(state));
      clearStorageFullKnown();
    } catch (err) {
      // Quota/private mode: delivery still works for this session, persistence is best effort.
      if (isQuotaExceededError(err)) reportStorageWriteFailure('save reminder settings', err);
    }
  }
  return state;
}

/** Patch helper that never drops the parts of the state the caller did not touch. */
export function saveReminderState(patch: Partial<ReminderPersistedState>): ReminderPersistedState {
  const current = loadReminderState();
  return persist({ ...current, ...patch });
}

/** Current browser permission, cached state ignored on purpose so the OS stays the source of truth. */
export function getReminderPermissionState(): ReminderPermissionState {
  if (typeof Notification === 'undefined') return 'unsupported';
  const permission = Notification.permission;
  return permission === 'granted' || permission === 'denied' ? permission : 'default';
}

/** Asks the OS once; an unsupported or already-decided host resolves without prompting. */
export async function requestReminderPermission(): Promise<ReminderPermissionState> {
  const shellInvoke = getTauriNotificationInvoke();
  if (shellInvoke) {
    try {
      const alreadyGranted = await shellInvoke('plugin:notification|is_permission_granted');
      if (alreadyGranted === true) return 'granted';
      const next = await shellInvoke('plugin:notification|request_permission');
      if (next === 'granted' || next === 'denied') return next;
      if (next === 'prompt' || next === 'prompt-with-rationale' || next === 'default') {
        return 'default';
      }
    } catch {
      // The shell plugin could not answer; fall through to the browser Notification path.
    }
  }
  if (typeof Notification === 'undefined') return 'unsupported';
  const current = getReminderPermissionState();
  if (current === 'granted' || current === 'denied') return current;
  try {
    const next = await Notification.requestPermission();
    return next === 'granted' || next === 'denied' ? next : 'default';
  } catch {
    // Silent by decision: the caller already reports the resulting 'default' permission as skipped.
    return 'default';
  }
}

/** Turns reminders on/off without forgetting what was already delivered. */
export function setRemindersEnabled(enabled: boolean): ReminderPersistedState {
  return saveReminderState({ enabled });
}

/** Reads the two local reminder categories with the OFF-by-default fallback. */
export function getReminderCategories(state: ReminderPersistedState): ReminderCategorySettings {
  return { ...DEFAULT_REMINDER_CATEGORIES, ...(state.categories ?? {}) };
}

/** One-tap Pause All: stops every reminder from being delivered until turned on again. */
export function pauseAllReminders(): ReminderPersistedState {
  return saveReminderState({ enabled: false });
}

/** Turns one local reminder category on or off. Turning one on also opts reminders in. */
export function setReminderCategoryEnabled(
  category: ReminderCategory,
  enabled: boolean
): ReminderPersistedState {
  const current = loadReminderState();
  const categories = { ...getReminderCategories(current), [category]: enabled };
  return persist({ ...current, categories, ...(enabled ? { enabled: true } : {}) });
}

/** Snoozes one local reminder category until an explicit instant. */
export function snoozeReminderCategory(
  category: ReminderCategory,
  untilIso: string
): ReminderPersistedState {
  if (!Number.isFinite(Date.parse(untilIso))) return loadReminderState();
  const state = loadReminderState();
  return persist({
    ...state,
    categorySnoozes: { ...(state.categorySnoozes ?? {}), [category]: untilIso },
  });
}

/** True while a category snooze is still in force at `nowIso`. */
export function isReminderCategorySnoozed(
  state: ReminderPersistedState,
  category: ReminderCategory,
  nowIso: string
): boolean {
  const untilIso = state.categorySnoozes?.[category];
  if (!untilIso) return false;
  const untilMs = Date.parse(untilIso);
  const nowMs = Date.parse(nowIso);
  return Number.isFinite(untilMs) && Number.isFinite(nowMs) && untilMs > nowMs;
}

/** Snoozes one reminder until an explicit instant; replaces an earlier snooze for the same key. */
export function snoozeReminderEntry(key: string, untilIso: string): ReminderPersistedState {
  if (!key || !Number.isFinite(Date.parse(untilIso))) return loadReminderState();
  const state = loadReminderState();
  const snoozes = state.snoozes.filter((entry) => entry.key !== key);
  snoozes.push({ key, untilIso });
  return persist({ ...state, snoozes });
}

function isFrozen(): boolean {
  try {
    return typeof document !== 'undefined' && document.visibilityState === 'hidden';
  } catch {
    // Capability probe: restricted document defaults to not hidden.
    return false;
  }
}

async function serviceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  try {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
    const container = navigator.serviceWorker as ServiceWorkerContainer | undefined;
    if (!container || typeof container.ready === 'undefined') return null;
    return await container.ready;
  } catch (err) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'lifecycle',
      message: 'Service worker registration unavailable for reminders',
      error: err,
    });
    return null;
  }
}

function pruneDelivered(
  state: ReminderPersistedState,
  entries: readonly ReminderDeliveryEntry[],
  nowIso: string
): { deliveredKeys: string[]; deliveredAt: Record<string, string> } {
  const currentKeys = new Set(entries.map((entry) => entry.key));
  const fallbackAt =
    state.lastRunIso && Number.isFinite(Date.parse(state.lastRunIso)) ? state.lastRunIso : nowIso;
  const deliveredKeys: string[] = [];
  const deliveredAt: Record<string, string> = {};
  for (const key of state.deliveredKeys) {
    if (!currentKeys.has(key)) continue;
    deliveredKeys.push(key);
    const stamp = state.deliveredAt?.[key];
    deliveredAt[key] = stamp && Number.isFinite(Date.parse(stamp)) ? stamp : fallbackAt;
  }
  return { deliveredKeys, deliveredAt };
}

function deliveredStateChanged(
  state: ReminderPersistedState,
  next: { deliveredKeys: string[]; deliveredAt: Record<string, string> }
): boolean {
  return (
    next.deliveredKeys.length !== state.deliveredKeys.length ||
    next.deliveredKeys.some(
      (key, index) =>
        key !== state.deliveredKeys[index] || next.deliveredAt[key] !== state.deliveredAt?.[key]
    )
  );
}

/**
 * Artwork for the notification itself and for the monochrome status-bar badge.
 *
 * Browsers resolve a relative path in `showNotification` against different bases (the document in
 * some, the service worker scope in others), so both URLs are resolved once against
 * `document.baseURI` — which also keeps them correct under the Pages subpath (`/Pedigree/`). A
 * document without a base (or a test stub) simply gets no artwork.
 */
function notificationArtwork(): { icon?: string; badge?: string } {
  try {
    const base = typeof document === 'undefined' ? '' : document.baseURI;
    if (!base) return {};
    return {
      icon: new URL('pedigree-192x192.png', base).href,
      badge: new URL('notification-badge-72x72.png', base).href,
    };
  } catch {
    // Absence is the answer: unreadable reminder schedule map returns empty.
    return {};
  }
}

/**
 * Shows every entry that is due (fire time at or before `nowIso`) and not yet delivered.
 *
 * Never throws: a browser without notifications, a denied permission, a frozen document or a
 * failing `showNotification` all resolve to a result the caller can log.
 */
async function resolveShellReminderPermission(
  shellInvoke: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>
): Promise<ReminderPermissionState> {
  try {
    const granted = await shellInvoke('plugin:notification|is_permission_granted');
    if (typeof granted === 'boolean') return granted ? 'granted' : 'default';
  } catch {
    // Fall back to the browser Notification permission below.
  }
  return getReminderPermissionState();
}

export async function deliverDueReminders(
  entries: readonly ReminderDeliveryEntry[],
  nowIso: string
): Promise<ReminderDeliveryResult> {
  const nowMs = Date.parse(nowIso);
  const shellInvoke = getTauriNotificationInvoke();
  const permission = shellInvoke
    ? await resolveShellReminderPermission(shellInvoke)
    : getReminderPermissionState();
  if (!Number.isFinite(nowMs) || entries.length === 0) {
    return { delivered: [], skipped: 0, permission };
  }

  // One delivery at a time, across calls in this tab and across tabs through the Web Locks API:
  // two tabs showing the same due entry is the duplicate this lock prevents.
  return withCrossTabLock(
    DELIVERY_LOCK_NAME,
    async () => {
      const state = loadReminderState();
      const pruned = pruneDelivered(state, entries, nowIso);
      const delivered = new Set(pruned.deliveredKeys);
      const due = entries.filter((entry) => {
        const fireMs = Date.parse(entry.fireAtIso);
        return Number.isFinite(fireMs) && fireMs <= nowMs && !delivered.has(entry.key);
      });
      if (due.length === 0) {
        if (deliveredStateChanged(state, pruned)) {
          persist({ ...state, deliveredKeys: pruned.deliveredKeys, deliveredAt: pruned.deliveredAt });
        }
        return { delivered: [], skipped: 0, permission };
      }

      if (permission !== 'granted' || !state.enabled || isFrozen()) {
        return { delivered: [], skipped: due.length, permission };
      }

      const registration = shellInvoke ? null : await serviceWorkerRegistration();
      if (!shellInvoke && (!registration || typeof registration.showNotification !== 'function')) {
        return { delivered: [], skipped: due.length, permission };
      }

      // Claim every due key before the first notification is shown, so a reload or another call
      // cannot show the same reminder again while this batch is still being delivered.
      const claimedAt = { ...pruned.deliveredAt };
      const dueKeys = due.map((entry) => entry.key);
      for (const key of dueKeys) claimedAt[key] = nowIso;
      persist({
        ...state,
        deliveredKeys: [...pruned.deliveredKeys, ...dueKeys],
        deliveredAt: claimedAt,
        lastRunIso: nowIso,
      });

      const shown: string[] = [];
      for (const entry of due) {
        try {
          if (shellInvoke) {
            await shellInvoke('plugin:notification|notify', {
              options: {
                title: entry.title,
                body: entry.detail,
              },
            });
          } else if (registration) {
            await registration.showNotification(entry.title, {
              ...notificationArtwork(),
              body: entry.detail,
              tag: entry.key,
              data: { key: entry.key, fireAtIso: entry.fireAtIso },
            });
          }
          shown.push(entry.key);
        } catch (err) {
          // One failing notification must not block the rest of the batch; the reminder that was
          // dropped is released below so the next run can retry it.
          logDiagnosticEvent({
            level: 'warn',
            category: 'lifecycle',
            message: 'A due reminder could not be shown',
            error: err,
          });
        }
      }

      if (shown.length !== due.length) {
        // Release the keys that were not shown; keep exactly what reached the user.
        const shownAt: Record<string, string> = { ...pruned.deliveredAt };
        for (const key of shown) shownAt[key] = claimedAt[key] || nowIso;
        persist({
          ...state,
          deliveredKeys: [...pruned.deliveredKeys, ...shown],
          deliveredAt: shownAt,
          ...(shown.length > 0 ? { lastRunIso: nowIso } : {}),
        });
      }

      return { delivered: shown, skipped: due.length - shown.length, permission };
    },
    {
      diagnosticSink: {
        log: (event) =>
          logDiagnosticEvent({
            level: 'warn',
            category: 'lifecycle',
            message: event.message,
            details: event.context,
          }),
      },
    }
  );
}

/** Clears the persisted state. Tests only. */
export function resetReminderSchedulerForTests(): void {
  const storage = storageOrNull();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
