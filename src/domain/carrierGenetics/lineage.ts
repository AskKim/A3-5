/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Walks the sire and dam branches to find carrier traits an animal could inherit.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Independent branch traversal with cleared-ancestor firewalls and lineage potential analysis.
 */

import { Animal, ClearedCarrierRecord } from '../models';
import { matchesTraitOrRule } from './shared';
import { getGeneticsSpecForSpecies } from '../geneticsEngine';
import { getAnimalCarrierDisclosures, formatClearedProofBadge } from './shared';
import { extractHomozygousCoatClearances } from './coatClearances';

// ─── Independent Sire/Dam Branch Firewall Traversal ────────────────────────────

/** Ancestor that can transmit a carrier trait. */
interface LineageSourceAncestor {
  id: string;
  name: string;
  tattoo: string;
  branch: 'Sire' | 'Dam';
  generation: number;
  status: 'Confirmed' | 'Suspected';
}

/** A lineage path that could pass a trait down. */
interface LineagePotentialCarrierEntry {
  trait: string;
  viaBranches: Array<'Sire' | 'Dam'>;
  sourceAncestors: LineageSourceAncestor[];
}

/** A lineage branch known not to carry the trait. */
interface BlockedLineageBranchEntry {
  trait: string;
  branch: 'Sire' | 'Dam';
  clearedById: string;
  clearedByName: string;
  clearedByTattoo: string;
  proofLabel: string;
  generation: number;
}

/** Lineage carrier-risk analysis for one animal. */
export interface AnimalCarrierLineageAnalysis {
  confirmed: string[];
  suspected: string[];
  cleared: ClearedCarrierRecord[];
  genotypeCleared: Array<{ trait: string; locus: string; pair: string }>;
  lineagePotential: LineagePotentialCarrierEntry[];
  blockedBranches: BlockedLineageBranchEntry[];
  hasAnyDirect: boolean;
  hasAnyLineagePotential: boolean;
}

interface BranchHit {
  trait: string;
  source: LineageSourceAncestor;
}

function getClearedProofForTrait(
  anc: Animal,
  traitName: string
): { isCleared: boolean; proofLabel: string } {
  const ancSpeciesKey = getGeneticsSpecForSpecies(anc.species)?.speciesKey;
  const direct = getAnimalCarrierDisclosures(anc);
  // Direct Confirmed/Suspected on the ancestor prevents self-bypass
  if (
    direct.confirmed.some((t) => matchesTraitOrRule(t, traitName, ancSpeciesKey)) ||
    direct.suspected.some((t) => matchesTraitOrRule(t, traitName, ancSpeciesKey))
  ) {
    return { isCleared: false, proofLabel: '' };
  }

  const explicitCleared = direct.cleared.find((c) =>
    matchesTraitOrRule(c.trait, traitName, ancSpeciesKey)
  );
  if (explicitCleared) {
    return { isCleared: true, proofLabel: formatClearedProofBadge(explicitCleared) };
  }

  const genoCleared = extractHomozygousCoatClearances(anc).find((g) =>
    matchesTraitOrRule(g.trait, traitName, ancSpeciesKey)
  );
  if (genoCleared) {
    return { isCleared: true, proofLabel: `Homozygous ${genoCleared.pair}` };
  }

  return { isCleared: false, proofLabel: '' };
}

/**
 * Evaluates an animal's direct carrier state AND walks both Sire-side and Dam-side pedigree
 * branches independently (stopping upward propagation along any branch where an ancestor is Cleared
 * or carries a verified homozygous dominant coat locus such as `DD` or `WW`).
 */
export function analyzeAnimalCarrierLineage(
  subject: Animal | null | undefined,
  herdById: Map<string, Animal>,
  maxDepth = 6
): AnimalCarrierLineageAnalysis {
  if (!subject) {
    return {
      confirmed: [],
      suspected: [],
      cleared: [],
      genotypeCleared: [],
      lineagePotential: [],
      blockedBranches: [],
      hasAnyDirect: false,
      hasAnyLineagePotential: false,
    };
  }

  const direct = getAnimalCarrierDisclosures(subject);
  const genotypeCleared = extractHomozygousCoatClearances(subject);
  const potentialMap = new Map<
    string,
    { trait: string; branches: Set<'Sire' | 'Dam'>; sources: LineageSourceAncestor[] }
  >();
  const blockedBranches: BlockedLineageBranchEntry[] = [];
  const seenBlockedKey = new Set<string>();

  const walkAncestorBranch = (
    ancestorId: string | undefined,
    branch: 'Sire' | 'Dam',
    depth: number,
    visitedPath: Set<string>
  ): BranchHit[] => {
    if (!ancestorId || depth > maxDepth || visitedPath.has(ancestorId)) return [];
    const anc = herdById.get(ancestorId);
    if (!anc) return [];

    const nextVisited = new Set(visitedPath);
    nextVisited.add(ancestorId);

    const upstreamHits = [
      ...walkAncestorBranch(anc.sireId, branch, depth + 1, nextVisited),
      ...walkAncestorBranch(anc.damId, branch, depth + 1, nextVisited),
    ];

    const survivingHits: BranchHit[] = [];

    // Filter upstream ancestral risks against this ancestor's Cleared firewall
    for (const hit of upstreamHits) {
      const clearCheck = getClearedProofForTrait(anc, hit.trait);
      if (clearCheck.isCleared) {
        const blockKey = `${branch}::${hit.trait.toLowerCase()}::${anc.id}`;
        if (!seenBlockedKey.has(blockKey)) {
          seenBlockedKey.add(blockKey);
          blockedBranches.push({
            trait: hit.trait,
            branch,
            clearedById: anc.id,
            clearedByName: anc.name,
            clearedByTattoo: anc.tattoo,
            proofLabel: clearCheck.proofLabel,
            generation: depth,
          });
        }
        continue; // Branch firewall stops upward trait from passing through `anc`!
      }
      survivingHits.push(hit);
    }

    // Direct traits on `anc` itself originate below `anc`'s firewall and pass forward to descendants
    const ancDirect = getAnimalCarrierDisclosures(anc);
    for (const t of ancDirect.confirmed) {
      survivingHits.push({
        trait: t,
        source: {
          id: anc.id,
          name: anc.name,
          tattoo: anc.tattoo,
          branch,
          generation: depth,
          status: 'Confirmed',
        },
      });
    }
    for (const t of ancDirect.suspected) {
      survivingHits.push({
        trait: t,
        source: {
          id: anc.id,
          name: anc.name,
          tattoo: anc.tattoo,
          branch,
          generation: depth,
          status: 'Suspected',
        },
      });
    }

    return survivingHits;
  };

  const rootVisited = new Set<string>([subject.id]);
  const allBranchHits = [
    ...walkAncestorBranch(subject.sireId, 'Sire', 1, rootVisited),
    ...walkAncestorBranch(subject.damId, 'Dam', 1, rootVisited),
  ];

  for (const hit of allBranchHits) {
    // Subject itself clears this trait via direct Cleared record or homozygous dominant coat locus
    const subjectCleared = getClearedProofForTrait(subject, hit.trait);
    if (subjectCleared.isCleared) {
      const blockKey = `${hit.source.branch}::${hit.trait.toLowerCase()}::${subject.id}`;
      if (!seenBlockedKey.has(blockKey)) {
        seenBlockedKey.add(blockKey);
        blockedBranches.push({
          trait: hit.trait,
          branch: hit.source.branch,
          clearedById: subject.id,
          clearedByName: subject.name,
          clearedByTattoo: subject.tattoo,
          proofLabel: subjectCleared.proofLabel,
          generation: 0,
        });
      }
      continue;
    }

    // Subject already discloses this trait directly as Confirmed or Suspected -> don't duplicate as "Potential"
    if (
      direct.confirmed.some((t) => matchesTraitOrRule(t, hit.trait)) ||
      direct.suspected.some((t) => matchesTraitOrRule(t, hit.trait))
    ) {
      continue;
    }

    const key = hit.trait.toLowerCase();
    const bucket = potentialMap.get(key) || {
      trait: hit.trait,
      branches: new Set<'Sire' | 'Dam'>(),
      sources: [],
    };
    bucket.branches.add(hit.source.branch);
    if (
      !bucket.sources.some(
        (s) => s.id === hit.source.id && s.branch === hit.source.branch
      )
    ) {
      bucket.sources.push(hit.source);
    }
    potentialMap.set(key, bucket);
  }

  const lineagePotential: LineagePotentialCarrierEntry[] = Array.from(potentialMap.values())
    .map((entry) => ({
      trait: entry.trait,
      viaBranches: Array.from(entry.branches).sort(),
      sourceAncestors: entry.sources.sort((a, b) => a.generation - b.generation),
    }))
    .sort((a, b) => a.trait.localeCompare(b.trait));

  return {
    confirmed: direct.confirmed,
    suspected: direct.suspected,
    cleared: direct.cleared,
    genotypeCleared,
    lineagePotential,
    blockedBranches,
    hasAnyDirect: direct.hasAny,
    hasAnyLineagePotential: lineagePotential.length > 0,
  };
}

