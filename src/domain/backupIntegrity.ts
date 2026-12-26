/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stamps a JSON backup with its own byte length and hash, and checks that stamp when the file is read back. A cut or damaged file is refused.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure integrity envelope for JSON workspace backups. Both writers seal the payload object before
 * serializing it; the reader checks the two fields before returning any snapshot. Files written
 * before this check carry neither field and stay readable, with one warning.
 */
import { sha256HexPure } from '@engine/primitives/crypto';

const BACKUP_BYTE_LENGTH_FIELD = '_backupByteLength';
const BACKUP_SHA256_FIELD = '_backupSha256';

/** Exact keeper sentence for a backup whose saved check does not match its contents. */
export const BACKUP_MISMATCH_REFUSAL =
  'This backup was not restored: its contents do not match the check saved with it, so the file is damaged. Nothing in your records was changed. Try another backup.';

/** Exact keeper warning for a backup written before the check existed. */
export const BACKUP_UNSEALED_WARNING =
  'This backup was made before the app could check that a backup is complete, so it cannot tell whether this file was cut short. Check what it brings back before you rely on it.';

/** Exact keeper warning for an older `.SQLITE` backup that carries no seal trailer. */
export const SQLITE_BACKUP_UNSEALED_WARNING =
  'This older SQLite backup has no damage check, so the app could not check this file for damage; it opened, and you should check that the records look right before you rely on it.';

/**
 * File-level seal for raw `.SQLITE` backups. SQLite has no checksum of its own, so a byte changed
 * inside the file can still open as a valid database. The export appends one fixed trailer that
 * holds the SHA-256 of every byte before it; a sealed copy whose bytes no longer match is refused.
 * A file written before this check has no trailer and stays readable. The trailer sits after the
 * pages the SQLite header names, which SQLite itself ignores.
 */
const SQLITE_SEAL_MAGIC = 'PEDIGREE-SQLITE-SEAL-v1:';
const SQLITE_SEAL_HASH_LENGTH = 64;
const SQLITE_SEAL_LENGTH = SQLITE_SEAL_MAGIC.length + SQLITE_SEAL_HASH_LENGTH;

/** Exact error the SQLite reader throws when a sealed backup's bytes do not match its saved check. */
export const SQLITE_BACKUP_SEAL_MISMATCH_ERROR =
  'SQLite backup is damaged or malformed: its contents do not match the check saved with it.';

export type SqliteBackupSealState = 'sealed' | 'unsealed' | 'mismatch';

function readAscii(bytes: Uint8Array, start: number, end: number): string {
  let text = '';
  for (let i = start; i < end; i += 1) text += String.fromCharCode(bytes[i] ?? 0);
  return text;
}

/** Bytes of the database itself, as its own header names them; extra trailing bytes are left out. */
function sqliteBodyByteLength(bytes: Uint8Array): number {
  if (bytes.byteLength < 100) return bytes.byteLength;
  const pageSizeRaw = (bytes[16] << 8) | bytes[17];
  const pageSize = pageSizeRaw === 1 ? 65536 : pageSizeRaw;
  const pageCount =
    ((bytes[28] << 24) >>> 0) + (bytes[29] << 16) + (bytes[30] << 8) + bytes[31];
  if (pageSize >= 512 && pageCount > 0) return pageSize * pageCount;
  return bytes.byteLength;
}

/** Checks the fixed seal trailer, if this file carries one. */
export function checkSqliteBackupSeal(bytes: Uint8Array): SqliteBackupSealState {
  const bodyLength = sqliteBodyByteLength(bytes);
  const extra = bytes.byteLength - bodyLength;
  if (extra <= 0) return 'unsealed';
  const tail = readAscii(bytes, bodyLength, bytes.byteLength);
  if (extra === SQLITE_SEAL_LENGTH) {
    if (!tail.startsWith(SQLITE_SEAL_MAGIC)) return 'mismatch';
    const stored = tail.slice(SQLITE_SEAL_MAGIC.length);
    if (!/^[0-9a-f]{64}$/.test(stored)) return 'mismatch';
    return sha256HexPure(bytes.subarray(0, bodyLength)) === stored ? 'sealed' : 'mismatch';
  }
  // A shortened or shifted seal tail is still damaged, not an older file: an older export was
  // an exact page multiple, while a damaged seal still ends in its hex hash or starts with magic.
  if (extra < SQLITE_SEAL_LENGTH && /[0-9a-f]{32,}$/i.test(tail)) return 'mismatch';
  if (
    extra < SQLITE_SEAL_LENGTH &&
    tail.length >= 8 &&
    SQLITE_SEAL_MAGIC.startsWith(tail.slice(0, Math.min(tail.length, SQLITE_SEAL_MAGIC.length)))
  ) {
    return 'mismatch';
  }
  return 'unsealed';
}

/** Drops a valid seal trailer before the database is read; any other bytes stay as written. */
export function stripSqliteBackupSeal(bytes: Uint8Array): Uint8Array {
  if (checkSqliteBackupSeal(bytes) !== 'sealed') return bytes;
  return bytes.slice(0, sqliteBodyByteLength(bytes));
}

/** Returns a copy of the exported SQLite bytes with the seal trailer appended. */
export function sealSqliteBackupBytes(bytes: Uint8Array): Uint8Array {
  const body = bytes.subarray(0, sqliteBodyByteLength(bytes));
  const hash = sha256HexPure(body);
  const trailer = new TextEncoder().encode(SQLITE_SEAL_MAGIC + hash);
  const sealed = new Uint8Array(body.byteLength + trailer.byteLength);
  sealed.set(body, 0);
  sealed.set(trailer, body.byteLength);
  return sealed;
}

type BackupIntegrityState = 'sealed' | 'unsealed' | 'mismatch';

/**
 * Canonical JSON: object keys sorted by code unit at every depth, so a backup re-saved by another
 * tool that reorders keys still matches its seal. Array order is data and is preserved.
 */
function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

function bodyWithoutIntegrity<T extends Record<string, unknown>>(payload: T): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...payload };
  delete copy[BACKUP_BYTE_LENGTH_FIELD];
  delete copy[BACKUP_SHA256_FIELD];
  return copy;
}

/**
 * Returns a copy of `payload` with the integrity fields set last, computed over the compact JSON
 * body of every other field. The input object is not changed.
 */
export function sealBackupPayload<T extends Record<string, unknown>>(
  payload: T
): T & { _backupByteLength: number; _backupSha256: string } {
  const copy = bodyWithoutIntegrity(payload);
  const body = canonicalJson(copy);
  const byteLength = new TextEncoder().encode(body).length;
  const sha256 = sha256HexPure(body);
  return {
    ...copy,
    [BACKUP_BYTE_LENGTH_FIELD]: byteLength,
    [BACKUP_SHA256_FIELD]: sha256,
  } as T & { _backupByteLength: number; _backupSha256: string };
}

/**
 * Checks the two integrity fields against the parsed object's own body. A file with both fields
 * absent is older than the check and returns `unsealed`; both present and equal returns `sealed`;
 * one field stripped or any mismatch returns `mismatch`.
 */
export function checkedBackupPayload(parsed: Record<string, unknown>): BackupIntegrityState {
  const hasLength = Object.prototype.hasOwnProperty.call(parsed, BACKUP_BYTE_LENGTH_FIELD);
  const hasSha = Object.prototype.hasOwnProperty.call(parsed, BACKUP_SHA256_FIELD);
  if (!hasLength && !hasSha) return 'unsealed';
  if (!hasLength || !hasSha) return 'mismatch';
  const body = bodyWithoutIntegrity(parsed);
  // Canonical first; the insertion-order body is accepted too so backups sealed before
  // canonicalisation stay readable. Either way the hash must match the contents exactly.
  for (const text of [canonicalJson(body), JSON.stringify(body)]) {
    if (
      parsed[BACKUP_BYTE_LENGTH_FIELD] === new TextEncoder().encode(text).length &&
      parsed[BACKUP_SHA256_FIELD] === sha256HexPure(text)
    ) {
      return 'sealed';
    }
  }
  return 'mismatch';
}
