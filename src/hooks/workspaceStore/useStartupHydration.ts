/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What happens while the app is opening: load the saved barn, decide which
 * screen to show, and quietly finish the slow checks a moment later.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Startup snapshot load, first-screen landing and the deferred boot probes, extracted from
 * `useWorkspaceStore` (Q7 slice: startup hydration).
 *
 * Three rules live here and nowhere else:
 * 1. First paint never waits on anything but `adapter.initialize`. Wiped-storage detection, the
 *    prior-use sentinel, vault refresh, the persistent-storage request, conflict retention, the
 *    outbox revision index and health auto-repair all run after the first paint, on a `setTimeout 0`.
 * 2. A failed initialize is recovered, never fatal: the newest rolling snapshot first, the shipped
 *    sample snapshot second, and the reason is logged and shown.
 * 3. The landing screen is a pure decision (`resolveStartupLanding`): scanned deep link first (animal,
 *    cage, chore, species, then route hint), then the pinned landing species, then the default.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { resolveOpeningPreviewGenerations } from '../../domain/pedigreeDepthRules';
import {
  parseAppDeepLinkParams,
  resolveDeepLinkableRouteName,
  type AppDeepLinkTarget,
} from '../../domain/deepLinkRoutes';
import {
  explainUnavailableRouteHint,
  isHiddenModuleRouteHint,
  routeHintFromPathname,
} from './deepLinkRouteNotice';
import { routeHrefFor, routeNameFromPathname } from '../../domain/routePaths';
import { readRememberedRoute, shouldRestoreRememberedRoute } from '../useLastRouteMemory';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { logDiagnosticEvent } from '../../storage/crashLogger';
import { beginBoot, finishBoot, recordBootEntry } from '../../storage/bootLog';
import { loadPendingKeeperAction } from './pendingKeeperActionLazy';
import type { StartupHydrationDeps } from './startupHydrationTypes';
import { resolveStartupLanding, runDeferredStartupProbes } from './startupLanding';
import { loadStartupWorkspace, promoteLoadedWorkspace } from './startupLoad';

export { resolveStartupLanding, loadStartupWorkspace };

/**
 * When a boot is worth one plain sentence on screen. A small workspace opens in well under a second;
 * past either figure the keeper is owed the reason the first screen sat there, instead of a flicker.
 */
const SLOW_BOOT_MS = 3000;
const LARGE_WORKSPACE_ROWS = 5000;

export function useStartupHydration(deps: StartupHydrationDeps): {
  retryStartup: () => void;
} {
  const depsRef = useRef(deps);
  depsRef.current = deps;
  const [attempt, setAttempt] = useState(0);

  /** Set by the boot effect run and cleared only on cleanup or an explicit retry. */
  const bootStartedRef = useRef(false);

  const retryStartup = useCallback(() => {
    const current = depsRef.current;
    bootStartedRef.current = false;
    current.setErrorMessage(null);
    current.setIsLoading(true);
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    const {
      adapterRef,
      snapshotRef,
      setSnapshot,
      setIsLoading,
      setWipedRecoveryContext,
      setErrorMessage,
      setStatusMessage,
      setPedigreeGenerations,
      setActiveSpeciesName,
      setSelectedAnimalId,
      setHighlightedCageId,
      setHighlightedTaskId,
      setRoute,
      setStorageStatus,
      setSyncConflicts,
      syncConflictsRef,
      refreshVaultAndColdStore,
      ensureMaxRevIndexInitialized,
      enqueueStoreMutation,
    } = depsRef.current;
    // One boot pass per mount. Every dependency below is a setter or a callback the store builds
    // once, but a changed identity must still never start a second `adapter.initialize` while the
    // first is in flight: the adapter re-reads from the top and clears its wiped-storage decision,
    // so the second pass reports "nothing was wiped" and swallows the prompt the keeper needs.
    if (bootStartedRef.current) return;
    bootStartedRef.current = true;
    const bootStartedAtMs = Date.now();
    // Before any database work: if the opening below throws, this entry is the only thing that
    // survives, and the next boot marks it `crashed`. Nothing here touches IndexedDB or the workspace.
    const boot = beginBoot();
    let mounted = true;
    let deferredTimerId: ReturnType<typeof setTimeout> | null = null;
    const isMounted = () => mounted;

    const runStartup = async () => {
      const adapter = adapterRef.current;
      if (!adapter) return;
      const result = await loadStartupWorkspace(adapter, { refreshVaultAndColdStore });

      if (result.kind === 'recovered') {
        await (await loadPendingKeeperAction()).c();
        if (!mounted) return;
        const emergencySnapshot = result.snapshot;
        setSnapshot(emergencySnapshot);
        setPedigreeGenerations(
          resolveOpeningPreviewGenerations(emergencySnapshot.settings.pedigreePreviewGenerations)
        );
        setActiveSpeciesName(emergencySnapshot.settings.defaultSpecies || 'Rabbit');
        setRoute('home');
        const recoveryMessage = `The database could not be opened, so the app used a saved copy. Review recent edits and download a backup.`;
        // Rule 6: written to the record as well as shown, so a crash notice can never be lost again.
        recordBootEntry({
          kind: 'crash',
          raised: 'startup-recovery',
          message: recoveryMessage,
          screen: 'home',
        });
        finishBoot(boot.id, {
          workspaceEmpty:
            emergencySnapshot.animals.length + emergencySnapshot.breedings.length === 0,
          rowCount:
            emergencySnapshot.animals.length +
            emergencySnapshot.breedings.length +
            (emergencySnapshot.animalPhotos ?? []).length,
          seconds: Math.max(0, Date.now() - bootStartedAtMs) / 1000,
          outcome: 'recovery_shown',
        });
        setErrorMessage(recoveryMessage);
        setIsLoading(false);
        return;
      }

      // A Kit past its species' junior age is a Junior now, with the reason on its own record.
      const loaded = result.snapshot;
      // Read the cut-off action mark against the pre-promotion old state. A wiped-storage recovery
      // keeps only a factory-wipe mark; older action marks are cleared quietly.
      const interruptedActionNotice = await (await loadPendingKeeperAction()).r(
        loaded,
        Boolean(result.wiped)
      );
      const [initial, promotedCount] = promoteLoadedWorkspace(loaded);
      if (!mounted) return;
      snapshotRef.current = initial;
      setSnapshot(initial);
      if (promotedCount > 0) {
        void enqueueStoreMutation(() => adapter.replaceSnapshot(initial));
      }
      setWipedRecoveryContext(result.wiped);
      // Two channels, not one sentence: the newer-database warning has its own dismissal, and a real
      // recovery error must not overwrite it out of existence.
      if (result.schemaNotice) {
        depsRef.current.setStartupSchemaNotice(result.schemaNotice);
        recordBootEntry({
          kind: 'notice',
          raised: 'newer-database-notice',
          message: result.schemaNotice,
          screen: 'home',
        });
      }
      if (result.corruptionNotice) {
        setErrorMessage(result.corruptionNotice);
        recordBootEntry({
          kind: 'notice',
          raised: 'corruption-notice',
          message: result.corruptionNotice,
          screen: 'home',
        });
      }
      setPedigreeGenerations(
        resolveOpeningPreviewGenerations(initial.settings.pedigreePreviewGenerations)
      );

      const deepTarget: AppDeepLinkTarget = parseAppDeepLinkParams(
        typeof window !== 'undefined' ? window.location.search : ''
      );
      // A prerendered page names its screen in the path (`./herd/`); `?route=` is the permanent
      // alias QR codes, share targets and the Android wrapper still emit. The path wins when both
      // are present, because the path is the canonical address. A hint is honoured only when it
      // names a workspace this build still ships; unknown or module-hidden names are ignored.
      const pathRouteCandidate =
        typeof window !== 'undefined'
          ? routeNameFromPathname(window.location.pathname, import.meta.env.BASE_URL)
          : null;
      // A path names a screen only while its module still ships; a hidden module's path is refused
      // like a hidden `?route=` alias so the existing notice can explain the fallback.
      const pathRouteName =
        pathRouteCandidate && isAppRouteEnabled(pathRouteCandidate) ? pathRouteCandidate : null;
      const aliasRouteName = resolveDeepLinkableRouteName(deepTarget.route, isAppRouteEnabled);
      // A notice explains a link that opened nothing, so only a refused request earns one. Computing
      // it on every boot is what told a keeper that `?route=herd` "cannot be opened" while Herd was
      // already on screen: an accepted address has answered the question.
      const pathHintName =
        pathRouteName === null && typeof window !== 'undefined'
          ? routeHintFromPathname(window.location.pathname, import.meta.env.BASE_URL)
          : null;
      // The path is the canonical address, so it explains itself before the `?route=` alias does. A
      // foreign path segment leaves the alias to answer, and an unknown alias stays quiet.
      // DEFECT "/admin/ 404" note: `/admin/` is refused here on purpose now. The Admin module is
      // hidden (`MODULE_STATUS`), so opening the screen from a pasted path would defeat the
      // module switch; the refusal sentence says the module is switched off on this device.
      const refusedRouteName =
        pathRouteName === null && aliasRouteName === null
          ? (pathHintName ?? deepTarget.route?.trim() ?? null)
          : null;
      const unavailableRouteNotice = explainUnavailableRouteHint(refusedRouteName);
      const hiddenRouteRefused = isHiddenModuleRouteHint(refusedRouteName);
      const requestedRoute: Parameters<typeof resolveStartupLanding>[2] =
        pathRouteName ??
        aliasRouteName ??
        // A refused hidden route opens Home, never a pinned or remembered screen. Otherwise, with
        // no route hint in the link or the path: resume the screen the user was last on, so a
        // refresh mid-workflow returns there. Only a refresh, a Back/Forward return or an installed
        // cold start counts — a link tapped from another app lands on the landing screen instead of
        // whatever screen this device happened to be left on. A link that names an animal, cage or
        // chore still decides the screen itself, and an emergency reset never restores anything.
        (hiddenRouteRefused
          ? 'home'
          : deepTarget.hasDeepLink || deepTarget.emergencyReset
            ? null
            : shouldRestoreRememberedRoute()
              ? readRememberedRoute()
              : null);
      const landing = resolveStartupLanding(initial, deepTarget, requestedRoute);
      setActiveSpeciesName(landing.activeSpeciesName);
      setSelectedAnimalId(landing.selectedAnimalId);
      setHighlightedCageId(landing.highlightedCageId);
      setHighlightedTaskId(landing.highlightedTaskId);
      setRoute(landing.route);
      if (interruptedActionNotice) {
        setStatusMessage(interruptedActionNotice);
      } else if (landing.statusMessage) {
        setStatusMessage(landing.statusMessage);
      } else if (unavailableRouteNotice && landing.route !== refusedRouteName) {
        // Never contradict the screen on display: `?route=home` and `/home/` both name the landing
        // screen that opens anyway, so the sentence would be about a refusal that did not happen.
        setStatusMessage(unavailableRouteNotice);
      }

      // First run holds the shell on Home; keep the screen the launch asked for in history state
      // so finishing setup opens it instead of dropping the link.
      const pendingSetupRoute =
        requestedRoute && landing.route !== requestedRoute && !deepTarget.emergencyReset
          ? requestedRoute
          : null;
      if (
        typeof window !== 'undefined' &&
        !deepTarget.emergencyReset &&
        (deepTarget.hasDeepLink || pendingSetupRoute)
      ) {
        try {
          // An alias link canonicalises to the screen's own path, so `?route=herd` and `herd/` are
          // one indexable URL with one body rather than two. Anything else only loses its query.
          // The path wins when both are present, so the rewrite must name the route that actually
          // rendered — not the alias it outranked — or a refresh lands on a screen never shown.
          const canonicalHref = pathRouteName
            ? window.location.pathname
            : aliasRouteName
              ? routeHrefFor(aliasRouteName, import.meta.env.BASE_URL)
              : window.location.pathname;
          window.history.replaceState(
            pendingSetupRoute ? { pendingSetupRoute } : {},
            '',
            canonicalHref
          );
        } catch (historyErr) {
          logDiagnosticEvent({
            level: 'warn',
            category: 'runtime',
            message:
              'Could not clean deep-link URL query parameters',
            error: historyErr,
          });
        }
      }
      logDiagnosticEvent({
        level: 'info',
        category: 'storage',
        message: `Database initialized (${adapter.engineName}: ${initial.animals.length} animals, ${(initial.animalPhotos ?? []).length} photos)`,
      });
      setIsLoading(false);

      // A large workspace is slow to open on a phone, and a second or two of loading card with no
      // explanation reads as a fault. One sentence says what happened; a link or route notice
      // already on screen keeps its place, because that message is about something the keeper did.
      const bootMs = Math.max(0, Date.now() - bootStartedAtMs);
      // Keeper records only: shipped species profiles are not rows the keeper wrote, and counting
      // them would report a brand-new install as eleven rows and a full-size workspace as fuller.
      const workspaceRows =
        initial.animals.length +
        initial.breedings.length +
        (initial.animalPhotos ?? []).length;
      finishBoot(boot.id, {
        // Empty means no keeper records. The shell always ships species profiles, so counting every
        // row would call a brand-new install a full workspace.
        workspaceEmpty: initial.animals.length + initial.breedings.length === 0,
        rowCount: workspaceRows,
        seconds: bootMs / 1000,
        outcome: result.wiped ? 'recovery_shown' : 'landed',
      });
      if (bootMs >= SLOW_BOOT_MS || workspaceRows >= LARGE_WORKSPACE_ROWS) {
        const slowBootNote = `This workspace holds ${workspaceRows.toLocaleString('en-US')} rows. Opening it took ${Math.max(1, Math.round(bootMs / 1000))} seconds on this device.`;
        // Rule 6: a boot notice stays until the keeper dismisses it, and a real notice already on
        // screen keeps its place rather than being overwritten by this explanation.
        if (!result.corruptionNotice) {
          setErrorMessage(slowBootNote);
        }
        recordBootEntry({
          kind: 'notice',
          raised: 'large-workspace',
          message: slowBootNote,
          screen: landing.route,
        });
      }

      // Defer non-critical startup probes, outbox revision index warming, and health auto-repair off first paint
      deferredTimerId = setTimeout(() => {
        if (!mounted) return;
        void runDeferredStartupProbes(
          adapter,
          {
            snapshotRef,
            setSnapshot,
            setStorageStatus,
            setSyncConflicts,
            syncConflictsRef,
            refreshVaultAndColdStore,
            ensureMaxRevIndexInitialized,
            enqueueStoreMutation,
          },
          isMounted
        );
      }, 0);
    };

    void runStartup().catch((startupError: unknown) => {
      if (!mounted) return;
      const detail =
        startupError instanceof Error && startupError.message.trim()
          ? startupError.message.trim()
          : 'The app could not finish opening.';
      logDiagnosticEvent({
        level: 'error',
        category: 'runtime',
        message: 'Startup did not finish',
        error: startupError,
      });
      recordBootEntry({
        kind: 'crash',
        raised: 'startup-failed',
        message: detail,
        screen: 'startup',
      });
      finishBoot(boot.id, {
        workspaceEmpty: false,
        rowCount: 0,
        seconds: Math.max(0, Date.now() - bootStartedAtMs) / 1000,
        outcome: 'crashed',
      });
      snapshotRef.current = null;
      setSnapshot(null);
      setWipedRecoveryContext(null);
      setErrorMessage(
        'The app could not finish opening. Your saved records on this device stay safe. Reload the app to try again.'
      );
      setIsLoading(false);
    });

    return () => {
      mounted = false;
      // The pass ends with the mount. A remount or an explicit retry may boot again; a re-render
      // never does, because this effect depends only on the retry attempt.
      bootStartedRef.current = false;
      if (deferredTimerId !== null) {
        clearTimeout(deferredTimerId);
      }
    };
    // Only an explicit Try again changes the attempt. Every dep above is a stable setter or callback
    // the store builds once, so a new identity can never start a second `adapter.initialize`.
  }, [attempt]);

  return { retryStartup };
}
