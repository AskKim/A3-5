/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What happens while the app is opening: load the saved barn, decide which
 * screen to show, and quietly finish the slow checks a moment later.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Startup hydration orchestrator, extracted from `useWorkspaceStore` (Q7 slice: startup hydration).
 * The concerns live in their own files beside this one: `startupHydrationUnits.ts` (screen decision and
 * launch plan), `startupHydrationUnits.ts` (load, recovery and snapshot settlement),
 * `startupHydrationUnits.ts` (the probes that wait) and `startupHydrationDeps.ts` (input types).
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
import { useEffect, useRef } from 'react';
import { resolveOpeningPreviewGenerations } from '../../domain/pedigreeDepthRules';
import { beginBoot, finishBoot, recordBootEntry } from '../../storage/bootLog';
import type { StartupHydrationDeps } from './startupHydrationDeps';
import {
  applyStartupHistoryRewrite,
  resolveStartupLaunchPlan,
} from './startupHydrationUnits';
import {
  clearPendingKeeperAction,
  loadStartupWorkspace,
  logDatabaseInitialized,
  settleLoadedStartupSnapshot,
} from './startupHydrationUnits';
import { runDeferredStartupProbes } from './startupHydrationUnits';

export { resolveStartupLanding } from './startupHydrationUnits';
export { loadStartupWorkspace, type StartupLoadResult } from './startupHydrationUnits';

/**
 * When a boot is worth one plain sentence on screen. A small workspace opens in well under a second;
 * past either figure the keeper is owed the reason the first screen sat there, instead of a flicker.
 */
const SLOW_BOOT_MS = 3000;
const LARGE_WORKSPACE_ROWS = 5000;

export function useStartupHydration(deps: StartupHydrationDeps): void {
  const depsRef = useRef(deps);
  depsRef.current = deps;

  /** Set by the first effect run and never cleared: a mount boots once, whatever its deps do. */
  const bootStartedRef = useRef(false);

  useEffect(() => {
    const bootDeps = depsRef.current;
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
    } = bootDeps;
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

    (async () => {
      const adapter = adapterRef.current;
      if (!adapter) return;
      const result = await loadStartupWorkspace(adapter, { refreshVaultAndColdStore });

      if (result.kind === 'recovered') {
        await clearPendingKeeperAction();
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

      const { initial, interruptedActionNotice } = await settleLoadedStartupSnapshot(
        result.snapshot,
        Boolean(result.wiped)
      );
      if (!mounted) return;
      snapshotRef.current = initial;
      setSnapshot(initial);
      if (initial !== result.snapshot) {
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

      const plan = resolveStartupLaunchPlan(initial);
      const { landing, requestedRoute, pendingSetupRoute, unavailableRouteNotice, refusedRouteName } =
        plan;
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

      applyStartupHistoryRewrite(plan);
      logDatabaseInitialized(adapter.engineName, initial.animals.length, (initial.animalPhotos ?? []).length);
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
        void runDeferredStartupProbes(adapter, bootDeps, isMounted);
      }, 0);
    })();

    return () => {
      mounted = false;
      // The pass ends with the mount. A remount may boot again; a re-render never does, because an
      // empty dependency list means this effect is torn down only when the component goes away.
      bootStartedRef.current = false;
      if (deferredTimerId !== null) {
        clearTimeout(deferredTimerId);
      }
    };
    // Empty on purpose: the boot reads the deps above once, at mount. Every one of them is a stable
    // setter or a callback the store builds once, so a new identity can only ever start a second
    // `adapter.initialize` — the one thing this effect must never do.
  }, []);
}

