/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The store's own memory: screen state, the loaded data, notices and pending selections.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Store shell state: connectivity clock, device id, loading/snapshot, photo cache, memory-pressure
 * auto-clear, route history, selections, Google Calendar state, status/error notices, sync operations
 * and conflicts, backup/vault/cloud panel state. Moved from `useWorkspaceStore.ts` unchanged.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { PedigreeGenerationDepth, WorkspaceSnapshot } from '../../domain/models';
import { PEDIGREE_PREVIEW_DEFAULT_GENERATIONS } from '../../domain/pedigreeDepthRules';
import { getOrCreateLocalDeviceId } from '../../storage/localSyncChannels';
import {
  readStorageFullKnown,
  STORAGE_FULL_BANNER_MESSAGE,
  useConnectivityStatus,
} from '../../storage/storageProtection';
import type { GoogleCalendarOption } from '../../app/pedigreeCalendarClient';
import type { PendingGoogleCalendarSync } from '../../domain/calendarExport';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { clearPhotoCache, usePhotoCache } from './usePhotoCache';
import type { WorkspaceRoute } from './workspaceRoutes';

/** Non-standard Chromium heap metrics exposed at runtime by `performance.memory`. */
interface PerformanceMemory {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

interface StoreShellStateDeps {
  snapshotRef: { current: WorkspaceSnapshot | null };
  adapterRef: { current: StorageAdapter | null };
}

export function useStoreShellState({ snapshotRef, adapterRef }: StoreShellStateDeps) {
  const { clockSkewMs } = useConnectivityStatus();
  const [deviceId] = useState<string>(() => getOrCreateLocalDeviceId());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null);
  snapshotRef.current = snapshot;
  const {
    photoCacheRef,
    loadAnimalPhotoDataUrl,
    loadAnimalPhotoDataUrlsBatch,
    loadFeedBatchTagPhotoDataUrl,
    loadLedgerEntryReceiptPhotoDataUrl,
  } = usePhotoCache({ adapterRef, snapshotRef, snapshot });
  // Monitor memory pressure and clear cache if needed
  useEffect(() => {
    // Only run in browsers exposing the non-standard Chromium `performance.memory` API
    if (typeof performance === 'undefined') return;
    const memoryPerformance = performance as Performance & { memory?: PerformanceMemory };
    if (memoryPerformance.memory) {
      const interval = setInterval(() => {
        const used = memoryPerformance.memory?.usedJSHeapSize ?? 0;
        const limit = memoryPerformance.memory?.jsHeapSizeLimit ?? Number.MAX_SAFE_INTEGER;
        // If usage exceeds 80% of limit, clear photo cache to free memory
        if (limit > 0 && used / limit > 0.8) {
          console.warn('High memory usage detected, clearing photo cache');
          clearPhotoCache(photoCacheRef);
        }
      }, 5000);
      return () => clearInterval(interval);
    }
    return undefined;
  }, []);
  const [route, setRoute] = useState<WorkspaceRoute>('home');
  const [memoScope, setMemoScope] = useState<'species' | 'all'>('species');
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
  const [activeSpeciesName, setActiveSpeciesName] = useState<string>('Rabbit');
  const activeSpeciesNameRef = useRef<string>(activeSpeciesName);
  activeSpeciesNameRef.current = activeSpeciesName;
  const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null);
  const [pedigreeAnimalId, setPedigreeAnimalId] = useState<string | null>(null);
  const [pedigreeGenerations, setPedigreeGenerations] = useState<PedigreeGenerationDepth>(
    PEDIGREE_PREVIEW_DEFAULT_GENERATIONS
  );
  const [preselectedGrowthAnimalIds, setPreselectedGrowthAnimalIds] = useState<string[] | null>(null);
  const [highlightedTaskId, setHighlightedTaskId] = useState<string | null>(null);
  const [highlightedCageId, setHighlightedCageId] = useState<string | null>(null);
  const [googleUserEmail, setGoogleUserEmail] = useState<string | null>(null);
  const [googleAuthConnected, setGoogleAuthConnected] = useState<boolean>(false);
  const [googleCalendars, setGoogleCalendars] = useState<GoogleCalendarOption[]>([]);
  const [googleSyncBusy, setGoogleSyncBusy] = useState<boolean>(false);
  const [pendingCalendarSync, setPendingCalendarSync] =
    useState<PendingGoogleCalendarSync | null>(null);
  const [statusMessage, setStatusMessageState] = useState<string | null>(null);
  // Every notice gets a fresh id, even when the text is identical to the last one, so the shell
  // effect restarts its five-second timer and a second save still shows its own confirmation.
  const [statusMessageId, setStatusMessageId] = useState(0);
  const setStatusMessage = useCallback<Dispatch<SetStateAction<string | null>>>((value) => {
    setStatusMessageState(value);
    setStatusMessageId((id) => id + 1);
  }, []);
  const [errorMessage, setErrorMessage] = useState<string | null>(() =>
    readStorageFullKnown() ? STORAGE_FULL_BANNER_MESSAGE : null
  );
  // The newer-database warning sits beside the error rather than inside it: an unrelated error must not
  // overwrite it out of existence, and dismissing the warning must not clear a real error.
  const [startupSchemaNotice, setStartupSchemaNotice] = useState<string | null>(null);
  const [schemaNoticeDismissed, setSchemaNoticeDismissed] = useState(false);
  const [importConflictAlert, setImportConflictAlert] = useState<{
    message: string;
    speciesNames: string[];
    conflictedCount: number;
  } | null>(null);
  const [requestedHerdConflictNonce, setRequestedHerdConflictNonce] = useState<number>(0);

  return {
    clockSkewMs,
    deviceId,
    isLoading,
    setIsLoading,
    snapshot,
    setSnapshot,
    photoCacheRef,
    loadAnimalPhotoDataUrl,
    loadAnimalPhotoDataUrlsBatch,
    loadFeedBatchTagPhotoDataUrl,
    loadLedgerEntryReceiptPhotoDataUrl,
    route,
    setRoute,
    memoScope,
    setMemoScope,
    routeHistoryRef,
    skippedHistoryRouteRef,
    activeSpeciesName,
    setActiveSpeciesName,
    activeSpeciesNameRef,
    selectedAnimalId,
    setSelectedAnimalId,
    pedigreeAnimalId,
    setPedigreeAnimalId,
    pedigreeGenerations,
    setPedigreeGenerations,
    preselectedGrowthAnimalIds,
    setPreselectedGrowthAnimalIds,
    highlightedTaskId,
    setHighlightedTaskId,
    highlightedCageId,
    setHighlightedCageId,
    googleUserEmail,
    setGoogleUserEmail,
    googleAuthConnected,
    setGoogleAuthConnected,
    googleCalendars,
    setGoogleCalendars,
    googleSyncBusy,
    setGoogleSyncBusy,
    pendingCalendarSync,
    setPendingCalendarSync,
    statusMessage,
    statusMessageId,
    setStatusMessage,
    errorMessage,
    setErrorMessage,
    startupSchemaNotice,
    setStartupSchemaNotice,
    schemaNoticeDismissed,
    setSchemaNoticeDismissed,
    importConflictAlert,
    setImportConflictAlert,
    requestedHerdConflictNonce,
    setRequestedHerdConflictNonce,
  };
}
