# `src/components/animalEditor/genetics/` — Animal Editor Genetics Parts

The parts of the animal editor's genetics section, split out of
`AnimalEditorGeneticsSection.tsx`. The section keeps its props and composes these parts in order;
behaviour, wording, ids and test selectors stay the same.

| File | Owns |
| --- | --- |
| `GeneticsGenotypePart.tsx` | The genotype field, variety helper, staged variety presets and rufus intensity control; opens `VarietyIdentifierModal`. |
| `GeneticsLocusBuilderPart.tsx` | The locus-by-locus allele builder for the species genetics spec, writing into the genotype string. |
| `GeneticsCarriersPart.tsx` | The suspected and confirmed carrier pickers and the cleared-carrier proof rows. |
| `shared.ts` | Type-only re-export of the section props and helper type `H`. |

## Data owner

No data is owned here and no file opens storage. The props and handlers come from the animal editor
modal through `AnimalEditorGeneticsSectionProps`; the state stays in the editor.

## Module owner

The animal editor modal (`AnimalEditorModal.tsx`) owns the section's buttons and text. The
`genetics` module gates the section through `isAppRouteEnabled('genetics')` in
`AnimalEditorGeneticsSection.tsx`.
