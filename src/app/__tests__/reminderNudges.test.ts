// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetReminderSchedulerForTests } from '../../storage/reminderScheduler';
import { browserRemindersPort, resetRemindersPort } from '../ports/reminders';
import {
  buildBackupCheckInMessage,
  buildWithdrawalHoldMessage,
  daysSinceIso,
  DEVICE_RELIABILITY_LINE,
  isSafeToSayClear,
} from '../reminderNudges';

beforeEach(() => {
  resetReminderSchedulerForTests();
  resetRemindersPort();
});

afterEach(() => {
  resetReminderSchedulerForTests();
  resetRemindersPort();
  vi.unstubAllGlobals();
});

describe('reminder nudges', () => {
  it('keeps both categories off by default', async () => {
    const { loadReminderState } = await import('../../storage/reminderScheduler');
    const state = loadReminderState();
    expect(state.backupCheckInEnabled).toBe(false);
    expect(state.withdrawalHoldEnabled).toBe(false);
  });

  it('never says "safe" when the clear date is missing', () => {
    const message = buildWithdrawalHoldMessage('Bunny', null);
    expect(message.toLowerCase()).not.toContain('safe');
    expect(message).toContain('Missing clear date');
    expect(isSafeToSayClear(null)).toBe(false);
    expect(isSafeToSayClear('   ')).toBe(false);
    expect(isSafeToSayClear(undefined)).toBe(false);
  });

  it('counts days since the last backup', () => {
    expect(daysSinceIso('2026-03-01T00:00:00.000Z', '2026-03-04T00:00:00.000Z')).toBe(3);
    expect(buildBackupCheckInMessage(3)).toBe("It's been 3 days since your last saved backup file.");
    expect(DEVICE_RELIABILITY_LINE).toContain('best-effort');
  });

  it('snoozes a withdrawal nudge cleanly', async () => {
    vi.stubGlobal('Notification', { permission: 'granted', requestPermission: vi.fn() });
    const showNotification = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { ready: Promise.resolve({ showNotification }) },
    });

    const {
      deliverDueReminders,
      loadReminderState,
      setRemindersEnabled,
      snoozeReminderEntry,
    } = await import('../../storage/reminderScheduler');

    setRemindersEnabled(true);
    const key = 'task-1@2026-03-01#0';
    snoozeReminderEntry(key, '2026-03-02T09:00:00.000Z');

    const result = await browserRemindersPort.runDue({
      nowIso: '2026-03-01T10:00:00.000Z',
      settings: { fireHour: 9, horizonDays: 7, graceDays: 1 },
      tasks: [{ id: 'task-1', title: 'Hold', dueDateIso: '2026-03-01', completed: false }],
    });
    expect(result.delivered).toEqual([]);
    expect(showNotification).not.toHaveBeenCalled();
    expect(loadReminderState().snoozes).toHaveLength(1);
  });
});