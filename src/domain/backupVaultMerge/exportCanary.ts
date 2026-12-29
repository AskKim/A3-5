/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Makes a small export probe and checks a backup round-trip keeps the herd whole.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Builds and verifies the canary probe and computes pedigree-referenced ids and safe archive folder names.
 */

import { formatTagMatches } from '../formatTags';
import { sha256HexPure, sha256HexTextStream } from '@engine/primitives/crypto';
import { Animal, CURRENT_BACKUP_SCHEMA_VERSION, nowIsoUtc, WorkspaceSnapshot } from '../models';

interface ExportCanaryProbe {
  format: 'pedigree-canary-v1';
  _schemaVersion: number;
  createdAtIso: string;
  workspaceName: string;
  animalCount: number;
  speciesCount: number;
  sampleAnimalIds: string[];
  sampleAnimalNames: string[];
  checksumSha256: string;
}

/** Whether the export canary survived the round trip. */
interface ExportCanaryVerificationResult {
  ok: boolean;
  reason?: string;
}

/** Summary row describing one archived animal. */
export function buildExportCanaryProbe(snapshot: WorkspaceSnapshot): ExportCanaryProbe {
  const sample = (snapshot.animals || []).slice(0, 12);
  const sampleAnimalIds = sample.map((a) => a.id);
  const sampleAnimalNames = sample.map((a) => a.name);
  const workspaceName = snapshot.settings?.workspaceName || 'My Workspace';
  const animalCount = (snapshot.animals || []).length;
  const speciesCount = (snapshot.speciesProfiles || []).length;
  const bodyToHash = JSON.stringify({
    workspaceName,
    animalCount,
    speciesCount,
    sampleAnimalIds,
    sampleAnimalNames,
  });
  return {
    format: 'pedigree-canary-v1',
    _schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
    createdAtIso: nowIsoUtc(),
    workspaceName,
    animalCount,
    speciesCount,
    sampleAnimalIds,
    sampleAnimalNames,
    checksumSha256: sha256HexTextStream(bodyToHash),
  };
}

/** Checks that an exported snapshot still round-trips its canary. */
export function verifyExportCanaryRoundTrip(
  expected: ExportCanaryProbe,
  roundTrippedJson: string
): ExportCanaryVerificationResult {
  try {
    const parsed = JSON.parse(roundTrippedJson) as Partial<ExportCanaryProbe>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, reason: 'Canary file did not parse into an object.' };
    }
    if (!formatTagMatches(parsed.format, 'pedigree-canary-v1')) {
      return { ok: false, reason: 'Canary format header mismatch after OPFS read-back.' };
    }
    if (parsed._schemaVersion !== expected._schemaVersion) {
      return { ok: false, reason: 'Canary schema version drifted on OPFS read-back.' };
    }
    if (!Array.isArray(parsed.sampleAnimalIds) || !Array.isArray(parsed.sampleAnimalNames)) {
      return { ok: false, reason: 'Canary collections missing after OPFS read-back.' };
    }
    const recomputed = sha256HexPure(
      JSON.stringify({
        workspaceName: parsed.workspaceName || '',
        animalCount: Number(parsed.animalCount) || 0,
        speciesCount: Number(parsed.speciesCount) || 0,
        sampleAnimalIds: parsed.sampleAnimalIds,
        sampleAnimalNames: parsed.sampleAnimalNames,
      })
    );
    if (
      recomputed !== expected.checksumSha256 ||
      parsed.checksumSha256 !== expected.checksumSha256 ||
      parsed.animalCount !== expected.animalCount ||
      parsed.speciesCount !== expected.speciesCount ||
      parsed.sampleAnimalIds.length !== expected.sampleAnimalIds.length ||
      parsed.sampleAnimalIds.some((id, idx) => id !== expected.sampleAnimalIds[idx]) ||
      parsed.sampleAnimalNames.some((n, idx) => n !== expected.sampleAnimalNames[idx])
    ) {
      return { ok: false, reason: 'Canary checksum or record payload mismatch on OPFS read-back.' };
    }
    return { ok: true };
  } catch (err) {
    // Returned { ok: false, reason } surfaces canary probe failure to caller.
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'Canary probe verification threw unexpectedly.',
    };
  }
}

// ---------------------------------------------------------------------------
// Cold store Packager (`/cold` Offload & Pedigree-Stub-Safe Restore)
// ---------------------------------------------------------------------------

export function sanitizeArchiveSegment(raw: string, fallback: string): string {
  const cleaned = (raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 44);
  return cleaned || fallback;
}

/**
 * Walks pedigree ancestor links from all remaining (non-offloaded) animals so any target animal
 * appearing anywhere in an active pedigree ancestor chain retains a lightweight Pedigree Reference stub
 * in SQLite/IndexedDB (keeping multi-generation COI & pedigrees 100% unbroken).
 */
export function computePedigreeReferencedIds(
  allAnimals: Animal[],
  offloadingIds: Set<string>
): Set<string> {
  const byId = new Map(allAnimals.map((a) => [a.id, a]));
  const needed = new Set<string>();
  const queue: string[] = [];

  for (const a of allAnimals) {
    if (!offloadingIds.has(a.id)) {
      if (a.sireId) queue.push(a.sireId);
      if (a.damId) queue.push(a.damId);
    }
  }

  const visited = new Set<string>();
  while (queue.length > 0) {
    const id = queue.shift();
    if (!id || visited.has(id)) continue;
    visited.add(id);
    if (offloadingIds.has(id)) {
      needed.add(id);
    }
    const node = byId.get(id);
    if (node) {
      if (node.sireId) queue.push(node.sireId);
      if (node.damId) queue.push(node.damId);
    }
  }

  return needed;
}

/** Packages retired animals into a cold-store bundle. */
