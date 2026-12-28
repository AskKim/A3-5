/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Infers hidden carrier alleles and traces allele provenance from parents and offspring.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Genetics engine step 3: hidden-allele inference and provenance analysis.
 */

import { Animal, GenotypeAllelePair } from '../models';
import { getGeneticsSpecForSpecies, type LocusDefinition } from './speciesSpecs';
import { formatGenotypeArray, type InferredGenotypeNote, normalizePairWithSpec, parseGenotypeString } from './genotypeParsing';

interface GenotypeInferenceResult {
  updatedPairs: GenotypeAllelePair[];
  formatted: string;
  notes: InferredGenotypeNote[];
  conflicts: string[];
}

export function getAnimalPairsForSpecies(animal: Animal, speciesName: string): GenotypeAllelePair[] {
  if (animal.genotype && animal.genotype.length > 0 && !animal.genotypeRaw) {
    return animal.genotype;
  }
  const parsedFromRaw = parseGenotypeString(animal.genotypeRaw, speciesName);
  if (parsedFromRaw.length > 0) return parsedFromRaw;
  return animal.genotype ?? [];
}

/** A recorded pair read through the spec, so `_a`/`Y O` shapes cannot mislead inference. */
function locusPairOf(animal: Animal, species: string, locusDef: LocusDefinition): GenotypeAllelePair | undefined {
  const pair = getAnimalPairsForSpecies(animal, species).find((x) => x.locus === locusDef.locus);
  return pair ? { locus: pair.locus, ...normalizePairWithSpec(locusDef, pair.allele1, pair.allele2) } : undefined;
}

/**
 * Fills exactly ONE unknown slot with a proven allele. One proof (a homozygous
 * parent, a homozygous kit, a sire's X) proves one copy; filling both slots of
 * a `__` pair fabricated homozygosity (`B_` evidence became `BB`).
 */
function fillOneSlot(current: GenotypeAllelePair, locusDef: LocusDefinition, allele: string): void {
  const bothUnknown = current.allele1 === '_' && current.allele2 === '_';
  const filled = normalizePairWithSpec(
    locusDef,
    current.allele1 === '_' ? allele : current.allele1,
    bothUnknown ? '_' : current.allele2 === '_' ? allele : current.allele2
  );
  current.allele1 = filled.allele1;
  current.allele2 = filled.allele2;
}

/** Could this parent pair have supplied `allele`? An unknown slot could be anything. */
const canSupply = (pair: GenotypeAllelePair, allele: string): boolean =>
  allele === '_' || [pair.allele1, pair.allele2].includes(allele) || pair.allele1 === '_' || pair.allele2 === '_';

/**
 * Full parentage-exclusion check for one autosomal locus: every known allele of
 * the child must be suppliable, one by each parent (or, with one parent known,
 * at least one known allele by that parent — the other may come from the
 * unrecorded parent). Returns true when the recorded parentage is impossible.
 */
function isImpossibleChild(
  child: GenotypeAllelePair,
  parentA: GenotypeAllelePair | undefined,
  parentB: GenotypeAllelePair | undefined
): boolean {
  const known = [child.allele1, child.allele2].filter((a) => a !== '_');
  if (known.length === 0) return false;
  if (parentA && parentB) {
    const [a1, a2] = [child.allele1, child.allele2];
    const possible =
      (canSupply(parentA, a1) && canSupply(parentB, a2)) ||
      (canSupply(parentA, a2) && canSupply(parentB, a1));
    return !possible;
  }
  const only = parentA ?? parentB;
  if (!only) return false;
  if (child.allele1 === '_' || child.allele2 === '_') return false;
  return !known.some((a) => canSupply(only, a));
}

/**
 * Infers hidden alleles on a subject animal using its parents AND its recorded offspring.
 * - Supports homozygous dominant AND homozygous recessive parental inference (and catches conflicts)
 * - Normalizes partial slots to `allele_` (never `_allele`)
 * - Expands offspring inference across intermediate recessive alleles (e.g. `atat`, `chdchd`, `cbcb`)
 */
export function inferHiddenAlleles(
  subject: Animal,
  herdById: Map<string, Animal>,
  allSpeciesAnimals: Animal[],
  speciesName?: string
): GenotypeInferenceResult {
  const effectiveSpecies = speciesName || subject.species || 'Rabbit';
  const spec = getGeneticsSpecForSpecies(effectiveSpecies);
  if (!spec) {
    return {
      updatedPairs: [],
      formatted: subject.genotypeRaw || '',
      notes: [],
      conflicts: [],
    };
  }

  const basePairs = getAnimalPairsForSpecies(subject, effectiveSpecies);
  const byLocus = new Map<string, GenotypeAllelePair>();
  for (const p of basePairs) {
    byLocus.set(p.locus, { ...p });
  }

  const sire = subject.sireId ? herdById.get(subject.sireId) : undefined;
  const dam = subject.damId ? herdById.get(subject.damId) : undefined;
  const offspring = allSpeciesAnimals.filter(
    (a) => a.id !== subject.id && (a.sireId === subject.id || a.damId === subject.id)
  );

  const notes: InferredGenotypeNote[] = [];
  const conflicts: string[] = [];

  for (const locusDef of spec.loci) {
    const current = byLocus.get(locusDef.locus);
    if (!current) continue;

    // Normalize initial ordering so `'_'` is always allele2
    const initNorm = normalizePairWithSpec(locusDef, current.allele1, current.allele2);
    current.allele1 = initNorm.allele1;
    current.allele2 = initNorm.allele2;

    if (locusDef.inheritanceMode === 'x_linked') {
      // X-linked inference:
      // 1) Male XY gets his single X allele from Dam; Female XX gets Sire's single X allele
      if (subject.sex === 'Male' && dam) {
        const damLocus = locusPairOf(dam, effectiveSpecies, locusDef);
        if (damLocus && damLocus.allele1 !== '_' && damLocus.allele1 === damLocus.allele2) {
          const dAllele = damLocus.allele1;
          if (current.allele1 === '_') {
            const before = `${current.allele1}${current.allele2}`;
            current.allele1 = dAllele;
            notes.push({
              locus: locusDef.locus,
              before,
              after: `${current.allele1}${current.allele2}`,
              reason: `Dam (${dam.name}) is homozygous ${dAllele}${dAllele} and must pass '${dAllele}' to male offspring.`,
            });
          } else if (current.allele1 !== dAllele) {
            conflicts.push(
              `${locusDef.name} (${locusDef.locus}): Dam ${dam.name} is ${dAllele}${dAllele}, conflicting with male ${subject.name}'s recorded ${current.allele1}Y.`
            );
          }
        }
      } else if (subject.sex === 'Female' && sire) {
        const sireLocus = locusPairOf(sire, effectiveSpecies, locusDef);
        if (sireLocus && sireLocus.allele1 !== '_') {
          const sAllele = sireLocus.allele1;
          const hasAllele = current.allele1 === sAllele || current.allele2 === sAllele;
          if ((current.allele1 === '_' || current.allele2 === '_') && !hasAllele) {
            const before = `${current.allele1}${current.allele2}`;
            fillOneSlot(current, locusDef, sAllele);
            notes.push({
              locus: locusDef.locus,
              before,
              after: `${current.allele1}${current.allele2}`,
              reason: `Sire (${sire.name}) is ${sAllele}Y and must pass '${sAllele}' to female offspring.`,
            });
          } else if (current.allele1 !== '_' && current.allele2 !== '_' && !hasAllele) {
            conflicts.push(
              `${locusDef.name} (${locusDef.locus}): Sire ${sire.name} is ${sAllele}Y, conflicting with female ${subject.name}'s recorded ${current.allele1}${current.allele2}.`
            );
          }
        }
      }

      // 2) Dam gets proven X-linked allele from any recorded Male offspring (kY -> Dam carries k)
      if (subject.sex === 'Female') {
        for (const kit of offspring) {
          if (kit.sex !== 'Male') continue;
          const kLocus = locusPairOf(kit, effectiveSpecies, locusDef);
          if (!kLocus || kLocus.allele1 === '_') continue;
          const sonAllele = kLocus.allele1;
          const hasAllele = current.allele1 === sonAllele || current.allele2 === sonAllele;
          if ((current.allele1 === '_' || current.allele2 === '_') && !hasAllele) {
            const before = `${current.allele1}${current.allele2}`;
            fillOneSlot(current, locusDef, sonAllele);
            notes.push({
              locus: locusDef.locus,
              before,
              after: `${current.allele1}${current.allele2}`,
              reason: `Son ${kit.name} expresses ${sonAllele}Y, proving Dam ${subject.name} carries '${sonAllele}'.`,
            });
          } else if (current.allele1 !== '_' && current.allele2 !== '_' && !hasAllele) {
            conflicts.push(
              `${locusDef.name} (${locusDef.locus}): Son ${kit.name} is ${sonAllele}Y, impossible if Dam ${subject.name} is ${current.allele1}${current.allele2}.`
            );
          }
        }
      }
      continue;
    }

    const sireLocus = sire ? locusPairOf(sire, effectiveSpecies, locusDef) : undefined;
    const damLocus = dam ? locusPairOf(dam, effectiveSpecies, locusDef) : undefined;

    // 1A. Dual homozygous parent guarantee (e.g., AA × AA on subject A_ -> AA)
    if (
      sireLocus &&
      damLocus &&
      sireLocus.allele1 !== '_' &&
      sireLocus.allele1 === sireLocus.allele2 &&
      damLocus.allele1 !== '_' &&
      damLocus.allele1 === damLocus.allele2
    ) {
      const sAllele = sireLocus.allele1;
      const dAllele = damLocus.allele1;
      const expected = normalizePairWithSpec(locusDef, sAllele, dAllele);
      if (current.allele1 === '_' || current.allele2 === '_') {
        if (
          current.allele1 === '_' ||
          current.allele1 === expected.allele1 ||
          current.allele1 === expected.allele2
        ) {
          const before = `${current.allele1}${current.allele2}`;
          current.allele1 = expected.allele1;
          current.allele2 = expected.allele2;
          notes.push({
            locus: locusDef.locus,
            before,
            after: `${current.allele1}${current.allele2}`,
            reason: `Sire (${sire!.name}, ${sAllele}${sAllele}) and Dam (${dam!.name}, ${dAllele}${dAllele}) uniquely determine ${expected.allele1}${expected.allele2}.`,
          });
        }
      }
    }

    // 1B. Single Homozygous Parent Inference & Conflict Check (works for AA, cc, chdchd, atat, ww, DD, etc.)
    for (const [parentLabel, parent, pLocus] of [
      ['Sire', sire, sireLocus],
      ['Dam', dam, damLocus],
    ] as const) {
      if (!parent || !pLocus) continue;
      if (pLocus.allele1 === '_' || pLocus.allele1 !== pLocus.allele2) continue;

      const passedAllele = pLocus.allele1;
      const hasAlleleAlready =
        current.allele1 === passedAllele || current.allele2 === passedAllele;

      if ((current.allele1 === '_' || current.allele2 === '_') && !hasAlleleAlready) {
        const before = `${current.allele1}${current.allele2}`;
        fillOneSlot(current, locusDef, passedAllele);
        notes.push({
          locus: locusDef.locus,
          before,
          after: `${current.allele1}${current.allele2}`,
          reason: `${parentLabel} (${parent.name}) is homozygous ${passedAllele}${passedAllele} and must pass '${passedAllele}'.`,
        });
      } else if (
        current.allele1 !== '_' &&
        current.allele2 !== '_' &&
        !hasAlleleAlready
      ) {
        conflicts.push(
          `${locusDef.name} (${locusDef.locus}): ${parentLabel} ${parent.name} is ${passedAllele}${passedAllele}, which conflicts with ${subject.name}'s recorded ${current.allele1}${current.allele2}.`
        );
      }
    }

    // 2. Offspring-to-Subject Inference: ANY homozygous non-top-dominant offspring (k/k, including intermediates like `atat` or `chdchd`)
    // proves BOTH parents carry at least one copy of `k`.
    const topDominant = locusDef.alleles[0];
    for (const kit of offspring) {
      const kLocus = locusPairOf(kit, effectiveSpecies, locusDef);
      if (!kLocus) continue;

      if (
        kLocus.allele1 !== '_' &&
        kLocus.allele1 === kLocus.allele2 &&
        kLocus.allele1 !== topDominant
      ) {
        const homAllele = kLocus.allele1;
        const subjectHasAllele = current.allele1 === homAllele || current.allele2 === homAllele;

        if ((current.allele1 === '_' || current.allele2 === '_') && !subjectHasAllele) {
          const before = `${current.allele1}${current.allele2}`;
          fillOneSlot(current, locusDef, homAllele);
          notes.push({
            locus: locusDef.locus,
            before,
            after: `${current.allele1}${current.allele2}`,
            reason: `Offspring ${kit.name} expresses ${homAllele}${homAllele}, proving ${subject.name} carries '${homAllele}'.`,
          });
        } else if (
          current.allele1 !== '_' &&
          current.allele2 !== '_' &&
          !subjectHasAllele
        ) {
          conflicts.push(
            `${locusDef.name} (${locusDef.locus}): Offspring ${kit.name} is ${homAllele}${homAllele}, impossible if ${subject.name} is ${current.allele1}${current.allele2}.`
          );
        }
      }
    }

    // 3. Full parentage exclusion: subject against its parents, and each kit
    // against the subject (plus the kit's other parent when recorded).
    const locusConflicted = () => conflicts.some((c) => c.includes(`(${locusDef.locus}):`));
    if (!locusConflicted() && isImpossibleChild(current, sireLocus, damLocus)) {
      conflicts.push(
        `${locusDef.name} (${locusDef.locus}): ${subject.name} ${current.allele1}${current.allele2} cannot come from the recorded parents — check parentage.`
      );
    }
    for (const kit of offspring) {
      const kLocus = locusPairOf(kit, effectiveSpecies, locusDef);
      if (!kLocus) continue;
      const mateId = kit.sireId === subject.id ? kit.damId : kit.sireId;
      const mate = mateId && mateId !== subject.id ? herdById.get(mateId) : undefined;
      const mateLocus = mate ? locusPairOf(mate, effectiveSpecies, locusDef) : undefined;
      const alreadyReported = conflicts.some(
        (c) => c.includes(`(${locusDef.locus}):`) && c.includes(kit.name)
      );
      if (!alreadyReported && isImpossibleChild(kLocus, current, mateLocus)) {
        conflicts.push(
          `${locusDef.name} (${locusDef.locus}): Offspring ${kit.name} ${kLocus.allele1}${kLocus.allele2} is impossible from ${subject.name} (${current.allele1}${current.allele2}) — check parentage.`
        );
      }
    }
  }

  const updatedPairs = Array.from(byLocus.values());
  return {
    updatedPairs,
    formatted: formatGenotypeArray(updatedPairs),
    notes,
    conflicts,
  };
}

/** Where an allele is believed to have come from. */
export type AlleleProvenanceSource = 'sire' | 'dam' | 'offspring' | 'manual' | 'unknown';

/** Allele paired with its provenance. */
export interface AnnotatedAllele {
  allele: string;
  source: AlleleProvenanceSource;
  detail: string;
  isInferredUncommitted?: boolean;
}

/** One locus with provenance for both alleles. */
interface AnnotatedLocusPair {
  locus: string;
  locusName: string;
  allele1: AnnotatedAllele;
  allele2: AnnotatedAllele;
}

/** Per-locus provenance for one animal. */
export interface AnimalAlleleProvenanceResult {
  speciesName: string;
  isCustomSpeciesFallback: boolean;
  rawFallback: string;
  loci: AnnotatedLocusPair[];
  counts: Record<AlleleProvenanceSource, number>;
  hasAnyProvenance: boolean;
}

function parentHasAllele(pair: GenotypeAllelePair | undefined, allele: string): boolean {
  if (!pair || !allele || allele === '_') return false;
  return pair.allele1 === allele || pair.allele2 === allele;
}

function parentIsHomozygousFor(pair: GenotypeAllelePair | undefined, allele: string): boolean {
  if (!pair || !allele || allele === '_') return false;
  return pair.allele1 === allele && pair.allele2 === allele;
}

function parentCanSupplyAllele(pair: GenotypeAllelePair | undefined, allele: string): boolean {
  if (!pair || !allele || allele === '_') return false;
  return (
    pair.allele1 === allele ||
    pair.allele2 === allele ||
    pair.allele1 === '_' ||
    pair.allele2 === '_'
  );
}

function parentFullyKnownWithout(pair: GenotypeAllelePair | undefined, allele: string): boolean {
  if (!pair || !allele || allele === '_') return false;
  return (
    pair.allele1 !== '_' &&
    pair.allele2 !== '_' &&
    pair.allele1 !== allele &&
    pair.allele2 !== allele
  );
}

/**
 * Classifies per-allele provenance (`sire`, `dam`, `offspring`, `manual`, or `unknown`)
 * across all recorded (and optionally uncommitted inferred) coat-color loci for an animal.
 * Strictly species-scoped with zero DOM dependencies.
 */
export function analyzeAlleleProvenance(
  subject: Animal,
  herdById: Map<string, Animal>,
  allSpeciesAnimals: Animal[],
  speciesName?: string,
  options?: { includeInferred?: boolean }
): AnimalAlleleProvenanceResult {
  const effectiveSpecies = speciesName || subject.species || 'Rabbit';
  const spec = getGeneticsSpecForSpecies(effectiveSpecies);
  const emptyCounts: Record<AlleleProvenanceSource, number> = {
    sire: 0,
    dam: 0,
    offspring: 0,
    manual: 0,
    unknown: 0,
  };

  if (!spec) {
    return {
      speciesName: effectiveSpecies,
      isCustomSpeciesFallback: true,
      rawFallback: (subject.genotypeRaw || '').trim(),
      loci: [],
      counts: emptyCounts,
      hasAnyProvenance: false,
    };
  }

  const savedPairs = getAnimalPairsForSpecies(subject, effectiveSpecies);
  const savedByLocus = new Map<string, GenotypeAllelePair>();
  for (const p of savedPairs) {
    savedByLocus.set(p.locus, p);
  }

  const workingPairs = options?.includeInferred
    ? inferHiddenAlleles(subject, herdById, allSpeciesAnimals, effectiveSpecies).updatedPairs
    : savedPairs;

  if (workingPairs.length === 0) {
    return {
      speciesName: spec.displayName,
      isCustomSpeciesFallback: false,
      rawFallback: (subject.genotypeRaw || '').trim(),
      loci: [],
      counts: emptyCounts,
      hasAnyProvenance: false,
    };
  }

  const sire = subject.sireId ? herdById.get(subject.sireId) : undefined;
  const dam = subject.damId ? herdById.get(subject.damId) : undefined;
  const sireByLocus = new Map<string, GenotypeAllelePair>();
  const damByLocus = new Map<string, GenotypeAllelePair>();

  const normalizedMap = (animal: Animal) => {
    const map = new Map<string, GenotypeAllelePair>();
    for (const p of getAnimalPairsForSpecies(animal, effectiveSpecies)) {
      const def = spec.loci.find((l) => l.locus === p.locus);
      map.set(p.locus, def ? { locus: p.locus, ...normalizePairWithSpec(def, p.allele1, p.allele2) } : p);
    }
    return map;
  };
  if (sire) for (const [k, v] of normalizedMap(sire)) sireByLocus.set(k, v);
  if (dam) for (const [k, v] of normalizedMap(dam)) damByLocus.set(k, v);

  const offspring = allSpeciesAnimals.filter(
    (a) => a.id !== subject.id && (a.sireId === subject.id || a.damId === subject.id)
  );
  const offspringPairsList = offspring.map((kid) => ({ kid, byLocus: normalizedMap(kid) }));

  const loci: AnnotatedLocusPair[] = [];
  const counts: Record<AlleleProvenanceSource, number> = { ...emptyCounts };

  for (const rawPair of workingPairs) {
    const locusDef = spec.loci.find((l) => l.locus === rawPair.locus);
    const norm = normalizePairWithSpec(locusDef, rawPair.allele1, rawPair.allele2);
    const a1 = norm.allele1;
    const a2 = norm.allele2;

    const savedPair = savedByLocus.get(rawPair.locus);
    const savedNorm = savedPair
      ? normalizePairWithSpec(locusDef, savedPair.allele1, savedPair.allele2)
      : null;

    let uncommitted1 = false;
    let uncommitted2 = false;
    if (options?.includeInferred && savedNorm) {
      const savedSlots = [savedNorm.allele1, savedNorm.allele2].filter((x) => x !== '_');
      const consumeSaved = (al: string): boolean => {
        if (al === '_') return false;
        const idx = savedSlots.indexOf(al);
        if (idx !== -1) {
          savedSlots.splice(idx, 1);
          return false;
        }
        return true;
      };
      uncommitted1 = consumeSaved(a1);
      uncommitted2 = consumeSaved(a2);
    }

    const sireLocus = sireByLocus.get(rawPair.locus);
    const damLocus = damByLocus.get(rawPair.locus);

    let ann1: AnnotatedAllele =
      a1 === '_'
        ? { allele: '_', source: 'unknown', detail: 'Unverified allele slot (_)' }
        : { allele: a1, source: 'manual', detail: 'Manually recorded allele' };
    let ann2: AnnotatedAllele =
      a2 === '_'
        ? { allele: '_', source: 'unknown', detail: 'Unverified allele slot (_)' }
        : { allele: a2, source: 'manual', detail: 'Manually recorded allele' };

    if (locusDef?.inheritanceMode === 'x_linked') {
      if (subject.sex === 'Male' || a2 === 'Y') {
        if (a2 === 'Y') {
          ann2 = {
            allele: 'Y',
            source: 'sire',
            detail: sire
              ? `Y chromosome inherited from Sire (${sire.name})`
              : 'Y chromosome (inherited from Sire)',
          };
        }
        if (a1 !== '_') {
          if (dam && parentHasAllele(damLocus, a1)) {
            ann1 = {
              allele: a1,
              source: 'dam',
              detail: `X-linked '${a1}' inherited from Dam (${dam.name})`,
            };
          } else {
            ann1 = {
              allele: a1,
              source: 'manual',
              detail: 'Manually recorded X-linked allele',
            };
          }
        }
      } else {
        // Female XX (or unknown sex) X-linked locus
        const sonProofByAllele = new Map<string, string>();
        for (const { kid, byLocus } of offspringPairsList) {
          if (kid.sex !== 'Male') continue;
          const kLocus = byLocus.get(rawPair.locus);
          if (kLocus && kLocus.allele1 !== '_' && !sonProofByAllele.has(kLocus.allele1)) {
            sonProofByAllele.set(kLocus.allele1, kid.name);
          }
        }

        const sireX = sire && sireLocus && sireLocus.allele1 !== '_' ? sireLocus.allele1 : null;
        let sireAssignedIdx: 1 | 2 | null = null;
        if (sireX) {
          if (a1 === sireX) {
            ann1 = {
              allele: a1,
              source: 'sire',
              detail: `X-linked '${sireX}' inherited from Sire (${sire!.name})`,
            };
            sireAssignedIdx = 1;
          } else if (a2 === sireX) {
            ann2 = {
              allele: a2,
              source: 'sire',
              detail: `X-linked '${sireX}' inherited from Sire (${sire!.name})`,
            };
            sireAssignedIdx = 2;
          }
        }

        const resolveFemaleOther = (al: string, isUncommitted: boolean): AnnotatedAllele => {
          if (al === '_') {
            return { allele: '_', source: 'unknown', detail: 'Unverified allele slot (_)' };
          }
          if (dam && parentHasAllele(damLocus, al)) {
            return {
              allele: al,
              source: 'dam',
              detail: `X-linked '${al}' inherited from Dam (${dam.name})`,
            };
          }
          const sonName = sonProofByAllele.get(al);
          if (sonName && (a1 !== a2 || isUncommitted)) {
            return {
              allele: al,
              source: 'offspring',
              detail: `Inferred from son ${sonName} (${al}Y)`,
            };
          }
          return { allele: al, source: 'manual', detail: 'Manually recorded X-linked allele' };
        };

        if (sireAssignedIdx === 1) {
          ann2 = resolveFemaleOther(a2, uncommitted2);
        } else if (sireAssignedIdx === 2) {
          ann1 = resolveFemaleOther(a1, uncommitted1);
        } else {
          // Neither matched a recorded Sire X; check homozygous Dam or son proof
          if (dam && a1 !== '_' && parentIsHomozygousFor(damLocus, a1)) {
            ann1 = {
              allele: a1,
              source: 'dam',
              detail: `Dam (${dam.name}) is homozygous ${a1}${a1} and passes '${a1}'`,
            };
            if (a2 !== '_') {
              const sonName = sonProofByAllele.get(a2);
              if (sonName && (a1 !== a2 || uncommitted2)) {
                ann2 = {
                  allele: a2,
                  source: 'offspring',
                  detail: `Inferred from son ${sonName} (${a2}Y)`,
                };
              }
            }
          } else if (dam && a2 !== '_' && parentIsHomozygousFor(damLocus, a2)) {
            ann2 = {
              allele: a2,
              source: 'dam',
              detail: `Dam (${dam.name}) is homozygous ${a2}${a2} and passes '${a2}'`,
            };
            if (a1 !== '_') {
              const sonName = sonProofByAllele.get(a1);
              if (sonName && (a1 !== a2 || uncommitted1)) {
                ann1 = {
                  allele: a1,
                  source: 'offspring',
                  detail: `Inferred from son ${sonName} (${a1}Y)`,
                };
              }
            }
          } else {
            if (a1 !== '_' && sonProofByAllele.has(a1) && (a1 !== a2 || uncommitted1)) {
              ann1 = {
                allele: a1,
                source: 'offspring',
                detail: `Inferred from son ${sonProofByAllele.get(a1)} (${a1}Y)`,
              };
            }
            if (a2 !== '_' && sonProofByAllele.has(a2) && (a1 !== a2 || uncommitted2)) {
              ann2 = {
                allele: a2,
                source: 'offspring',
                detail: `Inferred from son ${sonProofByAllele.get(a2)} (${a2}Y)`,
              };
            }
          }
        }
      }
    } else {
      // Autosomal locus provenance
      const topDominant = locusDef?.alleles[0];
      const offspringProofByAllele = new Map<string, string>();
      for (const { kid, byLocus } of offspringPairsList) {
        const kLocus = byLocus.get(rawPair.locus);
        if (
          kLocus &&
          kLocus.allele1 !== '_' &&
          kLocus.allele1 === kLocus.allele2 &&
          kLocus.allele1 !== topDominant &&
          !offspringProofByAllele.has(kLocus.allele1)
        ) {
          offspringProofByAllele.set(kLocus.allele1, kid.name);
        }
      }

      if (a1 !== '_' && a2 === '_') {
        const sireGuar = Boolean(sire && parentIsHomozygousFor(sireLocus, a1));
        const damGuar = Boolean(dam && parentIsHomozygousFor(damLocus, a1));

        if (sireGuar && !damGuar) {
          ann1 = {
            allele: a1,
            source: 'sire',
            detail: `Inherited from homozygous Sire (${sire!.name}, ${a1}${a1})`,
          };
        } else if (damGuar && !sireGuar) {
          ann1 = {
            allele: a1,
            source: 'dam',
            detail: `Inherited from homozygous Dam (${dam!.name}, ${a1}${a1})`,
          };
        } else if (sireGuar && damGuar) {
          ann1 = {
            allele: a1,
            source: 'sire',
            detail: `Inherited from homozygous Sire (${sire!.name}) & Dam (${dam!.name})`,
          };
        } else if (
          sire &&
          dam &&
          parentHasAllele(sireLocus, a1) &&
          parentFullyKnownWithout(damLocus, a1)
        ) {
          ann1 = {
            allele: a1,
            source: 'sire',
            detail: `Inherited from Sire (${sire.name}); Dam (${dam.name}) does not carry '${a1}'`,
          };
        } else if (
          sire &&
          dam &&
          parentHasAllele(damLocus, a1) &&
          parentFullyKnownWithout(sireLocus, a1)
        ) {
          ann1 = {
            allele: a1,
            source: 'dam',
            detail: `Inherited from Dam (${dam.name}); Sire (${sire.name}) does not carry '${a1}'`,
          };
        } else if (offspringProofByAllele.has(a1)) {
          ann1 = {
            allele: a1,
            source: 'offspring',
            detail: `Proven by offspring ${offspringProofByAllele.get(a1)} (${a1}${a1})`,
          };
        }
      } else if (a1 !== '_' && a2 !== '_') {
        if (a1 === a2) {
          // Homozygous pair: one allele came from Sire and one from Dam
          const sireMatch = Boolean(sire && parentHasAllele(sireLocus, a1));
          const damMatch = Boolean(dam && parentHasAllele(damLocus, a2));
          if (sireMatch && damMatch) {
            ann1 = {
              allele: a1,
              source: 'sire',
              detail: `Inherited from Sire (${sire!.name})`,
            };
            ann2 = {
              allele: a2,
              source: 'dam',
              detail: `Inherited from Dam (${dam!.name})`,
            };
          } else if (sireMatch) {
            ann1 = {
              allele: a1,
              source: 'sire',
              detail: `Inherited from Sire (${sire!.name})`,
            };
            if (uncommitted2 && offspringProofByAllele.has(a2)) {
              ann2 = {
                allele: a2,
                source: 'offspring',
                detail: `Inferred from offspring ${offspringProofByAllele.get(a2)} (${a2}${a2})`,
              };
            }
          } else if (damMatch) {
            ann1 = {
              allele: a1,
              source: 'dam',
              detail: `Inherited from Dam (${dam!.name})`,
            };
            if (uncommitted2 && offspringProofByAllele.has(a2)) {
              ann2 = {
                allele: a2,
                source: 'offspring',
                detail: `Inferred from offspring ${offspringProofByAllele.get(a2)} (${a2}${a2})`,
              };
            }
          } else if (uncommitted2 && offspringProofByAllele.has(a2)) {
            ann2 = {
              allele: a2,
              source: 'offspring',
              detail: `Inferred from offspring ${offspringProofByAllele.get(a2)} (${a2}${a2})`,
            };
          }
        } else {
          // Heterozygous pair (a1 !== a2)
          let assigned1 = false;
          let assigned2 = false;

          if (sire && sireLocus && dam && damLocus) {
            const validS1D2 =
              parentCanSupplyAllele(sireLocus, a1) && parentCanSupplyAllele(damLocus, a2);
            const validD1S2 =
              parentCanSupplyAllele(damLocus, a1) && parentCanSupplyAllele(sireLocus, a2);

            if (validS1D2 && !validD1S2) {
              if (parentHasAllele(sireLocus, a1) || parentFullyKnownWithout(damLocus, a1)) {
                ann1 = {
                  allele: a1,
                  source: 'sire',
                  detail: `Inherited from Sire (${sire.name})`,
                };
                assigned1 = true;
              }
              if (parentHasAllele(damLocus, a2) || parentFullyKnownWithout(sireLocus, a2)) {
                ann2 = {
                  allele: a2,
                  source: 'dam',
                  detail: `Inherited from Dam (${dam.name})`,
                };
                assigned2 = true;
              }
            } else if (validD1S2 && !validS1D2) {
              if (parentHasAllele(damLocus, a1) || parentFullyKnownWithout(sireLocus, a1)) {
                ann1 = {
                  allele: a1,
                  source: 'dam',
                  detail: `Inherited from Dam (${dam.name})`,
                };
                assigned1 = true;
              }
              if (parentHasAllele(sireLocus, a2) || parentFullyKnownWithout(damLocus, a2)) {
                ann2 = {
                  allele: a2,
                  source: 'sire',
                  detail: `Inherited from Sire (${sire.name})`,
                };
                assigned2 = true;
              }
            }
          } else if (sire && sireLocus) {
            if (
              parentIsHomozygousFor(sireLocus, a1) ||
              (parentHasAllele(sireLocus, a1) && parentFullyKnownWithout(sireLocus, a2))
            ) {
              ann1 = {
                allele: a1,
                source: 'sire',
                detail: `Inherited from Sire (${sire.name})`,
              };
              assigned1 = true;
            } else if (
              parentIsHomozygousFor(sireLocus, a2) ||
              (parentHasAllele(sireLocus, a2) && parentFullyKnownWithout(sireLocus, a1))
            ) {
              ann2 = {
                allele: a2,
                source: 'sire',
                detail: `Inherited from Sire (${sire.name})`,
              };
              assigned2 = true;
            }
          } else if (dam && damLocus) {
            if (
              parentIsHomozygousFor(damLocus, a1) ||
              (parentHasAllele(damLocus, a1) && parentFullyKnownWithout(damLocus, a2))
            ) {
              ann1 = {
                allele: a1,
                source: 'dam',
                detail: `Inherited from Dam (${dam.name})`,
              };
              assigned1 = true;
            } else if (
              parentIsHomozygousFor(damLocus, a2) ||
              (parentHasAllele(damLocus, a2) && parentFullyKnownWithout(damLocus, a1))
            ) {
              ann2 = {
                allele: a2,
                source: 'dam',
                detail: `Inherited from Dam (${dam.name})`,
              };
              assigned2 = true;
            }
          }

          if (!assigned1 && offspringProofByAllele.has(a1)) {
            ann1 = {
              allele: a1,
              source: 'offspring',
              detail: `Inferred from offspring ${offspringProofByAllele.get(a1)} (${a1}${a1})`,
            };
          }
          if (!assigned2 && offspringProofByAllele.has(a2)) {
            ann2 = {
              allele: a2,
              source: 'offspring',
              detail: `Inferred from offspring ${offspringProofByAllele.get(a2)} (${a2}${a2})`,
            };
          }
        }
      }
    }

    if (uncommitted1) ann1.isInferredUncommitted = true;
    if (uncommitted2) ann2.isInferredUncommitted = true;

    counts[ann1.source] += 1;
    counts[ann2.source] += 1;

    loci.push({
      locus: rawPair.locus,
      locusName: locusDef?.name ?? `Locus ${rawPair.locus}`,
      allele1: ann1,
      allele2: ann2,
    });
  }

  const hasAnyProvenance =
    counts.sire > 0 || counts.dam > 0 || counts.offspring > 0;

  return {
    speciesName: spec.displayName,
    isCustomSpeciesFallback: false,
    rawFallback: formatGenotypeArray(workingPairs),
    loci,
    counts,
    hasAnyProvenance,
  };
}
