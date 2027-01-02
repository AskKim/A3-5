import 'fake-indexeddb/auto';
import { vi } from 'vitest';
import type { DiagnosticLogEntry } from '../crashLogStore';
import { scopeStorageKey } from '../storageNamespace';
import { buildEmptyShellSnapshot } from '../../domain/models';

const logDiagnosticEventMock = vi.hoisted(() => vi.fn());
const emitAsyncErrorToastMock = vi.hoisted(() => vi.fn());
const isOpfsSupportedMock = vi.hoisted(() => vi.fn(() => true));
const markTempOpfsFileActiveMock = vi.hoisted(() => vi.fn());
const pushBackupPayloadToSyncFolderMock = vi.hoisted(() => vi.fn());

vi.mock('../crashLogger', () => ({
  logDiagnosticEvent: logDiagnosticEventMock,
  emitAsyncErrorToast: emitAsyncErrorToastMock,
}));

vi.mock('../localSyncChannels', () => ({
  pushBackupPayloadToSyncFolder: pushBackupPayloadToSyncFolderMock,
}));

vi.mock('../opfsTempStream', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../opfsTempStream')>();
  return { ...actual, isOpfsSupported: isOpfsSupportedMock };
});

vi.mock('@engine/storage/opfsStream', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/storage/opfsStream')>();
  return { ...actual, markTempOpfsFileActive: markTempOpfsFileActiveMock };
});

const archiveStub = vi.hoisted(() => ({
  buildCompleteBackupZipArchive: vi.fn(async () => ({ bytes: new Uint8Array([9]), byteSize: 1 })),
  buildPhotosOnlyZipArchive: vi.fn(async () => ({ bytes: new Uint8Array([8]), byteSize: 1 })),
  parseBackupArchiveInput: vi.fn(() => ({ parsed: true })),
  streamCompleteBackupZipArchive: vi.fn(
    async (_snapshot: unknown, onChunk: (chunk: Uint8Array) => Promise<void>) => {
      await onChunk(new Uint8Array([1, 2]));
      return { photoCount: 1, animalCount: 2, binderCount: 0, totalImageBinaryBytes: 2, skippedPhotoCount: 0 };
    }
  ),
  streamPhotosOnlyZipArchive: vi.fn(
    async (_snapshot: unknown, onChunk: (chunk: Uint8Array) => Promise<void>) => {
      await onChunk(new Uint8Array([3]));
      return { photoCount: 1, animalCount: 0, binderCount: 0, totalImageBinaryBytes: 1, skippedPhotoCount: 0 };
    }
  ),
}));
const supportBundleStub = vi.hoisted(() => ({
  buildSupportBundleZipArchive: vi.fn(async () => ({ bytes: new Uint8Array([7]), byteSize: 1 })),
}));
const registryStub = vi.hoisted(() => {
  const parse = vi.fn(async () => ({ preview: true }));
  return {
    parse,
    getPlatformImporterById: vi.fn(() => ({ parse })),
  };
});
const archiveInspectorStub = vi.hoisted(() => ({
  inspectParsedArchiveBeforeRestorePure: vi.fn(() => ({ inspection: true })),
}));

vi.mock('../../domain/backupArchive', () => archiveStub);
vi.mock('../../domain/supportBundle', () => supportBundleStub);
vi.mock('../../domain/importers/registry', () => ({
  getPlatformImporterById: registryStub.getPlatformImporterById,
}));
vi.mock('../../domain/archiveInspector', () => archiveInspectorStub);

import {
  buildCompleteBackupZipOffThread,
  buildCompleteBackupZipToOpfsTmpOffThread,
  buildImporterWorkerSnapshot,
  buildPhotosOnlyZipOffThread,
  buildPhotosOnlyZipToOpfsTmpOffThread,
  buildSupportBundleZipOffThread,
  inspectBackupArchiveOffThread,
  isArchiveWorkerDisabled,
  parseBackupArchiveOffThread,
  parseExternalImportOffThread,
  resetArchiveWorkerForTests,
  terminateIdleArchiveWorker,
} from '../offThreadWorkerClient';
import {
  clearAllDiagnosticLogs,
  clearEmergencySessionTrace,
  captureMemorySample,
  dismissAsyncErrorToast,
  getDiagnosticConfig,
  listDiagnosticLogs,
  persistEntryToIdb,
  subscribeDiagnosticLogs,
  updateDiagnosticConfig,
  writeRingBufferSync,
  emitAsyncErrorToast,
  getActiveAsyncErrorToasts,
  getCurrentDiagnosticRoute,
  getDiagnosticSummary,
  isMemoryLikeError,
  normalizeStoredDiagnosticEntry,
  readEmergencySessionTrace,
  reportLoggerSelfFailure,
  resetAsyncErrorToastsForTests,
  sanitizeLogString,
  setCurrentDiagnosticRoute,
  setFallbackConsoleError,
  shouldIgnoreConsoleDiagnosticMessage,
  shouldLogPressureSample,
  subscribeAsyncErrorToasts,
  updateSessionHeartbeat,
  writeEmergencySessionTraceSync,
} from '../crashLogStore';
import { markBootStable, resetBootStableForTests } from '../bootLog';
import {
  EncryptedSyncPassphraseError,
  appendSyncOperationsToIdb,
  buildDeltaFilePayload,
  clearSyncCheckpointFromIdb,
  configureBackupSyncFolder,
  deleteNamedDirectoryHandleFromIdb,
  disconnectBackupSyncFolder,
  getExportedSyncCounter,
  getPersistedBackupSyncStatus,
  loadNamedDirectoryHandleFromIdb,
  queueSyncOperations,
  reauthorizeBackupSyncFolder,
  resumePersistedDirectorySyncIfGranted,
  saveNamedDirectoryHandleToIdb,
  saveSyncCheckpointToIdb,
  setBackupSyncHandleForTest,
  getOrCreateLocalDeviceId,
  parseDeltaFileJson,
  parseDeltaFileTextAsync,
  pushBackupPayloadToSyncFolder,
  queryDirectoryHandleReadPermission,
  recordExportedSyncOperations,
  selectExportedOperationsToTrim,
  supportsDirectoryPicker,
  syncWithPickedDirectory,
  withCrossTabLock,
  type SyncDirectoryHandleLike,
} from '../localSyncFolderHandles';
import {
  EXPORT_CANARY_INTERVAL_MS,
  CANARY_FAILURE_COOLDOWN_MS,
  clearOpfsPruneSyncWarning,
  isVersionError,
  readOpfsPruneSyncWarning,
  reportLostOpfsRead,
  resolveEffectiveStoragePolicy,
  runOpfsExportCanary,
  shouldRunExportCanary,
} from '../opfsNamespaceAndCanary';
import type { SyncOperation } from '../../domain/syncOutbox';

function operation(deviceId: string, counter: number): SyncOperation {
  return {
    op_id: `${deviceId}-${counter}`,
    entity_type: 'animal',
    entity_uuid: 'animal-1',
    device_id: deviceId,
    timestamp: new Date(Date.UTC(2026, 11, 1, 0, 0, counter)).toISOString(),
    logical_counter: counter,
    field_name: 'weightGrams',
    new_value: counter,
  };
}

function entry(id: string, overrides: Partial<DiagnosticLogEntry> = {}): DiagnosticLogEntry {
  return {
    id,
    timestampIso: '2026-12-11T00:00:00.000Z',
    timestampMs: Date.parse('2026-12-11T00:00:00.000Z'),
    sessionId: 'sess-test',
    level: 'error',
    category: 'runtime',
    route: '/herd',
    message: `message ${id}`,
    ...overrides,
  };
}

/** Smallest in-memory session store the emergency-trace arms read and write. */
function fakeSessionStore(options: { throwOnSet?: number; throwOnRemove?: boolean } = {}) {
  const map = new Map<string, string>();
  let setCalls = 0;
  const store = {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      setCalls += 1;
      if (options.throwOnSet !== undefined && setCalls <= options.throwOnSet) {
        throw new Error('quota exceeded');
      }
      map.set(key, value);
    },
    removeItem: (key: string) => {
      if (options.throwOnRemove) throw new Error('session storage blocked');
      map.delete(key);
    },
  };
  return { store, map };
}

const emptyShellTemplate = buildEmptyShellSnapshot();

/** Clone the shared empty-shell fixture template once per call. */
function emptyShellSnapshot() {
  return structuredClone(emptyShellTemplate);
}


export {
  CANARY_FAILURE_COOLDOWN_MS,
  EXPORT_CANARY_INTERVAL_MS,
  EncryptedSyncPassphraseError,
  appendSyncOperationsToIdb,
  buildCompleteBackupZipOffThread,
  buildCompleteBackupZipToOpfsTmpOffThread,
  buildDeltaFilePayload,
  buildEmptyShellSnapshot,
  buildImporterWorkerSnapshot,
  buildPhotosOnlyZipOffThread,
  buildPhotosOnlyZipToOpfsTmpOffThread,
  buildSupportBundleZipOffThread,
  captureMemorySample,
  clearAllDiagnosticLogs,
  clearEmergencySessionTrace,
  clearOpfsPruneSyncWarning,
  clearSyncCheckpointFromIdb,
  configureBackupSyncFolder,
  deleteNamedDirectoryHandleFromIdb,
  disconnectBackupSyncFolder,
  dismissAsyncErrorToast,
  emitAsyncErrorToast,
  getActiveAsyncErrorToasts,
  getCurrentDiagnosticRoute,
  getDiagnosticConfig,
  getDiagnosticSummary,
  getExportedSyncCounter,
  getOrCreateLocalDeviceId,
  getPersistedBackupSyncStatus,
  inspectBackupArchiveOffThread,
  isArchiveWorkerDisabled,
  isMemoryLikeError,
  isVersionError,
  listDiagnosticLogs,
  loadNamedDirectoryHandleFromIdb,
  markBootStable,
  normalizeStoredDiagnosticEntry,
  parseBackupArchiveOffThread,
  parseDeltaFileJson,
  parseDeltaFileTextAsync,
  parseExternalImportOffThread,
  persistEntryToIdb,
  pushBackupPayloadToSyncFolder,
  queryDirectoryHandleReadPermission,
  queueSyncOperations,
  readEmergencySessionTrace,
  readOpfsPruneSyncWarning,
  reauthorizeBackupSyncFolder,
  recordExportedSyncOperations,
  reportLoggerSelfFailure,
  reportLostOpfsRead,
  resetArchiveWorkerForTests,
  resetAsyncErrorToastsForTests,
  resetBootStableForTests,
  resolveEffectiveStoragePolicy,
  resumePersistedDirectorySyncIfGranted,
  runOpfsExportCanary,
  sanitizeLogString,
  saveNamedDirectoryHandleToIdb,
  saveSyncCheckpointToIdb,
  scopeStorageKey,
  selectExportedOperationsToTrim,
  setBackupSyncHandleForTest,
  setCurrentDiagnosticRoute,
  setFallbackConsoleError,
  shouldIgnoreConsoleDiagnosticMessage,
  shouldLogPressureSample,
  shouldRunExportCanary,
  subscribeAsyncErrorToasts,
  subscribeDiagnosticLogs,
  supportsDirectoryPicker,
  syncWithPickedDirectory,
  terminateIdleArchiveWorker,
  updateDiagnosticConfig,
  updateSessionHeartbeat,
  withCrossTabLock,
  writeEmergencySessionTraceSync,
  writeRingBufferSync,
  logDiagnosticEventMock,
  emitAsyncErrorToastMock,
  isOpfsSupportedMock,
  markTempOpfsFileActiveMock,
  pushBackupPayloadToSyncFolderMock,
  archiveStub,
  supportBundleStub,
  registryStub,
  archiveInspectorStub,
  operation,
  entry,
  fakeSessionStore,
  emptyShellSnapshot,
};
export type { DiagnosticLogEntry, SyncOperation, SyncDirectoryHandleLike };
