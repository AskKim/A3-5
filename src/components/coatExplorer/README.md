# `src/components/coatExplorer/` — Coat Explorer Sandbox Parts

The single-genotype editor split out of the Coat Explorer Sandbox. The host
`src/components/CoatExplorerSandbox.tsx` keeps the raw genotype, mode and species-reset state;
this part keeps only its own preset staging, locus grid and helper-dialog state, and is mounted
where the host renders it. Behaviour, wording, ids and test selectors stay the same.

## What this module is for

A single-genotype editor for the Coat Explorer Sandbox: seed a genotype from the herd, load a
variety preset, see the live coat prediction and pick locus alleles. It also carries the
optional-modifier confirmation flow, the "Help identify color" dialog and the clear control.

## Screens and buttons it owns

- The sire and dam genotype editors inside `CoatExplorerSandbox.tsx` and the breeding labs.
- The Seed from herd selector, the Variety preset selector and the Help identify color button.
- The Edit/Hide Loci toggle, the Clear button and the Apply Preset confirmation buttons.
- The live estimated-coat readout, carrier chips and health alerts for one genotype.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The host owns the raw
genotype, mode and species-reset state; this part owns only its preset staging, locus grid and
helper-dialog state. Genetics rules, parsing and prediction come from `@domain/geneticsEngine`,
`@domain/genetics/pairingSimulation` and the species profile. Shared UI comes from
`../common/VarietyIdentifierModal`.

## Module id

No part inside this folder keeps its own module flag. The Coat Explorer Sandbox is reached
through the hidden `genetics` module route and the breeding labs; hiding `genetics` removes the
`/genetics/` route and its chunk.

## Files

| File | Owns |
| --- | --- |
| `SandboxGenotypeEditor.tsx` | The single-genotype editor: preset staging, locus grid, helper dialog, seed-from-herd, clear and apply-preset flows. |

## Import rules

- Data and rules come from `@domain/*` (`geneticsEngine`, `genetics/pairingSimulation`, `models`)
  and `@hooks/useSpeciesReset`. Shared UI comes from `../common/`.
- The part is presentational for the host's genotype state: it calls `onChangeGenotype` and keeps
  only its own preset staging, locus grid and helper-dialog state. Keep the raw genotype, mode
  and species-reset state in the host.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
