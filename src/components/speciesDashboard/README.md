# speciesDashboard

Parts of the species dashboard, split out of `SpeciesDashboardScreen.tsx` so the screen is a thin
assembly of state, handlers, deps and views. Each moved part keeps the same props, wording, ids,
labels and test selectors.

## Split parts

| File | Holds |
| --- | --- |
| `useSpeciesDashboardState.ts` | The dashboard's shared state hook — bound species actions, summaries, reorder state, lock handles and derived counts. |
| `useSpeciesDashboardFormState.ts` | The form, dialog and print-preview state hook — chore and cage forms, binder and species dialogs, cage-card print state and quick breeding checkoff trays. |
| `useSpeciesDashboardHandlers.ts` | The action handlers — save task, save and edit cage, assign and unassign animals, hub block drag/reorder, and the cage-card preview memos. |
| `SpeciesDashboardEmptyState.tsx` | The empty species hub page with its route-gated buttons and the species settings section. |
| `SpeciesDashboardHubView.tsx` | The deps builders and the hub view — summary strip, needs-attention alerts, reorderable hub module grid, settings section and overlays. |
| `DashboardLayoutPresetsBar.tsx` | One-tap layout buttons above the hub blocks ("Daily Chores", "Show Season", "Minimal") that hide blocks without losing records; captions come only from enabled blocks. |
| `FirstRunBackupCard.tsx` | Calm one-time reminder to save a safety backup once the device has at least 5 real animals and no verified backup yet; dismissible. |
| `PinnedMemoCard.tsx` | Short read-only preview of the pinned species memo note on the Dashboard; hidden when the pin is off, the memo route is disabled or the note is blank. |
| `QuickActionThumbBar.tsx` | Four large thumb-friendly shortcut buttons near the top of the species hub, with a Customize picker; only enabled routes show. |
| `SampleHerdTourCard.tsx` | Calm optional 4-step walkthrough shown while exploring the sample herd that tries Herd, Bench and Breeding; stays dismissed once closed. |

## Existing parts

The presentational parts moved out earlier are described in [`../README.md`](../README.md):
`CageOccupantChips.tsx`, `CagesNewCageForm.tsx`, `CertificateLightbox.tsx`, `NewTaskForm.tsx`,
`SpeciesAttentionAlerts.tsx`, `SpeciesBreedingsBlock.tsx`, `SpeciesCagesHeader.tsx`,
`SpeciesCagesList.tsx`, `SpeciesDashboardOverlays.tsx`, `SpeciesFeedBlock.tsx`,
`SpeciesPulseStrip.tsx`, `SpeciesShowEditorHeader.tsx`, `SpeciesShowFieldsGrid.tsx`,
`SpeciesShowFooter.tsx`, `SpeciesShowResultsEditor.tsx`, `SpeciesShowWithdrawalWarning.tsx`, `SpeciesShowsHeader.tsx`, `SpeciesShowsList.tsx`, `SpeciesTaskListPrintButton.tsx`,
`TaskCheckoffTray.tsx` and `TaskRowChrome.tsx`.

Copy helpers: `speciesShowResultsEditorCopy.ts` and `speciesShowsListCopy.ts`.
