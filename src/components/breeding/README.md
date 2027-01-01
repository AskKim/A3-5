# `src/components/breeding/` — Breeding Screen Parts

The breeding screen parts split out of the breeding route. The screen keeps its public props and
export names; callers do not change. Behaviour, wording, ids and test selectors stay the same.

## Top-level parts

| File | Owns |
| --- | --- |
| `BreedingCalendarModal.tsx` | The breeding calendar modal. |
| `BreedingLabsPanels.tsx` | Growth & Survival Lab panels on the breeding screen. |
| `BreedingLedgerSection.tsx` | The litter ledger section. |
| `BreedingTickSheetPrintButton.tsx` | The breeding tick-sheet print button. |
| `FosterPairSection.tsx` | The foster-pair section. |
| `GeneticsBreakdownSection.tsx` | The genetics breakdown section. |
| `KindlingCsvImportCard.tsx` | The kindling CSV import card. |
| `LitterMilestonesPanel.tsx` | The litter weight-gain milestones card. |
| `LitterOutcomeCountsPanel.tsx` | Litter outcome count controls. |
| `LitterOutcomeDateFields.tsx` | Litter outcome date fields. |
| `LitterOutcomeFooter.tsx` | Litter outcome modal footer. |
| `LitterOutcomeGrowoutPanel.tsx` | Litter grow-out panel. |
| `LitterOutcomeHerdToggle.tsx` | Litter outcome herd toggle. |
| `LitterOutcomeModal.tsx` | The litter outcome modal. |
| `LitterOutcomeOffspringPanel.tsx` | Litter outcome offspring panel. |
| `NestboxPlannerStrip.tsx` | The nestbox planner strip. |
| `PairingLoggerSection.tsx` | The pairing logger section thin entry; re-exports the panel from `pairingLoggerSectionView.tsx`. |
| `pairingLoggerSectionView.tsx` | The cage-side pairing logger panel: sire and dam pickers, quick-add, date, status, service fee, notes and the auto-scheduled task preview. It owns no state and takes a `Pick<BreedingBindings, …>` slice. |
| `growthChartHits.ts` | Growth chart hit helpers. |
| `shared.ts` | Shared breeding types and helpers. |
| `useBreedingBindings.tsx` | Breeding store bindings. |
| `useBreedingLoggerForm.ts` | Pairing logger form state. |
| `useBreedingOutcomeFormState.ts` | Litter outcome form state. |
| `useBreedingOutcomeModal.ts` | Litter outcome modal state. |
| `useBreedingPairingPreview.ts` | Pairing preview state. |

## Nested parts

| Folder | Owns |
| --- | --- |
| `litterOutcome/` | Litter outcome modal pieces. |

## What this module owns

- Screens: the breeding screen, pairing logger, due-date tasks, calendar, litter ledger, foster pairs, genetics breakdown, nestbox planner and litter outcome modal.
- Buttons and text: log pairing, open calendar, print tick sheet, import kindling CSV, record litter outcome, foster pair and growth lab controls.
- Data ownership: the host workspace store owns breedings, litters, offspring and care data. `@askkim/pedigree-calendar` owns calendar export.
- Module flags: `breeding` hides the whole module. `growth` hides the Growth & Survival Lab. `tasks` gates due-date tasks.
