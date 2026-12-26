/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The route-driven shell effects: the Google Calendar auth listener and the sync outbox hydration/release.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useWorkspaceShellEffects` by concern. The calendar listener starts only in
 * `google_calendar` delivery mode and never imports the client in `ics` mode; the outbox is
 * hydrated only on the routes that render it (`dashboard`, `importExport`) and released on others.
 */
import { useEffect } from 'react';
import { logDiagnosticEvent } from '../../storage/crashLogger';
import {
  subscribeOAuthRedirect,
  type NativeOAuthRedirectResult,
} from '../../app/ports/oauthRedirect';
import { loadPedigreeCalendarClient } from './slicePorts';
import type { WorkspaceShellEffectsDeps } from './workspaceShellEffectsDeps';
import type { WorkspaceRoute } from './workspaceRoutes';

/** Direct Google Calendar mode is the only mode that starts the auth listener. */
export function shouldTrackGoogleCalendar(deliveryMode: string | null | undefined): boolean {
  return deliveryMode === 'google_calendar';
}

export function useWorkspaceShellCalendarEffect(deps: WorkspaceShellEffectsDeps): void {
  const {
    snapshot,
    setStatusMessage,
    setGoogleAuthConnected,
    setGoogleUserEmail,
  } = deps;

  // Monitor Google Calendar auth state only when direct Google Calendar mode is enabled
  const calendarDeliveryMode = snapshot?.settings.calendarSync?.deliveryMode;
  useEffect(() => {
    if (!shouldTrackGoogleCalendar(calendarDeliveryMode)) {
      setGoogleAuthConnected(false);
      setGoogleUserEmail(null);
      return;
    }
    let cancelled = false;
    // No-Firebase sign-in: this page is either coming back from Google's consent screen (finish the
    // PKCE exchange, which leaves the token in memory) or not, in which case there is nothing to do.
    // The Android wrapper delivers that result through the OAuth redirect port instead of a URL.
    // A silent retry that Google refused is not an error: the next press of Connect opens the screen.
    const finishCalendarOAuthCallback = (nativeResult?: NativeOAuthRedirectResult) => {
      void loadPedigreeCalendarClient()
        .then(async ({ consumeGoogleCalendarOAuthCallback }) => {
          const result = await consumeGoogleCalendarOAuthCallback(nativeResult);
          if (cancelled || !result.handled) return;
          if (result.needsInteraction) {
            setStatusMessage('Google Calendar: reconnect');
            return;
          }
          if (result.error) {
            setGoogleAuthConnected(false);
            logDiagnosticEvent({ level: 'warn', category: 'runtime', message: result.error });
            setStatusMessage('Google Calendar did not connect. Try connecting again.');
            return;
          }
          if (!result.user) return;
          setGoogleAuthConnected(true);
          setGoogleUserEmail(result.user.email || result.user.displayName || 'Google Account');
        })
        .catch(() => {
          // Deliberately silent: no callback in the URL is the normal case, not an error.
        });
    };
    finishCalendarOAuthCallback();
    const stopOAuth = subscribeOAuthRedirect(finishCalendarOAuthCallback);
    return () => {
      cancelled = true;
      stopOAuth();
    };
  }, [calendarDeliveryMode, setGoogleAuthConnected, setGoogleUserEmail, setStatusMessage]);
}

/** Only the screens that show the outbox pay for loading it. */
export function usesSyncOperationsRoute(route: WorkspaceRoute): boolean {
  return route === 'importExport' || route === 'dashboard';
}

export function useWorkspaceShellOutboxEffect(deps: WorkspaceShellEffectsDeps): void {
  const {
    route,
    isLoading,
    syncOperationsRef,
    syncOperationsHydratedRef,
    setSyncOperations,
    loadSyncOperationsFromIdbAndIndex,
  } = deps;

  // Hydrate full syncOperations array only on routes that render sync/outbox UI; release on other routes
  const isSyncOperationsRoute = usesSyncOperationsRoute(route);
  useEffect(() => {
    if (isLoading) return;
    if (!isSyncOperationsRoute) {
      syncOperationsHydratedRef.current = false;
      syncOperationsRef.current = [];
      setSyncOperations((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    let active = true;
    syncOperationsHydratedRef.current = true;
    void loadSyncOperationsFromIdbAndIndex()
      .then((ops) => {
        if (!active || !syncOperationsHydratedRef.current) return;
        syncOperationsRef.current = ops;
        setSyncOperations(ops);
      })
      .catch(() => {
        // Non-fatal; outbox remains safely in IndexedDB
      });
    return () => {
      active = false;
    };
  }, [
    isLoading,
    isSyncOperationsRoute,
    loadSyncOperationsFromIdbAndIndex,
    setSyncOperations,
    syncOperationsHydratedRef,
    syncOperationsRef,
  ]);
}
