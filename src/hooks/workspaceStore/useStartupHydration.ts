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
import { useEffect, useRef, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import {
  buildEmptyShellSnapshot,
  isSameSpecies,
  type PedigreeGenerationDepth,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { resolveOpeningPreviewGenerations } from '../../domain/pedigreeDepthRules';
import type { AppDeepLinkTarget } from '../../domain/qrCode';
import { parseAppDeepLinkParams } from '../../domain/qrCode';
import { resolveDeepLinkableRouteName } from '../../domain/deepLinkRoutes';
import { explainUnavailableRouteHint, routeHintFromPathname } from './deepLinkRouteNotice';
import { routeHrefFor, routeNameFromPathname } from '../../domain/routePaths';
import { readRememberedRoute, shouldRestoreRememberedRoute } from '../useLastRouteMemory';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { evaluateSetupState } from '../../domain/onboarding';
import { COLD_STORE_MIGRATION_FAILED_NOTICE } from '../../domain/coldStoreNotice';
import { planSyncConflictRetention } from '../../domain/syncConflictExpiry';
import type { SyncConflictEntry } from '../../domain/syncOutbox';
import { isMemoryLikeError, logDiagnosticEvent } from '../../storage/crashLogger';
import { beginBoot, finishBoot, recordBootEntry } from '../../storage/bootLog';
import {
  deleteSyncConflictsFromIdb,
  loadAllSyncConflictsFromIdb,
} from '../../storage/localSyncChannels';
import {
  markPriorUseSentinelFromSnapshot,
  sweepOrphanedOpfsTmpOnBoot,
  sweepOrphanedZeroByteVaultFilesOnBoot,
  type WipedStorageRecoveryContext,
} from '../../storage/opfsStorage';
import { stripPhotoDataUrlsFromSnapshot } from '../../storage/photoHydration';
import {
  listRollingSnapshotBackups,
  loadRollingSnapshotBackup,
  checkStorageStatus,
  type StorageProtectionStatus,
} from '../../storage/storageProtection';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { firstRunLandingRoute, type WorkspaceRoute } from './workspaceRoutes';
import { promoteAgedKits } from '../../domain/models/helpers';
import { loadDataHealthCheck, runMutation } from './slicePorts';
import { loadPendingKeeperAction } from './pendingKeeperActionLazy';

/**
 * When a boot is worth one plain sentence on screen. A small workspace opens in well under a second;
 * past either figure the keeper is owed the reason the first screen sat there, instead of a flicker.
 */
const SLOW_BOOT_MS = 3000;
const LARGE_WORKSPACE_ROWS = 5000;

/** The screen the first render opens on, and the selection it starts with. */
interface StartupLanding {
  activeSpeciesName: string;
  route: WorkspaceRoute;
  selectedAnimalId: string | null;
  highlightedCageId: string | null;
  highlightedTaskId: string | null;
  statusMessage: string | null;
}

interface StartupHydrationDeps {
  adapterRef: MutableRefObject<StorageAdapter | null>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  setSnapshot: Dispatch<SetStateAction<WorkspaceSnapshot | null>>;
  setIsLoading: Dispatch<SetStateAction<boolean>>;
  setWipedRecoveryContext: Dispatch<SetStateAction<WipedStorageRecoveryContext | null>>;
  setErrorMessage: Dispatch<SetStateAction<string | null>>;
  /** The boot-time notice about a database from a newer build; kept apart from real errors so one
   * dismissal cannot silently swallow the other. */
  setStartupSchemaNotice: Dispatch<SetStateAction<string | null>>;
  setStatusMessage: Dispatch<SetStateAction<string | null>>;
  setPedigreeGenerations: Dispatch<SetStateAction<PedigreeGenerationDepth>>;
  setActiveSpeciesName: Dispatch<SetStateAction<string>>;
  setSelectedAnimalId: Dispatch<SetStateAction<string | null>>;
  setHighlightedCageId: Dispatch<SetStateAction<string | null>>;
  setHighlightedTaskId: Dispatch<SetStateAction<string | null>>;
  setRoute: Dispatch<SetStateAction<WorkspaceRoute>>;
  setStorageStatus: Dispatch<SetStateAction<StorageProtectionStatus | null>>;
  setSyncConflicts: Dispatch<SetStateAction<SyncConflictEntry[]>>;
  syncConflictsRef: MutableRefObject<SyncConflictEntry[]>;
  refreshVaultAndColdStore: () => Promise<void>;
  ensureMaxRevIndexInitialized: () => Promise<void>;
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
}

type StartupLoadResult =
  | {
      kind: 'loaded';
      snapshot: WorkspaceSnapshot;
      wiped: WipedStorageRecoveryContext | null;
      corruptionNotice: string | null;
      schemaNotice: string | null;
    }
  | {
      kind: 'recovered';
      snapshot: WorkspaceSnapshot;
      recoverySource: string;
      error: unknown;
    };

const SCANNED_ANIMAL_NOT_FOUND =
  'Scanned animal profile was not found on this device. Open the Herd tab to pick an animal.';
const LINKED_CAGE_NOT_FOUND =
  'Linked cage or pen was not found on this device. Open the Home screen to find it.';
const LINKED_TASK_NOT_FOUND =
  'Linked calendar task was not found on this device. Open Tasks to find it.';

/**
 * The first screen. While first run is unfinished, every launch lands on Home so the shell's
 * Getting Started gate can hold. After setup, a scanned deep link wins when its target still exists
 * in local records; a target that is missing falls back to the default species on Home and says so.
 * The route hint is honoured only for modules this build still ships. With no deep link, the pinned
 * landing species opens its dashboard.
 */
export function resolveStartupLanding(
  initial: WorkspaceSnapshot,
  deepTarget: AppDeepLinkTarget,
  requestedRoute: WorkspaceRoute | null
): StartupLanding {
  const landing = resolveRequestedLanding(initial, deepTarget, requestedRoute);
  return {
    ...landing,
    route: firstRunLandingRoute(
      landing.route,
      evaluateSetupState(initial).needsGettingStarted
    ),
  };
}

function resolveRequestedLanding(
  initial: WorkspaceSnapshot,
  deepTarget: AppDeepLinkTarget,
  requestedRoute: WorkspaceRoute | null
): StartupLanding {
  const defaultSpecies = initial.settings.defaultSpecies || 'Rabbit';
  const landing: StartupLanding = {
    activeSpeciesName: defaultSpecies,
    route: 'home',
    selectedAnimalId: null,
    highlightedCageId: null,
    highlightedTaskId: null,
    statusMessage: null,
  };

  const deepTask = deepTarget.taskId
    ? initial.tasks.find((t) => t.id === deepTarget.taskId)
    : undefined;
  const deepAnimal = deepTarget.animalId
    ? initial.animals.find((a) => a.id === deepTarget.animalId)
    : undefined;
  const deepCage = deepTarget.cageId
    ? initial.cages.find((c) => c.id === deepTarget.cageId)
    : undefined;

  if (deepAnimal) {
    landing.activeSpeciesName = deepAnimal.species;
    landing.selectedAnimalId = deepAnimal.id;
    landing.route = 'herd';
    return landing;
  }
  if (deepCage) {
    landing.activeSpeciesName = deepCage.species;
    landing.highlightedCageId = deepCage.id;
    landing.route = 'dashboard';
    return landing;
  }
  if (deepTask) {
    landing.activeSpeciesName = deepTask.species;
    landing.highlightedTaskId = deepTask.id;
    landing.route = 'dashboard';
    return landing;
  }
  if (deepTarget.species) {
    const matchedDeepSpecies = initial.speciesProfiles.find((sp) =>
      isSameSpecies(sp.name, deepTarget.species)
    );
    if (matchedDeepSpecies) {
      landing.activeSpeciesName = matchedDeepSpecies.name;
      landing.route = deepTarget.route === 'herd' ? 'herd' : 'dashboard';
    }
    if (deepTarget.animalId) {
      landing.statusMessage = SCANNED_ANIMAL_NOT_FOUND;
    } else if (deepTarget.cageId) {
      landing.statusMessage = LINKED_CAGE_NOT_FOUND;
    } else if (deepTarget.taskId) {
      landing.statusMessage = LINKED_TASK_NOT_FOUND;
    }
    return landing;
  }
  if (deepTarget.animalId || deepTarget.cageId || deepTarget.taskId) {
    landing.statusMessage = deepTarget.animalId
      ? SCANNED_ANIMAL_NOT_FOUND
      : deepTarget.cageId
        ? LINKED_CAGE_NOT_FOUND
        : LINKED_TASK_NOT_FOUND;
    return landing;
  }
  if (requestedRoute) {
    landing.route = requestedRoute;
    return landing;
  }

  const pinned = (initial.settings.pinnedLandingSpecies || '').trim();
  const matchedPinned = pinned
    ? initial.speciesProfiles.find((sp) => isSameSpecies(sp.name, pinned))
    : undefined;
  if (matchedPinned) {
    landing.activeSpeciesName = matchedPinned.name;
    landing.route = 'dashboard';
  }
  return landing;
}

/**
 * Loads the workspace, or recovers from a failed load without ever rejecting: a startup error must
 * still leave a usable barn on screen.
 */
export async function loadStartupWorkspace(
  adapter: StorageAdapter,
  deps: Pick<StartupHydrationDeps, 'refreshVaultAndColdStore'>
): Promise<StartupLoadResult> {
  try {
    // Before the adapter reads the cold store: an older build's offloaded bundles still sit under
    // the folder this build no longer reads, and a stub whose bundle is missing looks like data loss.
    // Loaded on demand so the migrator stays out of the boot chunk; the await still finishes first.
    // A rejected import means the move never ran, so it gets the same plain line as a failed move —
    // swallowing it would be the one silent way a keeper's old photos and logs stay unreachable.
    const coldStoreNotice = await import('../../storage/coldStoreMigration')
      .then((module) => module.runStartupColdStoreMigration())
      .catch(() => COLD_STORE_MIGRATION_FAILED_NOTICE);

    const initial = await adapter.initialize({ lightweightPhotos: true });
    const wiped = adapter.getWipedRecoveryContext?.() ?? null;
    // A boot corruption line keeps its precedence; with none, a failed cold-store move is the next
    // thing the keeper must see, and it travels on the same channel.
    const corruptionNotice = adapter.getCorruptionRecoveryNotice?.() ?? coldStoreNotice;
    const schemaNotice = adapter.getNewerSchemaNotice?.() ?? null;
    if (!wiped?.detected) {
      void sweepOrphanedOpfsTmpOnBoot();
      void sweepOrphanedZeroByteVaultFilesOnBoot();
      markPriorUseSentinelFromSnapshot(initial);
    } else {
      void deps.refreshVaultAndColdStore();
    }
    return {
      kind: 'loaded',
      snapshot: initial,
      wiped: wiped && wiped.detected ? wiped : null,
      corruptionNotice,
      schemaNotice,
    };
  } catch (err) {
    logDiagnosticEvent({
      level: 'fatal',
      category: isMemoryLikeError(err) ? 'memory' : 'storage',
      message: 'Database initialization failed — trying recovery',
      error: err,
    });

    let emergencySnapshot: WorkspaceSnapshot | null = null;
    let recoverySource = 'empty workspace shell';
    try {
      const rollingList = await listRollingSnapshotBackups();
      for (const item of rollingList) {
        const recovered = await loadRollingSnapshotBackup(item.key);
        if (recovered) {
          emergencySnapshot = recovered;
          recoverySource = `rolling backup (${item.savedAtIso})`;
          break;
        }
      }
    } catch (rollingErr) {
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: 'Emergency startup rolling backup scan failed — using an empty workspace shell',
        error: rollingErr,
      });
    }

    if (!emergencySnapshot) {
      // A crash is not an invitation to fill a real workspace with sample records: the emergency
      // path lands on the empty shell, and the sample herds only appear when the keeper asks.
      emergencySnapshot = buildEmptyShellSnapshot();
    }

    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: `Corrective action: Startup crash auto-recovered using ${recoverySource} (${emergencySnapshot.animals.length} animals)`,
      error: err,
    });

    return {
      kind: 'recovered',
      // A recovered snapshot keeps the strictest preview budget: this path must not pull the
      // device-detection module into the boot closure to save a few hundred KiB on a desktop.
      snapshot: stripPhotoDataUrlsFromSnapshot(emergencySnapshot),
      recoverySource,
      error: err,
    };
  }
}

/**
 * Everything that can wait: vault refresh, the persistent-storage probe, conflict retention, the
 * outbox revision index and health auto-repair. Health repair is serialized through the write queue
 * and re-reads the snapshot, so a user edit made in the meantime is never overwritten.
 */
async function runDeferredStartupProbes(
  adapter: StorageAdapter,
  deps: Pick<
    StartupHydrationDeps,
    | 'snapshotRef'
    | 'setSnapshot'
    | 'setStorageStatus'
    | 'setSyncConflicts'
    | 'syncConflictsRef'
    | 'refreshVaultAndColdStore'
    | 'ensureMaxRevIndexInitialized'
    | 'enqueueStoreMutation'
  >,
  isMounted: () => boolean = () => true
): Promise<void> {
  void deps.refreshVaultAndColdStore();

  void checkStorageStatus()
    .then((persistedStatus) => {
      if (isMounted()) deps.setStorageStatus(persistedStatus);
    })
    .catch((err) => {
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message:
          'Persistent storage status check failed',
        error: err,
      });
    });

  void loadAllSyncConflictsFromIdb()
    .then((conflicts) => {
      if (!isMounted()) return;
      // Only already-resolved rows expire; an open conflict is a decision nobody has made.
      const { kept, expired } = planSyncConflictRetention(conflicts);
      if (expired.length > 0) {
        void deleteSyncConflictsFromIdb(expired.map((c) => c.conflict_id));
        logDiagnosticEvent({
          level: 'info',
          category: 'storage',
          message: `Pruned ${expired.length} resolved sync conflict(s) past the retention window; ${kept.length} kept.`,
        });
      }
      deps.syncConflictsRef.current = kept;
      deps.setSyncConflicts(kept);
    })
    .catch((err) => {
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message:
          'Failed loading sync conflicts on startup',
        error: err,
      });
    });

  void deps.ensureMaxRevIndexInitialized();

  // Non-destructive deferred startup health check & auto-repair serialized through write queue.
  // The analyzer is a large pure module and the scan is already deferred, so it loads on demand:
  // that keeps it out of the boot chunk without changing when the scan runs.
  void (async () => {
    try {
      const healthCandidate = deps.snapshotRef.current;
      if (!healthCandidate) return;
      const { analyzeWorkspaceDataHealth, repairWorkspaceDataHealth } = await loadDataHealthCheck();
      const healthReport = analyzeWorkspaceDataHealth(healthCandidate);
      if (healthReport.autoRepairableCount === 0) return;
      void runMutation(deps, async () => {
        const latestSnap = deps.snapshotRef.current;
        if (!isMounted() || !latestSnap) return;
        const repaired = repairWorkspaceDataHealth(latestSnap);
      if (repaired.repairsApplied.length === 0) return;
      try {
        await adapter.replaceSnapshot(repaired.nextSnapshot);
      } catch (persistRepairErr) {
        logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message: 'Startup auto-repair applied in memory',
          error: persistRepairErr,
          details: repaired.repairsApplied,
        });
      }
        if (isMounted()) {
          deps.snapshotRef.current = repaired.nextSnapshot;
          deps.setSnapshot(repaired.nextSnapshot);
        }
        logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message: `Corrective action: Startup health auto-repair fixed ${repaired.repairsApplied.length} database issue(s): ${repaired.repairsApplied.join(' | ')}`,
          details: repaired.repairsApplied,
        });
      });
    } catch (healthErr) {
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message:
          'Startup health scan skipped',
        error: healthErr,
      });
    }
  })();
}

export function useStartupHydration(deps: StartupHydrationDeps): void {
  const depsRef = useRef(deps);
  depsRef.current = deps;

  /** Set by the first effect run and never cleared: a mount boots once, whatever its deps do. */
  const bootStartedRef = useRef(false);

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

    (async () => {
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
      // Consume the cut-off action mark once, against the pre-promotion old state. A wiped-storage
      // recovery shows no interrupted line and clears the mark instead.
      let interruptedActionNotice: string | null = null;
      if (result.wiped) {
        await (await loadPendingKeeperAction()).c();
      } else {
        interruptedActionNotice = (await loadPendingKeeperAction()).r(loaded);
      }
      const promotion = promoteAgedKits(loaded.animals, loaded.speciesProfiles || []);
      const initial = promotion.promoted.length
        ? { ...loaded, animals: promotion.animals }
        : loaded;
      if (!mounted) return;
      snapshotRef.current = initial;
      setSnapshot(initial);
      if (promotion.promoted.length > 0) {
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
      const pathRouteName =
        typeof window !== 'undefined'
          ? routeNameFromPathname(window.location.pathname, import.meta.env.BASE_URL)
          : null;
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
      const requestedRoute: WorkspaceRoute | null =
        pathRouteName ??
        aliasRouteName ??
        // No route hint in the link or the path: resume the screen the user was last on, so a
        // refresh mid-workflow returns there. Only a refresh, a Back/Forward return or an installed
        // cold start counts — a link tapped from another app lands on the landing screen instead of
        // whatever screen this device happened to be left on. A link that names an animal, cage or
        // chore still decides the screen itself, and an emergency reset never restores anything.
        (deepTarget.hasDeepLink || deepTarget.emergencyReset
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
          const canonicalHref = aliasRouteName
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
