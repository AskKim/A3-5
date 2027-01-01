/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The backup vault itself: keeps several generations of snapshots, upgrades older ones, and checks a backup is readable before trusting it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Hybrid Backup Vault, `_schemaVersion` Migrator, Export Canary,
 * and Cold store Bundle Packager (`src/domain/backupVault.ts`).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript + `fflate` Uint8Array zip/unzip with ZERO browser DOM
 * (`window`, `document`, `navigator`, `indexedDB`) or Node dependencies.
 */

import { gunzipSync, strFromU8, strToU8, zipSync } from 'fflate';
import { formatTagMatches } from './formatTags';

import { latin1StringToBytes, utf8StringToBytes } from '@engine/binaryEncoding';
import { createSha256Stream, sha256HexTextStream } from '@engine/primitives/crypto';
import { iterateJsonTextChunks } from '@engine/primitives/jsonStream';
import {
  isZipMagicBytes,
  MAX_JSON_BACKUP_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  safeUnzipArchiveStrict,
  sanitizeSingleLineText,
  utf8ByteLengthOverCap,
  validateUploadFileSize,
} from './inputSanitization';
import {
  APP_SCHEMA_BUILD_TAG,
  BACKUP_ENVELOPE_FORMAT_VERSION,
  WorkspaceSnapshot,
  WorkspaceSettings,
  buildEmptyFallbackSettings,
  buildEmptyShellSnapshot,
  CURRENT_BACKUP_SCHEMA_VERSION,
  nowIsoUtc,
  assertSchemaNotFromBefore,
  assertSchemaNotFromFuture,
  readDeclaredSchemaVersion,
} from './models';
import { parseWorkspaceBackupJson } from './syncAndExports';

export {
  APP_SCHEMA_BUILD_TAG,
  BACKUP_ENVELOPE_FORMAT_VERSION,
  buildEmptyFallbackSettings,
  buildEmptyShellSnapshot,
  CURRENT_BACKUP_SCHEMA_VERSION,
};
export { isZipMagicBytes };

/**
 * Decodes a base64-encoded gzip JSON payload, such as the build's compressed Admin data.
 *
 * @param base64Gzip - The base64 gzip text.
 * @returns The parsed JSON value.
 */
export function decodeBase64GzipJson<T>(base64Gzip: string): T {
  try {
    const bytes = latin1StringToBytes(atob(base64Gzip));
    return JSON.parse(strFromU8(gunzipSync(bytes))) as T;
  } catch {
    throw new Error('Encoded gzip JSON data could not be read.');
  }
}

import type { VaultBackupKind } from './vaultKindLabels';
export { VAULT_KIND_LABELS } from './vaultKindLabels';
export type { VaultBackupKind } from './vaultKindLabels';

/** Metadata stamped on a vault backup envelope. */
export interface VaultBackupMetadata {
  key: string;
  fileName: string;
  kind: VaultBackupKind;
  schemaVersion: number;
  createdAtIso: string;
  createdByAppVersion: string;
  workspaceName: string;
  animalCount: number;
  photoCount: number;
  speciesCount: number;
  byteSize: number;
  checksumSha256: string;
  source: 'opfs' | 'idb';
  note?: string;
  compressed?: boolean;
}

/** Versioned wrapper around a backup payload and its metadata. */
interface VaultBackupEnvelope {
  format: 'pedigree-vault-backup';
  package: 'Pedigree';
  version: typeof BACKUP_ENVELOPE_FORMAT_VERSION;
  _schemaVersion: number;
  createdAtIso: string;
  createdByAppVersion: string;
  vaultKind: VaultBackupKind;
  checksumSha256: string;
  note?: string;
  snapshot: WorkspaceSnapshot;
}

/** Outcome of migrating an older backup into the current envelope. */
export interface MigratedBackupResult {
  snapshot: WorkspaceSnapshot;
  schemaVersion: number;
  migratedFromVersion: number;
  vaultKind: VaultBackupKind;
  createdAtIso: string;
  checksumValid: boolean | null;
  note?: string;
}

interface VaultEnvelopeOptions {
  kind: VaultBackupKind;
  createdAtIso?: string;
  createdByAppVersion?: string;
  note?: string;
}

/** Marker written into an export to prove a real round trip. */
import {
  sha256HexPure,
} from './backupVaultMerge';

export {
  sha256HexPure,
  buildExportCanaryProbe,
  verifyExportCanaryRoundTrip,
  computePedigreeReferencedIds,
  buildColdStoreBundle,
  extractColdIndexMetadataOnly,
  unpackColdStoreBundle,
  mergeRestoredBundleIntoSnapshot,
  mergeColdStoreBundlesIntoExportSnapshot,
  rebuildColdStoreBundlesFromRestoredSnapshot,
} from './backupVaultMerge';
export type {
  ColdStoreIndexEntry,
  UnpackedColdStoreBundle,
  RebuiltColdStoreBundle,
} from './backupVaultMerge';

function buildVaultEnvelopeHeaderFields(
  checksumSha256: string,
  resolved: {
    kind: VaultBackupKind;
    createdAtIso: string;
    createdByAppVersion?: string;
    note?: string;
  }
): Omit<VaultBackupEnvelope, 'snapshot'> {
  const sanitizedNote = resolved.note ? sanitizeSingleLineText(resolved.note, 220) : undefined;
  return {
    format: 'pedigree-vault-backup',
    package: 'Pedigree',
    version: BACKUP_ENVELOPE_FORMAT_VERSION,
    _schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
    createdAtIso: resolved.createdAtIso,
    createdByAppVersion: resolved.createdByAppVersion || APP_SCHEMA_BUILD_TAG,
    vaultKind: resolved.kind,
    checksumSha256,
    note: sanitizedNote,
  };
}

function buildVaultEnvelopeParts(
  snapshot: WorkspaceSnapshot,
  options: VaultEnvelopeOptions
): {
  envelope: VaultBackupEnvelope;
  headerJson: string;
  snapshotJson: string;
} {
  const createdAtIso = options.createdAtIso || nowIsoUtc();
  const snapshotJson = JSON.stringify(snapshot);
  const checksumSha256 = sha256HexTextStream(snapshotJson);
  const headerFields = buildVaultEnvelopeHeaderFields(checksumSha256, {
    ...options,
    createdAtIso,
  });
  return {
    envelope: {
      ...headerFields,
      snapshot,
    },
    headerJson: JSON.stringify(headerFields),
    snapshotJson,
  };
}

/** A vault envelope plus its JSON text as a re-runnable chunk stream. */
interface StreamedVaultBackupJson {
  envelope: VaultBackupEnvelope;
  byteSize: number;
  /** Re-callable because an OPFS quota retry restarts the write from the first chunk. */
  chunks: () => Generator<string>;
}

/**
 * Streams a vault envelope as JSON text instead of stringifying it twice: the snapshot is
 * walked once to hash it for the header checksum and once more to write it, so peak memory is
 * the snapshot object plus one chunk rather than two or three full serialized copies. The
 * emitted text concatenates to exactly the same JSON as `JSON.stringify(envelope)`, which is
 * what the loader re-hashes when it verifies the checksum.
 */
export function createVaultBackupJsonStream(
  snapshot: WorkspaceSnapshot,
  options: VaultEnvelopeOptions
): StreamedVaultBackupJson {
  const createdAtIso = options.createdAtIso || nowIsoUtc();
  const hash = createSha256Stream();
  let snapshotByteSize = 0;
  for (const chunk of iterateJsonTextChunks(snapshot)) {
    const bytes = utf8StringToBytes(chunk);
    hash.update(bytes);
    snapshotByteSize += bytes.byteLength;
  }

  const headerFields = buildVaultEnvelopeHeaderFields(hash.digestHex(), {
    ...options,
    createdAtIso,
  });
  const headerPrefixJson = `${JSON.stringify(headerFields).slice(0, -1)},"snapshot":`;
  const byteSize = utf8StringToBytes(headerPrefixJson).byteLength + snapshotByteSize + 1;

  return {
    envelope: { ...headerFields, snapshot },
    byteSize,
    chunks: function* vaultBackupJsonChunks(): Generator<string> {
      yield headerPrefixJson;
      yield* iterateJsonTextChunks(snapshot);
      yield '}';
    },
  };
}

/** Wraps a payload in the versioned vault envelope. */
export function buildVaultBackupEnvelope(
  snapshot: WorkspaceSnapshot,
  options: {
    kind: VaultBackupKind;
    createdAtIso?: string;
    createdByAppVersion?: string;
    note?: string;
  }
): VaultBackupEnvelope {
  return buildVaultEnvelopeParts(snapshot, options).envelope;
}

/** Serializes a vault envelope to JSON text. */
export function serializeVaultBackupEnvelope(
  snapshot: WorkspaceSnapshot,
  options: {
    kind: VaultBackupKind;
    createdAtIso?: string;
    createdByAppVersion?: string;
    note?: string;
  }
): { envelope: VaultBackupEnvelope; jsonText: string } {
  const envelope = buildVaultBackupEnvelope(snapshot, options);
  const jsonText = JSON.stringify(envelope, null, 2);
  return { envelope, jsonText };
}

/** Whether a pre-upgrade backup matches its checksum. */
interface PreUpgradeBackupVerificationResult {
  ok: boolean;
  checksumSha256: string;
  schemaVersion: number;
  animalCount: number;
  reason?: string;
}

/**
 * Generates a `_schemaVersion`-stamped, SHA-256-checksummed `pre_upgrade` JSON backup
 * and validates its round-trip parse & checksum in memory before returning.
 */
export function buildVerifiedPreUpgradeJsonBackup(
  snapshot: WorkspaceSnapshot,
  createdByAppVersion: string = APP_SCHEMA_BUILD_TAG,
  note = 'Automated pre-upgrade SHA-256 verified backup'
): {
  envelope: VaultBackupEnvelope;
  jsonText: string;
  verification: PreUpgradeBackupVerificationResult;
} {
  const { envelope, jsonText } = serializeVaultBackupEnvelope(snapshot, {
    kind: 'pre_upgrade',
    createdByAppVersion,
    note,
  });
  const verification = verifyPreUpgradeJsonBackup(jsonText, envelope.checksumSha256);
  if (!verification.ok) {
    throw new Error(verification.reason || 'Pre-upgrade backup checksum verification failed.');
  }
  return { envelope, jsonText, verification };
}

/** Verifies a pre-upgrade backup's checksum before it is used. */
export function verifyPreUpgradeJsonBackup(
  jsonText: string,
  expectedChecksumSha256?: string
): PreUpgradeBackupVerificationResult {
  try {
    const parsedRaw = JSON.parse(jsonText) as Record<string, unknown>;
    const declaredChecksum =
      typeof parsedRaw?.checksumSha256 === 'string'
        ? parsedRaw.checksumSha256.trim().toLowerCase()
        : '';
    if (!declaredChecksum) {
      return {
        ok: false,
        checksumSha256: '',
        schemaVersion: Number(parsedRaw?._schemaVersion) || 0,
        animalCount: 0,
        reason: 'Pre-upgrade backup is missing a SHA-256 checksum.',
      };
    }
    if (expectedChecksumSha256 && declaredChecksum !== expectedChecksumSha256.trim().toLowerCase()) {
      return {
        ok: false,
        checksumSha256: declaredChecksum,
        schemaVersion: Number(parsedRaw?._schemaVersion) || 0,
        animalCount: 0,
        reason: 'Pre-upgrade backup SHA-256 checksum mismatch.',
      };
    }
    const migrated = migrateAndValidateBackupEnvelope(parsedRaw);
    return {
      ok: migrated.checksumValid === true,
      checksumSha256: declaredChecksum,
      schemaVersion: migrated.schemaVersion,
      animalCount: migrated.snapshot.animals.length,
    };
  } catch (err) {
    // Returned { ok: false, reason } surfaces pre-upgrade backup verification failure.
    return {
      ok: false,
      checksumSha256: '',
      schemaVersion: 0,
      animalCount: 0,
      reason: err instanceof Error ? err.message : 'Pre-upgrade backup verification failed.',
    };
  }
}

/** Entry name of the JSON payload inside a vault ZIP. */
const VAULT_ZIP_ENTRY_NAME = 'vault-backup.json';

/**
 * Serializes a schema-v6 vault backup envelope into a compact deflate-compressed `.vault.zip` archive,
 * avoiding pretty-print whitespace bloat and reducing OPFS quota footprint by ~70–90% on text/records.
 * Reuses `snapshotJson` once instead of stringifying the entire snapshot tree twice in memory.
 */
export function serializeCompressedVaultBackupZip(
  snapshot: WorkspaceSnapshot,
  options: {
    kind: VaultBackupKind;
    createdAtIso?: string;
    createdByAppVersion?: string;
    note?: string;
  }
): { envelope: VaultBackupEnvelope; zipBytes: Uint8Array } {
  const { envelope, headerJson, snapshotJson } = buildVaultEnvelopeParts(snapshot, options);
  const compactJson = `${headerJson.slice(0, -1)},"snapshot":${snapshotJson}}`;
  const zipBytes = zipSync({
    [VAULT_ZIP_ENTRY_NAME]: [strToU8(compactJson), { level: 6 }],
  });
  return { envelope, zipBytes };
}

/**
 * Extracts raw JSON string from either a plain `.json` vault file or a compressed `.vault.zip` archive.
 */
export function extractVaultJsonTextFromPayload(
  payload: string | Uint8Array,
  fileName = 'vault-backup'
): string {
  if (typeof payload === 'string') {
    if (utf8ByteLengthOverCap(payload, MAX_JSON_BACKUP_BYTES) > MAX_JSON_BACKUP_BYTES) {
      throw new Error('Vault backup JSON exceeds the maximum safe JSON size limit.');
    }
    return payload;
  }
  if (isZipMagicBytes(payload) || fileName.toLowerCase().endsWith('.zip')) {
    const sizeCheck = validateUploadFileSize(
      fileName || 'vault-backup.zip',
      payload.byteLength,
      MAX_ZIP_ARCHIVE_BYTES,
      'a compressed vault backup'
    );
    if (!sizeCheck.ok) {
      throw new Error(sizeCheck.error);
    }
    const unzipped = safeUnzipArchiveStrict(payload, {
      archiveName: fileName || 'vault-backup.zip',
      entryFilter: (entryPath) =>
        entryPath === VAULT_ZIP_ENTRY_NAME || entryPath.toLowerCase().endsWith('.json'),
    });
    const inner =
      unzipped[VAULT_ZIP_ENTRY_NAME] ??
      Object.entries(unzipped).find(([p]) => p.toLowerCase().endsWith('.json'))?.[1];
    if (!inner || inner.byteLength === 0) {
      throw new Error('Compressed vault backup archive does not contain vault-backup.json.');
    }
    if (inner.byteLength > MAX_JSON_BACKUP_BYTES) {
      throw new Error('Vault backup JSON inside the archive exceeds the maximum safe JSON size limit.');
    }
    return strFromU8(inner);
  }
  if (payload.byteLength > MAX_JSON_BACKUP_BYTES) {
    throw new Error('Vault backup JSON exceeds the maximum safe JSON size limit.');
  }
  return strFromU8(payload);
}

/**
 * Verifies a downloaded `.vault.zip` envelope without writing anything: the archive must hold
 * `vault-backup.json`, its root must be a `pedigree-vault-backup` envelope, and its
 * `checksumSha256` must match the SHA-256 of `JSON.stringify(snapshot)` — the same payload text
 * `buildVaultEnvelopeParts` hashes when the writer saves a Backup Copy. Returns the verified
 * metadata row and migrated snapshot for the existing restore path.
 */
export function verifyDownloadedVaultBackupZip(
  bytes: Uint8Array,
  fileName: string,
  fallbackSettings: WorkspaceSettings = buildEmptyFallbackSettings()
): { meta: VaultBackupMetadata; migrated: MigratedBackupResult } {
  const cleanName = fileName.trim();
  function throwBackupRefusal(reason?: string): never {
    if (reason) throw new Error(`${reason} Nothing in your records was changed.`);
    const label = cleanName || 'That file';
    throw new Error(
      `"${label}" is not a whole Backup Copy from this app, so it was not opened and nothing in your records were changed.`
    );
  }
  if (!cleanName || /[\\/]/.test(cleanName)) throwBackupRefusal();
  if (!isZipMagicBytes(bytes)) throwBackupRefusal();
  const sizeCheck = validateUploadFileSize(
    cleanName,
    bytes.byteLength,
    MAX_ZIP_ARCHIVE_BYTES,
    'a compressed vault backup'
  );
  if (!sizeCheck.ok) throwBackupRefusal(sizeCheck.error);
  let unzipped: Record<string, Uint8Array> | null = null;
  try {
    unzipped = safeUnzipArchiveStrict(bytes, {
      archiveName: cleanName,
      entryFilter: (entryPath) => entryPath === VAULT_ZIP_ENTRY_NAME,
    });
  } catch {
    // Any archive read error becomes the one plain refusal sentence.
    throwBackupRefusal();
  }
  if (!unzipped) throwBackupRefusal();
  const inner = unzipped[VAULT_ZIP_ENTRY_NAME];
  if (!inner || inner.byteLength === 0) throwBackupRefusal();
  const jsonText = strFromU8(inner);
  const textCheck = validateUploadFileSize(
    'vault-backup.json',
    inner.byteLength,
    MAX_JSON_BACKUP_BYTES,
    'a JSON backup file'
  );
  if (!textCheck.ok) throwBackupRefusal(textCheck.error);
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    // Unreadable JSON becomes the one plain refusal sentence.
    throwBackupRefusal();
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throwBackupRefusal();
  const record = parsed as Record<string, unknown>;
  if (!formatTagMatches(record.format, 'pedigree-vault-backup')) throwBackupRefusal();
  const rawSnapshot = record.snapshot;
  if (!rawSnapshot || typeof rawSnapshot !== 'object' || Array.isArray(rawSnapshot)) throwBackupRefusal();
  const declaredChecksum =
    typeof record.checksumSha256 === 'string' ? record.checksumSha256.trim().toLowerCase() : '';
  if (!/^[0-9a-f]{64}$/.test(declaredChecksum)) throwBackupRefusal();
  const computed = sha256HexPure(JSON.stringify(rawSnapshot));
  if (computed !== declaredChecksum)
    throwBackupRefusal(
      'This Backup Copy was changed after it was saved, so it no longer matches its saved check value.'
    );
  let migrated: MigratedBackupResult | null = null;
  try {
    migrated = migrateAndValidateBackupEnvelope(record, fallbackSettings);
  } catch (err) {
    // Envelope validation errors become a plain refusal sentence that names the reason.
    const msg = err instanceof Error ? err.message : '';
    if (/newer version/i.test(msg))
      throwBackupRefusal('This Backup Copy was made by a newer version of the app. Update the app first, then restore it.');
    if (/older version/i.test(msg))
      throwBackupRefusal('This Backup Copy was made by an older version of the app that this build cannot read, and there is no upgrade path.');
    throwBackupRefusal();
  }
  if (!migrated || migrated.checksumValid !== true) throwBackupRefusal();
  const snapshot = migrated.snapshot;
  const rawSchema = Number(record._schemaVersion);
  const meta: VaultBackupMetadata = {
    key: cleanName,
    fileName: cleanName,
    kind: migrated.vaultKind,
    schemaVersion: Number.isFinite(rawSchema) && rawSchema > 0 ? rawSchema : migrated.schemaVersion,
    createdAtIso: migrated.createdAtIso,
    createdByAppVersion:
      typeof record.createdByAppVersion === 'string'
        ? record.createdByAppVersion
        : APP_SCHEMA_BUILD_TAG,
    workspaceName: snapshot.settings.workspaceName || 'My Workspace',
    animalCount: snapshot.animals.length,
    photoCount: (snapshot.animalPhotos || []).length,
    speciesCount: snapshot.speciesProfiles.length,
    byteSize: bytes.byteLength,
    checksumSha256: declaredChecksum,
    source: 'opfs',
    note: migrated.note,
    compressed: true,
  };
  return { meta, migrated };
}

/**
 * Validates root JSON shape, verifies optional SHA-256 vault checksums, and transforms
 * legacy `v3`/`v4`/`v5` or nested Vault `_schemaVersion` payloads in memory BEFORE committing
 * anything to SQLite/IndexedDB.
 */
export function migrateAndValidateBackupEnvelope(
  rawInput: string | Record<string, unknown>,
  fallbackSettings: WorkspaceSettings = buildEmptyFallbackSettings()
): MigratedBackupResult {
  let rawObj: unknown;
  if (typeof rawInput === 'string') {
    const sizeCheck = validateUploadFileSize(
      'vault-backup.json',
      utf8ByteLengthOverCap(rawInput, MAX_JSON_BACKUP_BYTES),
      MAX_JSON_BACKUP_BYTES,
      'a JSON backup file'
    );
    if (!sizeCheck.ok) {
      throw new Error(sizeCheck.error);
    }
    try {
      rawObj = JSON.parse(rawInput);
    } catch {
      // Keep SyntaxError so callers still classify this as a cut-short file, with clear words.
      throw new SyntaxError('Backup file is not valid JSON.');
    }
  } else {
    rawObj = rawInput;
  }

  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) {
    throw new Error('Backup JSON root must be a non-empty JSON object.');
  }

  const record = rawObj as Record<string, unknown>;
  const isVaultEnvelope =
    formatTagMatches(record.format, 'pedigree-vault-backup') &&
    record.snapshot &&
    typeof record.snapshot === 'object' &&
    !Array.isArray(record.snapshot);

  // One read of the stamp for the whole function: an envelope's header is the only schema record in
  // the file, and reading it twice with different fallbacks let the reported origin disagree with
  // the guard. A direct pre-envelope payload still keeps its old schema number in `version`; an
  // envelope reuses that field for the container-format revision, so only `_schemaVersion` counts.
  const declaredSchemaVersion = readDeclaredSchemaVersion(record, {
    legacyVersionField: !isVaultEnvelope,
  });
  const migratedFromVersion = declaredSchemaVersion ?? 5;

  const vaultKind: VaultBackupKind =
    record.vaultKind === 'monthly' ||
    record.vaultKind === 'pre_upgrade' ||
    record.vaultKind === 'manual' ||
    record.vaultKind === 'pre_reset' ||
    record.vaultKind === 'recovery_dump'
      ? record.vaultKind
      : 'manual';

  const createdAtIso =
    typeof record.createdAtIso === 'string' && record.createdAtIso
      ? record.createdAtIso
      : typeof record.exportedAtIsoUtc === 'string' && record.exportedAtIsoUtc
      ? record.exportedAtIsoUtc
      : nowIsoUtc();

  const note =
    typeof record.note === 'string' && record.note.trim()
      ? sanitizeSingleLineText(record.note, 220)
      : undefined;

  if (isVaultEnvelope) {
    // The envelope header is the only schema record in the file — the inner snapshot carries no
    // stamp — so a newer envelope would pass every other check and be parsed as if it were this
    // build's schema, dropping whatever the newer build added. Refuse it by name instead.
    assertSchemaNotFromFuture(declaredSchemaVersion, 'vault backup');
    assertSchemaNotFromBefore(declaredSchemaVersion, 'vault backup');

    const rawSnapshotObj = record.snapshot as Record<string, unknown>;
    if (!Array.isArray(rawSnapshotObj.animals) || !Array.isArray(rawSnapshotObj.speciesProfiles)) {
      throw new Error('Vault backup envelope is missing required animals or speciesProfiles collections.');
    }

    const rawSnapshotJson = JSON.stringify(rawSnapshotObj);
    const declaredChecksum =
      typeof record.checksumSha256 === 'string' ? record.checksumSha256.trim().toLowerCase() : '';
    // Every envelope this build writes carries a checksum. One without it was edited, rebuilt
    // by something else, or relabelled to an older schema stamp to dodge verification, so it
    // is refused rather than accepted as "nothing to verify" — that silent path is how a
    // tampered file restored clean. A genuinely old checksum-less envelope is refused too
    // until the keeper chooses a legacy remedy (human attention register).
    if (!declaredChecksum) {
      throw new Error(
        'Vault backup is missing its SHA-256 checksum, so it cannot be verified. It was not restored — re-export it from the app instead.'
      );
    }
    let checksumValid: boolean | null = null;
    if (declaredChecksum) {
      const computed = sha256HexPure(rawSnapshotJson);
      checksumValid = computed === declaredChecksum;
      if (!checksumValid) {
        throw new Error(
          'Vault backup checksum verification failed — the file may be truncated or corrupted.'
        );
      }
    }

    const migratedSnapshot = parseWorkspaceBackupJson(rawSnapshotJson, fallbackSettings);
    return {
      snapshot: migratedSnapshot,
      schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
      migratedFromVersion,
      vaultKind,
      createdAtIso,
      checksumValid,
      note,
    };
  }

  // Legacy or direct `pedigree-backup` / raw `WorkspaceSnapshot` JSON
  const snapshotJson = typeof rawInput === 'string' ? rawInput : JSON.stringify(record);
  const migratedSnapshot = parseWorkspaceBackupJson(snapshotJson, fallbackSettings);

  return {
    snapshot: migratedSnapshot,
    schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
    migratedFromVersion,
    vaultKind,
    createdAtIso,
    checksumValid: null,
    note,
  };
}

/**
 * Accepts either plain `.json` vault text or compressed `.vault.zip` bytes and migrates/validates cleanly.
 */
export function deserializeVaultBackupPayload(
  payload: string | Uint8Array,
  fallbackSettings: WorkspaceSettings = buildEmptyFallbackSettings(),
  fileName = 'vault-backup'
): MigratedBackupResult {
  const jsonText = extractVaultJsonTextFromPayload(payload, fileName);
  return migrateAndValidateBackupEnvelope(jsonText, fallbackSettings);
}

// ---------------------------------------------------------------------------
// Export Canary Probe & Round-Trip Checksum Verifier
// ---------------------------------------------------------------------------

