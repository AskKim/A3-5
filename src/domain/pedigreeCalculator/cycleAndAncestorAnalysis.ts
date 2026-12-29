/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds pedigree cycles and repeated ancestors for inbreeding maths.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Cycle checks, coancestry engine, subtree counts, simple paths and common-ancestor contributions.
 */

import { Animal } from '../models';
import { AncestorContribution } from './coiRisk';
export function hasPedigreeCycleFromRoots(
  rootIds: string[],
  herdById: Map<string, Animal>,
  overrideSubject?: Animal
): boolean {
  const state = new Map<string, 1 | 2>(); // 1 = visiting, 2 = visited

  const getRecord = (id: string): Animal | undefined => {
    if (overrideSubject && id === overrideSubject.id) return overrideSubject;
    return herdById.get(id);
  };

  const dfs = (id: string): boolean => {
    if (!id) return false;
    const prev = state.get(id);
    if (prev === 1) return true;
    if (prev === 2) return false;

    const rec = getRecord(id);
    if (!rec) return false;

    state.set(id, 1);
    if (rec.sireId) {
      if (rec.sireId === id || dfs(rec.sireId)) return true;
    }
    if (rec.damId) {
      if (rec.damId === id || dfs(rec.damId)) return true;
    }
    state.set(id, 2);
    return false;
  };

  if (overrideSubject) {
    if (
      (overrideSubject.sireId && overrideSubject.sireId === overrideSubject.id) ||
      (overrideSubject.damId && overrideSubject.damId === overrideSubject.id)
    ) {
      return true;
    }
    if (overrideSubject.id && dfs(overrideSubject.id)) return true;
  }

  for (const rootId of rootIds) {
    if (rootId && dfs(rootId)) return true;
  }
  return false;
}

/**
 * Internal memoized tabular coancestry engine with topological depth ordering.
 */
export class CoancestryEngine {
  private readonly topoRank = new Map<string, number>();
  private readonly fMemo = new Map<string, number>();
  private readonly phiMemo = new Map<string, number>();
  /** Set whenever a cycle guard fires; results computed under it are never cached. */
  private cycleGuardFired = false;

  constructor(private readonly herdById: Map<string, Animal>) {}

  private rankOf(id: string, visiting: Set<string> = new Set()): number {
    const cached = this.topoRank.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) {
      this.cycleGuardFired = true;
      return 0; // cycle guard
    }

    const guardBefore = this.cycleGuardFired;
    visiting.add(id);
    const animal = this.herdById.get(id);
    let rank = 0;
    if (animal) {
      const sRank = animal.sireId ? this.rankOf(animal.sireId, visiting) : -1;
      const dRank = animal.damId ? this.rankOf(animal.damId, visiting) : -1;
      rank = Math.max(sRank, dRank) + 1;
    }
    visiting.delete(id);
    if (this.cycleGuardFired === guardBefore) this.topoRank.set(id, rank);
    return rank;
  }

  inbreeding(id: string, activeCalls: Set<string> = new Set()): number {
    if (!id) return 0;
    const cached = this.fMemo.get(id);
    if (cached !== undefined) return cached;

    const animal = this.herdById.get(id);
    const guardBefore = this.cycleGuardFired;
    const f =
      !animal || !animal.sireId || !animal.damId
        ? 0
        : this.kinship(animal.sireId, animal.damId, activeCalls);
    if (this.cycleGuardFired === guardBefore) this.fMemo.set(id, f);
    return f;
  }

  kinship(a: string, b: string, activeCalls: Set<string> = new Set()): number {
    if (!a || !b) return 0;
    if (!this.herdById.has(a) || !this.herdById.has(b)) return 0;

    const key = a <= b ? `${a}|${b}` : `${b}|${a}`;
    const cached = this.phiMemo.get(key);
    if (cached !== undefined) return cached;
    if (activeCalls.has(key)) {
      this.cycleGuardFired = true;
      return 0; // cycle guard
    }

    const guardBefore = this.cycleGuardFired;
    activeCalls.add(key);
    let result = 0;

    if (a === b) {
      result = 0.5 * (1 + this.inbreeding(a, activeCalls));
    } else {
      const rA = this.rankOf(a);
      const rB = this.rankOf(b);
      const expandId = rA > rB ? a : rB > rA ? b : a > b ? a : b;
      const otherId = expandId === a ? b : a;
      const animal = this.herdById.get(expandId);
      if (animal) {
        const s = animal.sireId ? this.kinship(animal.sireId, otherId, activeCalls) : 0;
        const d = animal.damId ? this.kinship(animal.damId, otherId, activeCalls) : 0;
        result = 0.5 * (s + d);
      }
    }

    activeCalls.delete(key);
    if (this.cycleGuardFired === guardBefore) this.phiMemo.set(key, result);
    return result;
  }
}

export function countDirectAncestors(
  animalId: string,
  herdById: Map<string, Animal>,
  depth: number,
  overrideAnimal?: Animal,
  visitedPath: Set<string> = new Set()
): number {
  if (depth <= 0) return 0;
  const effectiveId = overrideAnimal?.id || animalId;
  if (effectiveId && visitedPath.has(effectiveId)) return 0;
  const animal = overrideAnimal ?? herdById.get(animalId);
  if (!animal) return 0;

  if (effectiveId) visitedPath.add(effectiveId);
  let total = 0;
  if (animal.sireId && herdById.has(animal.sireId) && !visitedPath.has(animal.sireId)) {
    total += 1 + countDirectAncestors(animal.sireId, herdById, depth - 1, undefined, visitedPath);
  }
  if (animal.damId && herdById.has(animal.damId) && !visitedPath.has(animal.damId)) {
    total += 1 + countDirectAncestors(animal.damId, herdById, depth - 1, undefined, visitedPath);
  }
  if (effectiveId) visitedPath.delete(effectiveId);
  return total;
}

export function countSubtree(rootId: string, herdById: Map<string, Animal>, depthRemaining: number): number {
  if (!rootId || !herdById.has(rootId)) return 0;
  return 1 + countDirectAncestors(rootId, herdById, depthRemaining - 1);
}

export interface SimplePathsResult {
  paths: Map<string, string[][]>;
  /** An ancestor at the depth limit still had recorded parents beyond it. */
  truncated: boolean;
}

export function collectSimplePaths(
  startId: string,
  herdById: Map<string, Animal>,
  maxDepth: number
): SimplePathsResult {
  const result = new Map<string, string[][]>();
  let truncated = false;
  if (!herdById.has(startId)) return { paths: result, truncated };

  const dfs = (currId: string, path: string[]) => {
    const list = result.get(currId) ?? [];
    list.push([...path]);
    result.set(currId, list);

    const animal = herdById.get(currId);
    if (!animal) return;
    if (path.length > maxDepth) {
      if (
        (animal.sireId && herdById.has(animal.sireId)) ||
        (animal.damId && herdById.has(animal.damId))
      ) {
        truncated = true;
      }
      return;
    }

    if (animal.sireId && herdById.has(animal.sireId) && !path.includes(animal.sireId)) {
      path.push(animal.sireId);
      dfs(animal.sireId, path);
      path.pop();
    }
    if (animal.damId && herdById.has(animal.damId) && !path.includes(animal.damId)) {
      path.push(animal.damId);
      dfs(animal.damId, path);
      path.pop();
    }
  };

  dfs(startId, [startId]);
  return { paths: result, truncated };
}

export function computeCommonAncestorContributions(
  sireId: string,
  damId: string,
  herdById: Map<string, Animal>,
  engine: CoancestryEngine,
  sirePathsOverride?: SimplePathsResult,
  damPathsOverride?: SimplePathsResult
): { contributions: AncestorContribution[]; truncated: boolean } {
  const sireCollected = sirePathsOverride ?? collectSimplePaths(sireId, herdById, 8);
  const damCollected = damPathsOverride ?? collectSimplePaths(damId, herdById, 8);
  const sirePaths = sireCollected.paths;
  const damPaths = damCollected.paths;

  const contributions: AncestorContribution[] = [];
  for (const [ancestorId, sList] of sirePaths.entries()) {
    const dList = damPaths.get(ancestorId);
    if (!dList) continue;
    const ancestor = herdById.get(ancestorId);
    if (!ancestor) continue;

    const fA = engine.inbreeding(ancestorId);
    let sum = 0;

    for (const sp of sList) {
      const sInternal = new Set(sp.slice(0, -1));
      for (const dp of dList) {
        const dInternal = dp.slice(0, -1);
        const overlaps = dInternal.some((id) => sInternal.has(id));
        if (!overlaps) {
          const n1 = sp.length - 1;
          const n2 = dp.length - 1;
          sum += Math.pow(0.5, n1 + n2 + 1) * (1 + fA);
        }
      }
    }

    if (sum > 0) {
      contributions.push({
        ancestor,
        coiContributionPercent: sum * 100,
        sireAppearances: sList.length,
        damAppearances: dList.length,
      });
    }
  }

  return {
    contributions: contributions.sort((a, b) => b.coiContributionPercent - a.coiContributionPercent),
    truncated: sireCollected.truncated || damCollected.truncated,
  };
}

