/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: UUID generation, the device clock-skew offset, epoch/ISO timestamps and record stamp normalization.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/models/helpers.ts` (R10(a)); the barrel re-exports them. The module clock-skew state lives beside its readers and writers.
 */

import { randomHexToken } from '@engine/primitives/randomToken';

/**
 * Generates an RFC-4122 v4 UUID using pure JS fallback if `crypto.randomUUID` is unavailable.
 */
export function generateUuid(): string {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  // The fallback is the CSPRNG token helper rather than `Math.random`: a record id is the value a
  // merge resolves a conflict by, so it must not be predictable from the id beside it.
  const hex = randomHexToken(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(
    17,
    20
  )}-${hex.slice(20, 32)}`;
}

let coreClockSkewMs = 0;

/**
 * Sets the active device clock-skew offset (serverMs - localDeviceMs) so pure domain
 * timestamps (`nowEpochMs`, `nowIsoUtc`, `todayDateIso`) automatically compensate for
 * drifted or rewound device clocks without introducing upward `storage/` imports.
 */
export function setCoreClockSkewMs(skewMs: number | null | undefined): void {
  coreClockSkewMs =
    typeof skewMs === 'number' && Number.isFinite(skewMs) ? Math.round(skewMs) : 0;
}

/** Returns the recorded clock-skew offset in milliseconds. */
export function getCoreClockSkewMs(): number {
  return coreClockSkewMs;
}

/**
 * Returns the current UTC epoch milliseconds adjusted for any recorded server clock skew.
 */
export function nowEpochMs(): number {
  return Date.now() + coreClockSkewMs;
}

/**
 * Returns the current UTC timestamp in ISO-8601 format (`YYYY-MM-DDTHH:mm:ss.sssZ`),
 * adjusted for any recorded server clock skew.
 */
export function nowIsoUtc(): string {
  return new Date(nowEpochMs()).toISOString();
}

/**
 * Coerces the `_rev` / `createdAt` / `updatedAt` stamps every persisted record carries: a finite
 * non-negative revision is floored, and a missing timestamp falls back to `fallbackIso`. Spread
 * the result into a normalized record instead of copying these three lines into each normaliser.
 */
export function normalizeRecordStamps(
  obj: Record<string, unknown>,
  fallbackIso: string
): { _rev?: number; createdAt: string; updatedAt: string } {
  const rev = obj._rev;
  return {
    ...(typeof rev === 'number' && Number.isFinite(rev) && rev >= 0 ? { _rev: Math.floor(rev) } : {}),
    createdAt: typeof obj.createdAt === 'string' && obj.createdAt ? obj.createdAt : fallbackIso,
    updatedAt: typeof obj.updatedAt === 'string' && obj.updatedAt ? obj.updatedAt : fallbackIso,
  };
}
