/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Quietly checks in the background that the browser can still write and read back a small storage probe, at most every 12 hours and with a 1-hour cooldown after a failure.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Idle OPFS export canary: `shouldRunExportCanary` checks visibility, interval and failure cooldown; `runOpfsExportCanary` writes a lightweight `canary-probe.json` to `/tmp`, verifies the round trip, records last-run and last-fail keys, and removes the probe in `finally`.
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

import { resolveEffectiveStoragePolicy } from './namespaceLock';


export const EXPORT_CANARY_INTERVAL_MS = 12 * 60 * 60 * 1000;
export const CANARY_FAILURE_COOLDOWN_MS = 60 * 60 * 1000;
const CANARY_LAST_RUN_KEY = scopeStorageKey('pedigree.opfsCanaryLastRunMs.v1');
const CANARY_LAST_FAIL_KEY = scopeStorageKey('pedigree.opfsCanaryLastFailMs.v1');
const CANARY_PROBE_FILE = 'canary-probe.json';

export function shouldRunExportCanary(nowMs: number = Date.now()): boolean {
  if (!isOpfsSupported()) return false;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return false;
  const ls = getSafeLocalStorage();
  if (!ls) return true;
  try {
    const failRaw = ls.getItem(CANARY_LAST_FAIL_KEY);
    if (failRaw) {
      const failMs = Number(failRaw);
      if (Number.isFinite(failMs) && failMs > 0 && nowMs - failMs < CANARY_FAILURE_COOLDOWN_MS) {
        return false;
      }
    }
    const raw = ls.getItem(CANARY_LAST_RUN_KEY);
    if (!raw) return true;
    const prevMs = Number(raw);
    if (!Number.isFinite(prevMs) || prevMs <= 0) return true;
    return nowMs - prevMs >= EXPORT_CANARY_INTERVAL_MS;
  } catch {
    // Capability probe: blocked localStorage allows canary export check.
    return true;
  }
}

function recordCanaryFailureTimestamp(): void {
  const ls = getSafeLocalStorage();
  if (!ls) return;
  try {
    ls.setItem(CANARY_LAST_FAIL_KEY, String(Date.now()));
  } catch {
    // Non-fatal
  }
}

export async function runOpfsExportCanary(
  snapshot: WorkspaceSnapshot
): Promise<{ ok: boolean; skipped?: boolean; skippedHeavyZip?: boolean; reason?: string }> {
  if (!isOpfsSupported()) {
    return { ok: true, skipped: true };
  }
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
    return { ok: true, skipped: true };
  }

  const policy = resolveEffectiveStoragePolicy();
  const tmpDir = await getOpfsSubdir('tmp', true);
  if (!tmpDir) {
    return { ok: true, skipped: true };
  }

  // Keep canary strictly to a lightweight metadata JSON probe (never compress heavy ZIP payloads
  // during background canary checks when policy.skipHeavyCanaryZip is active on Tier 1).
  const { buildExportCanaryProbe, verifyExportCanaryRoundTrip } = await import(
    '../../domain/backupVault'
  );
  const probe = buildExportCanaryProbe(snapshot);
  const serialized = JSON.stringify(probe);
  markTempOpfsFileActive(CANARY_PROBE_FILE);
  try {
    await writeFileToOpfsDir(tmpDir, CANARY_PROBE_FILE, serialized);
    const readBack = await readOpfsFileText(tmpDir, CANARY_PROBE_FILE);
    if (!readBack) {
      recordCanaryFailureTimestamp();
      return {
        ok: false,
        skippedHeavyZip: policy.skipHeavyCanaryZip,
        reason: 'OPFS canary probe could not be read back after writing.',
      };
    }
    const verified = verifyExportCanaryRoundTrip(probe, readBack);
    if (!verified.ok) {
      recordCanaryFailureTimestamp();
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: `Export canary verification failed: ${verified.reason || 'unknown mismatch'}`,
      });
      return { ok: false, skippedHeavyZip: policy.skipHeavyCanaryZip, reason: verified.reason };
    }

    const ls = getSafeLocalStorage();
    if (ls) {
      try {
        ls.setItem(CANARY_LAST_RUN_KEY, String(Date.now()));
        ls.removeItem(CANARY_LAST_FAIL_KEY);
      } catch (err) {
        if (isQuotaExceededError(err)) reportStorageWriteFailure('save canary', err);
      }
    }
    return { ok: true, skippedHeavyZip: policy.skipHeavyCanaryZip };
  } catch (err) {
    recordCanaryFailureTimestamp();
    if (isQuotaExceededError(err)) reportStorageWriteFailure('run canary', err);
    const reason = err instanceof Error ? err.message : 'OPFS canary probe write error';
    logDiagnosticEvent({
      level: 'warn',
      category: isQuotaExceededError(err) ? 'memory' : 'storage',
      message: `Export canary failed: ${reason}`,
      error: err,
    });
    return { ok: false, reason };
  } finally {
    unmarkTempOpfsFileActive(CANARY_PROBE_FILE);
    await removeOpfsEntrySafe(tmpDir, CANARY_PROBE_FILE);
  }
}
// ---------------------------------------------------------------------------
