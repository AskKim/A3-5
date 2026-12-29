/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Carrier trait list normalization and suspected/confirmed/cleared reconciliation.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/models/helpers.ts` (R10(a)); the barrel re-exports them.
 */

import type { ClearedCarrierProofType, ClearedCarrierRecord } from '../primitives';

/**
 * Cleans and case-insensitively deduplicates a list of genetic carrier trait strings
 * while preserving the user's original capitalization on the first occurrence.
 */
export function normalizeCarrierTraitList(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    if (typeof raw === 'string' && raw.trim()) {
      raw = raw.split(/[;,]+/);
    } else {
      return [];
    }
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw as unknown[]) {
    if (typeof item !== 'string') continue;
    const clean = item.replace(/\s+/g, ' ').trim();
    if (!clean) continue;
    const lower = clean.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    result.push(clean);
  }
  return result;
}

function normalizeCarrierProofTypePure(raw: unknown): ClearedCarrierProofType {
  if (
    raw === 'test_bred' ||
    raw === 'dna_tested' ||
    raw === 'homozygous_locus' ||
    raw === 'breeder_verified'
  ) {
    return raw;
  }
  return 'test_bred';
}

/**
 * Normalizes and case-insensitively deduplicates `clearedCarrierOf` proof records.
 */
function normalizeClearedCarrierList(raw: unknown): ClearedCarrierRecord[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ClearedCarrierRecord[] = [];
  for (const entry of raw) {
    let trait = '';
    let proofType: ClearedCarrierProofType = 'breeder_verified';
    let testBreedingCount: number | undefined;
    let note: string | undefined;
    let recordedAt: string | undefined;

    if (typeof entry === 'string') {
      trait = entry.replace(/\s+/g, ' ').trim();
    } else if (entry && typeof entry === 'object') {
      const obj = entry as Record<string, unknown>;
      trait = typeof obj.trait === 'string' ? obj.trait.replace(/\s+/g, ' ').trim() : '';
      proofType = normalizeCarrierProofTypePure(obj.proofType);
      const countNum = Number(obj.testBreedingCount);
      if (Number.isFinite(countNum) && countNum > 0) {
        testBreedingCount = Math.round(countNum);
      }
      if (typeof obj.note === 'string' && obj.note.trim()) {
        note = obj.note.replace(/\s+/g, ' ').trim();
      }
      if (typeof obj.recordedAt === 'string' && obj.recordedAt.trim()) {
        recordedAt = obj.recordedAt.trim();
      }
    }

    if (!trait) continue;
    const key = trait.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    out.push({
      trait,
      proofType,
      ...(testBreedingCount ? { testBreedingCount } : {}),
      ...(note ? { note } : {}),
      ...(recordedAt ? { recordedAt } : {}),
    });
  }
  return out;
}

/**
 * Normalizes `suspectedCarrierOf`, `confirmedCarrierOf`, and `clearedCarrierOf` together:
 * - Confirmed and Cleared always supersede Suspected.
 * - By default (`priority: 'confirmed'`), Confirmed supersedes Cleared; when `priority: 'cleared'`,
 *   moving a trait into Cleared cleanly strips it from both Confirmed and Suspected.
 */
export function reconcileCarrierTraitLists(
  suspectedRaw: unknown,
  confirmedRaw: unknown,
  clearedRaw?: unknown,
  priority: 'confirmed' | 'cleared' = 'confirmed'
): {
  suspectedCarrierOf: string[];
  confirmedCarrierOf: string[];
  clearedCarrierOf: ClearedCarrierRecord[];
} {
  let confirmedCarrierOf = normalizeCarrierTraitList(confirmedRaw);
  let clearedCarrierOf = normalizeClearedCarrierList(clearedRaw);

  if (priority === 'cleared') {
    const clearedKeys = new Set(clearedCarrierOf.map((c) => c.trait.toLowerCase()));
    confirmedCarrierOf = confirmedCarrierOf.filter((t) => !clearedKeys.has(t.toLowerCase()));
  } else {
    const confirmedKeys = new Set(confirmedCarrierOf.map((t) => t.toLowerCase()));
    clearedCarrierOf = clearedCarrierOf.filter((c) => !confirmedKeys.has(c.trait.toLowerCase()));
  }

  const blockingLower = new Set<string>([
    ...confirmedCarrierOf.map((t) => t.toLowerCase()),
    ...clearedCarrierOf.map((c) => c.trait.toLowerCase()),
  ]);

  const suspectedCarrierOf = normalizeCarrierTraitList(suspectedRaw).filter(
    (t) => !blockingLower.has(t.toLowerCase())
  );

  return { suspectedCarrierOf, confirmedCarrierOf, clearedCarrierOf };
}
