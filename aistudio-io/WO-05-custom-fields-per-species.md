# WO-05: Custom Fields / Breeder Traits Per Species

- **Brainstorm ID:** `#52` (Rank #5 in `brainstorm-biggestwins.md`)
- **Bucket:** `Now` (visible in keeper build — `SpeciesEditorModal`, `AnimalEditorModal`, `Herd`, and CSV export are `active`)
- **Slices:** 3 tiny slices (do NOT combine all 3 in one giant pass!)

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Let each species define **up to 5 optional custom fields** (e.g., *Horn Status*, *Fleece Micron*, *Temperament*, *Leg Band Color*) that appear automatically in `AnimalEditorModal`, Herd search, and CSV export — keeping default forms clean for users who add zero custom fields.

## Read first only
1. `src/components/SpeciesEditorModal.tsx` (lines 70–130 + grep `export` / `save` handler)
2. `src/components/AnimalEditorModal.tsx` (grep `AnimalEditorSpeciesFields` / `AnimalSaveDraft`)
3. `src/components/herd/herdSelectors.ts` (search matching logic — read ±30 lines)
4. `src/domain/importers/csvPedigreeImporter.ts` (search header/column export mapping only if editing CSV)

## Do NOT Touch
- Do NOT alter existing built-in rabbit/goat/species fields or break records with no custom fields!
- Do NOT add `customFields` UI into hidden modules (`shows`, `crm`, `genetics`, `wool`).

## Design (copy exactly)

### Pure Schema & Validation (`src/domain/customSpeciesFields.ts`)
Zero React/DOM imports — pure TypeScript schema reusable by editors, search, CSV, and future print cards!
```ts
export type CustomFieldType = 'text' | 'number' | 'choice' | 'yesno';

export interface CustomFieldDefinition {
  id: string;          // Stable slug/key, e.g. `cf_horn_status` (never change once created!)
  label: string;       // Max 32 chars, trimmed
  type: CustomFieldType;
  choices?: string[];  // Only when type === 'choice' (max 12 choices, trimmed)
}

export type CustomFieldValue = string | number | boolean;
export type AnimalCustomFieldsMap = Record<string, CustomFieldValue>;

export const MAX_CUSTOM_FIELDS_PER_SPECIES = 5;
```
- Attach **optional** fields (backward-compatible, NO destructive migration!):
  - Species config: `customFields?: CustomFieldDefinition[]`
  - Animal record: `customFields?: AnimalCustomFieldsMap`
- Pure helpers:
  - `createCustomFieldId(label: string, existingIds: string[]): string`
  - `validateCustomFieldDef(def: CustomFieldDefinition): string | null` (plain-English error or `null`)
  - `sanitizeAnimalCustomFields(defs, raw): AnimalCustomFieldsMap`
  - `formatCustomFieldValue(def, value): string` (always returns plain English: `Yes`/`No` for boolean)
  - `animalMatchesCustomFieldQuery(defs, values, query): boolean` (case-insensitive substring match)

## Slices

### Slice A — Pure `customSpeciesFields.ts` + Optional Types + Tests
1. Create `src/domain/customSpeciesFields.ts` + Vitest tests (slug uniqueness, max 5 cap, invalid choice fallback, search matching, formatting).
2. Add optional `customFields?` to the species definition type and animal record type (check `check:schema-change-bump` — purely optional).

### Slice B — Define Fields in `SpeciesEditorModal.tsx`
1. Add a collapsible **"Optional Custom Fields (0 / 5)"** section inside `SpeciesEditorModal.tsx` (collapsed by default so novices never see clutter!).
2. Each row: Label input, Type dropdown (`Text`, `Number`, `Dropdown list`, `Yes / No`), optional comma-separated choices input when `Dropdown list` is chosen, and **Remove** button (with calm inline note: *"Removing hides this field on forms; saved animal values stay safe until exported."*).
3. Disable **+ Add Custom Field** at 5 fields with plain text *"Maximum 5 custom fields per species."*

### Slice C — Render in `AnimalEditorModal.tsx`, Search & CSV Export
1. Create small component `src/components/animalEditor/AnimalEditorCustomFieldsSection.tsx` — returns `null` when the species defines **0** custom fields!
2. Mount it inside `AnimalEditorModal.tsx` so keepers fill values cleanly (using `<input>` / `<select>` / Yes-No segmented buttons).
3. Include `animalMatchesCustomFieldQuery` in `herdSelectors.ts` search matching.
4. Append species custom-field columns cleanly in the active CSV exporter (`custom:<id>` or field label) — omit when species has 0 custom fields.

## A11y (plus WO-COMMON baseline)
- Every input/select/checkbox has an explicit `<label htmlFor>` (never placeholder-only).
- Choice buttons / Yes-No controls: `min-h-11`, `aria-pressed` or native `<select>`.
- Remove-field button: `aria-label="Remove custom field <label>"`.
- Validation errors rendered directly below the field with `role="alert"` and linked via `aria-describedby`.
- Zero horizontal overflow at `360px` phone width.

## Verify
```bash
npm run verify:fast && npm run check:schema-change-bump && npm run verify:a11y-targets && npm run verify:layers && npm run verify:naming && npm run build
```
Visual check: at **360px** and **1280px**, add 1 `Dropdown` + 1 `Yes/No` field to a species, save an animal with values, search by that custom value in Herd, and verify a species with 0 custom fields looks 100% unchanged!

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: slice(s) completed, files changed, browser check result, `Verified: PASS/FAIL`, `Need from you:`.

## Addendum (2026-12-25)

- **Changed since creation:** weight ruling landed (`9.5` decimal, `9#5` lb/oz) — custom number fields must not reinterpret weight-like input; CSV identity namespacing landed — custom columns must not collide with identity headers (prefix `custom:` mandatory, not optional).
- **Edge cases:** renaming a field label keeps id + values; deleting then re-adding same label gets new id (old values stay hidden, not resurrected); choice list edited after values saved (orphan value displays as-is); import of CSV with custom columns — out of scope, must not crash or silently drop other columns; backup/restore round-trips defs+values.
- **Acceptance:** [ ] 0-field species unchanged everywhere [ ] round-trip backup + CSV [ ] max-5 and validation errors plain-English [ ] search matches values case-insensitively.
- **Stop if:** schema-change gate demands a version bump — file human-queue row, don't bump unilaterally.
