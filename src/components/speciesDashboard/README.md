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

## Existing parts

The presentational parts moved out earlier are described in [`../README.md`](../README.md):
`CageOccupantChips.tsx`, `CagesNewCageForm.tsx`, `CertificateLightbox.tsx`, `NewTaskForm.tsx`,
`SpeciesAttentionAlerts.tsx`, `SpeciesBreedingsBlock.tsx`, `SpeciesCagesHeader.tsx`,
`SpeciesCagesList.tsx`, `SpeciesDashboardOverlays.tsx`, `SpeciesFeedBlock.tsx`,
`SpeciesPulseStrip.tsx`, `SpeciesShowEditorHeader.tsx`, `SpeciesShowFieldsGrid.tsx`,
`SpeciesShowFooter.tsx`, `SpeciesShowResultsEditor.tsx`, `SpeciesShowWithdrawalWarning.tsx`,
`SpeciesShowsHeader.tsx`, `SpeciesShowsList.tsx`, `SpeciesTaskListPrintButton.tsx`,
`TaskCheckoffTray.tsx` and `TaskRowChrome.tsx`.
