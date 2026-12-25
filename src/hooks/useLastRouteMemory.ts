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
import { scopeStorageKey } from '../storage/storageNamespace';

export const LAST_ROUTE_STORAGE_KEY = scopeStorageKey('pedigree:lastRoute');

type RouteStorage = Pick<Storage, 'getItem' | 'setItem'>;

function resolveRouteStorage(): RouteStorage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    // Private-mode or blocked storage: remembering the screen is a convenience, never a loader.
    return null;
  }
}

/**
 * What this launch is, as far as resuming the last screen is concerned.
 *
 * `standalone` is the installed app; `navigationType` is the browser's own word for the launch
 * (`reload`, `back_forward`, `navigate`).
 */
interface RouteRestoreContext {
  standalone: boolean;
  navigationType: string | null;
}

/**
 * Whether this launch may resume the remembered screen.
 *
 * A refresh, a Back/Forward return and an installed app's cold start resume where the keeper was —
 * that is the reason the memory exists. A plain navigation is a deliberate arrival at the site from
 * a link, a message or a bookmark, and opening on a screen left behind earlier reads as the app
 * loading wrong instead of helpfully, so those launches start on the landing screen.
 */
export function restoreRememberedRouteFor(context: RouteRestoreContext): boolean {
  if (context.standalone) return true;
  return context.navigationType === 'reload' || context.navigationType === 'back_forward';
}

function readLaunchContext(): RouteRestoreContext {
  if (typeof window === 'undefined') return { standalone: false, navigationType: null };
  let standalone = false;
  try {
    standalone =
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true ||
      window.matchMedia?.('(display-mode: standalone)').matches === true;
  } catch {
    // Capability probe: matchMedia unavailable in non-DOM or restricted environments.
    standalone = false;
  }
  let navigationType: string | null = null;
  try {
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    navigationType = entry?.type ?? null;
  } catch {
    // Capability probe: PerformanceNavigationTiming unavailable.
    navigationType = null;
  }
  return { standalone, navigationType };
}

/** Reads this launch and answers whether the remembered screen should be restored. */
export function shouldRestoreRememberedRoute(): boolean {
  return restoreRememberedRouteFor(readLaunchContext());
}

/**
 * The screens a reload may restore: the published pages, plus All Species, which has no path of its
 * own but is still where a keeper was. Leaving Home out sent a reload of `/` to the last other
 * screen, so All Species could never survive a refresh and the address bar changed under the user.
 */
function restorableRouteName(value: string | null | undefined): WorkspaceRoute | null {
  const name = (value ?? '').trim();
  if (!name) return null;
  if (name === 'home') return 'home';
  return resolveDeepLinkableRouteName(name);
}

/** Reads the remembered route, ignoring anything this build does not ship. */
export function readRememberedRoute(storage: RouteStorage | null = resolveRouteStorage()): WorkspaceRoute | null {
  if (!storage) return null;
  try {
    return restorableRouteName(storage.getItem(LAST_ROUTE_STORAGE_KEY));
  } catch {
    // Silent by decision: route memory is a convenience, so an unreadable value simply means
    // "start on the landing screen". Nothing is lost, so logging it would only be noise.
    return null;
  }
}

/** Records the current route; a storage failure must never surface to the user. */
export function rememberRoute(
  route: WorkspaceRoute,
  storage: RouteStorage | null = resolveRouteStorage()
): void {
  if (!storage) return;
  const restorable = restorableRouteName(route);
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
