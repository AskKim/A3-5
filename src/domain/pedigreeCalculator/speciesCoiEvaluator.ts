/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Calculates inbreeding for one animal or a pairing per species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Creates memoized species COI evaluators and exposes pairing and animal COI helpers.
 */

import { Animal } from '../models';
import { CoiAnalysis, cycleCoiResult, describeCycleCoiRisk, describeCoiRisk } from './coiRisk';
import { CoancestryEngine, collectSimplePaths, computeCommonAncestorContributions, countDirectAncestors, countSubtree, hasPedigreeCycleFromRoots, SimplePathsResult } from './cycleAndAncestorAnalysis';
interface SpeciesCoiEvaluator {
  calculatePairingCoi: (
    sireId: string,
    damId: string,
    overrideSubject?: Animal
  ) => CoiAnalysis;
  calculateAnimalCoi: (animal: Animal) => CoiAnalysis;
}

/**
 * Creates a reusable per-species COI evaluator that shares one `CoancestryEngine`
 * and caches ancestor simple paths & subtree counts across batch calculations
 * (such as herd-wide COI maps or Breed-With pairing matrices).
 */
export function createSpeciesCoiEvaluator(
  herdById: Map<string, Animal>
): SpeciesCoiEvaluator {
  const engine = new CoancestryEngine(herdById);
  const pathsCache = new Map<string, SimplePathsResult>();
  const subtree3Cache = new Map<string, number>();
  const subtree4Cache = new Map<string, number>();

  const getPaths = (id: string): SimplePathsResult => {
    let cached = pathsCache.get(id);
    if (!cached) {
      cached = collectSimplePaths(id, herdById, 8);
      pathsCache.set(id, cached);
    }
    return cached;
  };

  const getSubtree3 = (id: string): number => {
    if (!id || !herdById.has(id)) return 0;
    let cached = subtree3Cache.get(id);
    if (cached === undefined) {
      cached = countSubtree(id, herdById, 3);
      subtree3Cache.set(id, cached);
    }
    return cached;
  };

  const getSubtree4 = (id: string): number => {
    if (!id || !herdById.has(id)) return 0;
    let cached = subtree4Cache.get(id);
    if (cached === undefined) {
      cached = countSubtree(id, herdById, 4);
      subtree4Cache.set(id, cached);
    }
    return cached;
  };

  const evalPairing = (
    sireId: string,
    damId: string,
    overrideSubject?: Animal
  ): CoiAnalysis => {
    const countKnown = (): [number, number] => {
      if (overrideSubject) {
        return [
          countDirectAncestors(overrideSubject.id, herdById, 3, overrideSubject),
          countDirectAncestors(overrideSubject.id, herdById, 4, overrideSubject),
        ];
      }
      return [
        getSubtree3(sireId) + getSubtree3(damId),
        getSubtree4(sireId) + getSubtree4(damId),
      ];
    };

    const hasCycle = hasPedigreeCycleFromRoots([sireId, damId], herdById, overrideSubject);

    if (!sireId || !damId) {
      const [g3, g4] = countKnown();
      return {
        coiFraction: 0,
        coiPercent: 0,
        risk: hasCycle ? describeCycleCoiRisk() : describeCoiRisk(0),
        sharedAncestors: [],
        knownAncestorsIn3Gen: g3,
        knownAncestorsIn4Gen: g4,
        hasPedigreeCycle: hasCycle,
      };
    }

    const [g3, g4] = countKnown();
    if (hasCycle) return cycleCoiResult(g3, g4);
    const fraction = Math.min(1, Math.max(0, engine.kinship(sireId, damId)));
    const percent = fraction * 100;
    const breakdown = computeCommonAncestorContributions(
      sireId,
      damId,
      herdById,
      engine,
      getPaths(sireId),
      getPaths(damId)
    );

    return {
      coiFraction: fraction,
      coiPercent: percent,
      risk: describeCoiRisk(percent),
      sharedAncestors: breakdown.contributions,
      knownAncestorsIn3Gen: g3,
      knownAncestorsIn4Gen: g4,
      hasPedigreeCycle: hasCycle,
      breakdownTruncated: breakdown.truncated,
    };
  };

  // One analysis per unchanged animal object: a binder asks for the same
  // animal's COI in its pedigree table, kinship section and index, and the
  // herd list re-asks as windows scroll. Animals are immutable snapshots, so
  // identity is a sound key and a changed record is a new object.
  const animalCoiCache = new WeakMap<Animal, CoiAnalysis>();
  return {
    calculatePairingCoi: evalPairing,
    calculateAnimalCoi: (animal: Animal): CoiAnalysis => {
      const cached = animalCoiCache.get(animal);
      if (cached) return cached;
      const result =
        !animal.sireId || !animal.damId
          ? evalPairing('', '', animal)
          : evalPairing(animal.sireId, animal.damId, animal);
      animalCoiCache.set(animal, result);
      return result;
    },
  };
}

const sharedEvaluatorByHerd = new WeakMap<Map<string, Animal>, SpeciesCoiEvaluator>();

/**
 * The shared evaluator for one herd map (batch 11): scrolling the herd list
 * used to build a fresh evaluator — kinship, path and subtree caches thrown
 * away — for every visible window. The herd map is rebuilt whenever any
 * record changes, so identity is the invalidation: a new map, a new
 * evaluator; the old one is garbage with its map.
 */
export function getSpeciesCoiEvaluator(
  herdById: Map<string, Animal>
): SpeciesCoiEvaluator {
  let evaluator = sharedEvaluatorByHerd.get(herdById);
  if (!evaluator) {
    evaluator = createSpeciesCoiEvaluator(herdById);
    sharedEvaluatorByHerd.set(herdById, evaluator);
  }
  return evaluator;
}

/**
 * Calculates projected Wright's COI for a hypothetical Sire × Dam pairing.
 */
export function calculatePairingCoi(
  sireId: string,
  damId: string,
  herdById: Map<string, Animal>,
  overrideSubject?: Animal
): CoiAnalysis {
  const countKnown = (): [number, number] => {
    if (overrideSubject) {
      return [
        countDirectAncestors(overrideSubject.id, herdById, 3, overrideSubject),
        countDirectAncestors(overrideSubject.id, herdById, 4, overrideSubject),
      ];
    }
    const g3 = countSubtree(sireId, herdById, 3) + countSubtree(damId, herdById, 3);
    const g4 = countSubtree(sireId, herdById, 4) + countSubtree(damId, herdById, 4);
    return [g3, g4];
  };

  const hasCycle = hasPedigreeCycleFromRoots([sireId, damId], herdById, overrideSubject);

  if (!sireId || !damId) {
    const [g3, g4] = countKnown();
    return {
      coiFraction: 0,
      coiPercent: 0,
      risk: hasCycle ? describeCycleCoiRisk() : describeCoiRisk(0),
      sharedAncestors: [],
      knownAncestorsIn3Gen: g3,
      knownAncestorsIn4Gen: g4,
      hasPedigreeCycle: hasCycle,
    };
  }

  const [g3, g4] = countKnown();
  if (hasCycle) return cycleCoiResult(g3, g4);
  const engine = new CoancestryEngine(herdById);
  const fraction = Math.min(1, Math.max(0, engine.kinship(sireId, damId)));
  const percent = fraction * 100;
  const breakdown = computeCommonAncestorContributions(sireId, damId, herdById, engine);

  return {
    coiFraction: fraction,
    coiPercent: percent,
    risk: describeCoiRisk(percent),
    sharedAncestors: breakdown.contributions,
    knownAncestorsIn3Gen: g3,
    knownAncestorsIn4Gen: g4,
    hasPedigreeCycle: hasCycle,
    breakdownTruncated: breakdown.truncated,
  };
}

/**
 * Calculates Wright's COI for an existing individual animal.
 */
export function calculateAnimalCoi(
  animal: Animal,
  herdById: Map<string, Animal>
): CoiAnalysis {
  if (!animal.sireId || !animal.damId) {
    return calculatePairingCoi('', '', herdById, animal);
  }
  return calculatePairingCoi(animal.sireId, animal.damId, herdById, animal);
}
