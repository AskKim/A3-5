/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Decides which screen the app opens on: a scanned link, the pinned landing
 * species, the last route, or Home.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure startup landing and launch-plan resolution, split out of `useStartupHydration` so the hook
 * only orchestrates. `resolveStartupLanding` keeps its exact public signature and behavior; the
 * launch plan covers the deep-link, path, alias and remembered-route inputs and the URL rewrite.
 */
import { isSameSpecies, type WorkspaceSnapshot, buildEmptyShellSnapshot } from '../../domain/models';
import { parseAppDeepLinkParams, resolveDeepLinkableRouteName, type AppDeepLinkTarget } from '../../domain/deepLinkRoutes';
import { explainUnavailableRouteHint, routeHintFromPathname } from './deepLinkRouteNotice';
import { routeHrefFor, routeNameFromPathname } from '../../domain/routePaths';
import { readRememberedRoute, shouldRestoreRememberedRoute } from '../useLastRouteMemory';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { evaluateSetupState } from '../../domain/onboarding';
import { logDiagnosticEvent, isMemoryLikeError } from '../../storage/crashLogger';
import { firstRunLandingRoute, type WorkspaceRoute } from './workspaceRoutes';
import { promoteAgedKits } from '../../domain/models/helpers';
import { COLD_STORE_MIGRATION_FAILED_NOTICE } from '../../domain/coldStoreNotice';
import { markPriorUseSentinelFromSnapshot, sweepOrphanedOpfsTmpOnBoot, sweepOrphanedZeroByteVaultFilesOnBoot, type WipedStorageRecoveryContext } from '../../storage/opfsStorage';
import { stripPhotoDataUrlsFromSnapshot } from '../../storage/photoHydration';
import { listRollingSnapshotBackups, loadRollingSnapshotBackup, checkStorageStatus, type StorageProtectionStatus } from '../../storage/storageProtection';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { loadPendingKeeperAction } from './pendingKeeperActionLazy';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import { planSyncConflictRetention } from '../../domain/syncConflictExpiry';
import type { SyncConflictEntry } from '../../domain/syncOutbox';
import { deleteSyncConflictsFromIdb, loadAllSyncConflictsFromIdb } from '../../storage/localSyncChannels';
import { loadDataHealthCheck, runMutation } from './slicePorts';

/** The screen the first render opens on, and the selection it starts with. */
export interface StartupLanding {
  activeSpeciesName: string;
  route: WorkspaceRoute;
  selectedAnimalId: string | null;
  highlightedCageId: string | null;
  highlightedTaskId: string | null;
  statusMessage: string | null;
}

const SCANNED_ANIMAL_NOT_FOUND =
  'Scanned animal profile was not found on this device. Open the Herd tab to pick an animal.';
const LINKED_CAGE_NOT_FOUND =
  'Linked cage or pen was not found on this device. Open the Home screen to find it.';
const LINKED_TASK_NOT_FOUND =
  'Linked calendar task was not found on this device. Open Tasks to find it.';

/** Everything the startup effect needs to apply the launch's route and rewrite its address. */
export interface StartupLaunchPlan {
  deepTarget: AppDeepLinkTarget;
  landing: StartupLanding;
  unavailableRouteNotice: string | null;
  refusedRouteName: string | null;
  aliasRouteName: string | null;
  requestedRoute: WorkspaceRoute | null;
  pendingSetupRoute: WorkspaceRoute | null;
  /** The canonical address the launch should write, or null when no history rewrite is due. */
  canonicalHref: string | null;
}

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
 * Reads the address bar and remembered-route memory into one launch plan for the startup effect.
 * Path wins over the `?route=` alias; a foreign path leaves the alias to answer.
 */
export function resolveStartupLaunchPlan(initial: WorkspaceSnapshot): StartupLaunchPlan {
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

  // First run holds the shell on Home; keep the screen the launch asked for in history state
  // so finishing setup opens it instead of dropping the link.
  const pendingSetupRoute =
    requestedRoute && landing.route !== requestedRoute && !deepTarget.emergencyReset
      ? requestedRoute
      : null;
  let canonicalHref: string | null = null;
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
      canonicalHref = aliasRouteName
        ? routeHrefFor(aliasRouteName, import.meta.env.BASE_URL)
        : window.location.pathname;
    } catch (historyErr) {
      logDiagnosticEvent({
        level: 'warn',
        category: 'runtime',
        message: 'Could not clean deep-link URL query parameters',
        error: historyErr,
      });
    }
  }
  return {
    deepTarget,
    landing,
    unavailableRouteNotice,
    refusedRouteName,
    aliasRouteName,
    requestedRoute,
    pendingSetupRoute,
    canonicalHref,
  };
}

/** Applies the launch plan's history rewrite, when one is due. */
export function applyStartupHistoryRewrite(plan: StartupLaunchPlan): void {
  if (!plan.canonicalHref || typeof window === 'undefined') return;
  try {
    window.history.replaceState(
      plan.pendingSetupRoute ? { pendingSetupRoute: plan.pendingSetupRoute } : {},
      '',
      plan.canonicalHref
    );
  } catch (historyErr) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'runtime',
      message: 'Could not clean deep-link URL query parameters',
      error: historyErr,
    });
  }
}

export type StartupLoadResult =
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

/**
 * Loads the workspace, or recovers from a failed load without ever rejecting: a startup error must
 * still leave a usable barn on screen.
 */
export async function loadStartupWorkspace(
  adapter: StorageAdapter,
  deps: { refreshVaultAndColdStore: () => Promise<void> }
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

/** Logs the one-line database-ready diagnostic after the load settles. */
export function logDatabaseInitialized(
  engineName: string,
  animalCount: number,
  photoCount: number
): void {
  logDiagnosticEvent({
    level: 'info',
    category: 'storage',
    message: `Database initialized (${engineName}: ${animalCount} animals, ${photoCount} photos)`,
  });
}

/** Clears the cut-off action mark without showing its line (recovery path). */
export async function clearPendingKeeperAction(): Promise<void> {
  await (await loadPendingKeeperAction()).c();
}

/**
 * Consumes the cut-off action mark, promotes aged kits and returns the snapshot the store opens on.
 * A wiped-storage recovery shows no interrupted line and clears the mark instead.
 */
export async function settleLoadedStartupSnapshot(
  loaded: WorkspaceSnapshot,
  wiped: boolean
): Promise<{ initial: WorkspaceSnapshot; interruptedActionNotice: string | null }> {
  // A Kit past its species' junior age is a Junior now, with the reason on its own record.
  let interruptedActionNotice: string | null = null;
  if (wiped) {
    await (await loadPendingKeeperAction()).c();
  } else {
    interruptedActionNotice = (await loadPendingKeeperAction()).r(loaded);
  }
  const promotion = promoteAgedKits(loaded.animals, loaded.speciesProfiles || []);
  const initial = promotion.promoted.length
    ? { ...loaded, animals: promotion.animals }
    : loaded;
  return { initial, interruptedActionNotice };
}

export interface StartupDeferredProbeDeps {
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  setSnapshot: Dispatch<SetStateAction<WorkspaceSnapshot | null>>;
  setStorageStatus: Dispatch<SetStateAction<StorageProtectionStatus | null>>;
  setSyncConflicts: Dispatch<SetStateAction<SyncConflictEntry[]>>;
  syncConflictsRef: MutableRefObject<SyncConflictEntry[]>;
  refreshVaultAndColdStore: () => Promise<void>;
  ensureMaxRevIndexInitialized: () => Promise<void>;
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
}

/**
 * Everything that can wait: vault refresh, the persistent-storage probe, conflict retention, the
 * outbox revision index and health auto-repair. Health repair is serialized through the write queue
 * and re-reads the snapshot, so a user edit made in the meantime is never overwritten.
 */
export async function runDeferredStartupProbes(
  adapter: StorageAdapter,
  deps: StartupDeferredProbeDeps,
  isMounted: () => boolean = () => true
): Promise<void> {
  const { snapshotRef } = deps;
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
      const healthCandidate = snapshotRef.current;
      if (!healthCandidate) return;
      const { analyzeWorkspaceDataHealth, repairWorkspaceDataHealth } = await loadDataHealthCheck();
      const healthReport = analyzeWorkspaceDataHealth(healthCandidate);
      if (healthReport.autoRepairableCount === 0) return;
      void runMutation(deps, async () => {
        const latestSnap = snapshotRef.current;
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
          snapshotRef.current = repaired.nextSnapshot;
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


