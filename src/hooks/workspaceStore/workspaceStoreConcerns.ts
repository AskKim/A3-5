/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the screen address and the phone's Back button in step with the app's
 * own history stack, including opening and closing an animal profile.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Workspace route history, split out of `useWorkspaceStore` by concern. Owns the route-history
 * refs, the address-bar sync effect, the animal-detail history effects and the priority-0 back
 * handler; returns `stepBack` unchanged.
 */
import { useCallback, useEffect, useRef, useMemo, type Dispatch, type SetStateAction } from 'react';
import type { IPlatformBridge } from '@engine/bridge/index';
import { resolveDeepLinkableRouteName } from '../../domain/deepLinkRoutes';
import { routeHrefFor } from '../../domain/routePaths';
import type { WorkspaceRoute } from './workspaceRoutes';
import { clearSaveFailureNotice } from '../../app/saveFailureNoticeStore';
import { dismissStorageFullBanner } from '../../storage/storageProtection';
import { createLocateConflictsInHerd, createStoreNoticeActions } from './storeNoticeActions';
import { resolveBannerMessage } from './startupSchemaNotice';

export interface WorkspaceRouteHistoryDeps {
  activeBridge: IPlatformBridge;
  route: WorkspaceRoute;
  isLoading: boolean;
  selectedAnimalId: string | null;
  setSelectedAnimalId: (id: string | null) => void;
  setRoute: (route: WorkspaceRoute) => void;
}

export function useWorkspaceRouteHistory(deps: WorkspaceRouteHistoryDeps) {
  const { activeBridge, route, isLoading, selectedAnimalId, setSelectedAnimalId, setRoute } = deps;
  const routeHistoryRef = useRef<WorkspaceRoute[]>([]);
  /**
   * The one route a history step already recorded, so the route-writing effect does not record it
   * twice.
   *
   * A route, not a boolean, on purpose: a boolean is consumed by whichever effect run comes next, so
   * a step whose `setRoute` re-rendered to the same route left it set and the *following* navigation
   * was skipped instead. That is how a keeper's Home visit stopped resetting the stack, and Back from
   * Settings then stepped to Herd. A stale route can only ever skip the route it already recorded.
   */
  const skippedHistoryRouteRef = useRef<WorkspaceRoute | null>(null);

  const addressBarHrefFor = useCallback((target: WorkspaceRoute): string => {
    if (target === 'home' || resolveDeepLinkableRouteName(target)) {
      return routeHrefFor(target, import.meta.env.BASE_URL);
    }
    if (typeof window === 'undefined') return routeHrefFor('home', import.meta.env.BASE_URL);
    return `${window.location.pathname}${window.location.search}`;
  }, []);

  // The address bar may only name a screen a reload can read back. `routeNameFromPathname` reads
  // `DEEP_LINKABLE_ROUTE_NAMES`, so a path written for Tasks or Admin (`/tasks/`, `/admin/`) was a
  // page the build never emits: a reload of it landed on Home with no message. A screen without a
  // published address therefore keeps the address already in the bar (`/`, or the `?route=` alias an
  // installed app opened at); its history entry still carries `pedigreeRoute`, so Back and Forward
  // and `stepBack` keep working exactly as before.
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
      // An animal opened from another screen lands on herd with the animal already selected. The
      // detail effect below pushes the one combined herd and animal entry, so skip this herd entry.
      if (!isWrapped && !(route === 'herd' && selectedAnimalId)) {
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
  }, [activeBridge, route, isLoading, selectedAnimalId, addressBarHrefFor]);

  /** Animal whose detail owns the current history entry, so Back returns to the herd list. */
  const detailHistoryRef = useRef<string | null>(null);
  const detailPopRef = useRef(false);

  // Opening an animal pushes one history entry; Back pops it and lands on the herd list the
  // keeper came from instead of skipping to Home. Switching animals replaces the entry, and
  // closing the detail in-app steps back over it so no dead entry is left behind.
  useEffect(() => {
    if (isLoading || typeof window === 'undefined') return;
    if (activeBridge.getCapabilities().hasNativeBridge) return;
    try {
      if (selectedAnimalId && route === 'herd') {
        if (detailHistoryRef.current === selectedAnimalId) return;
        const state = { pedigreeRoute: 'herd' as WorkspaceRoute, pedigreeAnimalDetail: selectedAnimalId };
        if (detailHistoryRef.current) {
          window.history.replaceState(state, '', addressBarHrefFor('herd'));
        } else {
          window.history.pushState(state, '', addressBarHrefFor('herd'));
        }
        detailHistoryRef.current = selectedAnimalId;
      } else if (!selectedAnimalId && detailHistoryRef.current) {
        const was = detailHistoryRef.current;
        detailHistoryRef.current = null;
        const current = window.history.state as { pedigreeAnimalDetail?: string } | null;
        if (route === 'herd' && current?.pedigreeAnimalDetail === was && !detailPopRef.current) {
          window.history.back();
        }
        detailPopRef.current = false;
      } else if (selectedAnimalId && route !== 'herd') {
        detailHistoryRef.current = null;
      }
    } catch {
      // Ignore history restriction
    }
  }, [activeBridge, selectedAnimalId, route, isLoading, addressBarHrefFor]);

  // Android/native Back closes the animal detail before it steps routes.
  useEffect(() => {
    if (!selectedAnimalId || route !== 'herd') return undefined;
    return activeBridge.registerBackHandler(() => {
      setSelectedAnimalId(null);
      return true;
    }, 5);
  }, [activeBridge, selectedAnimalId, route]);

  useEffect(() => {
    if (typeof window === 'undefined' || activeBridge.getCapabilities().hasNativeBridge) return;
    const onPopState = (event: PopStateEvent) => {
      if (isLoading) return;
      // A fragment-only move (a `#id` link, or a typed hash) is not a route step: the screen stays
      // put and reads the hash itself. Without this, every in-page anchor bounced the keeper back.
      if (!event.state && window.location.hash) return;
      const state = event.state as {
        pedigreeRoute?: WorkspaceRoute;
        pedigreeModal?: boolean;
        pedigreeAnimalDetail?: string;
      } | null;
      if (state && state.pedigreeModal) {
        return;
      }
      const stackTop = routeHistoryRef.current[routeHistoryRef.current.length - 1];
      if (state?.pedigreeAnimalDetail && state.pedigreeRoute === 'herd') {
        // Forward back into an animal detail.
        detailHistoryRef.current = state.pedigreeAnimalDetail;
        detailPopRef.current = true;
        setSelectedAnimalId(state.pedigreeAnimalDetail);
        if (stackTop !== 'herd') {
          skippedHistoryRouteRef.current = 'herd';
          setRoute('herd');
        }
        return;
      }
      if (detailHistoryRef.current && !state?.pedigreeAnimalDetail) {
        // Back out of the detail: stay on the herd list.
        detailHistoryRef.current = null;
        detailPopRef.current = true;
        setSelectedAnimalId(null);
        if (!state?.pedigreeRoute || state.pedigreeRoute === 'herd') {
          if (state?.pedigreeRoute === 'herd' && stackTop !== 'herd') {
            skippedHistoryRouteRef.current = 'herd';
            setRoute('herd');
          }
          return;
        }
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

export interface WorkspaceStoreNoticesDeps {
  errorMessage: string | null;
  startupSchemaNotice: string | null;
  schemaNoticeDismissed: boolean;
  setStatusMessage: Dispatch<SetStateAction<string | null>>;
  setErrorMessage: Dispatch<SetStateAction<string | null>>;
  setImportConflictAlert: Dispatch<
    SetStateAction<{
      message: string;
      speciesNames: string[];
      conflictedCount: number;
    } | null>
  >;
  setActiveSpeciesName: Dispatch<SetStateAction<string>>;
  setSelectedAnimalId: Dispatch<SetStateAction<string | null>>;
  setRequestedHerdConflictNonce: Dispatch<SetStateAction<number>>;
  setRoute: Dispatch<SetStateAction<WorkspaceRoute>>;
  selectSpeciesWorkspace: (speciesName: string, targetRoute?: WorkspaceRoute) => void;
  setSchemaNoticeDismissed: Dispatch<SetStateAction<boolean>>;
}

export function useWorkspaceStoreNotices(deps: WorkspaceStoreNoticesDeps) {
  const {
    errorMessage,
    startupSchemaNotice,
    schemaNoticeDismissed,
    setStatusMessage,
    setErrorMessage,
    setImportConflictAlert,
    setActiveSpeciesName,
    setSelectedAnimalId,
    setRequestedHerdConflictNonce,
    setRoute,
    selectSpeciesWorkspace,
    setSchemaNoticeDismissed,
  } = deps;

  // What the single error/notice banner shows: a live error first, the newer-database warning next,
  // and nothing once that warning is dismissed for this session.
  const bannerMessage = resolveBannerMessage({
    errorMessage,
    schemaNotice: startupSchemaNotice,
    schemaNoticeDismissed,
  });

  const storeNoticeActions = useMemo(
    () =>
      createStoreNoticeActions({
        setStatusMessage,
        setErrorMessage,
        setImportConflictAlert,
        hasVisibleError: Boolean(errorMessage),
        dismissSchemaNotice: () => setSchemaNoticeDismissed(true),
      }),
    [setStatusMessage, setErrorMessage, setImportConflictAlert, errorMessage]
  );
  // Dismissing hides the full-storage banner for this event across reloads; the marker stays.
  // Dismissing any banner also clears the short line at the control that reported the failure.
  const clearErrorMessage = useCallback(() => {
    dismissStorageFullBanner();
    storeNoticeActions.clearErrorMessage();
    clearSaveFailureNotice();
  }, [storeNoticeActions]);
  const locateConflictsInHerd = useMemo(
    () =>
      createLocateConflictsInHerd({
        setActiveSpeciesName,
        clearSelectedAnimal: () => setSelectedAnimalId(null),
        requestHerdConflictView: () => setRequestedHerdConflictNonce((n) => n + 1),
        navigateToHerd: () => setRoute('herd'),
        selectSpeciesWorkspace,
      }),
    [setActiveSpeciesName, setRequestedHerdConflictNonce, setRoute, selectSpeciesWorkspace]
  );

  return { bannerMessage, storeNoticeActions, clearErrorMessage, locateConflictsInHerd };
}


