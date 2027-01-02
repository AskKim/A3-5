# `src/components/breeding/litterOutcome/` — Litter Outcome Dialog Parts

The pieces of the litter and birth outcome dialog, split out of `BreedingScreen`. The dialog keeps
its props and export name; callers do not change. Behaviour, wording, ids and test selectors stay the
same.

| File | Owns |
| --- | --- |
| `LitterOutcomeModal.tsx` | The dialog shell, status, counts, dates, ultrasound disclosure, offspring drafts and save flow; `index.ts` re-exports it as the public entry. |
| `LitterOutcomeCountsPanel.tsx`, `LitterOutcomeDateFields.tsx`, `LitterOutcomeFooter.tsx` | The live/stillborn/fostered/weaned counts, the date fields and the footer notes, certificate preview and Save/Cancel row. |
| `LitterOutcomeOffspringPanel.tsx`, `LitterOutcomeGrowoutPanel.tsx`, `LitterOutcomeHerdToggle.tsx` | Offspring kit rows and names, grow-out pen space previews, and the add-kits-to-herd toggle. |
| `LitterMilestonesPanel.tsx`, `FosterPairSection.tsx` | The weight-gain milestones card and the lazily loaded foster-pair picker. |
| `shared.ts` | Shared Tailwind class strings, select-all helper and the `LitterOutcomeModalProps` slice of `BreedingBindings`. |

## Data and module owner

No data is owned here and no file opens storage. Every hook, handler and lock stays in the
`breeding` module's bindings hook (`useBreedingBindings.tsx`); the parts render from a typed slice.
The `breeding` module owns the dialog's buttons and text.
