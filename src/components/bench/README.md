# `src/components/bench/` — Bench Screen Parts

The panel, card and state parts split out of `src/components/BenchScreen.tsx`. The screen keeps
its public props and export name; callers do not change. Behaviour, wording, ids and test
selectors stay the same.

## What this module owns

The `bench` module owns every screen, button and line of text in this folder: the Bench header
with its back link, entry date, sheet reset, row and herd filters, breed chips, focus modes and
session progress; the walkthrough queue of animals with cage, name, ID, sex, weight and session
status; the active entry card and its header, body, weight, BCS, trim, cage, notes and footer
blocks; the saved Next, Skip and undo controls; the Cards / Table view toggle and the batch weight
table; the Quick Add Animal dialog and its littermate helper; and the calm empty state when no
animal matches the filters.

## Data owner

The host owns the data, not a plugin. No file here opens storage or imports `sql.js`. The screen
receives `activeData`, `settings` and its commit, revert, quick-add and archive callbacks in
`BenchScreenProps` from `src/components/bench/benchScreenTypes.ts`. The Bench route
`src/components/routes/bench.tsx` builds those props from the shell's workspace store
(`store.commitBenchEntry`, `store.revertBenchEntry`, `store.saveAnimal`,
`store.archiveAnimals`). The hooks here (`useBenchScreenState.ts`, `useBenchScreenQueueState.ts`,
`useBenchScreenDraftState.ts`, `useBenchScreenHandlers.ts`, `useBenchQuickAddModalState.ts`)
return the state and handlers so the panels stay presentational.

## Module flag

The `bench` module flag (`MODULE_STATUS.bench` in `src/app/moduleHiderIds.ts`) hides the Bench
route and every screen in this folder. It is `active` in the keeper build. The mounted controls
keep their own flags: `pedigree` owns the View Pedigree link in `benchEntryCardHeader.tsx`, and
`qr-codes` and `cages` gate their QR and cage fields in `useBenchScreenQueueState.ts`.

## Bench panels and cards

| File | Owns |
| --- | --- |
| `BenchHeaderSection.tsx` | The Bench header: back link, entry date, sheet reset, row and herd filters, breed chips, focus modes and session progress. |
| `BenchQueueList.tsx` | The Bench walkthrough queue: the tappable list of animals with cage, name, ID, sex, weight and session status. |
| `BenchEntryCard.tsx` | The active Bench entry card: the working-on bar, animal identity banner, entry form with notes and the save/next action footer. |
| `BenchEmptyQueue.tsx` | The empty state when no animal matches the filters, with Add and Reset Bench Filters actions. |
| `BenchTableMode.tsx` | The Bench batch weight table, the Cards / Table view toggle and their state hook. |
| `BenchQuickAddModal.tsx` | The compact barn-side Quick Add Animal dialog with Dam recent-litter lookup. |
| `BarnTemperatureLogPanel.tsx` | The Clipboard barn temperature log: reading entry, per-day list and user-set alert levels. |
| `benchQuickAddModalTop.tsx` | The top block of the Quick Add Animal dialog. |
| `benchQuickAddModalBottom.tsx` | The bottom block of the Quick Add Animal dialog. |
| `useBenchQuickAddModalState.ts` | The Quick Add Animal dialog state and props type. |

## Entry card parts

| File | Owns |
| --- | --- |
| `benchEntryCardHeader.tsx` | The entry card header, including the View Pedigree link while `pedigree` is on. |
| `benchEntryCardBody.tsx` | The entry card body: weight, BCS, trim, cage and notes blocks. |
| `benchEntryCardWeight.tsx` | The weight block of the entry card. |
| `benchEntryCardBcs.tsx` | The body condition score block of the entry card. |
| `benchEntryCardTrim.tsx` | The trim block of the entry card. |
| `benchEntryCardCage.tsx` | The cage block of the entry card. |
| `benchEntryCardNotes.tsx` | The notes block of the entry card. |
| `benchEntryCardFooter.tsx` | The save, skip and undo footer of the entry card. |
| `benchEntryCardContext.ts` | The context type for the entry card parts. |

## State and shared helpers

| File | Owns |
| --- | --- |
| `useBenchScreenState.ts` | The Bench screen state, composing the queue and draft state hooks. |
| `useBenchScreenQueueState.ts` | The queue state: session progress, filters, QR and cage flags and undo toast wiring. |
| `useBenchScreenDraftState.ts` | The draft state for the active animal entry. |
| `useBenchScreenHandlers.ts` | The save, next, skip and undo handlers for the Bench screen. |
| `benchScreenTypes.ts` | The props contract the Bench screen shares. |
| `benchHelpers.ts` | The focus mode list and the short cage-code label shown where a photo would be. |
| `benchClasses.ts` | The shared Tailwind class strings so every Bench panel uses the same buttons, inputs and cards. |
