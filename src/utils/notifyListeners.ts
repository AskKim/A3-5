/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Calls each listener in a subscriber set when a small store changes.
 * PART 2 — FOR AI / DEVELOPERS: Shared subscription-notification helper for the small app stores;
 * the caller owns the Set and passes it in.
 */
export function notifyListeners(listeners: ReadonlySet<() => void>): void {
  for (const listener of listeners) listener();
}
