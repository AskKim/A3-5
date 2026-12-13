/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The coat colour maths: which genes an animal carries, and what a pairing could produce. Marked as still under development.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Multi-Species Coat Color Genetics, Allele Inference & Test-Breeding Punnett Engine.
 *
 * @status UNDER DEVELOPMENT / INCOMPLETE — All UI and export surfaces rendering coat color
 * genotypes, Rufus intensity, allele inference, or Punnett predictions must display an
 * under-development / unverified notice until each species ruleset is verified by a domain expert.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with ZERO browser DOM (`window`, `document`) dependencies so the exact
 * same genetics logic runs offline in Web PWAs and native mobile apps.
 *
 * Key Safety & Accuracy Rules:
 * 1. Species-scoped registry across all 11 predefined species (`Rabbit`, `Cat`, `Dog`, `Goat`,
 *    `Sheep`, `Cattle`, `Swine / Pig`, `Alpaca`, `Guinea Pig`, `Chinchilla`, `Ferret`), with
 *    strict `null` plain-text fallback for user-created custom species (zero Rabbit bleed-through).
 * 2. Conservative variety presets (e.g., Rabbit `Red` / `New Zealand Red` = `A_ B_ C_ D_ ee __`)
 *    never silently assume unverified Wide-Band (`ww`); breeders verify `ww` explicitly.
 * 3. Unknown `_` slots never synthesize fake homozygous blank (`__`) certainty in Punnett outputs.
 */


export {
  type VarietyPresetDefinition,
  type BreedingGeneticAlert,
  type SpeciesGeneticsSpec,
  getGeneticsSpecForSpecies,
  getSpeciesVarietyPresets,
} from './genetics/speciesSpecs';

export {
  buildPresetGenotypeWithConfirmations,
  formatGenotypeArray,
  setLocusInGenotypeString,
  parseGenotypeString,
  parseGenotypeStringWithUnmatchedTokens,
  type GenotypeParseOutcome,
} from './genetics/genotypeParsing';

// Allele inference is not re-exported here: the screens that read a genotype's provenance (Herd,
// Pedigree, the breeding bindings) import it from `@domain/genetics/alleleInference`, so it loads
// with the screen instead of before the first paint.

// The pairing simulation and the genotype sandbox are not re-exported here either. Re-exporting
// them put `genetics/pairingSimulation` on the boot path, because this module is parsed at first
// paint while a Punnett simulation is only needed when a pairing is shown. Screens import it from
// `@domain/genetics/pairingSimulation` directly; the boot closure is 16 KiB smaller for it.
