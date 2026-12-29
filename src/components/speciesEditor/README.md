# `src/components/speciesEditor/` — Species Editor Modal Parts

The parts split out of `src/components/SpeciesEditorModal.tsx`. The modal keeps its public props and
export name; callers do not change. Behaviour, wording, ids and test selectors stay the same.

| File | Owns |
| --- | --- |
| `useSpeciesEditorForm.ts` | The species editor form state and handlers: field values, preset and reset actions, calendar code lookup, ear-number clash memo, milestone and breed-override drafts, and the save submit. |
| `SpeciesEditorFormFields.tsx` | The form field group: preset picker, error alert, name and birth term, calendar code, schedule numbers, sex terms, breeds, prefix and weight unit. |
| `SpeciesEditorRulesSection.tsx` | The form sections for the custom Master Task List milestones and the per-breed schedule overrides. |
| `SpeciesEditorFooter.tsx` | The delete confirmation panel and the footer with Cancel and Save. |
| `speciesEditorClasses.ts` | The shared Tailwind class strings used by the split parts. |
| `SpeciesCustomFieldsSection.tsx` | Optional collapsible editor for up to 5 extra species fields (Text, Number, Dropdown list or Yes / No), collapsed by default with inline validation. |
