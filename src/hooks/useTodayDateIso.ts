/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps a screen's "today" in step with the local calendar day after midnight.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Re-renders when the local date changes, with a timer set to the next local midnight and a
 * `visibilitychange` check for a tab that wakes after its timer was throttled.
 */

import { useEffect, useState } from 'react';
import { nowEpochMs, todayDateIso } from '../domain/models';

function msUntilNextLocalMidnight(nowMs = nowEpochMs()): number {
  const now = new Date(nowMs);
  const midnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  return Math.max(1000, midnight.getTime() - nowMs + 50);
}

export function useTodayDateIso(): string {
  const [todayIso, setTodayIso] = useState(todayDateIso);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const sync = () => {
      setTodayIso((current) => {
        const next = todayDateIso();
        return next === current ? current : next;
      });
      schedule();
    };
    const schedule = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(sync, msUntilNextLocalMidnight());
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') sync();
    };

    schedule();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return todayIso;
}
