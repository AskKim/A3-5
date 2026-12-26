/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Talks to the background worker, so large archives and imports do not freeze the app.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Client Bridge for Off-Thread `.ZIP` Archive Compression/Extraction & Large Imports.
 *
 * Uses `archiveAndImport.worker.ts` in capable browsers so multi-megabyte `.ZIP`
 * builds and external pedigree parses never block the UI thread on mobile devices,
 * while gracefully falling back to yielded async main-thread execution in Node/Vitest
 * or restricted environments where `Worker` is unavailable.
 */

import type { PreRestoreArchiveInspection } from '../domain/archiveInspector';
import type {
  BackupArchiveBuildResult,
  ParsedBackupArchive,
  StreamingZipArchiveSummary,
} from '../domain/backupArchive';
import type {
  ImporterRunOptions,
  PlatformImportPreview,
  RawArchiveInput,
} from '../domain/importers/importerTypes';
import {
  type WorkspaceSnapshot,
  type WorkspaceSettings,
  generateUuid,
  getCoreClockSkewMs,
  nowEpochMs,
} from '../domain/models';
import type {
  SupportBundleBuildParams,
  SupportBundleBuildResult,
} from '../domain/supportBundle';
import type { SpeciesBackupReason } from '../domain/syncAndExports';
import type {
  ArchiveWorkerRequest,
  ArchiveWorkerResponse,
  OpfsTempZipBuildResult,
} from './archiveAndImport.worker';
import { UI_YIELD_MS } from '@utils/timingConstants';
import { registerFreezeLifecycleListener } from './backgroundFreezeCoordinator';
import { logDiagnosticEvent } from './crashLogger';
import {
  isOpfsSupported,
  markTempOpfsFileActive,
  writeTempOpfsFileStreamed,
} from '@engine/storage/opfsStream';

/** Zip build result type re-exported for callers. */
export type { OpfsTempZipBuildResult };

const WORKER_TIMEOUT_MS = 90_000;
const WORKER_IDLE_TERMINATE_MS = 60_000;
const MAX_TRANSIENT_WORKER_FAILURES = 3;

interface PendingWorkerJob {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

let activeWorker: Worker | null = null;
let workerDisabled = false;
let consecutiveWorkerFailures = 0;
let idleTerminateTimer: ReturnType<typeof setTimeout> | null = null;
let freezeListenerUnregister: (() => void) | null = null;
let jobCounter = 0;
const pendingJobs = new Map<string, PendingWorkerJob>();

function clearIdleTerminateTimer(): void {
  if (idleTerminateTimer !== null) {
    clearTimeout(idleTerminateTimer);
    idleTerminateTimer = null;
  }
}

/**
 * Terminates the cached archive/import Web Worker immediately if no jobs are in flight.
 * Triggered on background hide / `pagehide` to release 15–30 MB of mobile worker heap promptly.
 */
export function terminateIdleArchiveWorker(): boolean {
  if (!activeWorker || pendingJobs.size > 0) {
    return false;
  }
  clearIdleTerminateTimer();
  try {
    activeWorker.terminate();
  } catch {
    // Ignore termination errors on already-closing workers
  }
  activeWorker = null;
  return true;
}

function ensureWorkerFreezeListenerInstalled(): void {
  if (freezeListenerUnregister) return;
  freezeListenerUnregister = registerFreezeLifecycleListener({
    id: 'archive-worker-freeze-trim',
    onReleaseResources: () => {
      terminateIdleArchiveWorker();
    },
  });
}

function scheduleIdleTerminateIfEmpty(): void {
  clearIdleTerminateTimer();
  if (!activeWorker || pendingJobs.size > 0) return;
  idleTerminateTimer = setTimeout(() => {
    idleTerminateTimer = null;
    if (activeWorker && pendingJobs.size === 0) {
      try {
        activeWorker.terminate();
      } catch {
        // Ignore
      }
      activeWorker = null;
    }
  }, WORKER_IDLE_TERMINATE_MS);
}

function rejectAndResetWorker(reason: string): void {
  clearIdleTerminateTimer();
  if (activeWorker) {
    try {
      activeWorker.terminate();
    } catch {
      // Ignore termination error
    }
    activeWorker = null;
  }
  const err = new Error(reason);
  for (const job of pendingJobs.values()) {
    clearTimeout(job.timer);
    job.reject(err);
  }
  pendingJobs.clear();
}

function getOrCreateWorker(): Worker | null {
  if (workerDisabled || typeof Worker === 'undefined') {
    return null;
  }
  ensureWorkerFreezeListenerInstalled();
  clearIdleTerminateTimer();
  if (activeWorker) {
    return activeWorker;
  }
  try {
    const worker = new Worker(new URL('./archiveAndImport.worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent<ArchiveWorkerResponse>) => {
      const msg = event.data;
      if (!msg || !msg.id) return;
      const pending = pendingJobs.get(msg.id);
      if (!pending) return;
      pendingJobs.delete(msg.id);
      clearTimeout(pending.timer);
      consecutiveWorkerFailures = 0;
      if (msg.ok) {
        pending.resolve(msg.result);
      } else {
        const message = msg.error || 'Archive worker failed.';
        pending.reject(msg.errorName === 'SyntaxError' ? new SyntaxError(message) : new Error(message));
      }
      scheduleIdleTerminateIfEmpty();
    };
    const handleWorkerFailure = (message: string) => {
      consecutiveWorkerFailures++;
      if (consecutiveWorkerFailures >= MAX_TRANSIENT_WORKER_FAILURES) {
        workerDisabled = true;
      }
      logDiagnosticEvent({
        level: 'warn',
        category: 'runtime',
        message: `Archive worker errored (${message}); resetting worker pool${
          workerDisabled ? ' (switched to main-thread async fallback)' : ''
        }`,
      });
      rejectAndResetWorker(message);
    };
    worker.onerror = (ev) => {
      handleWorkerFailure(ev?.message || 'Web Worker runtime failure');
    };
    worker.onmessageerror = () => {
      // A reply that cannot be deserialized would otherwise hang the job to timeout.
      handleWorkerFailure('Archive worker reply could not be read (messageerror)');
    };
    activeWorker = worker;
    return worker;
  } catch (err) {
    workerDisabled = true;
    logDiagnosticEvent({
      level: 'warn',
      category: 'runtime',
      message:
        'Corrective action: Web Worker unavailable in this browser context — using async main-thread archive processing',
      error: err,
    });
    return null;
  }
}

async function yieldToUiFrame(): Promise<void> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, UI_YIELD_MS);
  });
}

function runInWorker<TResult>(
  buildPayload: (id: string) => ArchiveWorkerRequest
): Promise<TResult> | null {
  const worker = getOrCreateWorker();
  if (!worker) return null;

  const id = `job-${++jobCounter}-${nowEpochMs().toString(36)}-${generateUuid().slice(0, 8)}`;
  const payload: ArchiveWorkerRequest = {
    ...buildPayload(id),
    clockSkewMs: getCoreClockSkewMs(),
  };

  return new Promise<TResult>((resolve, reject) => {
    const timer = setTimeout(() => {
      // Do NOT delete this job first: `rejectAndResetWorker` is what rejects every pending job, so
      // removing the timed-out one here leaves its promise unsettled forever and the caller's
      // spinner up for good. It terminates the worker and rejects this job with the same reason.
      consecutiveWorkerFailures++;
      if (consecutiveWorkerFailures >= MAX_TRANSIENT_WORKER_FAILURES) {
        workerDisabled = true;
      }
      rejectAndResetWorker(
        'Archive operation timed out in background worker. Try a smaller batch or ZIP.'
      );
    }, WORKER_TIMEOUT_MS);

    pendingJobs.set(id, {
      resolve: (value: unknown) => resolve(value as TResult),
      reject,
      timer,
    });
    try {
      worker.postMessage(payload);
    } catch (postErr) {
      // Cleanup and reject pending job promise on postMessage failure.
      pendingJobs.delete(id);
      clearTimeout(timer);
      scheduleIdleTerminateIfEmpty();
      reject(postErr instanceof Error ? postErr : new Error(String(postErr)));
    }
  });
}

/**
 * Strips heavy base64 image payloads from `existingSnapshot.animalPhotos` before sending
 * metadata to the external importer worker so `postMessage` structured cloning stays instant.
 */
export function buildImporterWorkerSnapshot(
  snapshot: WorkspaceSnapshot
): WorkspaceSnapshot {
  const photos = snapshot.animalPhotos ?? [];
  if (photos.length === 0) return snapshot;
  return {
    ...snapshot,
    animalPhotos: photos.map((p) => ({
      ...p,
      thumbnailDataUrl: '',
      dataUrl: '',
    })),
  };
}

async function runStreamedZipMainThreadFallback(
  prefix: string,
  streamFn: (onChunk: (chunk: Uint8Array) => Promise<void>) => Promise<StreamingZipArchiveSummary>
): Promise<OpfsTempZipBuildResult> {
  await yieldToUiFrame();
  if (isOpfsSupported()) {
    const staged = await writeTempOpfsFileStreamed(
      prefix,
      'zip',
      async (writeChunk) => streamFn((chunk) => writeChunk(chunk)),
      { keepActiveAfterWrite: true }
    );
    if (staged) {
      return {
        opfsTempFileName: staged.fileName,
        blob: staged.blob,
        byteSize: staged.byteSize,
        photoCount: staged.meta.photoCount,
        animalCount: staged.meta.animalCount,
        binderCount: staged.meta.binderCount,
        totalImageBinaryBytes: staged.meta.totalImageBinaryBytes,
        skippedPhotoCount: staged.meta.skippedPhotoCount,
        oversizeWarning: staged.meta.oversizeWarning ?? null,
      };
    }
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  const meta = await streamFn(async (chunk) => {
    chunks.push(chunk);
    total += chunk.byteLength;
  });
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return {
    opfsTempFileName: null,
    bytes,
    byteSize: bytes.byteLength,
    photoCount: meta.photoCount,
    animalCount: meta.animalCount,
    binderCount: meta.binderCount,
    totalImageBinaryBytes: meta.totalImageBinaryBytes,
    skippedPhotoCount: meta.skippedPhotoCount,
    oversizeWarning: meta.oversizeWarning ?? null,
  };
}

/** Builds a complete backup ZIP into OPFS off the main thread. */
export async function buildCompleteBackupZipToOpfsTmpOffThread(
  snapshot: WorkspaceSnapshot,
  filterSpecies?: string,
  extraMeta?: {
    backupScope?: 'workspace' | 'species';
    backupReason?: SpeciesBackupReason;
    targetSpecies?: string;
    includeBinders?: boolean;
  }
): Promise<OpfsTempZipBuildResult> {
  const workerPromise = runInWorker<OpfsTempZipBuildResult>((id) => ({
    id,
    kind: 'buildCompleteBackupZipToOpfsTmp',
    snapshot,
    filterSpecies,
    extraMeta,
  }));
  if (workerPromise) {
    const res = await workerPromise;
    if (res.opfsTempFileName) {
      markTempOpfsFileActive(res.opfsTempFileName);
    }
    return res;
  }
  const { streamCompleteBackupZipArchive } = await import('../domain/backupArchive');
  return runStreamedZipMainThreadFallback('archive', (onChunk) =>
    streamCompleteBackupZipArchive(snapshot, onChunk, filterSpecies, extraMeta)
  );
}

/** Builds a photos-only ZIP into OPFS off the main thread. */
export async function buildPhotosOnlyZipToOpfsTmpOffThread(
  snapshot: WorkspaceSnapshot,
  filterSpecies?: string
): Promise<OpfsTempZipBuildResult> {
  const workerPromise = runInWorker<OpfsTempZipBuildResult>((id) => ({
    id,
    kind: 'buildPhotosOnlyZipToOpfsTmp',
    snapshot,
    filterSpecies,
  }));
  if (workerPromise) {
    const res = await workerPromise;
    if (res.opfsTempFileName) {
      markTempOpfsFileActive(res.opfsTempFileName);
    }
    return res;
  }
  const { streamPhotosOnlyZipArchive } = await import('../domain/backupArchive');
  return runStreamedZipMainThreadFallback('photos-archive', (onChunk) =>
    streamPhotosOnlyZipArchive(snapshot, onChunk, filterSpecies)
  );
}

/** Builds a complete backup ZIP off the main thread. */
export async function buildCompleteBackupZipOffThread(
  snapshot: WorkspaceSnapshot,
  filterSpecies?: string,
  extraMeta?: {
    backupScope?: 'workspace' | 'species';
    backupReason?: SpeciesBackupReason;
    targetSpecies?: string;
    includeBinders?: boolean;
  }
): Promise<BackupArchiveBuildResult> {
  const workerPromise = runInWorker<BackupArchiveBuildResult>((id) => ({
    id,
    kind: 'buildCompleteBackupZip',
    snapshot,
    filterSpecies,
    extraMeta,
  }));
  if (workerPromise) {
    return workerPromise;
  }
  await yieldToUiFrame();
  const { buildCompleteBackupZipArchive } = await import('../domain/backupArchive');
  return buildCompleteBackupZipArchive(snapshot, filterSpecies, extraMeta);
}

/** Builds a photos-only ZIP off the main thread. */
export async function buildPhotosOnlyZipOffThread(
  snapshot: WorkspaceSnapshot,
  filterSpecies?: string
): Promise<BackupArchiveBuildResult> {
  const workerPromise = runInWorker<BackupArchiveBuildResult>((id) => ({
    id,
    kind: 'buildPhotosOnlyZip',
    snapshot,
    filterSpecies,
  }));
  if (workerPromise) {
    return workerPromise;
  }
  await yieldToUiFrame();
  const { buildPhotosOnlyZipArchive } = await import('../domain/backupArchive');
  return buildPhotosOnlyZipArchive(snapshot, filterSpecies);
}

/** Parses an uploaded backup archive off the main thread. */
export async function parseBackupArchiveOffThread(
  bytes: Uint8Array,
  fileName: string,
  fallbackSettings: WorkspaceSettings
): Promise<ParsedBackupArchive> {
  const workerPromise = runInWorker<ParsedBackupArchive>((id) => ({
    id,
    kind: 'parseBackupArchive',
    bytes,
    fileName,
    fallbackSettings,
  }));
  if (workerPromise) {
    return workerPromise;
  }
  await yieldToUiFrame();
  const { parseBackupArchiveInput } = await import('../domain/backupArchive');
  return parseBackupArchiveInput(bytes, fileName, fallbackSettings);
}

/** Parses an external import off the main thread. */
export async function parseExternalImportOffThread(
  platformId: string,
  inputs: RawArchiveInput[],
  existingSnapshot: WorkspaceSnapshot,
  options: ImporterRunOptions
): Promise<PlatformImportPreview> {
  const lightSnapshot = buildImporterWorkerSnapshot(existingSnapshot);
  const workerPromise = runInWorker<PlatformImportPreview>((id) => ({
    id,
    kind: 'parseExternalImport',
    platformId,
    inputs,
    existingSnapshot: lightSnapshot,
    options,
  }));
  if (workerPromise) {
    return workerPromise;
  }
  await yieldToUiFrame();
  const { getPlatformImporterById } = await import('../domain/importers/registry');
  return getPlatformImporterById(platformId).parse(inputs, lightSnapshot, options);
}

/** Builds the diagnostic support bundle off the main thread. */
export async function buildSupportBundleZipOffThread(
  params: SupportBundleBuildParams
): Promise<SupportBundleBuildResult> {
  const workerPromise = runInWorker<SupportBundleBuildResult>((id) => ({
    id,
    kind: 'buildSupportBundleZip',
    params,
  }));
  if (workerPromise) {
    return workerPromise;
  }
  await yieldToUiFrame();
  const { buildSupportBundleZipArchive } = await import('../domain/supportBundle');
  return buildSupportBundleZipArchive(params);
}

/** Inspects an archive's metadata off the main thread. */
export async function inspectBackupArchiveOffThread(
  bytes: Uint8Array,
  fileName: string,
  currentSnapshot: WorkspaceSnapshot,
  encrypted = false
): Promise<{
  parsed: ParsedBackupArchive;
  inspection: PreRestoreArchiveInspection;
}> {
  const lightCurrent = buildImporterWorkerSnapshot(currentSnapshot);
  const workerPromise = runInWorker<{
    parsed: ParsedBackupArchive;
    inspection: PreRestoreArchiveInspection;
  }>((id) => ({
    id,
    kind: 'inspectBackupArchive',
    bytes,
    fileName,
    currentSnapshot: lightCurrent,
    encrypted,
  }));
  if (workerPromise) {
    return workerPromise;
  }
  await yieldToUiFrame();
  const [{ parseBackupArchiveInput }, { inspectParsedArchiveBeforeRestorePure }] =
    await Promise.all([
      import('../domain/backupArchive'),
      import('../domain/archiveInspector'),
    ]);
  const parsed = parseBackupArchiveInput(
    bytes,
    fileName,
    lightCurrent.settings
  );
  const inspection = inspectParsedArchiveBeforeRestorePure(parsed, lightCurrent, {
    fileName,
    encrypted,
    schemaVersion: parsed.declaredSchemaVersion ?? undefined,
  });
  return { parsed, inspection };
}

/** True when the archive worker is unavailable and work falls back inline. */
export function isArchiveWorkerDisabled(): boolean {
  return workerDisabled || typeof Worker === 'undefined';
}

/** Resets worker state between tests. */
export function resetArchiveWorkerForTests(): void {
  workerDisabled = false;
  consecutiveWorkerFailures = 0;
  if (freezeListenerUnregister) {
    freezeListenerUnregister();
    freezeListenerUnregister = null;
  }
  rejectAndResetWorker('Archive worker reset.');
}
