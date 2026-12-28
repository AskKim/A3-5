/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Parses, normalizes, and formats coat-color genotype strings.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Genetics engine step 2: genotype string parsing, normalisation, and formatting.
 */

import { BiologicalSex, GenotypeAllelePair } from '../models';
import { getGeneticsSpecForSpecies, type LocusDefinition, type VarietyPresetDefinition } from './speciesSpecs';

/**
 * Resolves a VarietyPresetDefinition with breeder-checked optional locus confirmations
 * (e.g. only replacing Wide-Band `__` with `ww` if the user explicitly confirms `W`).
 */
export function buildPresetGenotypeWithConfirmations(
  preset: VarietyPresetDefinition,
  confirmedLoci: string[],
  speciesName?: string
): string {
  const spec = getGeneticsSpecForSpecies(speciesName);
  if (!spec) return preset.conservativeGenotype;

  const basePairs = parseGenotypeString(preset.conservativeGenotype, spec.displayName);
  const byLocus = new Map<string, GenotypeAllelePair>(basePairs.map((p) => [p.locus, { ...p }]));
  const confirmedSet = new Set(confirmedLoci.map((l) => l.trim().toLowerCase()));

  for (const opt of preset.optionalConfirmations || []) {
    if (!confirmedSet.has(opt.locus.trim().toLowerCase())) continue;
    const parsedOpt = parseGenotypeString(opt.suggestedAlleles, spec.displayName);
    for (const pair of parsedOpt) {
      byLocus.set(pair.locus, pair);
    }
  }

  return formatGenotypeArray(Array.from(byLocus.values()));
}

/**
 * Normalizes an allele pair so any unknown `'_'` slot is always placed second (`allele_`, never `_allele`).
 */
export function normalizePairWithSpec(
  locusDef: LocusDefinition | undefined,
  rawA1: string,
  rawA2: string
): { allele1: string; allele2: string } {
  const a1 = (rawA1 || '_').trim() || '_';
  const a2 = (rawA2 || '_').trim() || '_';
  if (a1 === '_' && a2 === '_') return { allele1: '_', allele2: '_' };
  if (a1 === '_') return { allele1: a2, allele2: '_' };
  if (a2 === '_') return { allele1: a1, allele2: '_' };

  if (locusDef?.inheritanceMode === 'x_linked') {
    if (a2 === 'Y') return { allele1: a1, allele2: 'Y' };
    if (a1 === 'Y') return { allele1: a2, allele2: 'Y' };
  }

  if (!locusDef) {
    return a1 <= a2 ? { allele1: a1, allele2: a2 } : { allele1: a2, allele2: a1 };
  }
  const i1 = locusDef.alleles.indexOf(a1);
  const i2 = locusDef.alleles.indexOf(a2);
  if (i1 === -1 || i2 === -1) return { allele1: a1, allele2: a2 };
  return i1 <= i2 ? { allele1: a1, allele2: a2 } : { allele1: a2, allele2: a1 };
}

/**
 * Formats a `GenotypeAllelePair[]` array into a clean shorthand string (e.g., `"A_ B_ C_ D_ ee __"`).
 */
export function formatGenotypeArray(pairs: GenotypeAllelePair[]): string {
  if (!pairs || pairs.length === 0) return '';
  return pairs
    .filter((p) => p.allele1 || p.allele2)
    .map((p) => {
      const a1 = p.allele1 || '_';
      const a2 = p.allele2 || '_';
      if (a1 === '_' && a2 !== '_') return `${a2}_`;
      return `${a1}${a2}`;
    })
    .join(' ');
}

/**
 * Updates a single locus within a shorthand genotype string while preserving canonical species
 * locus ordering and positional `'__'` alignment for preceding blank loci.
 */
export function setLocusInGenotypeString(
  raw: string,
  locusCode: string,
  rawAllele1: string,
  rawAllele2: string,
  speciesName?: string,
  sex?: BiologicalSex
): string {
  const spec = getGeneticsSpecForSpecies(speciesName);
  if (!spec) return (raw || '').trim();

  const locusDef = spec.loci.find((l) => l.locus === locusCode);
  if (!locusDef) return (raw || '').trim();

  const existingPairs = parseGenotypeString(raw, speciesName);
  const byLocus = new Map<string, GenotypeAllelePair>();
  for (const p of existingPairs) {
    byLocus.set(p.locus, { ...p });
  }

  const cleanA1 = (rawAllele1 || '_').trim() || '_';
  const cleanA2 =
    locusDef.inheritanceMode === 'x_linked' && sex === 'Male'
      ? 'Y'
      : (rawAllele2 || '_').trim() || '_';

  const normalized = normalizePairWithSpec(locusDef, cleanA1, cleanA2);
  const isUnsetXMale =
    locusDef.inheritanceMode === 'x_linked' &&
    normalized.allele2 === 'Y' &&
    normalized.allele1 === '_';
  const isUnsetPair = normalized.allele1 === '_' && normalized.allele2 === '_';

  if (isUnsetPair || isUnsetXMale) {
    byLocus.delete(locusCode);
  } else {
    byLocus.set(locusCode, {
      locus: locusCode,
      allele1: normalized.allele1,
      allele2: normalized.allele2,
    });
  }

  let lastActiveIdx = -1;
  spec.loci.forEach((def, idx) => {
    const pair = byLocus.get(def.locus);
    if (pair && (pair.allele1 !== '_' || (pair.allele2 !== '_' && pair.allele2 !== 'Y'))) {
      lastActiveIdx = idx;
    }
  });

  if (lastActiveIdx === -1) return '';

  const ordered: GenotypeAllelePair[] = [];
  for (let i = 0; i <= lastActiveIdx; i++) {
    const def = spec.loci[i];
    const existing = byLocus.get(def.locus);
    if (existing) {
      ordered.push(existing);
    } else {
      ordered.push({
        locus: def.locus,
        allele1: '_',
        allele2: def.inheritanceMode === 'x_linked' && sex === 'Male' ? 'Y' : '_',
      });
    }
  }

  return formatGenotypeArray(ordered);
}

/** Parsed pairs plus the raw tokens that matched no locus in the species spec. */
export interface GenotypeParseOutcome {
  pairs: GenotypeAllelePair[];
  unmatchedTokens: string[];
}

/**
 * Parses a shorthand genotype string into structured `GenotypeAllelePair[]` for the given species.
 * Returns `[]` when `speciesName` is a custom/unrecognized species (zero Rabbit cross-bleed).
 */
export function parseGenotypeString(raw: string, speciesName?: string): GenotypeAllelePair[] {
  return parseGenotypeStringWithUnmatchedTokens(raw, speciesName).pairs;
}

/**
 * Same parse as `parseGenotypeString`, plus the tokens that named no locus so the editor can
 * show them. They are dropped from the pairs rather than stored as fake `L1`/`L2` loci, which
 * no locus-keyed feature (inference, provenance, pairing) could ever match.
 */
export function parseGenotypeStringWithUnmatchedTokens(
  raw: string,
  speciesName?: string
): GenotypeParseOutcome {
  // Breeders write the two alleles of a pair with a slash (`B/b`, `En/en`, `D/_`).
  // Storage and every formatter here use the compact form (`Bb Enen D_`), so drop
  // the slash (and any spaces around it) before tokenizing; otherwise `B/b` falls
  // through to an untyped `L1` locus and every locus-keyed feature misses it.
  const clean = (raw || '').trim().replace(/\s*[/／]\s*/g, '');
  if (!clean) return { pairs: [], unmatchedTokens: [] };

  const spec = getGeneticsSpecForSpecies(speciesName);
  if (!spec) return { pairs: [], unmatchedTokens: [] };

  const tokens = clean.split(/\s+/);
  const result: GenotypeAllelePair[] = [];
  const unmatchedTokens: string[] = [];

  const knownTokens = spec.loci.map((l) => ({
    def: l,
    locus: l.locus,
    alleles: [...l.alleles].sort((a, b) => b.length - a.length),
  }));

  tokens.forEach((token, index) => {
    let matched = false;

    if (token === '__' || token === '_') {
      const positional = knownTokens[index];
      if (!positional) {
        // Past the spec's loci there is no locus to attach this to; hand it
        // back as unmatched instead of inventing an `L<n>` locus.
        unmatchedTokens.push(token);
        return;
      }
      result.push({ locus: positional.locus, allele1: '_', allele2: '_' });
      return;
    }

    const positionalEntry = knownTokens[index];
    const searchOrder = positionalEntry
      ? [positionalEntry, ...knownTokens.filter((_, i) => i !== index)]
      : knownTokens;

    // Special handling for single-allele or hemizygous Y tokens on X-linked loci (e.g. Cat `O`, `OY`, `oY`, `o-`)
    for (const entry of searchOrder) {
      if (entry.def.inheritanceMode === 'x_linked') {
        for (const a1 of [...entry.alleles, '_']) {
          if (token === a1 || token === `${a1}Y` || token === `${a1}-`) {
            result.push({
              locus: entry.locus,
              allele1: a1,
              allele2: 'Y',
            });
            matched = true;
            break;
          }
        }
        if (matched) break;
      }

      const validSingles = [...entry.alleles, '_'];
      for (const a1 of validSingles) {
        if (token.startsWith(a1)) {
          const rest = token.slice(a1.length);
          if (validSingles.includes(rest)) {
            const norm = normalizePairWithSpec(entry.def, a1, rest);
            result.push({ locus: entry.locus, allele1: norm.allele1, allele2: norm.allele2 });
            matched = true;
            break;
          }
        }
      }
      if (matched) break;
    }

    if (!matched) {
      // Never invent an `L<n>` locus the genetics engine cannot reason about:
      // hand the token back so the editor can name it and the breeder can fix it.
      unmatchedTokens.push(token);
    }
  });

  return { pairs: result, unmatchedTokens };
}

/** Explanation for one inferred allele. */
export interface InferredGenotypeNote {
  locus: string;
  before: string;
  after: string;
  reason: string;
}

/** Inferred genotype plus the notes that justify it. */
