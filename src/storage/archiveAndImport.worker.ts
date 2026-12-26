/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A background worker that packs and unpacks archives and handles large imports away from the screen, so the app stays responsive.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Dedicated Web Worker for Off-Thread `.ZIP` Archive Compression/Extraction,
 * Large External Pedigree Parsing, and Diagnostic Support Bundle Packaging.
 *
 * Keeps mobile Chrome/Safari UI threads responsive when compressing hundreds of
 * photos or unpacking multi-thousand-record CSV/JSON pedigree archives.
 */

import '@utils/es2018Shims';
import {
  inspectParsedArchiveBeforeRestorePure,
} from '../domain/archiveInspector';
import {
  buildCompleteBackupZipArchive,
  buildPhotosOnlyZipArchive,
  parseBackupArchiveInput,
  streamCompleteBackupZipArchive,
  streamPhotosOnlyZipArchive,
  StreamingZipArchiveSummary,
} from '../domain/backupArchive';
import type { ImporterRunOptions, RawArchiveInput } from '../domain/importers/importerTypes';
import { getPlatformImporterById } from '../domain/importers/registry';
import { setCoreClockSkewMs } from '../domain/models/helpers';
import type { WorkspaceSnapshot } from '../domain/models/ledgerAndModules';
import type { WorkspaceSettings } from '../domain/models/settingsAndSpecies';
import {
  buildSupportBundleZipArchive,
  type SupportBundleBuildParams,
} from '../domain/supportBundle';
import type { SpeciesBackupReason } from '../domain/syncAndExports';
import { isOpfsSupported } from '@engine/storage/opfsStream';
import { writeTempOpfsFileStreamed } from './opfsTempStream';

export interface OpfsTempZipBuildResult {
  opfsTempFileName: string | null;
  bytes?: Uint8Array;
  blob?: Blob;
  byteSize: number;
  photoCount: number;
  animalCount: number;
  binderCount: number;
  totalImageBinaryBytes: number;
  /** Photos whose image data could not be read; the export message names them. */
  skippedPhotoCount: number;
  /** Set when the archive passes the restore size cap, so the saved line can name it. */
  oversizeWarning: string | null;
}

export type ArchiveWorkerRequest = (
  | {
      id: string;
      kind: 'buildCompleteBackupZip';
      snapshot: WorkspaceSnapshot;
      filterSpecies?: string;
      extraMeta?: {
        backupScope?: 'workspace' | 'species';
        backupReason?: SpeciesBackupReason;
        targetSpecies?: string;
    includeBinders?: boolean;
      };
    }
  | {
      id: string;
      kind: 'buildCompleteBackupZipToOpfsTmp';
      snapshot: WorkspaceSnapshot;
      filterSpecies?: string;
      extraMeta?: {
        backupScope?: 'workspace' | 'species';
        backupReason?: SpeciesBackupReason;
        targetSpecies?: string;
    includeBinders?: boolean;
      };
    }
  | {
      id: string;
      kind: 'buildPhotosOnlyZip';
      snapshot: WorkspaceSnapshot;
      filterSpecies?: string;
    }
  | {
      id: string;
      kind: 'buildPhotosOnlyZipToOpfsTmp';
      snapshot: WorkspaceSnapshot;
      filterSpecies?: string;
    }
  | {
      id: string;
      kind: 'parseBackupArchive';
      bytes: Uint8Array;
      fileName: string;
      fallbackSettings: WorkspaceSettings;
    }
  | {
      id: string;
      kind: 'parseExternalImport';
      platformId: string;
      inputs: RawArchiveInput[];
      existingSnapshot: WorkspaceSnapshot;
      options: ImporterRunOptions;
    }
  | {
      id: string;
      kind: 'buildSupportBundleZip';
      params: SupportBundleBuildParams;
    }
  | {
      id: string;
      kind: 'inspectBackupArchive';
      bytes: Uint8Array;
      fileName: string;
      currentSnapshot: WorkspaceSnapshot;
      encrypted?: boolean;
    }
) & { clockSkewMs?: number };

export type ArchiveWorkerResponse =
  | {
      id: string;
      ok: true;
      result: unknown;
    }
  | {
      id: string;
      ok: false;
      error: string;
      /** Keeps the thrown class across postMessage so the restore door can tell a cut-short JSON file. */
      errorName?: string;
    };

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<ArchiveWorkerRequest>) => void) | null;
  postMessage: (message: ArchiveWorkerResponse, transfer?: Transferable[]) => void;
};

/** A reply that cannot be cloned must still answer, with a plain error the client can read. */
function safePostMessage(message: ArchiveWorkerResponse, transfer?: Transferable[]): void {
  try {
    workerScope.postMessage(message, transfer);
  } catch {
    try {
      workerScope.postMessage({
        id: message.id,
        ok: false,
        error: 'Archive worker result could not be sent back to the app.',
      });
    } catch {
      // Silent: the channel itself is gone; the client timeout/reset path owns recovery.
    }
  }
}

function concatChunks(chunks: Uint8Array[], totalBytes: number): Uint8Array {
  const out = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

async function runStreamedZipInWorker(
  prefix: string,
  streamFn: (onChunk: (chunk: Uint8Array) => Promise<void>) => Promise<StreamingZipArchiveSummary>
): Promise<{ result: OpfsTempZipBuildResult; transfer: Transferable[] }> {
  if (isOpfsSupported()) {
    const staged = await writeTempOpfsFileStreamed(
      prefix,
      'zip',
      async (writeChunk) => streamFn((chunk) => writeChunk(chunk)),
      { keepActiveAfterWrite: true }
    );
    if (staged) {
      return {
        result: {
          opfsTempFileName: staged.fileName,
          byteSize: staged.byteSize,
          photoCount: staged.meta.photoCount,
          animalCount: staged.meta.animalCount,
          binderCount: staged.meta.binderCount,
          totalImageBinaryBytes: staged.meta.totalImageBinaryBytes,
          skippedPhotoCount: staged.meta.skippedPhotoCount,
          oversizeWarning: staged.meta.oversizeWarning ?? null,
        },
        transfer: [],
      };
    }
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  const meta = await streamFn(async (chunk) => {
    chunks.push(chunk);
    total += chunk.byteLength;
  });
  const bytes = concatChunks(chunks, total);
  return {
    result: {
      opfsTempFileName: null,
      bytes,
      byteSize: bytes.byteLength,
      photoCount: meta.photoCount,
      animalCount: meta.animalCount,
      binderCount: meta.binderCount,
      totalImageBinaryBytes: meta.totalImageBinaryBytes,
      skippedPhotoCount: meta.skippedPhotoCount,
      oversizeWarning: meta.oversizeWarning ?? null,
    },
    transfer: [bytes.buffer],
  };
}

async function handleWorkerRequest(req: ArchiveWorkerRequest): Promise<void> {
  if (!req || !req.id) return;
  setCoreClockSkewMs(req.clockSkewMs ?? 0);

  try {
    if (req.kind === 'buildCompleteBackupZip') {
      const result = buildCompleteBackupZipArchive(
        req.snapshot,
        req.filterSpecies,
        req.extraMeta
      );
      safePostMessage(
        { id: req.id, ok: true, result },
        [result.bytes.buffer]
      );
      return;
    }

    if (req.kind === 'buildCompleteBackupZipToOpfsTmp') {
      const { result, transfer } = await runStreamedZipInWorker('archive', (onChunk) =>
        streamCompleteBackupZipArchive(req.snapshot, onChunk, req.filterSpecies, req.extraMeta)
      );
      safePostMessage({ id: req.id, ok: true, result }, transfer);
      return;
    }

    if (req.kind === 'buildPhotosOnlyZip') {
      const result = buildPhotosOnlyZipArchive(req.snapshot, req.filterSpecies);
      safePostMessage(
        { id: req.id, ok: true, result },
        [result.bytes.buffer]
      );
      return;
    }

    if (req.kind === 'buildPhotosOnlyZipToOpfsTmp') {
      const { result, transfer } = await runStreamedZipInWorker('photos-archive', (onChunk) =>
        streamPhotosOnlyZipArchive(req.snapshot, onChunk, req.filterSpecies)
      );
      safePostMessage({ id: req.id, ok: true, result }, transfer);
      return;
    }

    if (req.kind === 'parseBackupArchive') {
      const result = parseBackupArchiveInput(
        req.bytes,
        req.fileName,
        req.fallbackSettings
      );
      safePostMessage({ id: req.id, ok: true, result });
      return;
    }

    if (req.kind === 'parseExternalImport') {
      const result = getPlatformImporterById(req.platformId).parse(
        req.inputs,
        req.existingSnapshot,
        req.options
      );
      safePostMessage({ id: req.id, ok: true, result });
      return;
    }

    if (req.kind === 'buildSupportBundleZip') {
      const result = buildSupportBundleZipArchive(req.params);
      safePostMessage(
        { id: req.id, ok: true, result },
        [result.bytes.buffer]
      );
      return;
    }

    if (req.kind === 'inspectBackupArchive') {
      const parsed = parseBackupArchiveInput(
        req.bytes,
        req.fileName,
        req.currentSnapshot.settings
      );
      const inspection = inspectParsedArchiveBeforeRestorePure(
        parsed,
        req.currentSnapshot,
        {
          fileName: req.fileName,
          encrypted: Boolean(req.encrypted),
          schemaVersion: parsed.declaredSchemaVersion ?? undefined,
        }
      );
      safePostMessage({
        id: req.id,
        ok: true,
        result: { parsed, inspection },
      });
      return;
    }

    safePostMessage({
      id: (req as { id: string }).id,
      ok: false,
      error: 'Unsupported archive worker operation.',
    });
  } catch (err) {
    // Reported to the client as a failed job; safePostMessage owns the fallback reply.
    safePostMessage({
      id: req.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      ...(err instanceof Error ? { errorName: err.name } : {}),
    });
  }
}

workerScope.onmessage = (event: MessageEvent<ArchiveWorkerRequest>) => {
  void handleWorkerRequest(event.data);
};
