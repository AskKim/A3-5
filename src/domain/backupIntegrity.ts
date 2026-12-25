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
