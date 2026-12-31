// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  browserRemindersPort,
  buildWithdrawalHoldNudgeMessage,
  resetRemindersPort,
} from '../reminders';
import {
  getReminderCategories,
  resetReminderSchedulerForTests,
} from '../../../storage/reminderScheduler';

const NOW = '2026-03-10T10:00:00.000Z';

beforeEach(() => {
  resetRemindersPort();
  resetReminderSchedulerForTests();
  vi.unstubAllGlobals();
});

afterEach(() => {
  resetRemindersPort();
  resetReminderSchedulerForTests();
  vi.unstubAllGlobals();
});

describe('local reminder nudges', () => {
  it('defaults both reminder categories off', () => {
    const categories = getReminderCategories(browserRemindersPort.loadState());
    expect(categories).toEqual({ backupCheckIn: false, withdrawalHold: false });
  });

  it('never emits "safe" when the withdrawal clear date is missing or unknown', () => {
    const missing = buildWithdrawalHoldNudgeMessage('Bramble', '', NOW);
    const unknown = buildWithdrawalHoldNudgeMessage('Bramble', 'not-a-date', NOW);

    expect(missing).toContain('Missing clear date — HOLD');
    expect(unknown).toContain('Missing clear date — HOLD');
    expect(missing).not.toMatch(/\bsafe\b/i);
    expect(unknown).not.toMatch(/\bsafe\b/i);
  });

  it('suppresses delivery while a category snooze is active', async () => {
    vi.stubGlobal('Notification', { permission: 'granted', requestPermission: vi.fn() });
    const showNotification = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { ready: Promise.resolve({ showNotification }) },
    });
    browserRemindersPort.setCategoryEnabled('backupCheckIn', true);
    browserRemindersPort.snoozeCategory('backupCheckIn', '2026-03-17T10:00:00.000Z');

    const result = await browserRemindersPort.runLocalNudges({
      nowIso: NOW,
      lastBackupAtIso: '2026-03-05T10:00:00.000Z',
    });

    expect(result.delivered).toEqual([]);
    expect(showNotification).not.toHaveBeenCalled();
  });
});
