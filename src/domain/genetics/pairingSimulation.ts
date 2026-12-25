/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs Punnett pairing simulations and single-genotype sandbox evaluations.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Genetics engine step 4: pairing Punnett simulation and sandbox evaluation.
 */

import { Animal, BiologicalSex, GenotypeAllelePair } from '../models';
import {
  type BreedingGeneticAlert,
  getGeneticsSpecForSpecies,
  type LocusDefinition,
  type LocusOutcomeEntry,
  type LocusPunnettOutcome,
  type SpeciesGeneticsSpec,
} from './speciesSpecs';
import { formatGenotypeArray, normalizePairWithSpec, parseGenotypeString } from './genotypeParsing';
import { getAnimalPairsForSpecies } from './alleleInference';

/** Predicted visual result and its share of the litter. */
export interface PredictedPhenotypeRow {
  label: string;
  genotypeSummary: string;
  probabilityPercent: number;
  hasUnknownCarrier?: boolean;
  sexGroup?: 'Male' | 'Female';
}

/** Full pairing simulation: locus outcomes and phenotype split. */
export interface PunnettSimulationSummary {
  speciesName: string;
  isCustomSpeciesFallback: boolean;
  sireRaw?: string;
  damRaw?: string;
  locusBreakdowns: LocusPunnettOutcome[];
  predictedPhenotypes: PredictedPhenotypeRow[];
  hasUnknownAlleles: boolean;
  uncertainLociNotes: string[];
  lethalOrHealthAlerts: BreedingGeneticAlert[];
}

function formatOutcomeDisplay(locusDef: LocusDefinition | undefined, genotype: string): string {
  if (!genotype.includes('_')) return genotype;
  if (genotype === '__') return 'Unverified (unknown at both slots)';
  const a1 = genotype.replace(/_/g, '');
  if (!locusDef) return `${genotype} (unverified carrier slot)`;
  const otherPossibilities = locusDef.alleles.filter((a) => a !== a1).slice(0, 3).join('/');
  return `${genotype} (known ${a1}; could be ${otherPossibilities || 'recessive'} carrier)`;
}

function orderPairString(locusDef: LocusDefinition | undefined, a1: string, a2: string): string {
  const norm = normalizePairWithSpec(locusDef, a1, a2);
  return `${norm.allele1}${norm.allele2}`;
}

/**
 * Simulates a Sire × Dam test-breeding across shared coat-color loci for the active species.
 * - Custom species (`getGeneticsSpecForSpecies(sp) === null`) isolate safely to raw side-by-side notes.
 * - Unknown `_` slots never fabricate homozygous blank `__` certainty in UI summaries.
 * - X-linked loci (`Cat O/o`) compute sex-stratified Male (`XY`) vs Female (`XX`) probabilities.
 */
export function simulatePairingGenetics(
  sire: Animal,
  dam: Animal,
  speciesName?: string
): PunnettSimulationSummary {
  const effectiveSpecies = speciesName || sire.species || dam.species || 'Rabbit';
  const spec = getGeneticsSpecForSpecies(effectiveSpecies);

  if (!spec) {
    return {
      speciesName: effectiveSpecies,
      isCustomSpeciesFallback: true,
      sireRaw: sire.genotypeRaw || '',
      damRaw: dam.genotypeRaw || '',
      locusBreakdowns: [],
      predictedPhenotypes: [],
      hasUnknownAlleles: false,
      uncertainLociNotes: [],
      lethalOrHealthAlerts: [],
    };
  }

  const sirePairs = getAnimalPairsForSpecies(sire, effectiveSpecies);
  const damPairs = getAnimalPairsForSpecies(dam, effectiveSpecies);

  const sireMap = new Map(sirePairs.map((p) => [p.locus, p]));
  const damMap = new Map(damPairs.map((p) => [p.locus, p]));

  const allLoci = Array.from(new Set([...sireMap.keys(), ...damMap.keys()]));
  const locusBreakdowns: LocusPunnettOutcome[] = [];
  const uncertainLociNotes: string[] = [];
  let hasUnknownAlleles = false;

  for (const locus of allLoci) {
    const s = sireMap.get(locus);
    const d = damMap.get(locus);
    const locusDef = spec.loci.find((l) => l.locus === locus);
    if (!s || !d) {
      if (sirePairs.length > 0 && damPairs.length > 0) {
        hasUnknownAlleles = true;
        uncertainLociNotes.push(
          `${locusDef?.name ?? `Locus ${locus}`} (${locus}): Recorded on ${s ? sire.name : dam.name} only — enter ${locus} on ${s ? dam.name : sire.name} to simulate this locus.`
        );
      }
      continue;
    }

    if (locusDef?.inheritanceMode === 'x_linked') {
      // Normalize first: an unnormalized sire record {Y, O} is OY, and 'Y'
      // must never be read as the X allele he passes to daughters.
      const sNorm = normalizePairWithSpec(locusDef, s.allele1, s.allele2);
      const dNorm = normalizePairWithSpec(locusDef, d.allele1, d.allele2);
      const sX = sNorm.allele1 === 'Y' ? '_' : sNorm.allele1 || '_';
      const dGametes = [dNorm.allele1 || '_', dNorm.allele2 || '_'].map((a) => (a === 'Y' ? '_' : a));
      if (sX === '_' || dGametes.includes('_')) {
        hasUnknownAlleles = true;
        uncertainLociNotes.push(
          `${locusDef.name} (${locus}): Unverified X-linked slot ('_') leaves sex-linked percentages tentative.`
        );
      }

      const maleTally = new Map<string, number>();
      const femaleTally = new Map<string, number>();

      for (const dg of dGametes) {
        const mGeno = `${dg}Y`;
        maleTally.set(mGeno, (maleTally.get(mGeno) ?? 0) + 50);

        const fGeno = orderPairString(locusDef, sX, dg);
        femaleTally.set(fGeno, (femaleTally.get(fGeno) ?? 0) + 50);
      }

      const toOutcomeList = (tally: Map<string, number>, scaleOverall: number): LocusOutcomeEntry[] =>
        Array.from(tally.entries())
          .map(([genotype, pct]) => ({
            genotype,
            probabilityPercent: Math.round(pct * scaleOverall * 10) / 10,
            hasUnknownCarrier: genotype.includes('_'),
            displayLabel: genotype.includes('_') ? formatOutcomeDisplay(locusDef, genotype) : undefined,
          }))
          .sort((a, b) => b.probabilityPercent - a.probabilityPercent);

      const maleOutcomes = toOutcomeList(maleTally, 1);
      const femaleOutcomes = toOutcomeList(femaleTally, 1);

      const overallMap = new Map<string, number>();
      for (const m of maleOutcomes) {
        overallMap.set(m.genotype, (overallMap.get(m.genotype) ?? 0) + m.probabilityPercent * 0.5);
      }
      for (const f of femaleOutcomes) {
        overallMap.set(f.genotype, (overallMap.get(f.genotype) ?? 0) + f.probabilityPercent * 0.5);
      }
      const combinedOutcomes = toOutcomeList(overallMap, 1);

      locusBreakdowns.push({
        locus,
        locusName: locusDef.name,
        inheritanceMode: 'x_linked',
        sirePair: `${sX}Y`,
        damPair: `${dGametes[0]}${dGametes[1]}`,
        outcomes: combinedOutcomes,
        sexSplitOutcomes: {
          male: maleOutcomes,
          female: femaleOutcomes,
        },
        uncertaintyNote:
          sX === '_' || dGametes.includes('_')
            ? 'Contains unverified allele slot (_); split male/female odds are provisional.'
            : undefined,
      });
      continue;
    }

    const sNormA = normalizePairWithSpec(locusDef, s.allele1, s.allele2);
    const dNormA = normalizePairWithSpec(locusDef, d.allele1, d.allele2);
    const sGametes = [sNormA.allele1, sNormA.allele2];
    const dGametes = [dNormA.allele1, dNormA.allele2];
    const hasBlank = sGametes.includes('_') || dGametes.includes('_');
    if (hasBlank) {
      hasUnknownAlleles = true;
      uncertainLociNotes.push(
        `${locusDef?.name ?? `Locus ${locus}`} (${locus}): Contains unverified allele slot ('_') — carrier outcomes cannot confirm homozygosity.`
      );
    }

    const tally = new Map<string, number>();
    for (const sg of sGametes) {
      for (const dg of dGametes) {
        const combo = orderPairString(locusDef, sg, dg);
        tally.set(combo, (tally.get(combo) ?? 0) + 25);
      }
    }

    const outcomes: LocusOutcomeEntry[] = Array.from(tally.entries())
      .map(([genotype, probabilityPercent]) => ({
        genotype,
        probabilityPercent,
        hasUnknownCarrier: genotype.includes('_'),
        displayLabel: genotype.includes('_')
          ? formatOutcomeDisplay(locusDef, genotype)
          : undefined,
      }))
      .sort((a, b) => b.probabilityPercent - a.probabilityPercent);

    locusBreakdowns.push({
      locus,
      locusName: locusDef?.name ?? `Locus ${locus}`,
      inheritanceMode: locusDef?.inheritanceMode ?? 'autosomal',
      sirePair: orderPairString(locusDef, s.allele1, s.allele2),
      damPair: orderPairString(locusDef, d.allele1, d.allele2),
      outcomes,
      uncertaintyNote: hasBlank
        ? 'Unverified slot (_) included: dashed outcomes indicate unconfirmed second-allele possibilities.'
        : undefined,
    });
  }

  const breakdownsByLocus = new Map(locusBreakdowns.map((b) => [b.locus, b]));
  const lethalOrHealthAlerts = spec.evaluatePairingAlerts
    ? spec.evaluatePairingAlerts(breakdownsByLocus, sire, dam)
    : [];

  // Compute combined top phenotype predictions across core phenotype loci
  const coreLoci = spec.corePhenotypeLoci;
  const activeBreakdowns = locusBreakdowns.filter((b) => coreLoci.includes(b.locus));

  if (activeBreakdowns.length === 0) {
    return {
      speciesName: spec.displayName,
      isCustomSpeciesFallback: false,
      locusBreakdowns,
      predictedPhenotypes: [],
      hasUnknownAlleles,
      uncertainLociNotes,
      lethalOrHealthAlerts,
    };
  }

  const hasXLinkedActive = activeBreakdowns.some((b) => b.inheritanceMode === 'x_linked');

  // Core loci recorded on neither parent (or only one) cannot be simulated.
  // The phenotype label then rests on the recorded loci only — say so, and
  // mark every row uncertain, instead of presenting a dominant-looking
  // variety at a precise 100%.
  const unrecordedCoreLoci = coreLoci.filter(
    (l) => !activeBreakdowns.some((b) => b.locus === l)
  );
  if (unrecordedCoreLoci.length > 0) {
    hasUnknownAlleles = true;
    uncertainLociNotes.push(
      `Core loci not recorded on both parents (${unrecordedCoreLoci.join(', ')}): varieties cover recorded loci only.`
    );
  }

  type ComboAcc = { map: Record<string, string>; prob: number; hasUncertain: boolean };

  const MAX_PHENOTYPE_COMBINATIONS = 4096;
  const computePhenotypesForSex = (
    targetSex?: BiologicalSex
  ): { rows: PredictedPhenotypeRow[]; droppedPercent: number } => {
    let combinations: ComboAcc[] = [{ map: {}, prob: 1, hasUncertain: false }];
    let droppedProb = 0;

    for (const b of activeBreakdowns) {
      const outcomesForRun =
        b.inheritanceMode === 'x_linked' && b.sexSplitOutcomes
          ? targetSex === 'Male'
            ? b.sexSplitOutcomes.male
            : targetSex === 'Female'
            ? b.sexSplitOutcomes.female
            : b.outcomes
          : b.outcomes;

      const next: ComboAcc[] = [];
      for (const existing of combinations) {
        for (const out of outcomesForRun) {
          next.push({
            map: { ...existing.map, [b.locus]: out.genotype },
            prob: existing.prob * (out.probabilityPercent / 100),
            hasUncertain: existing.hasUncertain || out.hasUnknownCarrier,
          });
        }
      }
      if (next.length > MAX_PHENOTYPE_COMBINATIONS) {
        // Bound the multi-locus cross (pairing matrices call this per mate):
        // keep the likeliest combinations and carry the pruned mass into the
        // Other row so percentages still account for the whole litter.
        next.sort((x, y) => y.prob - x.prob);
        for (const pruned of next.splice(MAX_PHENOTYPE_COMBINATIONS)) {
          droppedProb += pruned.prob;
        }
      }
      combinations = next;
    }

    const phenotypeMap = new Map<
      string,
      { prob: number; sampleGenotype: string; hasUnknownCarrier: boolean }
    >();

    for (const c of combinations) {
      const label = spec.classifyPhenotype(c.map, targetSex);
      const genoStr = coreLoci
        .filter((l) => c.map[l])
        .map((l) => c.map[l])
        .join(' ');
      const prev = phenotypeMap.get(label);
      if (prev) {
        prev.prob += c.prob;
        prev.hasUnknownCarrier = prev.hasUnknownCarrier || c.hasUncertain;
      } else {
        phenotypeMap.set(label, {
          prob: c.prob,
          sampleGenotype: genoStr,
          hasUnknownCarrier: c.hasUncertain,
        });
      }
    }

    const scale = hasXLinkedActive && targetSex ? 0.5 : 1;
    return {
      rows: Array.from(phenotypeMap.entries()).map(([label, info]) => ({
        label,
        genotypeSummary: info.sampleGenotype,
        probabilityPercent: Math.round(info.prob * scale * 1000) / 10,
        hasUnknownCarrier: info.hasUnknownCarrier || unrecordedCoreLoci.length > 0,
        sexGroup: targetSex === 'Male' || targetSex === 'Female' ? targetSex : undefined,
      })),
      droppedPercent: Math.round(droppedProb * scale * 1000) / 10,
    };
  };

  // Truncating to the top rows without an Other row made the visible
  // percentages silently sum to less than the litter.
  const withOtherRow = (
    parts: { rows: PredictedPhenotypeRow[]; droppedPercent: number }[],
    limit: number
  ): PredictedPhenotypeRow[] => {
    const all = parts
      .flatMap((part) => part.rows)
      .sort((a, b) => b.probabilityPercent - a.probabilityPercent);
    const kept = all.slice(0, limit);
    const remainder =
      all.slice(limit).reduce((sum, r) => sum + r.probabilityPercent, 0) +
      parts.reduce((sum, part) => sum + part.droppedPercent, 0);
    if (remainder >= 0.05) {
      kept.push({
        label: 'Other (all remaining varieties)',
        genotypeSummary: '',
        probabilityPercent: Math.round(remainder * 10) / 10,
        hasUnknownCarrier: unrecordedCoreLoci.length > 0,
      });
    }
    return kept;
  };

  const predictedPhenotypes = hasXLinkedActive
    ? withOtherRow([computePhenotypesForSex('Female'), computePhenotypesForSex('Male')], 8)
    : withOtherRow([computePhenotypesForSex(undefined)], 6);

  return {
    speciesName: spec.displayName,
    isCustomSpeciesFallback: false,
    locusBreakdowns,
    predictedPhenotypes,
    hasUnknownAlleles,
    uncertainLociNotes,
    lethalOrHealthAlerts,
  };
}

/** Carrier note produced by the genotype sandbox. */
interface SingleGenotypeCarrierNote {
  locus: string;
  locusName: string;
  allele: string;
  pair: string;
  description: string;
}

/** Sandbox evaluation of one genotype. */
export interface SingleGenotypeEvaluation {
  speciesName: string;
  isCustomSpeciesFallback: boolean;
  rawInput: string;
  normalizedGenotype: string;
  pairs: GenotypeAllelePair[];
  predictedVariety: string;
  hasInsufficientLoci: boolean;
  hasUnknownAlleles: boolean;
  unverifiedCoreLoci: string[];
  recessiveCarriers: SingleGenotypeCarrierNote[];
  healthAlerts: BreedingGeneticAlert[];
}

function evaluateSingleAnimalHealthAlerts(
  spec: SpeciesGeneticsSpec,
  lociMap: Record<string, string>
): BreedingGeneticAlert[] {
  const alerts: BreedingGeneticAlert[] = [];
  if (spec.speciesKey === 'rabbit') {
    if (lociMap['En'] === 'EnEn') {
      alerts.push({
        severity: 'danger',
        locus: 'En',
        title: 'Homozygous Charlie (EnEn) — Megacolon Risk',
        detail:
          'EnEn Charlie rabbits are predisposed to megacolon digestive syndrome; crossing EnEn × enen produces 100% Broken (Enen) offspring.',
      });
    }
    if (lociMap['E'] === 'ee' && (!lociMap['W'] || lociMap['W'].includes('_'))) {
      alerts.push({
        severity: 'info',
        locus: 'W',
        title: 'Wide-Band (W/w) Unverified',
        detail:
          'Leaving Wide-Band as __ or W_ does not assume ww; verify ww via pedigree or test breeding.',
      });
    }
  } else if (spec.speciesKey === 'cat') {
    const w = lociMap['W'] || '';
    if (w.startsWith('W') && !w.startsWith('Ws')) {
      alerts.push({
        severity: 'warning',
        locus: 'W',
        title: 'Dominant White (W) Sensory Screening Note',
        detail:
          'Dominant White cats (especially blue-eyed) carry elevated congenital deafness screening needs (BAER testing recommended).',
      });
    }
  } else if (spec.speciesKey === 'dog') {
    if (lociMap['M'] === 'MM') {
      alerts.push({
        severity: 'danger',
        locus: 'M',
        title: 'Homozygous Double Merle (MM) — Deafness / Eye Risk',
        detail:
          'MM Double Merle dogs carry high risk of congenital deafness and microphthalmia / ocular defects.',
      });
    }
  } else if (spec.speciesKey === 'guinea_pig') {
    if (lociMap['Rn'] === 'RnRn') {
      alerts.push({
        severity: 'danger',
        locus: 'Rn',
        title: 'Homozygous Lethal White (RnRn)',
        detail:
          'RnRn Lethal White cavies suffer severe congenital eye, ear, and dental defects.',
      });
    }
  } else if (spec.speciesKey === 'chinchilla') {
    if (lociMap['Wh'] === 'WhWh') {
      alerts.push({
        severity: 'danger',
        locus: 'Wh',
        title: 'Homozygous Wilson White Lethal Factor (WhWh)',
        detail: 'WhWh is an embryonic lethal combination in chinchillas.',
      });
    }
    if (lociMap['TO'] === 'TOTO') {
      alerts.push({
        severity: 'danger',
        locus: 'TO',
        title: 'Homozygous Black Velvet / TOV Lethal Factor (TOTO)',
        detail: 'TOTO is an embryonic lethal combination in chinchillas.',
      });
    }
  } else if (spec.speciesKey === 'ferret') {
    const pa = lociMap['Pa'] || '';
    const bl = lociMap['Bl'] || '';
    if (pa.includes('Pa') || bl.includes('Bl')) {
      alerts.push({
        severity: 'warning',
        title: 'Waardenburg Syndrome / Deafness Marker (Blaze / Panda)',
        detail:
          'Blaze (Bl) and Panda (Pa) white-pattern alleles correlate with elevated neural-crest Waardenburg deafness risk.',
      });
    }
  }
  return alerts;
}

/**
 * Evaluates a single hypothetical shorthand genotype string for the Coat Explorer Sandbox.
 * - Zero DOM dependencies and zero persistence side effects.
 * - Custom species (`getGeneticsSpecForSpecies(sp) === null`) isolate strictly to plain-text fallback.
 */
export function evaluateSingleGenotypeSandbox(
  rawGenotype: string,
  speciesName?: string,
  sex?: BiologicalSex
): SingleGenotypeEvaluation {
  const cleanRaw = (rawGenotype || '').trim();
  const spec = getGeneticsSpecForSpecies(speciesName);

  if (!spec) {
    return {
      speciesName: (speciesName || '').trim() || 'Custom Species',
      isCustomSpeciesFallback: true,
      rawInput: cleanRaw,
      normalizedGenotype: cleanRaw,
      pairs: [],
      predictedVariety: '',
      hasInsufficientLoci: false,
      hasUnknownAlleles: false,
      unverifiedCoreLoci: [],
      recessiveCarriers: [],
      healthAlerts: [],
    };
  }

  const parsedPairs = parseGenotypeString(cleanRaw, spec.displayName);
  const byLocus = new Map<string, GenotypeAllelePair>();
  for (const rawPair of parsedPairs) {
    const locusDef = spec.loci.find((l) => l.locus === rawPair.locus);
    const cleanA1 = rawPair.allele1 || '_';
    const cleanA2 =
      locusDef?.inheritanceMode === 'x_linked' && sex === 'Male'
        ? 'Y'
        : rawPair.allele2 || '_';
    const norm = normalizePairWithSpec(locusDef, cleanA1, cleanA2);
    byLocus.set(rawPair.locus, {
      locus: rawPair.locus,
      allele1: norm.allele1,
      allele2: norm.allele2,
    });
  }

  const normalizedPairs = Array.from(byLocus.values());
  const normalizedGenotype = formatGenotypeArray(normalizedPairs);

  const hasAnyKnownAllele = normalizedPairs.some((p) => {
    const locusDef = spec.loci.find((l) => l.locus === p.locus);
    const isXMale = locusDef?.inheritanceMode === 'x_linked' && sex === 'Male';
    return p.allele1 !== '_' || (!isXMale && p.allele2 !== '_' && p.allele2 !== 'Y');
  });

  if (!hasAnyKnownAllele) {
    return {
      speciesName: spec.displayName,
      isCustomSpeciesFallback: false,
      rawInput: cleanRaw,
      normalizedGenotype,
      pairs: normalizedPairs,
      predictedVariety: 'Insufficient Loci (Select alleles or load a variety preset)',
      hasInsufficientLoci: true,
      hasUnknownAlleles: true,
      unverifiedCoreLoci: [...spec.corePhenotypeLoci],
      recessiveCarriers: [],
      healthAlerts: [],
    };
  }

  const lociMap: Record<string, string> = {};
  for (const [locus, pair] of byLocus.entries()) {
    lociMap[locus] = `${pair.allele1}${pair.allele2}`;
  }

  const unverifiedCoreLoci: string[] = [];
  for (const coreLocus of spec.corePhenotypeLoci) {
    const locusDef = spec.loci.find((l) => l.locus === coreLocus);
    const pair = byLocus.get(coreLocus);
    const isXMale = locusDef?.inheritanceMode === 'x_linked' && sex === 'Male';
    if (!pair || pair.allele1 === '_' || (!isXMale && pair.allele2 === '_')) {
      unverifiedCoreLoci.push(coreLocus);
    }
  }

  const hasUnknownAnyPair = normalizedPairs.some((p) => {
    const locusDef = spec.loci.find((l) => l.locus === p.locus);
    const isXMale = locusDef?.inheritanceMode === 'x_linked' && sex === 'Male';
    return p.allele1 === '_' || (!isXMale && p.allele2 === '_');
  });

  const recessiveCarriers: SingleGenotypeCarrierNote[] = [];
  for (const locusDef of spec.loci) {
    const pair = byLocus.get(locusDef.locus);
    if (!pair) continue;
    if (locusDef.inheritanceMode === 'x_linked' && (sex === 'Male' || pair.allele2 === 'Y')) {
      continue;
    }
    if (
      pair.allele1 !== '_' &&
      pair.allele2 !== '_' &&
      pair.allele2 !== 'Y' &&
      pair.allele1 !== pair.allele2
    ) {
      recessiveCarriers.push({
        locus: locusDef.locus,
        locusName: locusDef.name,
        allele: pair.allele2,
        pair: `${pair.allele1}${pair.allele2}`,
        description: locusDef.description,
      });
    }
  }

  return {
    speciesName: spec.displayName,
    isCustomSpeciesFallback: false,
    rawInput: cleanRaw,
    normalizedGenotype,
    pairs: normalizedPairs,
    predictedVariety: spec.classifyPhenotype(lociMap, sex),
    hasInsufficientLoci: false,
    hasUnknownAlleles: unverifiedCoreLoci.length > 0 || hasUnknownAnyPair,
    unverifiedCoreLoci,
    recessiveCarriers,
    healthAlerts: evaluateSingleAnimalHealthAlerts(spec, lociMap),
  };
}

/**
 * Builds an ephemeral, non-persisted `Animal` shell for hypothetical What-If Punnett crosses
 * in the Breeding Lab Coat Explorer Sandbox without writing temporary records to storage.
 */
export function buildSandboxHypotheticalAnimal(params: {
  id: string;
  name: string;
  speciesName: string;
  sex: BiologicalSex;
  genotypeRaw: string;
}): Animal {
  const cleanRaw = (params.genotypeRaw || '').trim();
  return {
    id: params.id,
    tattoo: '',
    name: params.name,
    species: params.speciesName,
    breed: '',
    variety: '',
    sex: params.sex,
    status: 'Active',
    archived: false,
    needsAttention: false,
    birthDateIso: '',
    weightGrams: 0,
    genotype: parseGenotypeString(cleanRaw, params.speciesName),
    genotypeRaw: cleanRaw,
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    cageLocation: '',
    breederName: '',
    ownerName: '',
    sireId: '',
    damId: '',
    notes: '',
    createdAt: '',
    updatedAt: '',
  };
}

