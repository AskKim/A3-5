/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shares live overdue and due-today chore counts across species with the
 * species switcher bar so it updates immediately whenever a task is added or completed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Tiny external store mirroring `saveFailureNoticeStore.ts`, used so `useWorkspaceStore` can
 * publish memoized `computeDueCountsBySpecies` output to `ActiveSpeciesSwitcher` via
 * `useSyncExternalStore` without editing the boot-locked `src/App.tsx`.
 */

import type { SpeciesDueSummary } from '../domain/speciesDueCounts';

type DueMap = Readonly<Record<string, SpeciesDueSummary>>;
const EMPTY: DueMap = Object.freeze({});
let current: DueMap = EMPTY;
const listeners = new Set<() => void>();

const same = (a: DueMap, b: DueMap) => {
  if (a === b) return true;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((k) => {
    const l = a[k];
    const r = b[k];
    return !!r && l.dueToday === r.dueToday && l.overdue === r.overdue && l.totalAttention === r.totalAttention;
  });
};

export function subscribeSpeciesDueCounts(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Current memoized counts map; stable reference until values actually change. */
export function getSpeciesDueCounts(): DueMap {
  return current;
}

/** Publishes updated per-species due counts only when a count changed. */
export function publishSpeciesDueCounts(next: DueMap): void {
  if (same(current, next)) return;
  current = Object.keys(next).length === 0 ? EMPTY : next;
  listeners.forEach((l) => l());
}

/** Resets the store to empty. Test seam so one test cannot leak into the next. */
export function resetSpeciesDueCountsForTests(): void {
  current = EMPTY;
  listeners.clear();
}
