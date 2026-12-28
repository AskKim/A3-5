/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shows what the app's private browser storage holds in its temporary, backup and cold folders: file count, total size and each entry, without changing anything.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Read-only OPFS namespace inspection: `inspectOpfsNamespaces` reads `/tmp`, `/backups` and `/cold`, sizes each file, sorts entries by size then name, and registers the IndexedDB-to-OPFS rescue dumper.
 */

import type { VaultBackupKind, VaultBackupMetadata } from '../../domain/backupVault';
import { getTierStoragePolicy, TierStoragePolicy } from '../../domain/deviceCapability';
import {
  APP_SCHEMA_BUILD_TAG,
  WorkspaceSnapshot,
  CURRENT_BACKUP_SCHEMA_VERSION,
  generateUuid,
  nowIsoUtc,
} from '../../domain/models';
import { utf8StringToBytes } from '@engine/binaryEncoding';
import { createSha256Stream, sha256HexPure } from '@engine/primitives/crypto';
import { openOpfsFileChunkWriter } from '@engine/storage/opfsStream';
import { logDiagnosticEvent } from '../crashLogger';
import { pushBackupPayloadToSyncFolder } from '../localSyncChannels';
import { detectCurrentDeviceCapability } from '../deviceCapabilityDetector';
import {
  getOpfsSubdir,
  isOpfsSupported,
  listDirEntries,
  markTempOpfsFileActive,
  OpfsDirectoryHandle,
  OpfsFileHandle,
  OpfsNamespace,
  readOpfsFileBytes,
  readOpfsFileText,
  removeOpfsEntrySafe,
  unmarkTempOpfsFileActive,
  writeChunksToOpfsDir,
  writeFileToOpfsDir,
} from '../opfsTempStream';
import {
  getSafeIndexedDb,
  getSafeLocalStorage,
  registerIndexedDbOpfsDumper,
  trackActiveIdbConnection,
  trackActiveIdbTransaction,
} from '../storageProbes';
import {
  clearStorageFullKnown,
  isQuotaExceededError,
  reportStorageWriteFailure,
} from '../storageProtection';
import { scopeStorageKey } from '../storageNamespace';

import { dumpIndexedDbDatabaseToOpfs } from './rawDump';


// ---------------------------------------------------------------------------
// 6. Read-Only Namespace Inspection (`/tmp`, `/backups`, `/cold`)
// ---------------------------------------------------------------------------

export interface OpfsNamespaceEntryInfo {
  name: string;
  kind: 'file' | 'directory';
  byteSize: number;
}

export interface OpfsNamespaceSummary {
  namespace: OpfsNamespace;
  exists: boolean;
  fileCount: number;
  totalBytes: number;
  entries: OpfsNamespaceEntryInfo[];
}

export interface OpfsNamespacesInspectionReport {
  supported: boolean;
  inspectedAtIso: string;
  totalFiles: number;
  totalBytes: number;
  namespaces: OpfsNamespaceSummary[];
}

/**
 * Inspects `/tmp`, `/backups`, and `/cold` OPFS namespaces read-only, reporting per-file
 * byte footprints without modifying handles or locks.
 */
export async function inspectOpfsNamespaces(): Promise<OpfsNamespacesInspectionReport> {
  const inspectedAtIso = nowIsoUtc();
  if (!isOpfsSupported()) {
    return {
      supported: false,
      inspectedAtIso,
      totalFiles: 0,
      totalBytes: 0,
      namespaces: (['tmp', 'backups', 'cold'] as OpfsNamespace[]).map((ns) => ({
        namespace: ns,
        exists: false,
        fileCount: 0,
        totalBytes: 0,
        entries: [],
      })),
    };
  }

  const targetNamespaces: OpfsNamespace[] = ['tmp', 'backups', 'cold'];
  const namespaces: OpfsNamespaceSummary[] = [];
  let totalFiles = 0;
  let totalBytes = 0;

  for (const ns of targetNamespaces) {
    const dir = await getOpfsSubdir(ns, false);
    if (!dir) {
      namespaces.push({
        namespace: ns,
        exists: false,
        fileCount: 0,
        totalBytes: 0,
        entries: [],
      });
      continue;
    }

    const rawEntries = await listDirEntries(dir).catch(() => []);
    const entries: OpfsNamespaceEntryInfo[] = [];
    let nsBytes = 0;
    let nsFileCount = 0;

    for (const item of rawEntries) {
      const kind = item.handle.kind === 'directory' ? 'directory' : 'file';
      let byteSize = 0;
      if (kind === 'file') {
        nsFileCount += 1;
        try {
          const file = await (item.handle as OpfsFileHandle).getFile();
          byteSize = Number(file.size) || 0;
        } catch {
          // Absence is the answer: unreadable file size defaults to 0.
          byteSize = 0;
        }
      }
      nsBytes += byteSize;
      entries.push({
        name: item.name,
        kind,
        byteSize,
      });
    }

    entries.sort((a, b) => b.byteSize - a.byteSize || a.name.localeCompare(b.name));
    totalFiles += nsFileCount;
    totalBytes += nsBytes;
    namespaces.push({
      namespace: ns,
      exists: true,
      fileCount: nsFileCount,
      totalBytes: nsBytes,
      entries,
    });
  }

  return {
    supported: true,
    inspectedAtIso,
    totalFiles,
    totalBytes,
    namespaces,
  };
}

registerIndexedDbOpfsDumper((dbName, reason) => dumpIndexedDbDatabaseToOpfs(dbName, reason));
