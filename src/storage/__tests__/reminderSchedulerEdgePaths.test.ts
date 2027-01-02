// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reminder settings survive a blocked browser store, a bad date or an old
 * delivered key, and the desktop shell can report notification permission through either of its
 * bridge shapes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Storage failure paths, invalid inputs and the Tauri invoke variants of
 * `src/storage/reminderScheduler.ts`.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deliverDueReminders,
  loadReminderState,
  resetReminderSchedulerForTests,
  saveReminderState,
  setRemindersEnabled,
  type ReminderDeliveryEntry,
} from '../reminderScheduler';
import { logDiagnosticEvent } from '../crashLogger';

vi.mock('../crashLogger', () => ({ logDiagnosticEvent: vi.fn() }));

const logMock = vi.mocked(logDiagnosticEvent);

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
  vi.restoreAllMocks();
  logMock.mockClear();
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: undefined });
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
});

afterEach(() => {
  resetReminderSchedulerForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('reminder state storage failures', () => {
  it('reads defaults when the browser store is missing', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(loadReminderState()).toEqual({ enabled: false, backupCheckInEnabled: false, withdrawalHoldEnabled: false, snoozes: [], deliveredKeys: [] });
    expect(setRemindersEnabled(true).enabled).toBe(true);
    expect(() => resetReminderSchedulerForTests()).not.toThrow();
  });

  it('logs and returns defaults when reading the reminder key throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });

    expect(loadReminderState()).toEqual({ enabled: false, backupCheckInEnabled: false, withdrawalHoldEnabled: false, snoozes: [], deliveredKeys: [] });
    expect(logMock).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'warn', message: 'Reminder state could not be read' })
    );
  });

  it('treats null or array payloads as empty state', () => {
    localStorage.setItem('pedigree.reminders.v1', 'null');
    expect(loadReminderState()).toEqual({ enabled: false, backupCheckInEnabled: false, withdrawalHoldEnabled: false, snoozes: [], deliveredKeys: [] });
    localStorage.setItem('pedigree.reminders.v1', '[]');
    expect(loadReminderState()).toEqual({ enabled: false, backupCheckInEnabled: false, withdrawalHoldEnabled: false, snoozes: [], deliveredKeys: [] });
  });

  it('reports a quota refusal on save but keeps the in-session state', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota full', 'QuotaExceededError');
    });

    const result = setRemindersEnabled(true);
    expect(result.enabled).toBe(true);
    expect(result.snoozes).toEqual([]);
  });

  it('ignores a non-quota storage write failure', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage disabled');
    });

    expect(setRemindersEnabled(true).enabled).toBe(true);
  });
});

describe('deliverDueReminders input guards', () => {
  it('returns an empty result for an unparseable timestamp and an empty list', async () => {
    await expect(deliverDueReminders([entry('a')], 'not-a-date')).resolves.toEqual({
      delivered: [],
      skipped: 0,
      permission: 'unsupported',
    });
    await expect(deliverDueReminders([], NOW)).resolves.toEqual({
      delivered: [],
      skipped: 0,
      permission: 'unsupported',
    });
  });

  it('prunes delivered keys that no longer belong to the entry list', async () => {
    saveReminderState({ deliveredKeys: ['gone@2026-03-01#0'] });

    const result = await deliverDueReminders([entry('future', '2026-04-01T09:00:00.000Z')], NOW);

    expect(result.delivered).toEqual([]);
    expect(loadReminderState().deliveredKeys).toEqual([]);
  });

  it('skips a due entry while reminders are disabled', async () => {
    vi.stubGlobal('Notification', { permission: 'granted', requestPermission: vi.fn() });

    const result = await deliverDueReminders([entry('due')], NOW);

    expect(result).toEqual({ delivered: [], skipped: 1, permission: 'granted' });
  });
});

describe('Tauri notification bridge shapes', () => {
  it('uses __TAURI__.core.invoke when no internals bridge exists', async () => {
    vi.stubGlobal('Notification', undefined);
    const invoke = vi.fn(async (cmd: string) => {
      if (cmd === 'plugin:notification|is_permission_granted') return true;
      return undefined;
    });
    (window as unknown as { __TAURI__?: unknown }).__TAURI__ = { core: { invoke } };
    saveReminderState({ enabled: true });
    try {
      const result = await deliverDueReminders([entry('core-invoke')], NOW);
      expect(result.permission).toBe('granted');
      expect(result.delivered).toEqual(['core-invoke']);
    } finally {
      delete (window as unknown as { __TAURI__?: unknown }).__TAURI__;
    }
  });

  it('uses __TAURI__.invoke and falls back to browser permission when the answer is not boolean', async () => {
    vi.stubGlobal('Notification', undefined);
    const invoke = vi.fn(async (cmd: string) => {
      if (cmd === 'plugin:notification|is_permission_granted') return 'yes';
      return undefined;
    });
    (window as unknown as { __TAURI__?: unknown }).__TAURI__ = { invoke };
    try {
      const result = await deliverDueReminders([entry('flat-invoke')], NOW);
      expect(invoke).toHaveBeenCalledWith('plugin:notification|is_permission_granted');
      expect(result.permission).toBe('unsupported');
    } finally {
      delete (window as unknown as { __TAURI__?: unknown }).__TAURI__;
    }
  });
});
