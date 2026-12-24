/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the browser Back button and the phone's back gesture in step with the screens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Route history: the address-bar writer, the push/back history effects, the popstate listener,
 * `stepBack` and the native back-handler registration, moved from `useWorkspaceStore.ts` unchanged.
 */
import { useCallback, useEffect } from 'react';
import { resolveDeepLinkableRouteName } from '../../domain/deepLinkRoutes';
import { routeHrefFor } from '../../domain/routePaths';
import type { StoreState } from './storeTypes';
import type { WorkspaceRoute } from './workspaceRoutes';

export function useWorkspaceHistory(state: StoreState) {
  const {
    activeBridge,
    route,
    isLoading,
    routeHistoryRef,
    skippedHistoryRouteRef,
    setRoute,
  } = state;

  // The address bar may only name a screen a reload can read back. `routeNameFromPathname` reads
  // `DEEP_LINKABLE_ROUTE_NAMES`, so a path written for Tasks or Admin (`/tasks/`, `/admin/`) was a
  // page the build never emits: a reload of it landed on Home with no message. A screen without a
  // published address therefore keeps the address already in the bar (`/`, or the `?route=` alias an
  // installed app opened at); its history entry still carries `pedigreeRoute`, so Back and Forward
  // and `stepBack` keep working exactly as before.
  const addressBarHrefFor = useCallback((target: WorkspaceRoute): string => {
    if (target === 'home' || resolveDeepLinkableRouteName(target)) {
      return routeHrefFor(target, import.meta.env.BASE_URL);
    }
    if (typeof window === 'undefined') return routeHrefFor('home', import.meta.env.BASE_URL);
    return `${window.location.pathname}${window.location.search}`;
  }, []);

  // Sync WorkspaceRoute steps with browser history (without interfering with ?emergency_reset=true)
  useEffect(() => {
    if (isLoading || typeof window === 'undefined') return;
    const stack = routeHistoryRef.current;
    const isWrapped = activeBridge.getCapabilities().hasNativeBridge;

    const skippedRoute = skippedHistoryRouteRef.current;
    skippedHistoryRouteRef.current = null;
    if (skippedRoute === route) return;

    if (stack.length === 0) {
      stack.push(route);
      if (!isWrapped) {
        try {
          const currentState =
            window.history.state && typeof window.history.state === 'object'
              ? window.history.state
              : {};
          window.history.replaceState(
            { ...currentState, pedigreeRoute: route },
            '',
            // Name the screen on a clean boot, but never drop a deep-link query (`?animalId=`,
            // `?route=`) before startup hydration has read it.
            window.location.search
              ? window.location.href
              : addressBarHrefFor(route)
          );
        } catch {
          // Ignore history restriction
        }
      }
      return;
    }

    if (route === 'home') {
      const alreadyAtHome = stack[stack.length - 1] === 'home';
      routeHistoryRef.current = ['home'];
      if (!alreadyAtHome && !isWrapped) {
        try {
          window.history.pushState(
            { pedigreeRoute: 'home' },
            '',
            addressBarHrefFor('home')
          );
        } catch {
          // Ignore history restriction
        }
      }
      return;
    }

    if (stack[stack.length - 1] !== route) {
      stack.push(route);
      if (stack.length > 50) {
        stack.splice(1, stack.length - 50);
      }
      if (!isWrapped) {
        try {
          window.history.pushState(
          { pedigreeRoute: route },
          '',
          addressBarHrefFor(route)
        );
        } catch {
          // Ignore history restriction
        }
      }
    }
  }, [activeBridge, route, isLoading, addressBarHrefFor]);

  useEffect(() => {
    if (typeof window === 'undefined' || activeBridge.getCapabilities().hasNativeBridge) return;
    const onPopState = (event: PopStateEvent) => {
      if (isLoading) return;
      // A fragment-only move (a `#id` link, or a typed hash) is not a route step: the screen stays
      // put and reads the hash itself. Without this, every in-page anchor bounced the keeper back.
      if (!event.state && window.location.hash) return;
      const state = event.state as { pedigreeRoute?: WorkspaceRoute; pedigreeModal?: boolean } | null;
      if (state && state.pedigreeModal) {
        return;
      }
      const stack = routeHistoryRef.current;
      // If a modal history entry popped back to the already-active route, keep route stack intact
      if (state && state.pedigreeRoute && state.pedigreeRoute === stack[stack.length - 1]) {
        return;
      }
      if (stack.length > 1) {
        stack.pop();
      }
      const nextRoute =
        (state && state.pedigreeRoute) ||
        stack[stack.length - 1] ||
        'home';
      skippedHistoryRouteRef.current = nextRoute;
      setRoute(nextRoute);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [activeBridge, isLoading]);

  // Priority 0 LIFO route step-back handler (modals register at priority >= 5 so they unwind first).
  // Exposed as `goBack` too, so any caller can unwind the same stack the phone's back gesture uses
  // instead of hard-coding a destination screen.
  const stepBack = useCallback((): boolean => {
    if (route === 'home') {
      routeHistoryRef.current = ['home'];
      return false;
    }
    const stack = routeHistoryRef.current;
    if (stack.length > 1) {
      stack.pop();
      const prevRoute = stack[stack.length - 1] || 'home';
      skippedHistoryRouteRef.current = prevRoute;
      setRoute(prevRoute);
      try {
        window.history.replaceState(
          { pedigreeRoute: prevRoute },
          '',
          addressBarHrefFor(prevRoute)
        );
      } catch {
        // Ignore history restriction
      }
      return true;
    }
    routeHistoryRef.current = ['home'];
    skippedHistoryRouteRef.current = 'home';
    setRoute('home');
    try {
      window.history.replaceState(
        { pedigreeRoute: 'home' },
        '',
        addressBarHrefFor('home')
      );
    } catch {
      // Ignore history restriction
    }
    return true;
  }, [route, addressBarHrefFor]);

  useEffect(() => {
    return activeBridge.registerBackHandler(stepBack, 0);
  }, [activeBridge, stepBack]);

  return { stepBack };
}
