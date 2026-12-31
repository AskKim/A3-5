/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two optional local reminder toggles, both off until you turn them on, with Pause All and Snooze 7 days.
 * PART 2 — FOR AI / DEVELOPERS: Settings reminders block; reads and writes the reminders port on demand.
 */
import { useState } from 'react';
import { useRemindersPort, type ReminderNudgeCategory } from '@app/ports/reminders';
import { CLASSES } from './settingsClasses';

const OFF = { backupCheckIn: false, withdrawalHold: false };

export default function LocalRemindersPanel() {
  const port = useRemindersPort();
  const [state, setState] = useState(() => port.loadState());
  const nudges = state.nudges ?? OFF;

  const toggle = (category: ReminderNudgeCategory, enabled: boolean) => {
    setState(port.setNudgeCategory(category, enabled));
  };

  return (
    <div className={`space-y-3 ${CLASSES.f} pt-4 text-xs`}>
      <h3 className={`text-xs ${CLASSES.l}`}>Local reminders</h3>
      <div className={`p-4 ${CLASSES.j} border ${CLASSES.S}`}>
        <label className={`flex ${CLASSES.m} gap-3 min-h-[44px] cursor-pointer`}>
          <span className="min-w-0">
            <span className={`block ${CLASSES.c}`}>Backup check-in</span>
            <span className={`block text-xs ${CLASSES.r}`}>
              It&apos;s been [X] days since your last saved backup file.
            </span>
          </span>
          <input
            type="checkbox"
            checked={nudges.backupCheckIn}
            onChange={(event) => toggle('backupCheckIn', event.target.checked)}
            className="min-h-[44px] min-w-[44px] shrink-0 accent-[var(--workspace-sage)]"
          />
        </label>

        <label className={`flex ${CLASSES.m} gap-3 min-h-[44px] cursor-pointer mt-2`}>
          <span className="min-w-0">
            <span className={`block ${CLASSES.c}`}>Withdrawal HOLD ending soon</span>
            <span className={`block text-xs ${CLASSES.r}`}>
              [Name]&apos;s withdrawal period clears tomorrow — tap to double-check.
            </span>
          </span>
          <input
            type="checkbox"
            checked={nudges.withdrawalHold}
            onChange={(event) => toggle('withdrawalHold', event.target.checked)}
            className="min-h-[44px] min-w-[44px] shrink-0 accent-[var(--workspace-sage)]"
          />
        </label>

        <p className={`mt-2 text-xs ${CLASSES.r}`}>
          Reminders only fire while the device is on and the app is open, because delivery depends
          on the device.
        </p>

        <div className={`mt-3 flex flex-wrap ${CLASSES.v} gap-2`}>
          <button
            type="button"
            onClick={() => setState(port.pauseAll())}
            className={`min-h-[44px] px-3.5 py-1.5 ${CLASSES.L} border ${CLASSES.o} font-semibold ${CLASSES.g}`}
          >
            Pause All
          </button>
          <button
            type="button"
            onClick={() => setState(port.snoozeAllForSevenDays())}
            className={`min-h-[44px] px-3.5 py-1.5 ${CLASSES.L} border ${CLASSES.o} font-semibold ${CLASSES.g}`}
          >
            Snooze 7 days
          </button>
        </div>
      </div>
    </div>
  );
}
