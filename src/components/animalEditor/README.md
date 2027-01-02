# `src/components/animalEditor/` — Animal Editor Modal Parts

The parts split out of `src/components/AnimalEditorModal.tsx`. The modal keeps its public props and
export names; callers do not change. Behaviour, wording, ids and test selectors stay the same.

| File | Owns |
| --- | --- |
| `useAnimalEditorModalState.ts` | The modal-level state hook — warnings, photo picker, unsaved-changes guard, remote update sync, birth date parts and the form state it wraps. |
| `useAnimalEditorForm.ts` | The animal editor's form state as one action-typed reducer — the 41 edited fields, their initial values from the animal and species defaults, and memoised setters that still accept a value or an updater. |
| `AnimalEditorCageField.tsx` | The Cages module's cage/pen assignment field in the animal editor — label, cage suggestion list and live occupancy/capacity reading. |
| `AnimalEditorFooter.tsx` | The animal editor footer: age warning, Delete Animal flow, unsaved-changes ask row and Cancel/Save buttons. |
| `AnimalEditorGeneticsSection.tsx` | The animal editor's genetics body — species genotype field, locus builder and variety-preset staging, rufus intensity, and the hidden-trait carrier disclosures with clearance proofs. |
| `genetics/GeneticsCarriersPart.tsx` | The carrier-trait fields and clearance proofs inside the animal editor's genetics section. |
| `genetics/GeneticsGenotypePart.tsx` | The genotype field, variety helper and rufus intensity control in the animal editor's genetics section. |
| `genetics/GeneticsLocusBuilderPart.tsx` | The locus-by-locus genotype builder in the animal editor's genetics section. |
| `genetics/README.md` | The animal editor genetics parts. |
| `AnimalEditorOffloadPrompt.tsx` | The OPFS `/cold` offload prompt shown after a Sold/Deceased save. |
| `AnimalEditorPhotoSection.tsx` | The animal editor's photo strip — the file input, staged count, error banner and removable staged thumbnails. |
| `AnimalEditorSaveFeedback.tsx` | Save-time messages inside the animal editor: active withdrawal status, warning boxes, concurrent-conflict alert and save-failure alert. |
| `AnimalEditorSpeciesFields.tsx` | The animal editor's species identity fields — the shared Breed picker and variety, plus the cage/pen field while `cages` is on. |
| `DeleteAnimalDialog.tsx` | The screen before a delete: exact use counts, Keep it, Archive it and Delete anyway. |
| `EarNumberCollisionDialog.tsx` | The dialog that replaces a silent duplicate-ear-number save with Edit, species settings and Add anyway. |
| `EditorWarning.tsx` | The shared warning box for the editor's save-time alerts, with headline, detail and action buttons. |
| `useAnimalEditorRules.ts` | The derived rules block — cage occupancy and capacity warnings, parent candidates and cycle checks, sex-change and ear-number collisions, genetics specs, carrier lists and their handlers. |
| `AnimalEditorDetailsFields.tsx` | The folded optional details group (owner, cost, sale, loss, visibility, showcase, cull) and the genetics, registry and notes group. |
| `AnimalEditorBasicFields.tsx` | The basic field group — birth date parts, weight and show legs — and the open Parents block. |
| `animalEditorClasses.ts` | The shared Tailwind class strings used across the animal editor files. |
| `AnimalEditorCustomFieldsSection.tsx` | Shows optional custom fields defined for this species inside the animal editor form; hidden when the species defines no custom fields, and orphan dropdown values and hidden removed-field values are preserved. |
| `shared.ts` | Shared props type and helpers (`parseMoneyToCents`) for the modal split. |
| `useAnimalEditorModalController.ts` | Controller hook for the modal's remaining state, custom fields, draft recovery, duplicate hints and composed handlers. |
| `animalEditorSaveHandlers.ts` | Save, validation and conflict-reload step handlers for the modal. |
| `AnimalEditorModalSections.tsx` | Scrollable form sections composition (identity through save feedback). |
