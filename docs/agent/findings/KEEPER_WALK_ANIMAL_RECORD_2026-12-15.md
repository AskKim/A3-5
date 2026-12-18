SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-15: The animal record

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

I walked the animal record as a keeper at phone width (390 × 844) and desktop width
(1280 × 900), on a production build served locally with no dev banner. The workspace started
empty with Rabbit as the only species. I added one rabbit from the Herd screen (`Juniper`,
tattoo `ARW-001`, Doe, Active, breed `New Zealand`, variety `Red`, cage `Hutch H-01`, birth
`2025-06-15`, weight `4.5` lb), saved her, opened her record, edited the cage to `Hutch H-02`,
and saved again. One copy-truth defect is fixed (`c2c73cac5`); findings 1 and 2 were fixed after
the walk (`89fe8a338`); the rest are findings for Kim and were left alone.

### Findings, most important first

1. **Fixed `89fe8a338` — an edit save can show no confirmation because the second toast shares the
   first save's 5-second timer.** Screen: animal record → `Edit` → `Save Rabbit`, at 390 and 1280.
   At 390 the dialog closed and the header changed from `Hutch H-01` to `Hutch H-02`, but no
   `Juniper (ARW-001) saved.` toast was visible one second later (screenshot `390-17`); at 1280
   the same pass showed the toast (`1280-17`). Both saves emit the identical sentence. A
   controlled 390 probe saved the edit 780 ms after the add: the toast was present 124 ms after
   the edit and gone 4,415 ms after the edit — 5,195 ms after the add. The 5-second clear timer
   hangs off `statusMessage` (`src/hooks/workspaceStore/useWorkspaceShellEffects.ts:172-176`);
   `notify` calls `setStatusMessage(msg)` (`src/hooks/useWorkspaceStore.ts:324-328`), so setting
   the same string again while it is still showing neither resets nor re-triggers the timer. If
   the first toast has already expired, the edit toast shows normally. A keeper who adds, opens,
   edits and saves within five seconds sees only the changed header. Left OPEN because resetting
   a toast timer is behaviour: each notice needs a fresh id/value, with a test that two identical
   notices back-to-back each stay for five seconds. **Fixed in `89fe8a338`:** each notice now has a
   fresh `statusMessageId`, so the timer restarts. Red-first test in
   `src/hooks/__tests__/workspaceShellEffects.test.tsx` failed on the old hook (1 failed / 11
   passed) and passed after (12 passed); on the production build at 390 × 844 the edit saved
   1,684 ms after the add, the toast was still up 5,204 ms after the add, and it cleared 5,601 ms
   after the edit.

2. **Fixed `89fe8a338` — `Save Rabbit` sits below the fold at both widths and the 1280 footer is
   clipped.**
   Screen: `Add Rabbit Record` and `Edit Juniper`, at 390 and 1280. At 390 the form is 665 px tall
   against 1,449 px of content; `Save Rabbit` is at y 1,519–1,561, so it is not visible on open
   (784 px of internal scroll; `390-05` ends at `Cage / Pen Location`). With both optional
   sections opened the form is 2,346 px (1,681 px scroll); after the blank-save error it is
   1,486 px. At 1280 the form is 731 px tall against 813 px of content; `Save Rabbit` is at
   y 870–912, bottom 912 against a 900 px viewport, so the footer is cut off and only the top
   sliver of the button shows (82 px of internal scroll; `1280-05`, `1280-06`). Every control is
   reachable by scrolling; the issue is that the primary action is hidden on open, and at desktop
   width by only 12 px. Layout/design choice, left OPEN (sticky footer or fit-to-height change;
   no byte cost measured). **Fixed in `89fe8a338`:** the fields now scroll in an inner pane and
   the footer stays inside the form below it. Red-first test in
   `src/components/__tests__/animalEditor.render.test.tsx` failed on the old form (Save inside the
   scroll box) and passed after (5 tests). On the production build at 390 × 844 `Save Rabbit` was
   at y 1,519–1,561 on open with 784 px of scroll needed, and after the fix it is fully visible at
   y 743–785 on open with 0 px of scroll needed; at 1280 × 900 it was clipped at y 870–912 on open
   with 82 px of scroll needed, and after the fix it is fully visible at y 796–838 on open while
   the fields scroll 78 px. Screenshots: `before-390x844`, `after-390x844`, `before-1280x900` and
   `after-1280x900` under [`docs/agent/state/save-fix-2026-12-15/`](../state/save-fix-2026-12-15/).

3. **Open — the record says `Weight 4 lb 8 oz` and also `No care or weight entries yet.`**
   Screen: animal record, at 390 and 1280. After saving a 4.5 lb weight on the add form, the
   record shows `Weight` / `4 lb 8 oz`, then further down `Weights, Show Legs & Care Journal
   (0 entries)` and `No care or weight entries yet. Use Log Weight / Care above to add the first
   entry.` (`390-14`, `1280-14`). The count is accurate for dated journal rows and the weight sits
   on the animal, so each half is true for what it counts; together the keeper reads a
   contradiction. This is question 2 in
   `IMPORT_RECEIPT_WORDS.md` — retired 2026-12-18; carried by decisions 2026-12-14-import-merge-button-prints-no-zero and 2026-12-14-spreadsheet-weight-stays-on-the-animal in docs/decisions/decisions.json (seen there after a
   spreadsheet import; here on a typed add). Left OPEN for Kim: either write a dated journal row
   when a weight is saved (a date rule is needed), or make the heading and empty line say the
   saved weight is not a journal entry. The heading already says `entries`
   (`src/components/herd/HerdCareJournal.tsx:136-145, 461`); it still sits below `Weight`.

4. **Open — the weight field label and its unit picker disagree.** Screen: add/edit form, both
   widths (`390-09`). The label is `Weight (decimal lbs)`, the placeholder is `e.g. 10.25`, and
   the input is `type=number`; the adjacent unit select opens with `lbs / oz` selected (value
   `lbs_oz`). Entering `4.5` saved and printed `4 lb 8 oz`, so the conversion is right; the keeper
   still sees a decimal-pounds label beside a pounds-and-ounces picker with no preamble. Same as
   A6 in [`audits/FIRST_TEN_MINUTES_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/FIRST_TEN_MINUTES_2026-12-14.md) (the picker then
   showed `lb#oz`; it now shows `lbs / oz`). Wording policy, left OPEN.

5. **Open — jargon and unexplained choices remain on the form.** Screens: add/edit at both
   widths. `Herd Status` offers `Kit / Active / Junior / Retired / Archived / Sold / Deceased`
   with no definitions (A4 in `AskKim/buffy` `audits/FIRST_TEN_MINUTES_2026-12-14.md`); `Parents` offers
   `Unknown / Foundation Buck` / `Unknown / Foundation Doe` and `Show Legs Won` is pre-filled `0`
   with no explanation (A7); the second collapsed optional section holds `Ownership
   Classification` with `Owned / Reference / Outside` and no line saying what `Reference` or
   `Outside` means. All are optional except the herd-status default; no wall, but a first-time
   keeper has to guess. Left OPEN.

6. **Open, low — the Owner field is silently filled with the workspace name.** Screen: add form →
   `More details (optional) — genetics, registry numbers and notes` → `Owner` shows
   `Animal Record Walk 390`; after save the record prints `Breeder: Not recorded · Owner: Animal
   Record Walk 390` (`390-12`, `1280-12`). Onboarding Step 1 says only `This name appears on your
   dashboard and on printed pedigrees. You can change it any time in Settings.` It never says
   the workspace name becomes the animal's Owner. A default/behaviour choice, left OPEN.

7. **Fixed `c2c73cac5` — the blank Save message said the tattoo was required.** Screen:
   add/edit modal, at 390 and 1280. With both Name and Ear Tattoo / Tag ID blank, clicking
   `Save Rabbit` focused `Animal Name *`, set `aria-invalid="true"` with the error attached, and
   showed `Enter a name for this animal before saving. Name and tattoo are required.` The label
   marks only `Animal Name *`; `Ear Tattoo / Tag ID` is not marked required and has no star, and
   saving a rabbit with a name only succeeds (screen proof: `Solo` saved with the toast
   `Solo (No ID) saved.`, row `Solo / Doe · · Active / Unweighed / COI 0.0% · 0/14`, screenshot
   `390-18`). The sentence now reads `Enter a name for this animal before saving. An ear tattoo
   is optional and can be added later.` (`390-06`, `1280-06`); when a tattoo is typed and the
   name blank it still says `Enter a name for this animal before saving.` Red-first test
   `names the blank fields instead of a silent no-op` in
   `src/components/herd/__tests__/editorValidation.test.ts` failed on the old copy and passed
   after the fix.

### What passes

- **Empty Herd:** `No rabbit in your herd yet. Add the first one to start.` with a visible
  `Register First Rabbit` button at both widths (`390-04`, `1280-04`; button y 569–609 at 390,
  y 397–437 at 1280).
- **Add and save:** the modal title is `Add Rabbit Record`; all fields fill, `Save Rabbit` saves,
  the modal closes, and the toast `Juniper (ARW-001) saved.` is visible at both widths
  (`390-11`, `1280-11`). Herd reads `Active (1)`, `Does (1)`, `Adults (1)`, `Viewing 1–1 of 1`;
  the row reads `Juniper` / `ARW-001` / `Doe · New Zealand Red · Active · Hutch H-01` /
  `4 lb 8 oz` / `COI 0.0% · 0/14`.
- **Open the record:** the row opens `/herd/` with `ARW-001 · Rabbit · Active · Hutch H-01`,
  `Juniper`, `Doe · New Zealand Red · DOB Jun 15, 2025`,
  `Breeder: Not recorded · Owner: Animal Record Walk 390`, and buttons `Pedigree Tree`,
  `.HTM / PDF`, `Birth Cert`, `Edit`. The record shows `Weight 4 lb 8 oz`, `Wright COI 0.00%
  (Outcross)`, `0/14 3-gen (0%) · incomplete pedigree`, `Registration / GC Unregistered`,
  `Show Legs / GC 0 / 0/3 legs`, `Animal Photos (0)`, `Direct Lineage` with
  `Unknown / Foundation` for Sire and Dam, and the care journal (`390-12`–`390-14`,
  `1280-12`, `1280-14`).
- **Edit:** `Edit` opens `Edit Juniper` with the saved values loaded (`Juniper`, `ARW-001`,
  `New Zealand`, `Red`, `Hutch H-01`), the form matches the add form (665 / 784 at 390; 731 / 82
  at 1280), the cage change saves, and the record header updates to `Hutch H-02` (`390-15`–
  `390-17`, `1280-15`–`1280-17`).
- **Sections and widths:** both `More details (optional)` summaries open and show every field
  (`390-07`, `1280-07`). No tab or section was unreachable; all record sections and the journal
  buttons `Growth Chart` and `Log Weight / Care` were reached by scrolling. No sideways page
  scroll at either width (`docScrollWidth` 390 = 390, 1280 = 1280; record scrollHeight 1,691 at
  390 and 1,135 at 1280). No console or page errors in either run.

### What this walk did not check

- A real phone or virtual keyboard covering the form; touch scrolling and a real phone browser.
- A screen reader, another browser, or another species (Rabbit only).
- Conditional fields after changing Herd Status to Sold, Deceased, Archived or culled beyond
  opening the optional sections; no photo was attached; no delete, archive or species move.
- Save failure or concurrent edit behaviour; both saves completed on the first press.

### Screenshots

The 390 × 844 set:

- [Onboarding: workspace](../state/animal-record-walk-2026-12-15/390-01-onboarding-workspace.png)
- [Onboarding: species](../state/animal-record-walk-2026-12-15/390-02-onboarding-species.png)
- [Onboarding: records](../state/animal-record-walk-2026-12-15/390-03-onboarding-records.png)
- [Empty Herd](../state/animal-record-walk-2026-12-15/390-04-herd-empty.png)
- [Add Rabbit, top of form](../state/animal-record-walk-2026-12-15/390-05-add-rabbit-top.png)
- [Blank save: new name refusal](../state/animal-record-walk-2026-12-15/390-06-add-rabbit-blank-save.png)
- [Both optional sections open](../state/animal-record-walk-2026-12-15/390-07-add-rabbit-more-details.png)
- [Add form bottom: Cancel and Save Rabbit](../state/animal-record-walk-2026-12-15/390-08-add-rabbit-bottom.png)
- [Filled fields: breed, cage, birth date, weight and unit](../state/animal-record-walk-2026-12-15/390-09-add-rabbit-filled.png)
- [Filled form bottom before save](../state/animal-record-walk-2026-12-15/390-10-add-rabbit-filled-bottom.png)
- [Herd after add: toast and Juniper row](../state/animal-record-walk-2026-12-15/390-11-herd-after-save.png)
- [Record top](../state/animal-record-walk-2026-12-15/390-12-record-top.png)
- [Record middle: COI, photos and lineage](../state/animal-record-walk-2026-12-15/390-13-record-mid.png)
- [Record bottom: weight above the empty journal](../state/animal-record-walk-2026-12-15/390-14-record-bottom.png)
- [Edit Juniper, top](../state/animal-record-walk-2026-12-15/390-15-edit-top.png)
- [Edit Juniper, bottom](../state/animal-record-walk-2026-12-15/390-16-edit-bottom.png)
- [Record after edit: Hutch H-02, no toast in this pass](../state/animal-record-walk-2026-12-15/390-17-record-after-edit.png)
- [Name-only rabbit Solo saved](../state/animal-record-walk-2026-12-15/390-18-name-only-saved.png)

The 1280 × 900 set:

- [Onboarding: workspace](../state/animal-record-walk-2026-12-15/1280-01-onboarding-workspace.png)
- [Onboarding: species](../state/animal-record-walk-2026-12-15/1280-02-onboarding-species.png)
- [Onboarding: records](../state/animal-record-walk-2026-12-15/1280-03-onboarding-records.png)
- [Empty Herd](../state/animal-record-walk-2026-12-15/1280-04-herd-empty.png)
- [Add Rabbit top: footer clipped](../state/animal-record-walk-2026-12-15/1280-05-add-rabbit-top.png)
- [Blank save: new name refusal](../state/animal-record-walk-2026-12-15/1280-06-add-rabbit-blank-save.png)
- [Both optional sections open](../state/animal-record-walk-2026-12-15/1280-07-add-rabbit-more-details.png)
- [Add form bottom](../state/animal-record-walk-2026-12-15/1280-08-add-rabbit-bottom.png)
- [Filled fields](../state/animal-record-walk-2026-12-15/1280-09-add-rabbit-filled.png)
- [Filled form bottom before save](../state/animal-record-walk-2026-12-15/1280-10-add-rabbit-filled-bottom.png)
- [Herd after add: toast and Juniper row](../state/animal-record-walk-2026-12-15/1280-11-herd-after-save.png)
- [Record top](../state/animal-record-walk-2026-12-15/1280-12-record-top.png)
- [Record bottom: weight above the empty journal](../state/animal-record-walk-2026-12-15/1280-14-record-bottom.png)
- [Edit Juniper, top: footer clipped](../state/animal-record-walk-2026-12-15/1280-15-edit-top.png)
- [Edit Juniper, bottom](../state/animal-record-walk-2026-12-15/1280-16-edit-bottom.png)
- [Record after edit: Hutch H-02 with toast](../state/animal-record-walk-2026-12-15/1280-17-record-after-edit.png)

## PART 2 — FOR AI / DEVELOPERS

### Method and build

- Branch `freebuff/cf6c49a4867b35d088d193cd`, cut from `main` `62b187687`; walked on the merged
  tree `fd03e5b16` (`origin/main` `a87e5766d` plus the copy fix `c2c73cac5`). The branch was then
  merged with `origin/main` `7f0cc5c66` in `a280a06cb`; no file on the walked screens changed
  between `a87e5766d` and `7f0cc5c66`, and the required checks below were re-run on `a280a06cb`.
- Build: `npm run build` (keeper base `/`), served from `dist/` on a local static SPA server at
  `http://127.0.0.1:3015`; no dev banner (`devBanner: false`). The browser was Playwright 1.65.2's
  bundled headless Chromium with the extracted Ubuntu libraries (this rootless host).
- Two fresh browser contexts, viewport 390 × 844 and 1280 × 900, workspace names
  `Animal Record Walk 390` and `Animal Record Walk 1280`, Rabbit only, empty start. Both runs
  reported 0 console errors and 0 page errors.
- Local date 2026-12-15. The same script took every screenshot and printed the measurements below
  as JSON; no measurement depends on a unit test or a mock.

### Step results

| Step | Result | Exact screen facts |
| --- | --- | --- |
| Onboarding | Pass | Step 1 `Name your workspace` copy `This name appears on your dashboard and on printed pedigrees. You can change it any time in Settings.`; step 2 Rabbit; step 3 empty selected; `Finish setup` reaches the home screen |
| Herd empty | Pass | `No rabbit in your herd yet. Add the first one to start.`; `Register First Rabbit` visible (390 y 569–609; 1280 y 397–437) |
| Add modal | Finding 2 | `Add Rabbit Record`; form clientHeight 665 / scrollHeight 1,449 at 390, Save y 1,519–1,561, not visible, max scroll 784; form clientHeight 731 / scrollHeight 813 at 1280, Save y 870–912, bottom 912 > 900, max scroll 82 |
| Blank save | Fixed `c2c73cac5` | Both widths: alert `Enter a name for this animal before saving. An ear tattoo is optional and can be added later.`; focus `INPUT#<baseId>-name`; `aria-invalid="true"`, `aria-describedby="<baseId>-name-error"`; scrollTop 0 at 390, 44 at 1280 |
| Optional sections | Pass | Two `<summary>` elements, both open: `More details (optional) — ownership, cost, sale and cull` and `... — genetics, registry numbers and notes`; all labels reached |
| Filled form | Pass | Name `Juniper`, tattoo `ARW-001`, Doe, Active, breed `New Zealand`, variety `Red`, cage `Hutch H-01`, birth `2025-06-15`, weight `4.5`, unit `lbs_oz` (`lbs / oz`), legs `0` |
| Add save | Pass | Toast `Juniper (ARW-001) saved.` visible (390 y 263–279; 1280 y 171–187); Herd `Active (1)`, `Does (1)`, `Adults (1)`, `Viewing 1–1 of 1`; row `Doe · New Zealand Red · Active · Hutch H-01`, `4 lb 8 oz`, `COI 0.0% · 0/14` |
| Open record | Pass, Finding 3 | URL `/herd/`; heading/identity `ARW-001 · Rabbit · Active · Hutch H-01`; `Weight 4 lb 8 oz`; `Wright COI 0.00% (Outcross)`; `0/14 3-gen (0%) · incomplete pedigree`; `Weights, Show Legs & Care Journal (0 entries)`; `No care or weight entries yet. Use Log Weight / Care above to add the first entry.`; no sideways scroll; max record scroll 847 at 390, 235 at 1280 |
| Edit modal | Finding 2 | `Edit Juniper`; loaded `Juniper`, `ARW-001`, `Hutch H-01`; form clientHeight 665 / scrollHeight 1,449 at 390 and 731 / 813 at 1280; Save not visible at either width |
| Edit save | Finding 1 | Cage changed to `Hutch H-02`; dialog closed; header showed `Hutch H-02`; toast absent 1 s after save at 390, present at 1280 in this pass; see the timer probe below |

### Fixed findings and their proof

- **Edit save toast timer — commit `89fe8a338`.**
  - **Failing-first test:** `npx vitest run src/hooks/__tests__/workspaceShellEffects.test.tsx`
    exited 1 (1 failed / 11 passed): the same notice with a new id still cleared on the first
    timer. The fixed hook passed (12 passed).
  - **Fix:** `src/hooks/useWorkspaceStore.ts` keeps a `statusMessageId` counter bumped on every
    `setStatusMessage` and passes it to `useWorkspaceShellEffects`, whose five-second effect now
    depends on `[statusMessage, statusMessageId, setStatusMessage]`.
  - **Screen proof:** production build at 390 × 844: add `Solo` (`SX-002`) then edit 1,684 ms
    later; the toast `Solo (SX-002) saved.` was still visible 5,204 ms after the add and cleared
    5,601 ms after the edit.
- **Save Rabbit below the fold — commit `89fe8a338`.**
  - **Failing-first test:** `npx vitest run src/components/__tests__/animalEditor.render.test.tsx`
    exited 1 (1 failed / 4 passed): `Save Rabbit` sat inside the `.overflow-y-auto` scroll box.
    After the fix the test passed (5 passed).
  - **Fix:** `src/components/AnimalEditorModal.tsx` makes the form a `flex-col` and moves the
    fields into an inner `min-h-0 flex-1 overflow-y-auto` pane; the footer is a `shrink-0` block
    inside the form below the pane, so Enter / Save still submits and no fixed overlay is added.
  - **Screen proof:** Add Rabbit form, production build, real wheel input. At 390 × 844 the Save
    button moved from y 1,519–1,561 (not visible, 784 px of internal scroll needed) to y 743–785
    (fully visible on open, 0 px needed; after a 1,600 px wheel the 780 px field pane was at the
    bottom and the button stayed at y 743–785). At 1280 × 900 it moved from y 870–912 (clipped,
    30 px visible, 82 px of internal scroll needed) to y 796–838 (fully visible on open; after a
    1,600 px wheel the 78 px field pane was at the bottom and the button stayed at y 796–838).
    Before/after screenshots: [`docs/agent/state/save-fix-2026-12-15/`](../state/save-fix-2026-12-15/).
- **Blank-save copy — commit `c2c73cac5`.**
  - **Failing-first test:** `npx vitest run src/components/herd/__tests__/editorValidation.test.ts`
    exited 1 with 1 failed / 3 passed. The failure showed received `Enter a name for this animal
    before saving. Name and tattoo are required.` against expected `Enter a name for this animal
    before saving. An ear tattoo is optional and can be added later.`
  - **Fix:** `src/domain/models/animalEditorGuards.ts:32-39` (`missingIdentityMessage`) now
    returns the truthful sentence when both identity fields are blank; the tattoo-filled branch
    is unchanged. `KNOWLEDGE_BASE.md` was regenerated.
  - **Screen proof:** `390-06` and `1280-06` show the new sentence under `Animal Name *` with
    focus on the name input; `390-18` shows `Solo` saved with no tattoo (`Solo (No ID) saved.`).

### Findings: code anchors and measured cause (3–6 still open)

1. **Edit save toast timer — fixed `89fe8a338`.** `notify` in `src/hooks/useWorkspaceStore.ts:324-328` does
   `setErrorMessage(null); setStatusMessage(msg); clearSaveFailureNotice();`.
   `src/hooks/workspaceStore/useWorkspaceShellEffects.ts:172-176` runs
   `setTimeout(() => setStatusMessage(null), 5000)` on `[statusMessage]`. When a second save
   produces the same string (`Juniper (ARW-001) saved.`) while that toast is still mounted, React
   does not re-run the effect, so the old timer stays. The 390 probe clicked Save 780 ms after
   the add and saw the toast from 124 ms to 4,415 ms after the edit (gone at 5,195 ms after the
   add). A full walk pass with a slower gap between add and edit can show the toast (1280-17)
   while a faster one hides it (390-17). Smallest change if Kim wants it fixed: give each
   `notify` a fresh identity (for example a counter/id in the notice state or a separate notice
   key) so the timer resets, then test two identical notices back-to-back. Not changed here
   because it is behaviour, not copy-truth or reachability.
2. **Save below the fold — fixed `89fe8a338`.** `src/components/AnimalEditorModal.tsx:1056` is
   the scroll container
   `<form ... className="flex-1 overflow-y-auto p-6 space-y-5 scrollbar-themed">`; the footer row
   with `Cancel` / `Save Rabbit` is inside the form around `:1641-1730`, not sticky. The modal
   height is capped so at 1280 × 900 the form is 731 px high for 813 px of content. Changing
   this moves the footer or shrinks spacing; layout decision. Fixed in `89fe8a338` by scrolling an
   inner field pane and keeping the footer inside the form below it.
3. **Weight vs care journal.** Weight card at `src/components/herd/AnimalProfileView.tsx:776-779`
   (`formatWeight(activeAnimal.weightGrams, effectiveWeightUnit)`). Heading count and empty
   line at `src/components/herd/HerdCareJournal.tsx:136-145, 461`; `activeAnimalLogs` holds
   journal rows only, not the animal's stored `weightGrams`. Prior recommendation in
   `docs/agent/findings/IMPORT_RECEIPT_WORDS.md` stands: decide the date rule before writing a
   row, or make the empty line name the stored weight.
4. **Weight label vs unit.** `getWeightInputMeta` in `src/domain/models/helpers.ts:624-640`
   returns `unitLabel: 'decimal lbs'` for the default `lbs_oz` branch, while
   `src/domain/models/primitives.ts:141` labels `lbs_oz` as `lbs / oz`; the form prints
   `Weight ({weightMeta.unitLabel})` at `AnimalEditorModal.tsx:1264` beside the unit select.
5. **Jargon.** `Herd Status` select in `src/components/herd/AnimalEditorSections.tsx:374-412`
   (`ANIMAL_STATUSES`); `Ownership Classification` group at `:429-454`; parent options at
   `src/components/herd/AnimalEditorSections.tsx:1027-1087`; `Show Legs Won` at
   `AnimalEditorModal.tsx:1305`. Copy/design decision.
6. **Owner default.** `src/components/herd/HerdOverlays.tsx:270` passes
   `defaultOwnerName={cleanWorkspacePersonName(settings.workspaceName)}` and
   `src/components/animalEditor/useAnimalEditorForm.ts:141` sets
   `ownerName: initialAnimal?.ownerName ?? defaultOwnerName`. Behaviour/default choice.

### Checks run on the walk branch

| Command | Exit | Result |
| --- | --- | --- |
| `npx vitest run src/components/herd/__tests__/editorValidation.test.ts` (red first) | 1 | 1 failed / 3 passed on the old refusal sentence |
| same focused suite after the fix | 0 | 4 passed |
| `npx tsc --noEmit` | 0 | pass |
| `npm run build` | 0 | pass; entry `index-B8UFqaNA.js` 380.78 kB, precache 128 entries / 4412.38 KiB |
| `npm run verify:chunks` | 0 | PASS — 108 chunks, 620 static edges, 0 cycles, largest code chunk 372 KiB (`index-B8UFqaNA.js`), precache 128 entries / 4415 KiB, boot 25 chunks / 1204 KiB |
| `npm run verify:gates` | 0 | PASS — every gate in this half is green |

Landing state is recorded in the wire entry for this walk.
