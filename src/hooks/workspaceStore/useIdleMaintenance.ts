/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The quiet housekeeping the app does while nobody is typing — once a month it
 * saves a vault backup, and now and then it checks that an exported file can really be read back.
 * Both wait for an idle moment, both stop if the tab is hidden, and both give way to anything the
 * user is doing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Idle maintenance slice (Q7), extracted from `useWorkspaceStore`.
 *
 * The effect is deliberately zero-contention: it schedules through `requestIdleCallback` (a 3.5 s
 * timeout fallback), refuses to start while hidden, pauses unconditionally before each phase with
 * `assertForegroundOrPause`, and re-schedules when the tab becomes visible again. A pause is a normal
 * outcome, not a failure: `BackgroundPausedError` returns quietly and the next resume schedules again.
 * The canary warning is the only user-visible output.
 */
import { useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { hasNonTestingWorkspaceData } from '../../domain/backupStatus';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  assertForegroundOrPause,
  BackgroundPausedError,
  registerFreezeLifecycleListener,
} from '../../storage/backgroundFreezeCoordinator';
import {
  isOpfsSupported,
  runOpfsExportCanary,
  saveOpfsVaultBackup,
  shouldCreateMonthlyOpfsBackup,
  shouldRunExportCanary,
} from '../../storage/opfsStorage';
import { logDiagnosticEvent } from '../../storage/crashLogger';

export interface IdleMaintenanceDeps {
  isLoading: boolean;
  hasSnapshot: boolean;
  wipedRecoveryDetected: boolean;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  backgroundMaintenanceInFlightRef: MutableRefObject<boolean>;
  hydrateSnapshotForExport: (targetSnapshot?: WorkspaceSnapshot) => Promise<WorkspaceSnapshot>;
  mirrorSnapshotToNativeVaultIfWrapped: (
    hydratedSnapshot: WorkspaceSnapshot,
    kind: 'monthly'
  ) => Promise<boolean>;
  refreshVaultAndColdStore: () => Promise<void>;
  setExportCanaryWarning: Dispatch<SetStateAction<string | null>>;
}

/**
 * Nothing may run while the workspace is still loading, before there is a snapshot, while wiped
 * storage is being recovered, or on a browser without OPFS — each of those would either read a
 * half-built workspace or write a backup that cannot complete.
 */
export function shouldRunIdleMaintenance(gate: {
  isLoading: boolean;
  hasSnapshot: boolean;
  wipedRecoveryDetected: boolean;
  opfsSupported: boolean;
}): boolean {
  return !gate.isLoading && gate.hasSnapshot && !gate.wipedRecoveryDetected && gate.opfsSupported;
}

export function useIdleMaintenance(deps: IdleMaintenanceDeps): void {
  const {
    isLoading,
    hasSnapshot,
    wipedRecoveryDetected,
    snapshotRef,
    backgroundMaintenanceInFlightRef,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    refreshVaultAndColdStore,
    setExportCanaryWarning,
  } = deps;

  // Idle Monthly OPFS Auto-Backup & Export Canary (visibilityState-guarded, zero foreground contention)
  useEffect(() => {
    if (
      !shouldRunIdleMaintenance({
        isLoading,
        hasSnapshot,
        wipedRecoveryDetected,
        opfsSupported: isOpfsSupported(),
      })
    ) {
      return;
    }

    let cancelled = false;
    let idleHandle: number | null = null;
    let timeoutHandle: ReturnType<typeof setTimeout> | null = null;

    const runBackgroundMaintenance = async () => {
      if (cancelled || backgroundMaintenanceInFlightRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const currentSnapshot = snapshotRef.current;
      if (!currentSnapshot) return;

      backgroundMaintenanceInFlightRef.current = true;
      try {
        try {
          // `hasNonTestingWorkspaceData` already answers "is there anything worth backing up?".
          // An animal count on top of it skipped a workspace that holds real clients, ledger rows
          // or a journal but no animals yet.
          if (hasNonTestingWorkspaceData(currentSnapshot)) {
            if (await shouldCreateMonthlyOpfsBackup()) {
              assertForegroundOrPause('Monthly OPFS Backup');
              const hydrated = await hydrateSnapshotForExport(currentSnapshot);
              assertForegroundOrPause('Monthly OPFS Backup');
              const saved = await saveOpfsVaultBackup(hydrated, {
                kind: 'monthly',
                note: 'Scheduled 30-day automatic backup',
              });
              void mirrorSnapshotToNativeVaultIfWrapped(hydrated, 'monthly');
              if (saved && !cancelled) {
                void refreshVaultAndColdStore();
              } else if (!saved && !cancelled) {
                // A monthly backup that did not land must not fail silently: the keeper is
                // relying on it existing. Same warning surface as the export canary.
                logDiagnosticEvent({
                  level: 'warn',
                  category: 'storage',
                  message: 'Monthly automatic backup did not land',
                });
                setExportCanaryWarning(
                  'The monthly automatic backup could not be saved. Free up space on this device, then save a Backup Copy in Recovery & Backups.'
                );
              }
            }
          }
        } catch (bgErr) {
          if (bgErr instanceof BackgroundPausedError) {
            return;
          }
          // Non-fatal for the app, but not silent for the keeper: surface it like the canary.
          logDiagnosticEvent({
            level: 'warn',
            category: 'storage',
            message: 'Monthly automatic backup failed',
            error: bgErr,
          });
          if (!cancelled) {
            setExportCanaryWarning(
              'The monthly automatic backup could not be saved. Free up space on this device, then save a Backup Copy in Recovery & Backups.'
            );
          }
        }

        if (cancelled) return;
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

        try {
          if (shouldRunExportCanary()) {
            assertForegroundOrPause('Export Canary');
            const latestSnap = snapshotRef.current ?? currentSnapshot;
            const res = await runOpfsExportCanary(latestSnap);
            if (!res.ok && !cancelled) {
              setExportCanaryWarning(
                'The backup check failed to read its test file. Save a new backup.'
              );
            }
          }
        } catch (canaryErr) {
          if (canaryErr instanceof BackgroundPausedError) {
            return;
          }
          // Non-fatal canary probe check
        }
      } finally {
        backgroundMaintenanceInFlightRef.current = false;
      }
    };

    const scheduleIdleRun = () => {
      if (cancelled) return;
      const win = typeof window !== 'undefined' ? (window as unknown as {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      }) : null;
      if (win && typeof win.requestIdleCallback === 'function') {
        if (idleHandle !== null && typeof win.cancelIdleCallback === 'function') {
          win.cancelIdleCallback(idleHandle);
        }
        idleHandle = win.requestIdleCallback(
          () => {
            idleHandle = null;
            void runBackgroundMaintenance();
          },
          { timeout: 6000 }
        );
      } else {
        if (timeoutHandle !== null) clearTimeout(timeoutHandle);
        timeoutHandle = setTimeout(() => {
          timeoutHandle = null;
          void runBackgroundMaintenance();
        }, 3500);
      }
    };

    scheduleIdleRun();

    const unregisterFreeze = registerFreezeLifecycleListener({
      id: 'workspace-store-idle-maintenance',
      onVisible: () => {
        scheduleIdleRun();
      },
    });

    return () => {
      cancelled = true;
      unregisterFreeze();
      const win = typeof window !== 'undefined' ? (window as unknown as {
        cancelIdleCallback?: (id: number) => void;
      }) : null;
      if (idleHandle !== null && win && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleHandle);
      }
      if (timeoutHandle !== null) clearTimeout(timeoutHandle);
    };
  }, [
    isLoading,
    hasSnapshot,
    wipedRecoveryDetected,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    refreshVaultAndColdStore,
    backgroundMaintenanceInFlightRef,
    snapshotRef,
    setExportCanaryWarning,
  ]);
}
