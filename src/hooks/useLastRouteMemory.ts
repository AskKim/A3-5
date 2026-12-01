/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app remembers which screen you were on, so a reload puts you back there
 * instead of on All Species. Share links still win while they are being followed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Last-route memory (`src/hooks/useLastRouteMemory.ts`).
 *
 * `useStartupHydration` deliberately strips `?route=` from the address bar after it has been
 * honoured — the query is a hint from an app shortcut, share target or QR link, and leaving it there
 * would make every later refresh re-open that screen. That cleanup also erased the only record of
 * where the user was, so a mid-workflow reload dropped them on the landing screen. This module keeps
 * the screen in `localStorage` instead: no URL rewrite, no share-link leakage, and a reload returns
 * to the last visited workspace route. Anything that is not a deep-linkable route is ignored on read,
 * so a stale or hand-edited value cannot route the app somewhere it does not ship.
 */
import { useEffect } from 'react';
import { resolveDeepLinkableRouteName } from '../domain/deepLinkRoutes';
import type { WorkspaceRoute } from './workspaceStore/workspaceRoutes';

export const LAST_ROUTE_STORAGE_KEY = 'pedigree:lastRoute';

type RouteStorage = Pick<Storage, 'getItem' | 'setItem'>;

function resolveStorage(): RouteStorage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    // Private-mode or blocked storage: remembering the screen is a convenience, never a loader.
    return null;
  }
}

/** Reads the remembered route, ignoring anything this build does not ship. */
export function readRememberedRoute(storage: RouteStorage | null = resolveStorage()): WorkspaceRoute | null {
  if (!storage) return null;
  try {
    return resolveDeepLinkableRouteName(storage.getItem(LAST_ROUTE_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Records the current route; a storage failure must never surface to the user. */
export function rememberRoute(
  route: WorkspaceRoute,
  storage: RouteStorage | null = resolveStorage()
): void {
  if (!storage) return;
  const restorable = resolveDeepLinkableRouteName(route);
  if (!restorable) return;
  try {
    storage.setItem(LAST_ROUTE_STORAGE_KEY, restorable);
  } catch {
    // Quota or blocked storage: the convenience is lost, the session is not.
  }
}

/** Keeps `localStorage` in step with the route the shell is rendering. */
export function useLastRouteMemory(route: WorkspaceRoute): void {
  useEffect(() => {
    rememberRoute(route);
  }, [route]);
}
