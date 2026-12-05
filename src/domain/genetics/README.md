# Genetics Engine Submodules

## PART 1 — FOR HUMANS

The coat-colour genetics engine split into four sequential steps: species tables, genotype parsing,
allele inference, and pairing simulation.

## PART 2 — FOR AI / DEVELOPERS

`src/domain/geneticsEngine.ts` re-exports all public symbols from these four pure TypeScript
submodules (zero DOM dependencies):

| File | Responsibility |
| --- | --- |
| `speciesSpecs.ts` | Species locus registries, phenotype classifiers, and variety presets |
| `genotypeParsing.ts` | Genotype string parsing, normalisation, and formatting |
| `alleleInference.ts` | Hidden-allele inference and parent/offspring provenance analysis |
| `pairingSimulation.ts` | Punnett pairing simulation and single-genotype sandbox evaluation |
