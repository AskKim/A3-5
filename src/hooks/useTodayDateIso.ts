/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared today-date hooks. They keep "today" current after midnight, after
 * the clock check returns, and let editable date fields keep following today until edited.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `useTodayDateIso` re-renders when the local date changes: a timer set to the next local midnight,
 * a `visibilitychange` check for a tab that wakes after throttling, and the connectivity snapshot
 * for a load-time clock-skew change. `useDefaultDateIso` keeps a default current until edited.
 */

import { useEffect, useState, type SetStateAction } from 'react';
import { useConnectivityStatus } from '../app/ports/storageProtection';
import { todayDateIso } from '../domain/models';

function msToNextMidnight(): number {
  const now = Date.now();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return midnight.getTime() - now + 50;
}

/** Today's local date, refreshed at local midnight, on tab visibility, and on a clock-skew change. */
export function useTodayDateIso(): string {
  useConnectivityStatus();
  const [todayIso, setTodayIso] = useState(todayDateIso);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const sync = () => {
      clearTimeout(timer);
      if (!document.hidden) setTodayIso(todayDateIso());
      timer = setTimeout(sync, msToNextMidnight());
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  return todayIso;
}

/** An editable date that follows the latest default until the keeper enters a date of their own. */
export function useDefaultDateIso(defaultIso: string) {
  const [typed, setTyped] = useState<string | null>(null);
  const set = (next: SetStateAction<string>) =>
    setTyped((prev) => (typeof next === 'function' ? next(prev ?? defaultIso) : next));
  return [typed ?? defaultIso, set, () => setTyped(null)] as const;
}
