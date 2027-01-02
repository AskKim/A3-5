# `src/components/herd/` — Herd Screen and Animal Profile

The herd screen, animal profile and care-journal parts. The screen keeps its public props and export
names; callers do not change. Behaviour, wording, ids and test selectors stay the same.

## Top-level parts

| File | Owns |
| --- | --- |
| `AnimalEditorSections.tsx` | Animal editor section composition used by the herd screen. |
| `AnimalProfileView.tsx` | The animal profile screen view and its tabs. |
| `AnimalTimelineSection.tsx` | The animal timeline section. |
| `CompareTwoAnimalsModal.tsx` | The side-by-side animal comparison modal. |
| `HerdBatchPrintPreview.tsx` | Batch print preview for herd labels and cards. |
| `HerdBulkActionBar.tsx` | The bulk-action bar shown above the herd list. |
| `HerdBulkActionDialogs.tsx` | Dialogs for herd bulk actions. |
| `HerdCareJournal.tsx` | The care-journal screen shell. |
| `HerdCareJournalContent.tsx` | Care-journal list and detail content. |
| `HerdCareJournalForm.tsx` | The care-log entry form. |
| `HerdCareJournalHeader.tsx` | Care-journal header and filters. |
| `HerdCareJournalHistory.tsx` | Care-log history list. |
| `HerdCarrierFilter.tsx` | Carrier-trait filter controls for the herd list. |
| `HerdDeferredDialogs.tsx` | Deferred herd dialogs loaded on demand. |
| `HerdLegLightbox.tsx` | The leg photo lightbox. |
| `HerdListCard.tsx` | A herd list card. |
| `HerdListCardRow.tsx` | One row inside a herd list card. |
| `HerdListCardRowDetails.tsx` | Expanded details for a herd list row. |
| `HerdModalSuspenseBoundary.tsx` | Suspense boundary for herd modals. |
| `HerdOverlays.tsx` | Herd overlay composition. |
| `HerdOverlaysContent.tsx` | Overlay content for herd actions. |
| `HerdOverlaysTypes.ts` | Shared types for herd overlays. |
| `HerdPrintPreviewOverlay.tsx` | Print-preview overlay for herd cards. |
| `HerdSaleSheetModal.tsx` | The sale-sheet modal. |
| `HerdSavedViewsBar.tsx` | Saved-view chips for the herd list. |
| `HerdScreenView.tsx` | The herd screen view composer. |
| `LegEntryButton.tsx` | Button to add a show leg. |
| `ParentScorecardCard.tsx` | Parent scorecard card. |
| `ThermalLabelPresetChips.tsx` | Thermal label preset chips. |
| `TreatmentPresetStrip.tsx` | Treatment preset strip. |
| `WeightTrendSvg.tsx` | Weight trend chart. |
| `herdCareJournalShared.ts` | Shared care-journal helpers. |
| `herdListCardProps.ts` | Shared herd list card props. |
| `herdScreenViewPrintImports.ts` | Lazy print imports for the herd screen. |
| `herdSelectors.ts` | Herd filtering, sorting and counting helpers. |
| `useHerdBreedFilters.ts` | Breed filter state for the herd screen. |
| `useHerdCareLogForm.ts` | Care-log form state. |
| `useHerdFilterState.ts` | Herd filter and sort state. |
| `useHerdPhotoHydration.ts` | Photo hydration for herd rows. |
| `useHerdPrintState.ts` | Print state for herd cards. |
| `useHerdScreenInteraction.ts` | Herd screen interaction handlers. |
| `useHerdViewData.ts` | Derived herd lists, counts and view data. |

## Nested parts

| Folder | Owns |
| --- | --- |
| `animalEditorSections/` | Animal editor sections used from the herd screen. |
| `animalEditorSections/README.md` | The animal editor section parts used by the herd screen. |
| `animalProfile/` | Animal profile tabs, header, genetics, care, gallery, lineage and memorial. |
| `animalProfile/README.md` | The animal profile section parts. |
| `herdScreenView/` | Filter bar, toolbar, list, profile panel and overlays for the herd screen. |
| `herdScreenView/README.md` | The herd screen view parts. |

## What this module owns

- Screens: the herd list, animal profile, care journal, comparison modal, bulk actions, print previews and sale sheet.
- Buttons and text: filter, sort, search, saved views, bulk actions, add care log, print labels and cards, compare animals, add show leg, sale sheet and carrier filters.
- Data ownership: the host workspace store owns animals, care logs, shows, photos and saved views. `@askkim/pedigree-shows` computes show summaries.
- Module flag: `herd` hides the whole module. Smaller controls are gated by `cage-cards`, `qr-codes` and `shows`.
