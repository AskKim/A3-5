/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Decides which screen the app opens on from setup state, a deep link and the
 * pinned landing species.
 * PART 2 — FOR AI / DEVELOPERS: Pure landing decision split out of `useStartupHydration`.
 */
import { isSameSpecies, type WorkspaceSnapshot } from '../../domain/models';
import type { AppDeepLinkTarget } from '../../domain/deepLinkRoutes';
import { evaluateSetupState } from '../../domain/onboarding';
import { firstRunLandingRoute, type WorkspaceRoute } from './workspaceRoutes';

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

import type { StartupHydrationDeps } from './startupHydrationTypes';
import { checkStorageStatus } from '../../storage/storageProtection';
import { logDiagnosticEvent } from '../../storage/crashLogger';
import {
  deleteSyncConflictsFromIdb,
  loadAllSyncConflictsFromIdb,
} from '../../storage/localSyncChannels';
import { planSyncConflictRetention } from '../../domain/syncConflictExpiry';
import { loadDataHealthCheck, runMutation } from './slicePorts';
import type { StorageAdapter } from '../../storage/storageAdapter';

/**
 * Everything that can wait: vault refresh, the persistent-storage probe, conflict retention, the
 * outbox revision index and health auto-repair. Health repair is serialized through the write queue
 * and re-reads the snapshot, so a user edit made in the meantime is never overwritten.
 */
export async function runDeferredStartupProbes(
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
