/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared today-date hooks: re-read today's date when the clock check returns,
 * and let editable date fields keep following today until the keeper types their own date.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared today-date hooks: re-read the skew-aware date when the load-time clock check returns,
 * and let editable date fields keep a default current until the keeper types their own date.
 */

import { useState, type SetStateAction } from 'react';
import { useConnectivityStatus } from '../app/ports/storageProtection';
import { todayDateIso } from '../domain/models/helpers';

/** Today's local date, re-read whenever the connectivity snapshot records a clock skew. */
export function useTodayDateIso(): string {
  useConnectivityStatus();
  return todayDateIso();
}

/** An editable date that follows the latest default until the keeper enters a date of their own. */
export function useDefaultDateIso(defaultIso: string) {
  const [typed, setTyped] = useState<string | null>(null);
  const set = (next: SetStateAction<string>) =>
    setTyped((prev) => (typeof next === 'function' ? next(prev ?? defaultIso) : next));
  return [typed ?? defaultIso, set, () => setTyped(null)] as const;
}
