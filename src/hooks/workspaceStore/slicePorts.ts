/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared helpers each part of the stored workspace is handed, so every part gets the same set.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The bundle every workspace-store slice is wired with.
 *
 * Each `use*` slice under `src/hooks/workspaceStore/` declares its own deps interface, and the store was
 * passing the same ten capabilities to every one of them by hand at every call site: the serial write
 * queue, the snapshot ref, the device id, revision and counter allocation, the clock, the outbox,
 * reload, notify and failure reporting. A capability wired once but missed at another call site fails
 * only at the moment that slice needs it.
 *
 * The store builds this bundle once per render and spreads it into every slice; the slice adds only
 * its own capabilities (adapter facades, photo-cache helpers, selection state). `SLICE_CORE_PORT_KEYS`
 * and `slicePorts.test.ts` keep the interface, the key list and the slice deps in step.
 */
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  addDaysIso,
  createEmptyAnimal,
  generateUuid,
  normalizeCalendarSyncSettings,
  normalizeServiceFeeDirection,
  resolveSpeciesProfile,
} from '../../domain/models';
import {
  findCoveringTask,
  generateCascadedTasksForBreeding,
  resolveEffectiveSpeciesProfileForBreeding,
} from '../../domain/taskMaster';
import { buildSpeciesHerdMap, calculatePairingCoi } from '../../domain/pedigreeCalculator';
import { downloadTextFile } from '@utils/webFileActions';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import type { SyncOperation } from '../../domain/syncOutbox';
import type { SnapshotWritePatch } from './snapshotWritePatch';

/** Capabilities every slice shares. */
export interface SliceCorePorts {
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  snapshotRef: { current: WorkspaceSnapshot | null };
  deviceId: string;
  nextEntityRev: (entityUuid: string, currentRev?: number) => number;
  allocateNextLogicalCounter: () => number;
  nowIsoUtc: () => string;
  recordOutboxOps: (operations: SyncOperation[]) => Promise<void>;
  reloadFromAdapter: (patch?: SnapshotWritePatch) => Promise<void>;
  notify: (message: string) => void;
  reportPersistenceFailure: (action: string, error: unknown) => void;
}

/** The keys `createSliceCorePorts` owns; a slice must not be asked to supply one itself. */
export const SLICE_CORE_PORT_KEYS: ReadonlyArray<keyof SliceCorePorts> = [
  'enqueueStoreMutation',
  'snapshotRef',
  'deviceId',
  'nextEntityRev',
  'allocateNextLogicalCounter',
  'nowIsoUtc',
  'recordOutboxOps',
  'reloadFromAdapter',
  'notify',
  'reportPersistenceFailure',
];

/** One lazy backup module loader, so its chunk path is compiled into the entry once. */
export function loadSyncAndExports() {
  return import('../../domain/syncAndExports');
}

/** One lazy loader per module the store reaches on demand, so each chunk path is compiled once. */
export function loadSampleData() {
  return import('../../domain/sampleData');
}
export function loadOnboarding() {
  return import('../../domain/onboarding');
}
export function loadSpeciesMigration() {
  return import('../../domain/speciesMigration');
}
export function loadPhotoMaintenance() {
  return import('../../domain/photoMaintenance');
}
export function loadDataHealthCheck() {
  return import('../../domain/dataHealthCheck');
}
export function loadPedigreeCalendarClient() {
  return import('../../app/pedigreeCalendarClient');
}
export const loadCalendarExport = () => import('../../domain/calendarExport');
export function loadBackupVault() {
  return import('../../domain/backupVault');
}
export function loadOffThreadWorkerClient() {
  return import('../../storage/offThreadWorkerClient');
}

/** One browser session asks for persistent storage at most once, after the first save that succeeded. */
let persistRequested = false;

/**
 * True when a queued write resolved with a success value. Handled failures return `false`, `null`,
 * `undefined`, a zero count or `{ ok: false }`; success returns `true`, an id, a positive count, or a
 * result object whose `ok` is true / whose `purgedCount` is above zero.
 */
function mutationResolvedWithSuccess(value: unknown): boolean {
  if (value === false || value === null || value === undefined) return false;
  if (typeof value === 'number') return value > 0;
  if (typeof value === 'string') return value.length > 0;
  if (typeof value === 'object') {
    if ('ok' in value) return (value as { ok: unknown }).ok === true;
    if ('purgedCount' in value) return (value as { purgedCount: unknown }).purgedCount !== 0;
  }
  return true;
}

/** Runs one queued write. Every slice reaches the queue through this one name. */
export function runMutation<T>(
  ports: Pick<SliceCorePorts, 'enqueueStoreMutation'>,
  task: () => Promise<T>
): Promise<T> {
  const promise = ports.enqueueStoreMutation(task);
  promise
    .then((result) => {
      if (persistRequested) return;
      if (!mutationResolvedWithSuccess(result)) return;
      if (typeof navigator === 'undefined' || !navigator.storage) return;
      if (typeof navigator.storage.persist !== 'function') return;
      persistRequested = true;
      void navigator.storage.persist();
    })
    .catch(() => {
      // Ignore; a failed save does not earn a persistence request.
    });
  return promise;
}

/** The error every slice throws when its write runs before the storage adapter is attached. */
export function storageNotReadyError(): Error {
  return new Error('Storage adapter is not ready');
}

/**
 * Helpers handed to the lazy pairing-save chunk through the entry chunk.
 * Keeping the object here means the lazy chunk imports one already-loaded module instead of
 * adding a static edge to each boot chunk it calls.
 */
export const logBreedingExternalRuntime = {
  addDaysIso,
  buildSpeciesHerdMap,
  calculatePairingCoi,
  createEmptyAnimal,
  downloadTextFile,
  findCoveringTask,
  generateCascadedTasksForBreeding,
  generateUuid,
  isAppRouteEnabled,
  normalizeCalendarSyncSettings,
  normalizeServiceFeeDirection,
  resolveEffectiveSpeciesProfileForBreeding,
  resolveSpeciesProfile,
};

/** Builds the shared bundle. Identity-returning so callers can `useMemo` it without a wrapper. */
export function createSliceCorePorts(config: SliceCorePorts): SliceCorePorts {
  return config;
}

/**
 * The restore-order capabilities every restore path shares.
 *
 * A restore is only safe in one order: write a safety backup, drop the photo cache, replace the
 * snapshot, clear the sync and backup-reminder state, then refresh the vault listing. Two slices
 * run that order — the rolling vault and the OPFS vault — and each was handed its seven callbacks
 * by hand at its own call site. Built once, a path cannot silently drop the cache clear and leave
 * the previous workspace's photos on screen.
 */
export interface SliceRestorePorts {
  wipedRecoveryDetected: boolean;
  saveSafetyRollingBackup: (snapshot: WorkspaceSnapshot, note?: string) => Promise<unknown>;
  replaceSnapshot: (snapshot: WorkspaceSnapshot) => Promise<void>;
  clearPhotoCache: () => void;
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
  clearWipedRecoveryContext: () => void;
  refreshVaultAndColdStore: () => Promise<void>;
}

/** The keys `createSliceRestorePorts` owns; a restore slice must not be asked to supply one. */
export const SLICE_RESTORE_PORT_KEYS: ReadonlyArray<keyof SliceRestorePorts> = [
  'wipedRecoveryDetected',
  'saveSafetyRollingBackup',
  'replaceSnapshot',
  'clearPhotoCache',
  'clearLocalSyncAndBackupReminderState',
  'clearWipedRecoveryContext',
  'refreshVaultAndColdStore',
];

/** Builds the restore bundle. Identity-returning, like the core bundle. */
export function createSliceRestorePorts(config: SliceRestorePorts): SliceRestorePorts {
  return config;
}
