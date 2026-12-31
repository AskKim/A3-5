// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  browserRemindersPort,
  buildBackupCheckInMessage,
  buildWithdrawalHoldNudgeMessage,
  resetRemindersPort,
} from '../../app/ports/reminders';
import {
  getReminderNudges,
  loadReminderState,
  resetReminderSchedulerForTests,
} from '../reminderScheduler';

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
    expect(getReminderNudges(loadReminderState())).toEqual({
      backupCheckIn: false,
      withdrawalHold: false,
    });
  });

  it('uses the exact messages and never says safe on a missing clear date', () => {
    expect(buildBackupCheckInMessage(5)).toBe(
      "It's been 5 days since your last saved backup file."
    );
    expect(buildWithdrawalHoldNudgeMessage('Bramble', '2026-03-11', NOW)).toBe(
      "Bramble's withdrawal period clears tomorrow — tap to double-check."
    );
    const missing = buildWithdrawalHoldNudgeMessage('Bramble', '', NOW);
    expect(missing).toContain('Missing clear date — HOLD');
    expect(missing).not.toMatch(/\bsafe\b/i);
  });

  it('saves the 7 day snooze and suppresses delivery', async () => {
    vi.stubGlobal('Notification', { permission: 'granted', requestPermission: vi.fn() });
    const showNotification = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { ready: Promise.resolve({ showNotification }) },
    });
    browserRemindersPort.setNudgeCategory('backupCheckIn', true);
    browserRemindersPort.snoozeAllForSevenDays(NOW);

    expect(loadReminderState().nudgesSnoozedUntilIso).toBe('2026-03-17T10:00:00.000Z');
    const result = await browserRemindersPort.runLocalNudges({
      nowIso: NOW,
      lastBackupAtIso: '2026-03-05T10:00:00.000Z',
    });

    expect(result.delivered).toEqual([]);
    expect(showNotification).not.toHaveBeenCalled();
  });
});
