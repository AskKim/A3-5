SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Calendar-import fixes, part 1 (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** `workorder-after-tag-tidy` PHASE B row `Calendar-import fixes (ICS-IMPORT-FIXES-1)`, run by Buffy on the owner's waiver of the V3 start gate.
**Base:** fresh `AskKim/A3-5` `origin/main` `b5b665c1b`, branch `freebuff/407605bc7c013502b8314011`.
**Outcome:** part landed; the duplicate-skip parts are stopped for Kim's decision (see PART 1).

## PART 1 — FOR HUMANS

Four things a keeper can see changed, and two parts of the row did not land.

**What changed:**
- **Tasks — clearing overdue tasks:** the button beside `Clear N tasks` now says **Cancel** instead of **Keep tasks**. The Help page text says **Cancel** too.
- **Calendar import review — date window:** under the sentence `The date window left out N entries.` there is now an openable list, **Entries left out by the date window (N)**, that shows each left-out entry's date and title (an entry with no date shows `no date`).
- **Calendar import review — animals not in the herd:** when pairing titles name animals that are not in the herd, the review shows an openable list, **Names not in your herd (N)**, with each name once. Its note reads: `These names appear in pairing titles but are not in your herd yet. Add them to the herd, or choose "Create the animals the title names" on a row.` The individual rows still sit behind the **Show every calendar entry** tick.
- **Species editor — milestone timings:** in **Custom Master Task List Milestone Dates**, each milestone row now has a timing select (`After breeding`, `Before birth`, `After birth`) and a days box, so a timing can be changed in place without removing the row and adding it again. There is no enable/disable toggle; a milestone is still added or removed.

**What did not land, and why:**
- **Clearing many overdue tasks is still slow.** The clear button still deletes one task per store write, because the store's bulk delete (`deleteTasksBatch`) is not exposed to the Tasks screen. `Clear 160 tasks` still takes the same time. This is not a decision; it is the next piece of store plumbing.
- **Repeated ICS imports and own-CSV re-imports still duplicate records (ICS-RT-11, ICS-RT-12).** The findings page asks Kim to decide how these should match (`Needs from Kim` item 5): an own-CSV row with blank tattoo and birth date matched only 15 of 106 animals, and the herd has repeated names (for example `B478` appears 24 times). Skipping or matching needs a rule Kim has not given, so this part is stopped and recorded here and on the plan row.

## PART 2 — FOR AI / DEVELOPERS

### Code changed

- `src/components/CalendarImportModal.tsx`: added `leftOutEvents` (entries outside the window, same filter as `countCalendarImportEventsLeftOut`) and `unknownAnimalNames` (unique `sireQuery`/`damQuery` names from rows with `status === 'species-unknown'` and `skipKind === 'species-not-settled'`, case-insensitive dedupe, sorted). Rendered two `<details>` blocks: under `leftOutMessage` and under `noPairingSummaryLines`. Default row visibility (`visibleRows`) is unchanged: `species-unknown` rows still appear only with **Show every calendar entry** ticked.
- `src/components/TasksScreen.tsx`: confirm cancel button `Keep tasks` → `Cancel` (ICS-RT-09 label only; no second confirm step added).
- `src/components/HelpDocumentationModal.tsx`: Tasks confirm button list says `Cancel`.
- `src/components/SpeciesEditorModal.tsx`: each milestone row keeps its description line and adds an in-place timing `<select aria-label="<label> timing">` (`AFTER_BRED`, `BEFORE_BIRTH`, `AFTER_BIRTH`) and days `<input type="number" aria-label="<label> days offset">`; both update the existing `milestones` state used by save. `SpeciesMilestoneTemplate` has no enabled flag, so a toggle was not added.
- Tests: `tasksScreen.render.test.tsx` looks for `Cancel`; `calendarImportModal.render.test.tsx` asserts the two new lists; `speciesEditorModal.deep.render.test.tsx` asserts in-place change of a milestone's days and timing.

### Still open in `ICS-IMPORT-FIXES-1`

- **ICS-RT-10 (speed the clear loop):** both `TasksScreen.tsx` and `CalendarImportModal.tsx` clear by calling `onDeleteTask` per task; each call runs `deleteEntityRecord` with its own outbox op and reload. Next step: expose a bulk `deleteTasks(ids)` (one `enqueueStoreMutation`, one `adapter.deleteTasksBatch(ids)`, one reload) and pass it to both confirm blocks.
- **ICS-RT-11 (skip already-imported ICS breedings):** `resolveCalendarImportPlan` only dedupes inside one import (`seenPairings`, `CALENDAR_IMPORT_DUPLICATE_REASON`). A cross-import skip needs a matching key against existing `breedings` (same species + sire/dam ids or names + bred date?). The findings page asks Kim how repeated events should be recognised.
- **ICS-RT-12 (skip duplicate own-CSV rows):** the own-CSV importer matches only 15 of 106 exported rows because blank tattoo and birth date are part of the match; names repeat (35 unique names over 106 rows; `B478` ×24). Matching rule is Kim's choice (`ICS_AUTO_ADD_CSV_ROUNDTRIP_2026-12-17.md` → Needs from Kim item 5).
- Other `Keep tasks` buttons in `CalendarImportModal.tsx:724` and `SpeciesHubBlocks.tsx:623` were not renamed because the row names `TasksScreen.tsx:449-464` only.

### Dev preview precache re-record

The first queue run was quarantined: dev preview precache measured 4960 KiB against the recorded 4957 KiB ceiling (`failed-1797818258197-6a2d8fd83`). Cause: this row's new UI text and controls in precached components added about 2.4 KiB on top of a block that had no slack. Re-measured on the dev preview direction (base `/A3-5/`, `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/`, then `npm run verify:chunks -- --write-dev-preview-budget`): 115 chunks, 673 static edges, largest chunk 370 KiB, 134 precache entries, 4960 KiB precache. `scripts/chunk-budget.json` `devPreview` totals are re-recorded to those measured numbers (precache 4957 → 4960 KiB, entries 136 → 134, edges 674 → 673, largest 372 → 370 KiB); keeper numbers, `boot`, the reason and the 4 KiB allowance are unchanged. Per Bea's 2026-12-13 ruling this re-record carries the measured number, base, direction and reason in the commit message.

### Checks

- `npm run check:doc-claims` on fresh `origin/main` `b5b665c1b` at row start — PASS (1090 sources).
- `npx tsc --noEmit` — PASS.
- Focused Vitest: `calendarImportModal.render`, `calendarImportModalArms.render`, `calendarImportMessy6.render`, `tasksScreen.render`, `speciesEditorModal.deep.render`, `HelpDocumentationModal` — PASS, 6 files / 78 tests, then 3 files / 59 tests after added assertions.
- `npm run build`, `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:live-docs`, `npm run check:doc-claims`, `npm run verify:gates`, `npm run verify:landing-tree`, `git diff --check` — see the run report.
