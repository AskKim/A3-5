// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { logDiagnosticEvent } from '../crashLogger';
import {
  deliverDueReminders,
  getReminderPermissionState,
  loadReminderState,
  requestReminderPermission,
  resetReminderSchedulerForTests,
  saveReminderState,
  setRemindersEnabled,
  snoozeReminderEntry,
  type ReminderDeliveryEntry,
} from '../reminderScheduler';

// The scheduler is judged by what it records: the assertion is the diagnostic entry it asks for.
vi.mock('../crashLogger', () => ({ logDiagnosticEvent: vi.fn() }));

const logDiagnosticEventMock = vi.mocked(logDiagnosticEvent);

interface FakeNotificationStatics {
  permission: NotificationPermission;
  requestPermission: ReturnType<typeof vi.fn>;
}

function stubNotification(
  permission: NotificationPermission,
  requestResult: NotificationPermission | Promise<NotificationPermission> = permission
): FakeNotificationStatics {
  const requestPermission = vi.fn(async () => requestResult);
  vi.stubGlobal('Notification', { permission, requestPermission });
  return { permission, requestPermission };
}

function stubServiceWorker(showNotification: ReturnType<typeof vi.fn>): void {
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { ready: Promise.resolve({ showNotification }) },
  });
}

const entry = (key: string, fireAtIso = '2026-03-01T09:00:00.000Z'): ReminderDeliveryEntry => ({
  key,
  title: `Title ${key}`,
  detail: '',
  fireAtIso,
});

const NOW = '2026-03-01T10:00:00.000Z';

beforeEach(() => {
  resetReminderSchedulerForTests();
  vi.unstubAllGlobals();
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: undefined });
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
});

afterEach(() => {
  vi.unstubAllGlobals();
  resetReminderSchedulerForTests();
  logDiagnosticEventMock.mockClear();
});

describe('reminder state persistence', () => {
  it('starts disabled with no history', () => {
    expect(loadReminderState()).toEqual({ enabled: false, backupCheckInEnabled: false, withdrawalHoldEnabled: false, snoozes: [], deliveredKeys: [] });
  });

  it('survives a malformed payload instead of throwing', () => {
    localStorage.setItem('pedigree.reminders.v1', '{not json');
    expect(loadReminderState().enabled).toBe(false);
    localStorage.setItem('pedigree.reminders.v1', '{"enabled":"yes","snoozes":"x"}');
    expect(loadReminderState()).toEqual({ enabled: false, backupCheckInEnabled: false, withdrawalHoldEnabled: false, snoozes: [], deliveredKeys: [] });
  });

  it('persists the opt-in without dropping delivered history', () => {
    saveReminderState({ deliveredKeys: ['a@2026-03-01#0'] });
    expect(setRemindersEnabled(true)).toEqual({
      enabled: true,
      backupCheckInEnabled: false,
      withdrawalHoldEnabled: false,
      snoozes: [],
      deliveredKeys: ['a@2026-03-01#0'],
    });
    expect(loadReminderState().enabled).toBe(true);
  });

  it('replaces a snooze for the same key and ignores unusable input', () => {
    snoozeReminderEntry('a@2026-03-01#0', '2026-03-01T12:00:00.000Z');
    const state = snoozeReminderEntry('a@2026-03-01#0', '2026-03-01T18:00:00.000Z');
    expect(state.snoozes).toEqual([{ key: 'a@2026-03-01#0', untilIso: '2026-03-01T18:00:00.000Z' }]);
    expect(snoozeReminderEntry('', '2026-03-01T18:00:00.000Z').snoozes).toHaveLength(1);
    expect(snoozeReminderEntry('b', 'nonsense').snoozes).toHaveLength(1);
  });
});

describe('reminder permission', () => {
  it('reports unsupported when the browser has no Notification API', () => {
    vi.stubGlobal('Notification', undefined);
    expect(getReminderPermissionState()).toBe('unsupported');
    return expect(requestReminderPermission()).resolves.toBe('unsupported');
  });

  it('maps the OS decision and never prompts twice', async () => {
    const fake = stubNotification('denied');
    expect(getReminderPermissionState()).toBe('denied');
    await expect(requestReminderPermission()).resolves.toBe('denied');
    expect(fake.requestPermission).not.toHaveBeenCalled();
  });

  it('asks once when the decision is still pending', async () => {
    const fake = stubNotification('default', 'granted');
    await expect(requestReminderPermission()).resolves.toBe('granted');
    expect(fake.requestPermission).toHaveBeenCalledTimes(1);
  });
});

describe('reminder delivery through the Windows shell notification plugin', () => {
  it('asks the shell plugin for permission when Notification is undefined', async () => {
    vi.stubGlobal('Notification', undefined);
    const invoke = vi.fn(async (cmd: string) => {
      if (cmd === 'plugin:notification|is_permission_granted') return false;
      if (cmd === 'plugin:notification|request_permission') return 'granted';
      return undefined;
    });
    vi.stubGlobal('__TAURI_INTERNALS__', { invoke });

    await expect(requestReminderPermission()).resolves.toBe('granted');
    expect(invoke).toHaveBeenCalledWith('plugin:notification|request_permission');
  });

  it('delivers due reminders with the shell notification plugin and records them', async () => {
    vi.stubGlobal('Notification', undefined);
    const invoke = vi.fn(async (cmd: string) => {
      if (cmd === 'plugin:notification|is_permission_granted') return true;
      return undefined;
    });
    vi.stubGlobal('__TAURI_INTERNALS__', { invoke });
    setRemindersEnabled(true);

    const result = await deliverDueReminders([entry('shell-due')], NOW);

    expect(result).toEqual({ delivered: ['shell-due'], skipped: 0, permission: 'granted' });
    expect(invoke).toHaveBeenCalledWith('plugin:notification|notify', {
      options: { title: 'Title shell-due', body: '' },
    });
    expect(loadReminderState().deliveredKeys).toEqual(['shell-due']);
  });

  it('keeps the browser unsupported path when there is no shell bridge', async () => {
    vi.stubGlobal('Notification', undefined);
    setRemindersEnabled(true);
    await expect(deliverDueReminders([entry('browser')], NOW)).resolves.toEqual({
      delivered: [],
      skipped: 1,
      permission: 'unsupported',
    });
  });
});

describe('reminder delivery', () => {
  it('is a silent no-op while permission is denied', async () => {
    stubNotification('denied');
    const showNotification = vi.fn();
    stubServiceWorker(showNotification);
    setRemindersEnabled(true);
    const result = await deliverDueReminders([entry('a')], NOW);
    expect(result).toEqual({ delivered: [], skipped: 1, permission: 'denied' });
    expect(showNotification).not.toHaveBeenCalled();
  });

  it('is a silent no-op until the user opts in', async () => {
    stubNotification('granted');
    const showNotification = vi.fn();
    stubServiceWorker(showNotification);
    const result = await deliverDueReminders([entry('a')], NOW);
    expect(result.delivered).toEqual([]);
    expect(showNotification).not.toHaveBeenCalled();
  });

  it('skips delivery while the document is frozen', async () => {
    stubNotification('granted');
    const showNotification = vi.fn();
    stubServiceWorker(showNotification);
    setRemindersEnabled(true);
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    const result = await deliverDueReminders([entry('a')], NOW);
    expect(result.skipped).toBe(1);
    expect(showNotification).not.toHaveBeenCalled();
  });

  it('shows only what is due, then never repeats it', async () => {
    stubNotification('granted');
    const showNotification = vi.fn(async () => undefined);
    stubServiceWorker(showNotification);
    setRemindersEnabled(true);
    const entries = [
      entry('due-1'),
      entry('due-2', '2026-03-01T09:30:00.000Z'),
      entry('later', '2026-03-02T09:00:00.000Z'),
    ];
    const first = await deliverDueReminders(entries, NOW);
    expect(first.delivered).toEqual(['due-1', 'due-2']);
    expect(showNotification).toHaveBeenCalledTimes(2);
    expect(showNotification).toHaveBeenCalledWith('Title due-1', {
      icon: new URL('pedigree-192x192.png', document.baseURI).href,
      badge: new URL('notification-badge-72x72.png', document.baseURI).href,
      body: '',
      tag: 'due-1',
      data: { key: 'due-1', fireAtIso: '2026-03-01T09:00:00.000Z' },
    });
    expect(loadReminderState().deliveredKeys).toEqual(['due-1', 'due-2']);

    const second = await deliverDueReminders(entries, '2026-03-02T10:00:00.000Z');
    expect(second.delivered).toEqual(['later']);
    expect(showNotification).toHaveBeenCalledTimes(3);
  });

  it('shows a due reminder once when two deliveries run at the same time', async () => {
    stubNotification('granted');
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const showNotification = vi.fn(async () => {
      await gate;
    });
    stubServiceWorker(showNotification);
    setRemindersEnabled(true);

    const first = deliverDueReminders([entry('once')], NOW);
    const second = deliverDueReminders([entry('once')], NOW);
    release();
    const [a, b] = await Promise.all([first, second]);

    expect(showNotification).toHaveBeenCalledTimes(1);
    expect(a.delivered).toEqual(['once']);
    expect(b.delivered).toEqual([]);
    expect(loadReminderState().deliveredKeys).toEqual(['once']);
  });

  it('keeps going when one notification fails', async () => {
    stubNotification('granted');
    const showNotification = vi
      .fn()
      .mockRejectedValueOnce(new Error('notification blocked'))
      .mockResolvedValue(undefined);
    stubServiceWorker(showNotification);
    setRemindersEnabled(true);
    const result = await deliverDueReminders([entry('a'), entry('b')], NOW);
    expect(result.delivered).toEqual(['b']);
    expect(result.skipped).toBe(1);
    expect(loadReminderState().deliveredKeys).toEqual(['b']);
  });

  it('keeps an old delivered key past 200 later reminders, so it cannot re-fire', async () => {
    stubNotification('granted');
    const showNotification = vi.fn(async () => undefined);
    stubServiceWorker(showNotification);
    setRemindersEnabled(true);
    const oldKey = 'oldest@2026-03-01#0';
    const deliveredKeys = [oldKey, ...Array.from({ length: 249 }, (_, index) => `recent-${index}`)];
    const deliveredAt = Object.fromEntries(deliveredKeys.map((key) => [key, NOW]));
    saveReminderState({ deliveredKeys, deliveredAt });
    const nextKey = 'newer@2026-03-01#0';
    const entries = [...deliveredKeys.map((key) => entry(key)), entry(nextKey)];

    const result = await deliverDueReminders(entries, NOW);

    expect(result.delivered).toEqual([nextKey]);
    expect(showNotification).toHaveBeenCalledTimes(1);
    expect(loadReminderState().deliveredKeys).toContain(oldKey);
    expect(loadReminderState().deliveredKeys).toHaveLength(251);
  });

  it('prunes delivered keys that are absent from the current schedule', async () => {
    stubNotification('granted');
    stubServiceWorker(vi.fn(async () => undefined));
    setRemindersEnabled(true);
    saveReminderState({
      deliveredKeys: ['stale', 'still-scheduled'],
      deliveredAt: { stale: '2026-02-01T10:00:00.000Z', 'still-scheduled': NOW },
    });

    const result = await deliverDueReminders(
      [entry('still-scheduled', '2026-03-02T09:00:00.000Z'), entry('new-due')],
      NOW
    );

    expect(result.delivered).toEqual(['new-due']);
    expect(loadReminderState().deliveredKeys).toEqual(['still-scheduled', 'new-due']);
    expect(loadReminderState().deliveredAt?.['new-due']).toBe(NOW);
  });

  it('reports nothing delivered when the service worker is unavailable', async () => {
    stubNotification('granted');
    setRemindersEnabled(true);
    const result = await deliverDueReminders([entry('a')], NOW);
    expect(result).toEqual({ delivered: [], skipped: 1, permission: 'granted' });
  });
});

describe('reminder failure reporting', () => {
  it('records the reminder that a failing showNotification dropped', async () => {
    stubNotification('granted');
    stubServiceWorker(vi.fn().mockRejectedValue(new Error('notification blocked')));
    setRemindersEnabled(true);

    const result = await deliverDueReminders([entry('a')], NOW);

    expect(result).toEqual({ delivered: [], skipped: 1, permission: 'granted' });
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        category: 'lifecycle',
        message: 'A due reminder could not be shown',
      })
    );
  });

  it('records a registration that never becomes ready', async () => {
    stubNotification('granted');
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { ready: Promise.reject(new Error('no active worker')) },
    });
    setRemindersEnabled(true);

    const result = await deliverDueReminders([entry('a')], NOW);

    expect(result.skipped).toBe(1);
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: 'Service worker registration unavailable for reminders',
      })
    );
  });

  it('records a stored state that could not be parsed', () => {
    localStorage.setItem('pedigree.reminders.v1', '{not json');

    expect(loadReminderState()).toEqual({ enabled: false, backupCheckInEnabled: false, withdrawalHoldEnabled: false, snoozes: [], deliveredKeys: [] });
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: 'Reminder state could not be parsed; reset to defaults',
      })
    );
  });
});
