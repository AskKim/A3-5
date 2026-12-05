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

import { logDiagnosticEvent } from './crashLogger';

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

export interface ReminderPersistedState {
  enabled: boolean;
  snoozes: ReminderSnoozeEntry[];
  deliveredKeys: string[];
  lastRunIso?: string;
}

export interface ReminderDeliveryResult {
  delivered: string[];
  /** Entries that were due but intentionally not shown (permission, freeze or already delivered). */
  skipped: number;
  permission: ReminderPermissionState;
}

const STORAGE_KEY = 'pedigree.reminders.v1';
const MAX_DELIVERED_KEYS = 200;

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
    return {
      enabled: record.enabled === true,
      snoozes,
      deliveredKeys,
      lastRunIso: typeof record.lastRunIso === 'string' ? record.lastRunIso : undefined,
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
    } catch {
      // Quota/private mode: delivery still works for this session, persistence is best effort.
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

function capDelivered(keys: string[]): string[] {
  return keys.length > MAX_DELIVERED_KEYS ? keys.slice(keys.length - MAX_DELIVERED_KEYS) : keys;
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
export async function deliverDueReminders(
  entries: readonly ReminderDeliveryEntry[],
  nowIso: string
): Promise<ReminderDeliveryResult> {
  const nowMs = Date.parse(nowIso);
  const permission = getReminderPermissionState();
  if (!Number.isFinite(nowMs) || entries.length === 0) {
    return { delivered: [], skipped: 0, permission };
  }

  const state = loadReminderState();
  const delivered = new Set(state.deliveredKeys);
  const due = entries.filter((entry) => {
    const fireMs = Date.parse(entry.fireAtIso);
    return Number.isFinite(fireMs) && fireMs <= nowMs && !delivered.has(entry.key);
  });
  if (due.length === 0) return { delivered: [], skipped: 0, permission };

  if (permission !== 'granted' || !state.enabled || isFrozen()) {
    return { delivered: [], skipped: due.length, permission };
  }

  const registration = await serviceWorkerRegistration();
  if (!registration || typeof registration.showNotification !== 'function') {
    return { delivered: [], skipped: due.length, permission };
  }

  const shown: string[] = [];
  for (const entry of due) {
    try {
      await registration.showNotification(entry.title, {
        ...notificationArtwork(),
        body: entry.detail,
        tag: entry.key,
        data: { key: entry.key, fireAtIso: entry.fireAtIso },
      });
      shown.push(entry.key);
    } catch (err) {
      // One failing notification must not block the rest of the batch — and the reminder that was
      // dropped is recorded, because nothing else in the app knows it never reached the user.
      logDiagnosticEvent({
        level: 'warn',
        category: 'lifecycle',
        message: 'A due reminder could not be shown',
        error: err,
      });
    }
  }

  if (shown.length > 0) {
    persist({
      ...state,
      deliveredKeys: capDelivered([...state.deliveredKeys, ...shown]),
      lastRunIso: nowIso,
    });
  }

  return { delivered: shown, skipped: due.length - shown.length, permission };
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
