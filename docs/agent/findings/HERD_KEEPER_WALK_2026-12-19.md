SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-19: The Herd screen

**Last-Edited Timestamp:** 2026-12-20
**Job:** one keeper walk of the Herd screen on the public A3-5 preview. Docs and this findings page only. No source, test, rule, gate, prompt, scorecard, deploy file, workflow or budget changed.
**Base:** fresh `origin/main` `f5b4aff89` fetched from `AskKim/A3-5`.
**Build stamp walked:** public preview `https://askkim.github.io/A3-5/`, Settings showed `v0.1.0-alpha.3 · build HM1EDT_P · f5b4aff8 · built 2026-12-19 20:11 · up to date`, entry script `assets/index-HM1EDT_P.js`. The first load served a cached older build (`A new version is ready. Reload to update. Running build CwfEQK05 (55d313d6). Server build HM1EDT_P (f5b4aff8), built 2026-12-19 20:11.`); I pressed `Reload` and walked the findings below on `HM1EDT_P` (`f5b4aff8`).

**State today (2026-12-20, triaged on `origin/main` `64518157d`):** 1 fixed, 2–16 still real, none phone-only.

| # | Bucket | Where it stands |
| --- | --- | --- |
| 1 | Fixed | `a2ce583c5`: `src/components/HerdScreen.tsx:235` opens on `all`, `:1488` `All ages`; counts scoped in `src/components/herd/herdSelectors.ts:275`. |
| 2 | Still real | Card `14/14 3-gen` (`src/components/herd/AnimalProfileView.tsx:832`) beside `Not eligible… 8 still needed` (`src/components/pedigree/PedigreeControlsPanel.tsx:432,452`); fix both wordings. |
| 3 | Still real | Both bulk buttons always show (`src/components/herd/HerdBulkActionBar.tsx:100-121`); fix needs a scope prop and a guard in `archiveAnimals`. |
| 4 | Still real | Confirm state has buttons only (`src/components/herd/HerdBulkActionBar.tsx:125-145`); card warning is `src/components/animalEditor/DeleteAnimalDialog.tsx:68`. |
| 5 | Still real | Sale checkbox is gated by `isAppRouteEnabled('pedigree-cards')` (`src/components/AnimalEditorModal.tsx:1360`); `For Sale` chip `src/components/HerdScreen.tsx:1681`. |
| 6 | Still real | Phone sort/view group has `max-sm:order-6` below the list (`src/components/HerdScreen.tsx:1521-1527`); fix the order. |
| 7 | Still real | Breeding empty state checks only `doeBreedings` (`AnimalProfileView.tsx:978-985`); naming parent-linked kits would fix it. |
| 8 | Still real | Legs tile prints `effectiveLegs` then `shortLabel` (both `1 leg`) (`AnimalProfileView.tsx:850-862`, `src/domain/showResults.ts:440`). |
| 9 | Still real | ID sort compares `(a.tattoo \|\| '')`, so blank comes first (`src/components/herd/herdSelectors.ts:434`); push blanks last like DOB. |
| 10 | Still real | `Viewing start–end of length` prints the virtual window (`src/components/herd/HerdListCard.tsx:414-419`); fix the label or add pages. |
| 11 | Still real | Placeholder `Name, ID, breed…` (`HerdScreen.tsx:1432`) vs matcher also on registration, GC number, cage, internal id (`herdSelectors.ts:396-404`); align hint or matcher. |
| 12 | Still real | Status select offers Active, Cull list, Archived only (`HerdScreen.tsx:1458-1467`); add statuses or a line under it. |
| 13 | Still real | `Herd Status` still offers Kit/Junior/Active (`src/domain/models/helpers.ts:35-43`, `src/components/herd/AnimalEditorSections.tsx:423`); split age from status or add helper text. |
| 14 | Still real | A3-5 preview has the `admin` module on, so `ModuleOwned moduleId="admin"` shows (`AnimalEditorModal.tsx:1193`, `src/app/moduleHiderIds.ts:399`); a preview config change fixes it. |
| 15 | Still real | Breed options use raw breed text (`herdSelectors.ts:132-136,141`); fix in `listHerdBreeds`. |
| 16 | Still real | `Sample rabbits` is still an `aria-pressed` chip with no count or sentence (`HerdScreen.tsx:1497-1503`); fix label and toggle text. |

## PART 1 — FOR HUMANS

I walked the Herd screen and one animal card as a rabbit keeper with about forty animals, on a phone held upright (390 × 844 with touch emulation) and then one pass on a desktop (1280 × 900), on the public preview. I used the built-in sample herd (`Explore with a sample herd`, `293 demo animals · 327 demo records across 1 species`). The sample herd is much larger than my own forty-animal herd: it holds `Active (11)` and `Archived (282)` at the start (`293` in all). I added and removed my own test rabbits through the Herd form so the sample records stayed intact.

### The walk at a glance

| Step | Screens | What got in the way |
| --- | --- | --- |
| 1. Find one animal: search, clear, filters | Herd toolbar, list | Search `Ember` found two adults and clear restored the list. The Age filter has no `All` and opens on `Adults (7)`, so `Active (11)` showed only 7 rows; the Sex, Age and Breed counts include the 4 hidden Juniors, so `Does (6)` showed 5 rows, `Bucks (5)` showed 2, `All breeds (11)` showed 7, `New Zealand (5)` showed 3 and `Californian (4)` showed 3. `Sample rabbits` pressed on hides my own record with no label on the chip. |
| 2. Sort or group the list | Herd controls and list | On the phone, `Sort Herd Records` and `Herd view` sit below the whole list (`y=1240` and `1288`, below the `Add Rabbit` and list card); on desktop they sit at the top (`y=305`). `Sort: ID` put the untattooed `Blank Sort Test` first while `Sort: Newest Birth Date` and `Sort: Breed (A–Z)` put it last. `Viewing 1–16 of 282` is the virtual window, not the rows on screen. |
| 3. Open an animal card, read top to bottom | `Copper Creek Rabbitry Ivy` card, Edit, Pedigree, Birth Cert | Facts agree across the card, Edit form, Pedigree cards and Birth Cert. The card itself says `Recorded Kits (1)` but `No breeding recorded for Copper Creek Rabbitry Ivy yet`; it prints `1 leg` twice in a `Show Legs / GC` tile and also `Shows: 0`. The card's `14/14 3-gen (100%)` disagrees with the Pedigree screen's `Not eligible for ARBA show registration yet — 14/14 Gen 1–3 ancestors named` and `8 still needed: 8 recorded animals missing ARBA fields`. |
| 4. Add, edit, remove an animal | `Add Rabbit`, Edit, `Delete Animal`, bulk bar | Adding a rabbit with no breed asked `No breed or variety/color — save without a breed?` (`Go Back` / `Save Anyway`), and saving worked. Editing worked. Removal is only through `Edit` → `Delete Animal` (two warning steps), not from the card or the row. The bulk bar offers `Restore to Active` on an Active rabbit and reports success while nothing changes; the bulk confirm has no sentence about what goes or stays. There is no sale control anywhere. The public preview also shows `Admin Quick Add` in the Add form. |

### Old page 2026-12-15: fixed since then

**Fixed:** findings 4, 5 and 6 (in `36f508d20`; I re-saw `Active hides 282 retired, 3 archived.` and `Tick Sheet (up to 12)`), finding 1's `gone for good` wording (the toast now says `moved to Archived. Restore to Active Herd brings it back…`), finding 7's empty-breed double dot (the row now reads `Doe · Active`, not `Doe · · Active`), and finding 10 (with the backup alert present the first row starts at `y=586` and `Clear Search “Hutch”` at `y=593`, both inside the 844 px screen). Only what is still true is listed below; the bulk-delete confirm half of finding 1, finding 2, finding 3, the blank-ID half of finding 7, finding 8 and finding 9 are still true and numbered below.

### The first thing a new keeper would get wrong

**They would count the rows as the whole Active herd.** On arrival the screen says `Active (11)`, `Adults (7)` and `Viewing 1–7 of 7`; the Age control is a plain dropdown that opens on `Adults (7)` and has no `All` choice. The 4 `Juniors (4)` are hidden until the keeper discovers the Age dropdown and switches to `Juniors (4)`, so a keeper sees 7 rabbits where the status says 11.

### Findings, worst first

#### 1. **OPEN — high — The Age filter has no `All` and opens on `Adults`, so counts disagree with the rows and 4 Active rabbits are hidden**

**Screen:** Herd toolbar and list, both widths; screenshots `01-herd-default-390`, `01-herd-default-1280`, `03-age-juniors-390`, `06-by-breed-390`.

**Step that shows it:** Step 1, after the sample herd loads and after each filter change.

**What I saw.** The Age dropdown options are only `Adults (7)`, `Juniors (4)` and `Kits (0)`; there is no `All` option, and the selected value is `Adults (7)`. The list header reads `Active (11)` and `Viewing 1–7 of 7`; switching Age to `Juniors (4)` shows `Viewing 1–4 of 4` (`Copper Creek Blaze`, `Copper Creek Rabbitry Cinder Cross`, `Copper Creek Rabbitry Onyx`, `Copper Creek Ruby Rose`). Changing Sex while Age stays `Adults` gave `Does (6)` with `Viewing 1–5 of 5`, and `Bucks (5)` with `Viewing 1–2 of 2`. Changing breed view while Age stays `Adults` gave `All breeds (11)` with `Viewing 1–7 of 7`, `New Zealand (5)` with `Viewing 1–3 of 3`, and `Californian (4)` with `Viewing 1–3 of 3`. After I added one of my own adult does the header read `Active (12)` with `Viewing 1–8 of 8`. Pressing `Sample rabbits` on hid my own record too: Archived went from `Archived (285)` / `Viewing 1–15 of 285` to the same `Archived (285)` with `Viewing 1–16 of 282` while pressed, and Active showed 7 rows against `Active (12)`.

**What a keeper would expect.** An `All` choice in Age (or a warning beside the count), and chip/status counts that match the rows they produce. `Active (11)` should mean 11 rows are reachable without changing another filter.

**Exact words/numbers seen.** `Active (11)`, `Archived (282)`, `All`, `Bucks (5)`, `Does (6)`, `Adults (7)`, `Juniors (4)`, `Kits (0)`, `Sample rabbits`, `Viewing 1–7 of 7`, `All breeds (11)`, `New Zealand (5)`, `Californian (4)`, `No breed (1)`, `Viewing 1–8 of 8`, `Viewing 1–15 of 285`, `Viewing 1–16 of 282`.

#### 2. **OPEN — medium-high — The animal card says `14/14 3-gen (100%)`, while the Pedigree screen says it is not eligible and 8 ARBA fields are still missing**

**Screen:** `Copper Creek Rabbitry Ivy` card versus Pedigree tree, both widths; screenshots `08-ivy-profile-top-390`, `08-ivy-profile-top-1280`, `10-ivy-pedigree-390`.

**Step that shows it:** Step 3, comparing the card with the Pedigree tree opened from the card's `Pedigree Tree` button.

**What I saw.** The card reads `Wright COI 25.00% (Close Inbreeding)`, `14/14 3-gen (100%)` and `Registration / GC REG-NZR-9426`. The Pedigree screen opens on Ivy and reads `Wright COI: 25.00% (Close Inbreeding) · Known 3-Gen: 14/14 (100%)`, then immediately says `Not eligible for ARBA show registration yet — 14/14 Gen 1–3 ancestors named` and `8 still needed: 8 recorded animals missing ARBA fields` and `8 things to fix in the 3-gen tree`. Several ancestor cards carry `Missing: Breed Mismatch` (for example `Timberline Sterling S1-1`, `Ironwood Celeste S1-2`, `Foundation Californian Atlas`, `Foundation Californian Willow`). The card's `14/14 (100%)` and the pedigree's `8 still needed` describe the same rabbit as both complete and incomplete.

**What a keeper would expect.** One plain completeness answer: either `14/14 ancestors named, 8 ARBA fields missing` in both places, or a list of what the 8 missing fields are. `Not eligible` should not sit beside `14/14 (100%)` without an explanation of the difference.

**Exact words/numbers seen.** Card: `14/14 3-gen (100%)`, `Registration / GC REG-NZR-9426`. Pedigree: `Known 3-Gen: 14/14 (100%)`, `Not eligible for ARBA show registration yet — 14/14 Gen 1–3 ancestors named`, `8 still needed: 8 recorded animals missing ARBA fields`, `8 things to fix in the 3-gen tree`, `Missing: Breed Mismatch`.

#### 3. **OPEN — medium-high — `Restore to Active` is offered on an Active rabbit and reports success while nothing changes**

**Screen:** Herd list, Active scope, bulk bar; screenshot `17-bulk-bar-390`.

**Step that shows it:** Step 4, tick `Bulk Test` (Active, `WB-102`), press `Restore to Active`.

**What I saw.** The bulk bar shows both `Move to Archived` and `Restore to Active` for an Active selection. After pressing `Restore to Active` the toast read `Moved 1 animal back to Active herd. Details cleared by a delete stay cleared.` The animal stayed in Active and the counts stayed `Active (12)` / `Archived (285)`. The success sentence claims a move that did not happen.

**What a keeper would expect.** `Restore to Active` hidden when every ticked animal is already Active, or a message that says it is already Active. The same applies to `Move to Archived` showing in Archived scope.

**Exact words/numbers seen.** `1 Rabbit selected`, `Move to Archived`, `Restore to Active`, `Moved 1 animal back to Active herd. Details cleared by a delete stay cleared.`

#### 4. **OPEN — medium — Bulk delete asks `Confirm Delete (1)` with no warning of what goes or stays, while the card's delete has a two-step warning**

**Screen:** Herd bulk bar after `Delete Selected` (`18-bulk-delete-confirm-390`); compare the card's `Delete Animal` dialog (`14-delete-confirm-390`, `16-delete-toast-archived-390`).

**Step that shows it:** Step 4, tick an animal, press `Delete Selected`, read the bar, then press `Confirm Delete (1)`.

**What I saw.** The bulk bar changes to `1 Rabbit selected`, `Confirm Delete (1)` and `Cancel` in place of `Delete Selected`; there is no sentence about what goes, what stays, or that the animal will still be in Archived. After confirming, the toast is honest now: `Bulk Test moved to Archived. Restore to Active Herd brings it back without its cleared details. Cleared with it: none. Linked to it: none. Kits keep a marker. Backups: Hub → System Backup.` Opening the card's `Edit` → `Delete Animal` instead gives a first dialog (`Delete Freya Walk Edited?` with `Breeding records: 0`, `Active pedigrees: 0`, `Archived pedigrees: 0`, `Keep it`, `Archive it (recommended)`, `Delete anyway`) and then a second warning that says it `moves … to Archived and clears its details: its photos, its weights, its care logs, its notes and its cage go`. The bulk path has neither sentence before the press. The deleted rabbit then appears in Archived as `Freya Walk Edited`, `WB-101`, `· Archived`, `Doe · Californian — Standard · Archived`, `Unweighed`.

**What a keeper would expect.** The same plain warning before a bulk delete as before a single delete, or a link to the Archive option. `Confirm Delete (1)` alone does not say what is kept.

**Exact words/numbers seen.** `1 Rabbit selected`, `Confirm Delete (1)`, `Cancel`, `Bulk Test moved to Archived. Restore to Active Herd brings it back without its cleared details. Cleared with it: none. Linked to it: none. Kits keep a marker. Backups: Hub → System Backup.`, `Delete Freya Walk Edited?`, `Archive it (recommended)`, `Delete anyway`, `its photos, its weights, its care logs, its notes and its cage go`.

#### 5. **OPEN — medium — The keeper build has no way to mark an animal for sale, and no `For Sale` chip ever appears**

**Screen:** `Add Rabbit` and `Edit` → `More details (optional) — ownership, cost, sale and cull`, both widths; screenshots `09-ivy-edit-form-390`, `09-ivy-edit-form-1280`, `11-add-rabbit-form-390`, `11-add-rabbit-form-1280`.

**Step that shows it:** Step 4, open `Add Rabbit` and `Edit`, expand the ownership/cost/sale/cull section.

**What I saw.** The section title names `sale`, but the only checkboxes inside are `Archived (storage box for records)`, `Needs Attention (Review / Complete Record)` and `Cull flag — remove from breeding`; no sale control appears, and no `Mark Available For Sale` text is present. The Herd toolbar only shows the `Sample rabbits` chip; there is no `For Sale` chip or row badge for a keeper-typed rabbit.

**What a keeper would expect.** A way to mark a rabbit for sale or to see that the feature is off in this build, without leaving the editor.

**Exact words/numbers seen.** `More details (optional) — ownership, cost, sale and cull`, `Ownership Classification`, `Owned`, `Reference`, `Outside`, `Archived (storage box for records)`, `Needs Attention (Review / Complete Record)`, `Cull flag — remove from breeding`.

#### 6. **OPEN — medium — On the phone, `Sort Herd Records` and `Herd view` are below the whole list, not in the toolbar**

**Screen:** Herd at 390 (`07-sort-view-below-list-390`) compared with 1280 (`01-herd-default-1280`).

**Step that shows it:** Step 2, look for sort/group controls after the list loads.

**What I saw.** At 390 the first screen shows search, status, sex, age, `Sample rabbits` and `Add Rabbit`, then the list. The sort and breed-view selects sit below the list card: measured `y=1240` and `y=1288` with the first row at `y=586`, while at 1280 both are in the top toolbar at `y=305`. A phone keeper must scroll past every loaded row to find the sort or the `One breed at a time` control, and after choosing one the list is above them.

**What a keeper would expect.** Sort and group controls beside the search and filters on the phone too, or a visible `Sort` button at the top.

**Exact words/numbers seen.** `Sort Herd Records`, `Sort: Default Order`, `Sort: Name (A–Z)`, `Sort: ID`, `Sort: Newest Birth Date`, `Sort: Breed (A–Z)`, `Herd view: All breeds together`, `Herd view: One breed at a time`, `All breeds (12)`, `Not a herd boundary: every animal stays in this Rabbit herd.`

#### 7. **OPEN — medium — The animal card says `Recorded Kits (1)` and `No breeding recorded … yet` on the same rabbit**

**Screen:** `Copper Creek Rabbitry Ivy` card, both widths; screenshots `08-ivy-profile-top-390`, `08-ivy-profile-top-1280`.

**Step that shows it:** Step 3, read `Direct Lineage` then `Breeding` on Ivy's card.

**What I saw.** Under `Direct Lineage` the card shows `Sire (Buck) Copper Creek Rabbitry Regent (NZR-403)`, `Dam (Doe) Copper Creek Rabbitry Tansy (NZR-404)` and `Recorded Kits (1): Copper Creek Rabbitry Onyx (NZR-408)`. Two sections later, under `Breeding`, it says `No breeding recorded for Copper Creek Rabbitry Ivy yet.` Onyx's own card shows `Dam (Doe) Copper Creek Rabbitry Ivy (NZR-407)` and `Sire (Buck) Copper Creek Rabbitry Regent (NZR-403)`, so the kit link is real.

**What a keeper would expect.** Either the recorded kit is linked to a breeding record, or the Breeding section says `No breeding event recorded — 1 kit is linked by parent fields.` A keeper reading `No breeding recorded` right after `Recorded Kits (1)` will think one of the two is wrong.

**Exact words/numbers seen.** `Recorded Kits (1): Copper Creek Rabbitry Onyx (NZR-408)`, `Breeding`, `Start a breeding`, `No breeding recorded for Copper Creek Rabbitry Ivy yet.`

#### 8. **OPEN — medium — `Show Legs / GC` prints `1 leg` twice with no labels, and `Shows: 0` sits beside `1 leg to GC`**

**Screen:** `Copper Creek Rabbitry Ivy` card, both widths.

**Step that shows it:** Step 3, read the fact tiles at the top of Ivy's card.

**What I saw.** The `Show Legs / GC` tile prints `1 leg` on a large line and `1 leg` again on a smaller line directly below, with no separate labels for the two numbers. The `Show Honors, GC Progress & E-Leg Certificates` section says `1 leg to GC`, `Shows: 0`, `33% toward 3-leg GC`. The Pedigree screen says `Show Honors: 1 leg`. A keeper cannot tell whether the second `1 leg` is the GC count, a duplicate, or a separate show total, and sees one leg against zero shows.

**What a keeper would expect.** Labels: `Show legs: 1` and `Legs toward GC: 1`, or one number. If `Shows: 0`, say where the leg came from (for example `1 leg from an earlier record`).

**Exact words/numbers seen.** `Show Legs / GC`, `1 leg`, `1 leg`, `1 leg to GC`, `Shows: 0`, `33% toward 3-leg GC`, `Show Honors: 1 leg`.

#### 9. **OPEN — low-medium — `Sort: ID` puts the untattooed rabbit first while other sorts put blanks last**

**Screen:** Herd list, Active, `Adults`; screenshots `19-sort-blank-first-390`, `01-herd-default-1280`.

**Step that shows it:** Step 2, add `Blank Sort Test` with no ID, breed or birth date, then try each sort.

**What I saw.** `Sort: ID` gives `Blank Sort Test`, `Cinnamon Hollow Ember`, `Copper Creek Firestorm`, `Copper Creek Crimson Clover`, `Copper Creek Rabbitry Regent`, `Copper Creek Rabbitry Tansy`, `Copper Creek Rabbitry Ember Cross`, `Copper Creek Rabbitry Ivy`. `Sort: Breed (A–Z)` and `Sort: Newest Birth Date` both put `Blank Sort Test` last. The blank row now reads `Doe · Active` and `Unweighed` (the old `Doe · · Active` double dot is fixed).

**What a keeper would expect.** Blank ID rows last, as blank breed and blank birth date already do.

**Exact words/numbers seen.** `Blank Sort Test`, `Doe · Active`, `Unweighed`, `COI 0.0% · 0/14`, `Sort: ID`.

#### 10. **OPEN — low-medium — `Viewing 1–16 of 282` is the virtual window, not the rows on screen or a page**

**Screen:** Herd list with many records, both widths; screenshot `21-archived-many-390`, `05-status-archived-390`.

**Step that shows it:** Step 2, switch to `Archived` with `Sample rabbits` off; scroll the list.

**What I saw.** At 390 the footer reads `Viewing 1–13 of 282` (later `Viewing 1–15 of 285` and `Viewing 1–16 of 282`) while only 2 rows are inside the visible list viewport and 13–16 row buttons are rendered because the region includes overscan rows. There are no next/previous page buttons. `Select All Shown (285)` names the whole set while the footer says 15 or 16.

**What a keeper would expect.** Either `Showing 2 of 285 — scroll for more` or real pages. `Viewing 1–13` should mean 13 rows in view or a page of 13.

**Exact words/numbers seen.** `Viewing 1–13 of 282`, `Viewing 1–15 of 285`, `Viewing 1–16 of 282`, `Select All Shown (285)`, `Tap a row to open`.

#### 11. **OPEN — low — Search hint, accessible name and matched fields disagree, and the field has no visible label**

**Screen:** Herd toolbar search field and no-match state, both widths; screenshot `20-search-nomatch-390`.

**Step that shows it:** Step 1, type `Ember`, clear, then type registration and the internal record id.

**What I saw.** The empty field shows `Name, ID, breed…`; its accessible name is `Search Rabbit by name, ID, breed, variety`; it has no visible label. Typing `REG-NZR-9426` and `NZR-9426` both matched `Copper Creek Rabbitry Ivy`; `seed-rabbit-linebred-dam` also matched Ivy (an internal record id a keeper cannot see). `Hutch` gave `No rabbit records match this filter.` with `Clear Search “Hutch”`, which restored the list. The hint and accessible name never mention registration number or internal id, so a keeper cannot predict why the record is found.

**What a keeper would expect.** A visible `Search` label, and wording that names exactly what is searched (`Search name, ID, registration, breed, variety`), or a matcher that only searches the fields the hint names.

**Exact words/numbers seen.** `Name, ID, breed…`, `Search Rabbit by name, ID, breed, variety`, `No rabbit records match this filter.`, `Clear Search “Hutch”`, `Viewing 1–1 of 1`.

#### 12. **OPEN — low — The status filter offers only `Active` and `Archived`, so Retired, Sold and Deceased animals have no status choice**

**Screen:** Herd status dropdown and Archived list, both widths; screenshot `05-status-archived-390`.

**Step that shows it:** Step 1, open `Herd status` and choose `Archived`.

**What I saw.** `Herd status` offers only `Active (12)` and `Archived (285)`. In Archived the rows carry both the badge `· Archived` and a subtitle ending `· Retired` (for example `Autumn Briar Scarlet`, `NZR-102`, `· Archived`, `Sample`, `Doe · New Zealand — Red · Retired`). The hint says `Active hides 282 retired, 3 archived.` A keeper looking for a sold or retired rabbit would not know to pick `Archived`, and `Archived` is counting two different things (the badge and the herd status).

**What a keeper would expect.** Status choices for `Retired`, `Sold` and `Deceased` beside `Archived`, or a line under the selector saying the Archived box holds all of them.

**Exact words/numbers seen.** `Active (12)`, `Archived (285)`, `Active hides 282 retired, 3 archived.`, `· Archived`, `Doe · New Zealand — Red · Retired`.

#### 13. **OPEN — low — Add and Edit offer `Kit`, `Junior` and `Active` in the `Herd Status` list while the Herd list has a separate Age filter**

**Screen:** `Add Rabbit` and `Edit` forms, both widths; screenshots `09-ivy-edit-form-390`, `11-add-rabbit-form-390`, `11-add-rabbit-form-1280`.

**Step that shows it:** Step 4, open `Add Rabbit`; Step 3, open `Edit`.

**What I saw.** The `Herd Status` select options are `Kit`, `Active`, `Junior`, `Retired`, `Archived`, `Sold`, `Deceased`. The Herd toolbar has a separate `Age` select with `Adults`, `Juniors`, `Kits`, and the Add form has no Age field. A keeper asked to add a junior must choose between setting `Herd Status: Junior` (which is not a herd status in the filter) and typing a birth date so Age computes it; the screen does not say which.

**What a keeper would expect.** One place for age (`Age` or `Birth Date`) and one for herd status (`Active`, `Retired`, `Sold`, `Deceased`, `Archived`), or plain helper text saying what `Herd Status: Junior` does.

**Exact words/numbers seen.** `Herd Status`, `Kit`, `Active`, `Junior`, `Retired`, `Archived`, `Sold`, `Deceased`; `Age`, `Adults (8)`, `Juniors (4)`, `Kits (0)`.

#### 14. **OPEN — low — The public A3-5 preview shows `Admin Quick Add` in the Add Rabbit form and `Admin` in the header and Settings**

**Screen:** `Add Rabbit` form and header, both widths; screenshots `11-add-rabbit-form-1280`, `01-herd-default-390`.

**Step that shows it:** Step 4, press `Add Rabbit` and read the top of the form.

**What I saw.** The Add form shows a visible button `Admin Quick Add` above `Animal Name *`; the header shows an `Admin` icon button (`aria-label="Admin"`, `title="Admin — modules"`), and Settings lists `Admin` under `QUICK LAUNCHERS & SYSTEM TOOLS`. A keeper with no Admin role is shown a control they cannot use here. This may be the A3-5 preview running with the Admin module switched on; I did not change any module switch.

**What a keeper would expect.** Keeper preview hides Admin controls, or the button says why it is there.

**Exact words/numbers seen.** `Admin Quick Add`, `Admin`, `Admin — modules`, `Add Rabbit`.

#### 15. **OPEN — low — `One breed at a time` offers composite breed names that do not match the row wording**

**Screen:** Herd breed view → breed dropdown, both widths; screenshot `06-by-breed-390`, `06-by-breed-1280`.

**Step that shows it:** Step 2, choose `Herd view: One breed at a time`, open `All breeds`.

**What I saw.** The breed options are `All breeds (12)`, `Californian (4)`, `Californian × (New Zealand × Californian) (1)`, `New Zealand (5)`, `New Zealand × Californian (1)` and `No breed (1)`. The row for `Copper Creek Rabbitry Ember Cross` reads `Doe · New Zealand × Californian — Red · Active`. The bracketed `Californian × (New Zealand × Californian)` option is a third composite name a keeper cannot easily match to a rabbit, and the counts still sum to 12 while the list shows 8 because Age is `Adults`.

**What a keeper would expect.** One breed label for the cross, or row subtitles in the same order as the dropdown. The breed choice should not be a new kind of crossbreed string.

**Exact words/numbers seen.** `All breeds (12)`, `Californian (4)`, `Californian × (New Zealand × Californian) (1)`, `New Zealand (5)`, `New Zealand × Californian (1)`, `No breed (1)`, `New Zealand × Californian`.

#### 16. **OPEN — low — `Sample rabbits` is a pressed-state chip that silently hides the keeper's own records and says nothing when pressed**

**Screen:** Herd toolbar, both widths; screenshot `04-sample-chip-390`, `05-status-archived-390`.

**Step that shows it:** Step 1, add one of your own rabbits, then press `Sample rabbits`.

**What I saw.** The chip is a toggle button with `aria-pressed="false"` by default and no count or help text. Pressing it with only sample records in view changes nothing visible (7 rows before and after). After I added my own rabbit `Blank Sort Test` and archived two of my own test rabbits, pressing `Sample rabbits` changed Archived from `Viewing 1–15 of 285` to `Viewing 1–16 of 282` while the selector still read `Archived (285)`, and Active from 8 rows to 7 against `Active (12)` / `Adults (8)`. The keeper's own records disappear with no sentence saying `Showing sample records only`.

**What a keeper would expect.** A plain checkbox or filter labelled `Only sample records (282)`, or the count changing on the chip; pressing it should not look like the keeper's own rabbit was deleted.

**Exact words/numbers seen.** `Sample rabbits`, `aria-pressed="true"`, `Active (12)`, `Archived (285)`, `Viewing 1–15 of 285`, `Viewing 1–16 of 282`.

### What passes

- **The Herd screen is reachable at both widths.** No sideways page scroll: document scroll width 390 at 390 and 1270 against a 1270 client at 1280. The zero state, search state and large archived state all kept the controls inside the viewport.
- **Search works for expected terms.** `Ember` returned `Cinnamon Hollow Ember` and `Copper Creek Rabbitry Ember Cross` (`Viewing 1–2 of 2`) at both widths; clearing restored the list. `NZR-9426` and `REG-NZR-9426` found `Copper Creek Rabbitry Ivy` (`Viewing 1–1 of 1`). `Hutch` gave `No rabbit records match this filter.` and `Clear Search “Hutch”`, which restored the list.
- **Age does produce correct Juniors when chosen.** `Juniors (4)` showed four rows: `Copper Creek Blaze`, `Copper Creek Rabbitry Cinder Cross`, `Copper Creek Rabbitry Onyx`, `Copper Creek Ruby Rose` (`Viewing 1–4 of 4`).
- **Sort order is stable and counts match after each sort.** All seven sort options showed `Viewing 1–7 of 7` on the 7-row list (and `Viewing 1–8 of 8` after adding `Blank Sort Test`); `Sort: Conflicts First` and `Sort: Withdrawal Clear Date` kept the order when nothing qualified; `Sort: Newest Birth Date` put the undated rabbit last; `Sort: Breed (A–Z)` grouped Californian then New Zealand and put the no-breed rabbit last.
- **The main facts on Ivy's card agree across screens.** Name `Copper Creek Rabbitry Ivy`; ID `NZR-407`; sex `Doe`; breed `Californian`; variety `Standard`; birth date `Feb 21, 2026`; breeder `Copper Creek Rabbitry`; owner `My Workspace`; weight `10 lb 2 oz`; COI `25.00% (Close Inbreeding)`; 14/14 3-gen; registration `REG-NZR-9426`; sire `Copper Creek Rabbitry Regent (NZR-403)`; dam `Copper Creek Rabbitry Tansy (NZR-404)`; kit `Copper Creek Rabbitry Onyx (NZR-408)`. Edit showed the same values (`10.02` in `lbs_oz` = `10 lb 2 oz`), the Pedigree cards showed `NZR-407 · Standard · 10 lb 2 oz Doe REG-NZR-9426` and the same parents/weight for Regent and Tansy, and the `Birth Cert` iframe showed `Standard Californian (Doe), born on Feb 21, 2026`, `NZR-407`, `10 lb 2 oz`, father `Copper Creek Rabbitry Regent (Standard)`, mother `Copper Creek Rabbitry Tansy (Standard)`. The only cross-screen disagreement is finding 2.
- **`Pedigree Tree` from the card opens the right rabbit.** It landed on `/pedigree/` with the subject select reading `Copper Creek Rabbitry Ivy (NZR-407) — Doe`, not the first animal in the list.
- **Add works and warns about a missing breed.** `Add Rabbit` → `Keep both` (sample prompt) → name, ID, Doe, breed, variety, weight `8.04` → `Save Rabbit` gave toast `Freya Walk (WB-101) saved.` (and the later `Bulk Test (WB-102) saved.` / `Desktop Test (WB-201) saved.`). With no breed the prompt `No breed or variety/color — save without a breed?` offered `Go Back` / `Save Anyway`; `Save Anyway` saved `Blank Sort Test` with row `Doe · Active`, `Unweighed`, `COI 0.0% · 0/14`.
- **Edit saves and re-renders.** Renaming `Freya Walk` to `Freya Walk Edited` gave toast `Freya Walk Edited (WB-101) saved.`; the list and card updated.
- **Remove is discoverable through Edit and now tells the truth.** The card has no delete control; `Edit` opens a modal with `Delete Animal` in the footer. That opens `Delete Freya Walk Edited?` with `Keep it`, `Archive it (recommended)`, `Delete anyway`; `Delete anyway` shows a second warning, then the toast `Freya Walk Edited moved to Archived. Restore to Active Herd brings it back without its cleared details. Cleared with it: 1 weight. Linked to it: none. Kits keep a marker. Backups: Hub → System Backup.` After the delete, `Archived` shows `Freya Walk Edited`, `WB-101`, `· Archived`, `Doe · Californian — Standard · Archived`, `Unweighed` and `Viewing 1–1 of 1` when searched.
- **`Birth Cert` works as the report door.** `Birth Cert` opened `Pet Birth Certificate — Copper Creek Rabbitry Ivy` with `Include Primary Photo (This Export)`, `Share Web Page`, `Save Web Page`, `Save PDF`, `Print` and `Privacy mode: Breeder contact info & pricing omitted.` The embedded certificate text matched the card facts.
- **Console and layout:** no page errors or console errors appeared in the Herd and card runs; no horizontal overflow.

### What this walk could not check

- **The Reports screen is hidden in this keeper build.** Typing `/A3-5/reports/` returned `This page is not here` and `Reports is not switched on in this build.` I used `Birth Cert` and the `Pedigree Tree` preview as the report outputs instead. A printable roster report was not opened.
- **A real phone, touch scrolling, the on-screen keyboard or a screen reader.** 390 × 844 was Chromium with touch emulation, not a real device; the browser is headless.
- **Paper printing and the native share sheet.** I read the `Birth Cert` preview in its `srcdoc` iframe; I did not open a PDF reader or print on paper.
- **Another species, other module switches, or the live `AskKim/Pedigree` site.** Only Rabbit in the A3-5 keeper preview was walked; the A3-5 preview showed Admin controls (finding 14), which may be preview-only.
- **A typed forty-animal herd.** The built-in sample herd (`293` animals) supplied the data; the only keeper-typed records were the test rabbits `Freya Walk`, `Bulk Test`, `Blank Sort Test` and `Desktop Test`.
- **The Sold/Deceased offload prompt, batch print, tick sheet, compare rate of gain, move to species, and photo/care-log delete paths.** These were not walked; the bulk bar showed `Batch Print (1)`, `Tick Sheet (up to 12)`, `Move to Archived`, `Restore to Active`, `Move to Species`, `Delete Selected`.
- **Restore after a page refresh.** Not checked.

### Screenshots

All screenshots are in `docs/agent/findings/herd-keeper-walk-2026-12-19/`, taken on `https://askkim.github.io/A3-5/` build `HM1EDT_P` (`f5b4aff8`). Phone shots are 390 × 844 with touch emulation; desktop shots are 1280 × 900.

| File | Width | What it shows |
| --- | --- | --- |
| [01-herd-default-390.png](./herd-keeper-walk-2026-12-19/01-herd-default-390.png) | 390 | Default Herd: `Active (12)`, `All`, `Adults (8)` (no `All`), `Add Rabbit`, list. |
| [01-herd-default-1280.png](./herd-keeper-walk-2026-12-19/01-herd-default-1280.png) | 1280 | Desktop Herd: sort and view controls in the top toolbar; `Active (12)`, `Adults (8)`. |
| [02-search-ember-390.png](./herd-keeper-walk-2026-12-19/02-search-ember-390.png) | 390 | Search `Ember` returns the two matching adults. |
| [03-age-juniors-390.png](./herd-keeper-walk-2026-12-19/03-age-juniors-390.png) | 390 | Age switched to `Juniors (4)`: the four Junior rows. |
| [03-age-juniors-1280.png](./herd-keeper-walk-2026-12-19/03-age-juniors-1280.png) | 1280 | Age `Juniors (4)` at desktop width; header still `Active (12)`. |
| [04-sample-chip-390.png](./herd-keeper-walk-2026-12-19/04-sample-chip-390.png) | 390 | `Sample rabbits` chip pressed on; no visible explanation. |
| [05-status-archived-390.png](./herd-keeper-walk-2026-12-19/05-status-archived-390.png) | 390 | `Archived (285)`, `Adults (285)`, rows badged `· Archived` with `Retired` subtitles. |
| [06-by-breed-390.png](./herd-keeper-walk-2026-12-19/06-by-breed-390.png) | 390 | `Herd view: One breed at a time`, `All breeds (12)` button and the list showing 8 rows. |
| [06-by-breed-1280.png](./herd-keeper-walk-2026-12-19/06-by-breed-1280.png) | 1280 | Same breed view on desktop. |
| [07-sort-view-below-list-390.png](./herd-keeper-walk-2026-12-19/07-sort-view-below-list-390.png) | 390 | Scrolled past the list: `Sort: Breed (A–Z)`, `Herd view: One breed at a time`, `All breeds (12)` live below the rows. |
| [08-ivy-profile-top-390.png](./herd-keeper-walk-2026-12-19/08-ivy-profile-top-390.png) | 390 | Ivy card top: COI `25.00% (Close Inbreeding)`, `14/14 3-gen (100%)`, `Show Legs / GC 1 leg / 1 leg`, registration `REG-NZR-9426`. |
| [08-ivy-profile-top-1280.png](./herd-keeper-walk-2026-12-19/08-ivy-profile-top-1280.png) | 1280 | Ivy card top on desktop, same facts. |
| [09-ivy-edit-form-390.png](./herd-keeper-walk-2026-12-19/09-ivy-edit-form-390.png) | 390 | Edit modal; `Herd Status` list includes `Kit`, `Active`, `Junior`, `Retired`, `Archived`, `Sold`, `Deceased`. |
| [09-ivy-edit-form-1280.png](./herd-keeper-walk-2026-12-19/09-ivy-edit-form-1280.png) | 1280 | Edit modal on desktop. |
| [10-ivy-pedigree-390.png](./herd-keeper-walk-2026-12-19/10-ivy-pedigree-390.png) | 390 | Pedigree of Ivy: `Not eligible for ARBA show registration yet — 14/14 Gen 1–3 ancestors named`, `8 still needed: 8 recorded animals missing ARBA fields`. |
| [11-add-rabbit-form-390.png](./herd-keeper-walk-2026-12-19/11-add-rabbit-form-390.png) | 390 | Add Rabbit form with `Admin Quick Add`, `Herd Status`, breed/variety and weight. |
| [11-add-rabbit-form-1280.png](./herd-keeper-walk-2026-12-19/11-add-rabbit-form-1280.png) | 1280 | Add Rabbit form on desktop with `Admin Quick Add` button visible. |
| [12-after-add-390.png](./herd-keeper-walk-2026-12-19/12-after-add-390.png) | 390 | After saving `Freya Walk`: new row and `Viewing 1–8 of 8`. |
| [13-freya-card-390.png](./herd-keeper-walk-2026-12-19/13-freya-card-390.png) | 390 | New rabbit's card (`Breeder: Not recorded · Owner: Willow Bend Rabbitry`). |
| [14-delete-confirm-390.png](./herd-keeper-walk-2026-12-19/14-delete-confirm-390.png) | 390 | Card delete first step: `Delete Freya Walk Edited?` with `Archive it (recommended)` and `Delete anyway`. |
| [15-archived-freya-390.png](./herd-keeper-walk-2026-12-19/15-archived-freya-390.png) | 390 | Deleted `Freya Walk Edited` listed in Archived with `· Archived`, `Unweighed`. |
| [16-delete-toast-archived-390.png](./herd-keeper-walk-2026-12-19/16-delete-toast-archived-390.png) | 390 | Toast after delete: `moved to Archived. Cleared with it: 1 weight…`. |
| [17-bulk-bar-390.png](./herd-keeper-walk-2026-12-19/17-bulk-bar-390.png) | 390 | Bulk bar with `Restore to Active` offered on Active rabbit `Bulk Test`; toast says `Moved 1 animal back to Active herd.` |
| [18-bulk-delete-confirm-390.png](./herd-keeper-walk-2026-12-19/18-bulk-delete-confirm-390.png) | 390 | Bulk confirm state: only `Confirm Delete (1)` and `Cancel`, no warning sentence. |
| [19-sort-blank-first-390.png](./herd-keeper-walk-2026-12-19/19-sort-blank-first-390.png) | 390 | `Sort: ID` puts untattooed `Blank Sort Test` first; row reads `Doe · Active`. |
| [20-search-nomatch-390.png](./herd-keeper-walk-2026-12-19/20-search-nomatch-390.png) | 390 | No match: `No rabbit records match this filter.` and `Clear Search “Hutch”`. |
| [21-archived-many-390.png](./herd-keeper-walk-2026-12-19/21-archived-many-390.png) | 390 | Archived list with many records; footer shows a virtual window count. |

## PART 2 — FOR AI / DEVELOPERS

### Method and measurements

- **Build:** public preview Settings showed `v0.1.0-alpha.3 · build HM1EDT_P · f5b4aff8 · built 2026-12-19 20:11 · up to date`; public HTML entry `https://askkim.github.io/A3-5/assets/index-HM1EDT_P.js` after reload. Initial cached shell reported `Running build CwfEQK05 (55d313d6). Server build HM1EDT_P (f5b4aff8), built 2026-12-19 20:11.`
- **Browser:** Cloud browser Playwright (Chromium, Linux), fresh context. Phone pass: CDP `Emulation.setDeviceMetricsOverride` 390 × 844, `mobile: true`, `deviceScaleFactor: 2`, plus `Emulation.setTouchEmulationEnabled` 5 points. Desktop pass: 1280 × 900, `mobile: false`, touch off. Each report below was read on the viewport set in that call.
- **Workspace:** onboarding farm `Willow Bend Rabbitry`, species Rabbit only, `Explore with a sample herd`, `Finish setup`. Sample shows `293 demo animals · 327 demo records across 1 species`; Settings sample row `293 sample animals`.
- **Test records added through the UI:** `Freya Walk` / `WB-101` (Doe, Active, Californian, Standard, 8.04 lb/oz; edited to `Freya Walk Edited`; deleted via Edit → Delete Animal → Delete anyway twice), `Bulk Test` / `WB-102` (Doe, Active, Californian, Standard; restored then bulk deleted), `Blank Sort Test` (Doe, Active, no breed, no ID, no birth date, saved with `Save Anyway`), `Desktop Test` / `WB-201` (Doe, Active, Californian, Standard; edited to `Desktop Test Edited`; deleted on desktop). Sample records were not edited or deleted. Final counts while writing: `Active (12)`, `Archived (285)`.
- **Reports route:** `/A3-5/reports/` returned the not-found page with `Reports is not switched on in this build.` `Birth Cert` iframe `about:srcdoc` text was read in-page.

### Measurements behind the open findings

| Finding | Measurement / observation |
| --- | --- |
| 1 Age filter | Select options `Adults (7)`, `Juniors (4)`, `Kits (0)` only; value `Adult` on load. `Active (11)` / `Viewing 1–7 of 7` on first load; after own records `Active (12)` / `Viewing 1–8 of 8`. `Does (6)` → 5 rows; `Bucks (5)` → 2; `All breeds (11)` → 7; `New Zealand (5)` → 3; `Californian (4)` → 3. | 
| 2 Pedigree disagreement | Card `14/14 3-gen (100%)`; Pedigree `Not eligible for ARBA show registration yet — 14/14 Gen 1–3 ancestors named`, `8 still needed: 8 recorded animals missing ARBA fields`, `8 things to fix in the 3-gen tree`; card text `Missing: Breed Mismatch`. |
| 3 Restore no-op | After `Restore to Active`: toast `Moved 1 animal back to Active herd. Details cleared by a delete stay cleared.`; selector still `Active (12)`, row still listed. |
| 4 Bulk delete confirm | Confirm state buttons read `Confirm Delete (1)` and `Cancel`; no warning sentence in the bar. Card delete has two dialogs; first lists `Breeding records: 0`, `Active pedigrees: 0`, `Archived pedigrees: 0`; second names photos, weights, care logs, notes, cage and the marker. Toast after bulk delete names `moved to Archived` and `Cleared with it: none. Linked to it: none.`. |
| 5 For sale | `More details (optional) — ownership, cost, sale and cull` expanded shows checkboxes only for Archived, Needs Attention and Cull flag; no sale control; toolbar chips list only `Sample rabbits`. |
| 6 Phone controls | 390: `sortY=1240`, `viewY=1288`, first row `y=586`; 1280: `sortY=305`, `viewY=305`, first row `y=516`. |
| 7 Kits vs breeding | Card text: `Recorded Kits (1): Copper Creek Rabbitry Onyx (NZR-408)` then `No breeding recorded for Copper Creek Rabbitry Ivy yet.` Onyx card dam `Copper Creek Rabbitry Ivy (NZR-407)`. |
| 8 Legs | Card text `Show Legs / GC`, `1 leg`, `1 leg`; section `1 leg to GC`, `Shows: 0`, `33% toward 3-leg GC`; Pedigree `Show Honors: 1 leg`. |
| 9 Blank ID sort | `Sort: ID` order starts `Blank Sort Test`, `Cinnamon Hollow Ember`…; `Sort: Breed (A–Z)` and `Sort: Newest Birth Date` put `Blank Sort Test` last. Row `Blank Sort Test / Doe · Active / Unweighed / COI 0.0% · 0/14`. |
| 10 Virtual footer | Archived 285: footer `Viewing 1–15 of 285`, 15 rendered row buttons, 2 visible in viewport; with sample-only on: `Viewing 1–16 of 282`; `Select All Shown (285)`. |
| 11 Search | Placeholder `Name, ID, breed…`, aria-label `Search Rabbit by name, ID, breed, variety`; `REG-NZR-9426`, `NZR-9426` and `seed-rabbit-linebred-dam` each return Ivy; `Hutch` no match with `Clear Search “Hutch”`. |
| 12 Status options | `Active (12)`, `Archived (285)` only; Archived row `Autumn Briar Scarlet NZR-102 · Archived … Doe · New Zealand — Red · Retired`; hint `Active hides 282 retired, 3 archived.` |
| 13 Herd Status | Options `Kit`, `Active`, `Junior`, `Retired`, `Archived`, `Sold`, `Deceased`; Add form has no Age field; toolbar Age `Adults (8)`, `Juniors (4)`, `Kits (0)`. |
| 14 Admin on preview | Button `Admin Quick Add` visible at `y=65`, 126 × 38 in Add form 1280; header button aria-label `Admin`; Settings quick launchers list `Admin`. |
| 15 Breed options | Listbox options `All breeds (12)`, `Californian (4)`, `Californian × (New Zealand × Californian) (1)`, `New Zealand (5)`, `New Zealand × Californian (1)`, `No breed (1)`; row `Doe · New Zealand × Californian — Red · Active`. |
| 16 Sample chip | `aria-pressed=false` default; true hides own records: Archived list `Viewing 1–15 of 285` → `Viewing 1–16 of 282` while selector stays `Archived (285)`; Active `Viewing 1–8 of 8` → 7 rows. |

### Checks run on the branch

| Command | Exit | Result |
| --- | --- | --- |
| `npm ci` | 0 | 440 packages installed; `install-scripts` warning for esbuild and tesseract.js (sandbox note) |
| `npm run rules:load` | 0 | receipt written to `/tmp`; `verify:agent-config` compares it against the tree |
| `npm run verify:gates` (first run) | 1 | `FAIL verify:agent-config` because untracked work had no rules receipt; all other 60 gates green |
| `npm run verify:gates` (after `rules:load`) | 0 | `PASS — every gate in this half is green.` (includes `verify:live-docs`, `verify:agent-doc-links`, `audit:docs`) |
| `npx tsc --noEmit` / `npm run build` | not run | no source, test, rule, gate, prompt, scorecard, deploy file or budget changed |
| `verify:coverage` | skipped (docs-only) | CI-owned |

Landing state: branch `freebuff/a0069edc4922e0bbd710a3e8` started from fresh `origin/main` `f5b4aff89`; the findings page and 27 screenshots are the only changes, with `docs/agent/README.md`, `docs/README.md` and `docs/agent/LIVE_DOCS.txt` rows/line.
