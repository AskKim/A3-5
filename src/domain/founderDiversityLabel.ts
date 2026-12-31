/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Gives a plain-English Genetic Diversity label for a candidate
 * Dam x Sire pairing, based on how rare or common each shared founder is across the site.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper (WO-104 slice A). No DOM/React imports. Deterministic. Never mutates input.
 * Share entries that are not finite or outside 0..100 are ignored. Missing/invalid usage maps
 * are treated as empty.
 */

export type FounderDiversityLabel =
  | 'preserves-rare-line'
  | 'concentrates-top-sire'
  | 'balanced'
  | 'no-founder-data';

export interface FounderShareEntry {
  founderId: unknown;
  sharePercent: unknown;
}

export interface FounderDiversityInput {
  sireFounderShares?: readonly FounderShareEntry[] | null;
  damFounderShares?: readonly FounderShareEntry[] | null;
  siteFounderUsage?: Record<string, unknown> | null;
}

export interface FounderDiversityResult {
  label: FounderDiversityLabel;
  rarestFounderId: string | number | null;
  rarestSharePercent: number;
  mostUsedFounderId: string | number | null;
  topUsedSharePercent: number;
}

function cleanShares(list: unknown): Array<{ founderId: unknown; sharePercent: number }> {
  if (!Array.isArray(list)) return [];
  const out: Array<{ founderId: unknown; sharePercent: number }> = [];
  for (const entry of list) {
    if (entry === null || typeof entry !== 'object') continue;
    const e = entry as { founderId?: unknown; sharePercent?: unknown };
    const share = e.sharePercent;
    if (typeof share !== 'number' || !Number.isFinite(share)) continue;
    if (share < 0 || share > 100) continue;
    if (e.founderId === null || e.founderId === undefined) continue;
    out.push({ founderId: e.founderId, sharePercent: share });
  }
  return out;
}

function cleanUsage(map: unknown): Map<string, number> {
  const out = new Map<string, number>();
  if (map === null || typeof map !== 'object' || Array.isArray(map)) return out;
  for (const [key, value] of Object.entries(map as Record<string, unknown>)) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    if (value < 0) continue;
    out.set(key, value);
  }
  return out;
}

function usageFor(usage: Map<string, number>, founderId: unknown): number {
  if (typeof founderId === 'string' && usage.has(founderId)) return usage.get(founderId) as number;
  const asString = String(founderId);
  if (usage.has(asString)) return usage.get(asString) as number;
  return 0;
}

export function founderDiversityLabel(input: FounderDiversityInput | null | undefined): FounderDiversityResult {
  const empty: FounderDiversityResult = {
    label: 'no-founder-data',
    rarestFounderId: null,
    rarestSharePercent: 0,
    mostUsedFounderId: null,
    topUsedSharePercent: 0,
  };

  if (input === null || input === undefined || typeof input !== 'object') return empty;

  const sireShares = cleanShares(input.sireFounderShares);
  const damShares = cleanShares(input.damFounderShares);
  if (sireShares.length === 0 || damShares.length === 0) return empty;

  const usage = cleanUsage(input.siteFounderUsage);

  const sireMap = new Map<unknown, number>();
  for (const e of sireShares) sireMap.set(e.founderId, e.sharePercent);
  const damMap = new Map<unknown, number>();
  for (const e of damShares) damMap.set(e.founderId, e.sharePercent);

  const shared: unknown[] = [];
  for (const id of sireMap.keys()) {
    if (damMap.has(id)) shared.push(id);
  }

  const totalPairs = usage.size > 0 ? Math.max(0, ...Array.from(usage.values())) : 0;

  // First match wins: rare line.
  for (const id of shared) {
    const u = usageFor(usage, id);
    const s = sireMap.get(id) as number;
    const d = damMap.get(id) as number;
    if (u <= 2 && s >= 5 && d >= 5) {
      return {
        label: 'preserves-rare-line',
        rarestFounderId: id as string | number,
        rarestSharePercent: Math.min(s, d),
        mostUsedFounderId: null,
        topUsedSharePercent: 0,
      };
    }
  }

  // concentrates-top-sire
  for (const id of shared) {
    const u = usageFor(usage, id);
    const s = sireMap.get(id) as number;
    const d = damMap.get(id) as number;
    if (s >= 25 && d >= 25 && u > totalPairs / 2) {
      return {
        label: 'concentrates-top-sire',
        rarestFounderId: null,
        rarestSharePercent: 0,
        mostUsedFounderId: id as string | number,
        topUsedSharePercent: Math.min(s, d),
      };
    }
  }

  return {
    label: 'balanced',
    rarestFounderId: null,
    rarestSharePercent: 0,
    mostUsedFounderId: null,
    topUsedSharePercent: 0,
  };
}