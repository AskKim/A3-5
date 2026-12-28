/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The small things the app keeps in step while you use it — the theme colours,
 * the calendar connection, the outbox list only on the screens that show it, the route the diagnostic
 * log records, and the banner that clears itself after five seconds.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Workspace shell effects (Q7), extracted from `useWorkspaceStore` as one hook because each effect is
 * a dozen lines and they share the same "react to one piece of store state" shape.
 *
 * The two rules a refactor can silently break, and the reason this file exists as one unit:
 * 1. The Google Calendar auth listener is only started in `google_calendar` delivery mode. In `ics`
 *    mode the hook must clear the connection state and never import the client.
 * 2. The sync outbox is hydrated only on the routes that render it (`dashboard`, `importExport`) and
 *    released on every other route, so a long outbox cannot sit in memory on the herd screens.
 *
 * The calendar and outbox effects live in `workspaceShellCalendarEffect.ts` and
 * `workspaceShellOutboxEffect.ts`; this file keeps the route, theme and status-banner effects in
 * their original order.
 */
import { useEffect, useRef } from 'react';
import { isInterruptedActionNotice } from '../../domain/interruptedActionNotice';
import { loadPendingKeeperAction } from './pendingKeeperActionLazy';
import { resolveThemeCssVariables } from '../../domain/themePalette';
import { applyPrivacyBlurToDocument, loadDisplayPrefs } from '../../domain/displayPrefs';
import { setCurrentDiagnosticRoute } from '../../storage/crashLogger';
import {
  DISPLAY_PREFS_CHANGE_EVENT,
  applyDisplayPrefsToDocument,
  getScopedDisplayPrefsStorageKey,
  readDisplayPrefs,
} from '../../storage/displayPrefsStorage';
import { syncThemeColorMeta } from '../../storage/themeColorSync';
import { STATUS_MESSAGE_DURATION_MS } from '@utils/timingConstants';
import type { WorkspaceShellEffectsDeps } from './workspaceShellEffectsDeps';
import {
  useWorkspaceShellCalendarEffect,
  useWorkspaceShellOutboxEffect,
} from './workspaceShellEffectsUnits';

// Apply the saved Privacy Blur display pref as soon as the shell loads; visual only.
applyPrivacyBlurToDocument(loadDisplayPrefs().privacyBlur);

export type { WorkspaceShellEffectsDeps } from './workspaceShellEffectsDeps';
export {
  shouldTrackGoogleCalendar,
  usesSyncOperationsRoute,
} from './workspaceShellEffectsUnits';

export function useWorkspaceShellEffects(deps: WorkspaceShellEffectsDeps): void {
  const { route, snapshot, statusMessage, statusMessageId, setStatusMessage } = deps;

  // Sync active route into diagnostic logger
  useEffect(() => {
    setCurrentDiagnosticRoute(route);
  }, [route]);

  useWorkspaceShellCalendarEffect(deps);
  useWorkspaceShellOutboxEffect(deps);

  // Sync light/dark class, resolved warm/custom CSS variables, and display readability prefs on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (!snapshot) {
      const initialPrefs = readDisplayPrefs();
      if (initialPrefs.barnSunlight) {
        root.classList.remove('dark');
      }
      applyDisplayPrefsToDocument(initialPrefs, document);
      return;
    }
    const vars = resolveThemeCssVariables(
      snapshot.settings.themeMode,
      snapshot.settings.customColors
    );
    for (const [prop, val] of Object.entries(vars)) {
      root.style.setProperty(prop, val);
    }
    const applyDisplayAndChrome = () => {
      const displayPrefs = readDisplayPrefs();
      // Pause `.dark` while Barn Sunlight is ON so `dark:*` utilities never paint pale ink on white paper.
      root.classList.toggle('dark', snapshot.settings.themeMode === 'dark' && !displayPrefs.barnSunlight);
      // Restore the mode's theme-color first; applyDisplayPrefsToDocument overrides to white when Sunlight is ON.
      syncThemeColorMeta(snapshot.settings.themeMode);
      applyDisplayPrefsToDocument(displayPrefs, document);
    };
    applyDisplayAndChrome();
    const prefsKey = getScopedDisplayPrefsStorageKey();
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === prefsKey) {
        applyDisplayAndChrome();
      }
    };
    window.addEventListener(DISPLAY_PREFS_CHANGE_EVENT, applyDisplayAndChrome);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(DISPLAY_PREFS_CHANGE_EVENT, applyDisplayAndChrome);
      window.removeEventListener('storage', handleStorage);
    };
  }, [snapshot]);

  const statusMessageRef = useRef<string | null>(null);

  // Auto-clear transient status banner after 5s. A repeated identical notice gets a new id,
  // so it restarts this timer instead of inheriting the first notice's remaining time.
  useEffect(() => {
    const previous = statusMessageRef.current;
    statusMessageRef.current = statusMessage;
    if (!statusMessage) {
      // The interrupted-action line was dismissed: clear its pending-action mark.
      if (isInterruptedActionNotice(previous)) {
        void loadPendingKeeperAction().then((m) => m.c());
      }
      return;
    }
    if (isInterruptedActionNotice(statusMessage)) return;
    // A failed background reload keeps its Retry action until the keeper retries or dismisses it.
    if (statusMessage.startsWith('Could not reload ')) return;
    const timer = setTimeout(() => setStatusMessage(null), STATUS_MESSAGE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [statusMessage, statusMessageId, setStatusMessage]);
}
