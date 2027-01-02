# `src/components/herd/animalEditorSections/` — Animal Editor Sections

The animal editor's form sections, composed by `AnimalEditorSections.tsx` and used by the herd
screen. Callers keep their props and export names; behaviour, wording, ids and test selectors stay
the same.

| File | Owns |
| --- | --- |
| `identity.tsx` | The identity fields, the remote-update banner and the duplicate note. |
| `classification.tsx` | The sex and herd status fields, and the ownership and acquisition cost fields. |
| `lineage.tsx` | The parent lineage pickers and the cull-decision panel. |
| `saleLoss.tsx` | The sold-stock details and the mortality/loss details fields. |
| `visibility.tsx` | The visibility toggles and the for-sale showcase panel. |
| `shared.ts` | Re-exported models, `RecordField`, icons, class constants and types the sections share. |

## Data and module owner

No data is owned here and no file opens storage; the editor modal holds the form state and handlers.
The herd module owns the editor's buttons and text. `ModuleOwned` gates individual fields, such as
the `economics` module for Acquisition Cost in `classification.tsx`.
