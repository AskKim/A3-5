# WO-05: Custom Fields / Breeder Traits Per Species

- **Bucket:** `Now` (keeper build) | **Slices:** 3 (do NOT combine slices)
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Let each species define **up to 5 optional custom fields** (e.g., *Horn Status*, *Fleece Micron*) rendered in `AnimalEditorModal`, matched in Herd search, and exported in CSV — leaving 0-field species 100% unchanged.

## Read first
1. `src/components/SpeciesEditorModal.tsx` (lines 70–130 + grep `save` handler)
2. `src/components/AnimalEditorModal.tsx` (grep `AnimalEditorSpeciesFields` / `AnimalSaveDraft`)
3. `src/components/herd/herdSelectors.ts` (grep search matching — ±30 lines)
4. `src/domain/importers/csvPedigreeImporter.ts` (grep CSV export header/columns — Slice C only)

## Do NOT
- Do NOT alter built-in species fields or break animals without `customFields`.
- Do NOT add `customFields` UI to hidden modules (`shows`, `crm`, `genetics`, `wool`).
- Do NOT reinterpret weight-like input (`9.5` vs `9#5`) in custom `number` fields.
- Do NOT implement CSV *import* of custom columns (out of scope; existing import must simply not crash or drop other columns).

## Spec
- **Pure schema `src/domain/customSpeciesFields.ts`** (zero React/DOM imports):
  ```ts
  export type CustomFieldType = 'text' | 'number' | 'choice' | 'yesno';
  export interface CustomFieldDefinition { id: string; label: string; type: CustomFieldType; choices?: string[]; }
  export type CustomFieldValue = string | number | boolean;
  export type AnimalCustomFieldsMap = Record<string, CustomFieldValue>;
  export const MAX_CUSTOM_FIELDS_PER_SPECIES = 5;
  ```
  - Optional fields only: species `customFields?: CustomFieldDefinition[]`, animal `customFields?: AnimalCustomFieldsMap` (must round-trip backup/restore).
  - Helpers: `createCustomFieldId(label, existingIds)` (`cf_<slug>`, stable across label renames; deleting then re-adding same label mints a *new* ID so old hidden values are never resurrected), `validateCustomFieldDef(def)` (max 32-char label, max 12 choices, plain-English error or `null`), `sanitizeAnimalCustomFields(defs, raw)`, `formatCustomFieldValue(def, value)` (`Yes`/`No` for boolean; orphan choice displays as-is), `animalMatchesCustomFieldQuery(defs, values, query)` (case-insensitive substring).
- **UI:**
  - `SpeciesEditorModal.tsx`: collapsible **"Optional Custom Fields (0 / 5)"** (collapsed by default). Rows: Label, Type (`Text`, `Number`, `Dropdown list`, `Yes / No`), comma-separated choices when Dropdown, **Remove** (note: *"Removing hides this field on forms; saved animal values stay safe until exported."*). Disable **+ Add Custom Field** at 5 with *"Maximum 5 custom fields per species."*
  - `src/components/animalEditor/AnimalEditorCustomFieldsSection.tsx`: returns `null` when species defines 0 fields.
- **CSV export:** mandatory `custom:<id>` column prefix (prevents identity-header collisions); omit when species has 0 fields.

## Slices
- **Slice A:** Create `src/domain/customSpeciesFields.ts` + optional types + Vitest tests (slug stability/non-resurrection, max 5, orphan choice, search, formatting, backup round-trip).
- **Slice B:** Add collapsible custom-field editor to `SpeciesEditorModal.tsx`.
- **Slice C:** Create `AnimalEditorCustomFieldsSection.tsx`, mount in `AnimalEditorModal.tsx`, wire `herdSelectors.ts` search + `custom:<id>` CSV export.

## A11y (delta from WO-COMMON)
- Remove button: `aria-label="Remove custom field <label>"`.
- Validation errors: `role="alert"` directly below input, linked via `aria-describedby`.

## Verify & Acceptance
`npm run verify:fast && npm run check:schema-change-bump && npm run verify:a11y-targets && npm run verify:layers && npm run verify:naming && npm run build`
Browser (`360px` + `1280px`): add 1 Dropdown + 1 Yes/No field, save animal, search in Herd; confirm 0-field species unchanged.
- [ ] 0-field species unchanged  [ ] Backup + `custom:<id>` CSV round-trip  [ ] Max-5 & errors plain-English  [ ] Case-insensitive search.

## Stop if
`check:schema-change-bump` demands a version bump — file a `humanAttentionRegister.ts` row; do not bump unilaterally.
