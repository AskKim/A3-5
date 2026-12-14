# A day in the life of a teammate — 2026-12-12

## PART 1 — FOR HUMANS

This is the story of one day a first-time keeper spent in the app, the four things written down at
every step, the five wording fixes it produced, and a plain yes or no on whether a teammate could
work unaided.

**Question this run answers:** can a person who keeps rabbits, and has never seen this app, get
through a full day alone?

**Verdict after the 2026-12-12 second round: yes, with three small notes.** The first walk answered
no: every step was reachable, but a keeper stopped to think in three places. The owner then chose a
shape for each fix, and all three went in and were walked again in a fresh browser:

| First stop | What the app does now | Still a stop? |
| --- | --- | --- |
| Kindling made no kit records | "Add these kits to the herd as animals", on by default, under the live count, with "6 kit records will be added to your herd." in words. | No. 6 live + 1 stillborn gave 8 active animals and 6 juniors, with no number to read. |
| The weight box did not say the unit | It takes "7 oz" or "7oz" and shows "7 oz = 0.44 lbs" live under the field. The stored value stays in pounds. | No. Saved as 0 lb 7 oz, and the page header and the journal row agree. |
| Show-breeder words reached every keeper | Settings → Species & Pedigree Standards → Developer → "Show show-breeder terms (ARBA)", on by default. Off hides the COI, the outcross band and the ARBA blocker banner; the plain inbreeding sentence stays. | No. On showed both; off showed the sentence only. |

The first-round notes (four things per step) are kept below as they were written, with a line at each
of the three stops saying what closed it.

**Round three (T4–T6) closed the three small frictions that remained.** Seen in a fresh browser:

| Remaining friction | What the app does now | Still a stop? |
| --- | --- | --- |
| The add-animal form led with paperwork | The form opens on Animal Name, Ear Tattoo, Sex and Herd Status, then Breed, Variety, Cage and Birth Date. Ownership, cost, sale and cull sit in a closed "More details (optional)" box; pedigree, registry numbers and notes sit in a second one. | No. A rabbit saved with only name, sex, breed and birth date. Both boxes started closed. No field was removed or made required. |
| Getting Started pushed the sample herd | "Add your first animal" is the first card, carries the Recommended tag and is the default. The sample herd is second: "Explore the app with demo records. You can remove them any time." | No. Fresh profile showed that order with the empty choice already selected. |
| The certificate printed "Breeder: —" | Settings says "Your name or kennel name, as it should print on the certificate." The certificate prints "Breeder: not set" and a line above the clause says how to add it. | No. Seen on a workspace with no breeder name: both cards read "not set" and the note named the Settings path. |

## How the test ran

- Clean browser profile, no service worker, 1280 × 900. Empty workspace, no sample herd.
- One person from setup to restore: Willow Bend Rabbitry, four rabbits (two does, a buck, last
  year's junior), one breeding, one kindling with 3 live and 1 stillborn, three weigh-ins, a chore, a
  note, a health flag, a backup, then that backup restored into a second clean profile.
- Controls were found by their visible words only, the way a keeper would. No test ids.

## The day, step by step

### 1. Set up the workspace

| | |
| --- | --- |
| Expected | Three short steps, then an empty herd for my own animals. |
| What the app did | Name, species, then a choice of sample herd or empty. "Start with a sample herd" is marked RECOMMENDED; "Start with an empty workspace" sits under it. After setup, an empty Herd with "Register First Rabbit". |
| Where I guessed | Whether picking Rabbit would preload the 293 sample animals. It does, unless the second card is chosen. |
| Where I stopped | Read the two cards twice. A keeper with real animals could easily take the recommended sample herd by accident. |

### 2. Add the animals

| | |
| --- | --- |
| Expected | Name, sex, birth date, tattoo. |
| What the app did | One dialog with Animal Name, Ear Tattoo / Tag ID, Sex buttons, Herd Status (6 choices), Breed, Birth Date and more. Saved four animals, herd counts updated each time. |
| Where I guessed | Whether "Herd Status: Active" is right for a 6-month-old doe (it is), and whether Breed is free text (it is). |
| Where I stopped | Ownership Classification, Acquisition Cost and a Cull section sit in the same first form as the basics. Nothing was required, but the form asks a beginner to skip paperwork before they have entered a name. |

### 3. Record a breeding

| | |
| --- | --- |
| Expected | Pick buck and doe, set the date, save. |
| What the app did | Inline pairing form with Sire (Buck) and Dam (Doe) pickers, Breeding Date, Initial Status. "Log Rabbit Breeding" stays disabled until both are picked, then confirms "Logged Willow Bend Flint × Willow Bend Clover and cascaded 6 chores" and shows the six chores with dates. |
| Where I guessed | That "Initial Status: Bred Today / Confirmed Fall-Offs" was right for a first cover. |
| Where I stopped | Nowhere. This screen reads well and explains what it will schedule. |

### 4. Kindling

| | |
| --- | --- |
| Expected | Enter live and stillborn counts, get the kits in the herd. |
| What the app did | "Update Kindling" dialog with Status, Actual Kindling Date, Live Born, Stillborn, Fostered +/-, Weaned, milestones, and "Auto-Create Junior Kit Records in Herd (0 – 16)" at **0**. Saved the counts, but the herd stayed at two animals until that number was typed. |
| Where I guessed | That "0 – 16" is a count of animal records to create, not a range label. First run: three kits, zero kits in the herd. |
| Where I stopped | Here, the first time. Nothing on the dialog says the kits will not exist unless you type a number. **Closed in round two:** the number box is gone. A checkbox "Add these kits to the herd as animals" sits under the live count, on by default, and the line under it reads "6 kit records will be added to your herd." A walk of 6 live + 1 stillborn left 8 active animals and 6 juniors. |

### 5. Weigh the kits and read the chart

| | |
| --- | --- |
| Expected | Log a weight a week, open a chart. |
| What the app did | "Log Weight / Care" opens a small form: Weight Check, Entry date, Weight (lbs), summary. Three past-dated entries saved (0.20, 0.42, 0.68 lb) and show as "0 lb 3 oz / 0 lb 7 oz / 0 lb 11 oz". Growth Chart opens the Rabbit Rate of Gain & Litter Survival lab with the kit plotted. |
| Where I guessed | That "Weight (lbs)" wants a decimal pound, not ounces. A kit is 7 oz, not 7 lb, and the box does not say so. |
| Where I stopped | Twice. Typing 0.42 to mean 7 oz is not obvious. Two entries were also refused without a visible reason because their dates were before the kit's birth date — correct, but silent in a headless run. **Closed in round two:** the box also takes "7 oz" or "7oz", and a line under it shows "7 oz = 0.44 lbs" before the save. The stored value stays in pounds: the saved entry read "0 lb 7 oz" on the journal row and in the page header. |

### 6. Print a pedigree and a certificate

| | |
| --- | --- |
| Expected | Two documents I would hand a buyer. |
| What the app did | Pedigree Tree opens the tree, with an "ARBA Registration Blockers Detected (15 3-gen nodes)" banner and the same jargon above it ("Wright COI 0.00% (Outcross) · Known 3-Gen 2/14 (14%)"). "Export .HTM / Print PDF" opens a print preview: 3-generation table, known parents filled, unknown ancestors marked Unknown, signature line, page in landscape or portrait, several styles. Download .PDF produced a 5.3 KB file. The breeding certificate preview is the stronger of the two: sire and dam cards with tattoo, breed, breeder, owner; service, due and kindling dates; outcome "6 Live · 1 Stillborn"; COI; signature lines; issue date. |
| Where I guessed | What "Wright COI", "Outcross" and "3-gen" mean, and whether "IAGARB German Angora" in the style list applies to a New Zealand rabbit. |
| Where I stopped | On the pedigree banner: a red warning on a three-week-old kit with no ancestors is correct for show registration, but it reads as "you did something wrong". **Closed in round two:** a sentence under the heading says "A blank or incomplete ancestor stops an ARBA-registered litter. Fill the red boxes to clear it.", and Settings now has "Show show-breeder terms (ARBA)", on by default. With it off, the COI number and the banner are hidden and the page keeps the plain "0% means the parents are unrelated" line. On the certificate, "Breeder: —" is still blank if the field was never filled. |

### 7. Everyday jobs

| | |
| --- | --- |
| Expected | One chore done, one care note, one health flag. |
| What the app did | Dashboard lists the six cascaded chores with one-tap outcomes ("Palpated +" answered it: "Palpation confirmed positive…"). Care journal saved a weight entry and a Journal Note. Edit → "Needs Attention" saved and showed a confirmation. |
| Where I guessed | Which care type to pick for a plain observation: the list offers "Journal Note" and "Health / Vet", not "Note". |
| Where I stopped | Nowhere serious. The chore list is long because the breeding cascaded six items, but each has a one-tap answer. |

### 8. Back up and restore

| | |
| --- | --- |
| Expected | One file out, the same data in a clean browser. |
| What the app did | Import / Export Hub → Complete Archive (.ZIP) downloaded a 5 KB file holding `pedigree-backup.json` (17 KB of records), `records/animals.csv`, a photo manifest and a README. In a second clean profile, the replace-restore input read that ZIP and said "Restored 5 animals & 0 photos from ZIP backup."; the herd came back with 5 active, 2 bucks, 3 does, 3 juniors. |
| Where I guessed | Which of the two file inputs to use: merge or replace. Both are hidden behind buttons in a long page. |
| Where I stopped | Nowhere, but the hub is dense: two hidden inputs, a vault, snapshots and an inspector all on one scrolling page. |

## What else was seen

- The herd's empty state used to say "No rabbit records match this filter." with zero animals in the
  workspace. That reads like a search failed. **Fixed:** "No rabbit in your herd yet. Add the first
  one to start."
- A weight entered as 0.42 lb is stored and shown as "0 lb 7 oz" everywhere. Correct, but the input
  never says the unit is decimal pounds.
- The wool / fibre panel (IAGARB) is on every rabbit page, including a New Zealand. Already settled:
  `2026-12-12-wool-panel-stays-global-until-its-own-module`.
- The five hidden modules stayed hidden throughout. No Developer view was needed at any step.

## What still stands in their way

**Nothing.** The add-animal form now leads with the basics and folds the paperwork away, Getting
Started puts the keeper's own animals first, and the certificate names an unset breeder instead of
printing a dash. A keeper meets a form that asks for a name, a sex, a breed and a birth date, and
nothing else unless they open the optional boxes.

The wool / fibre (IAGARB) panel on every rabbit is known and settled for now:
`2026-12-12-wool-panel-stays-global-until-its-own-module`.

## What was fixed in the first round

| Change | Where |
| --- | --- |
| Kindling box explains that kit animal records are only created for the number typed | `src/components/breeding/LitterOutcomeModal.tsx` |
| Weight box shows the unit and an example decimal, with a tooltip | `src/components/herd/HerdCareJournal.tsx` |
| Animal page explains the inbreeding number in one line | `src/components/herd/AnimalProfileView.tsx` |
| Pedigree banner says what a blocked ancestor means and what to do | `src/components/pedigree/PedigreeControlsPanel.tsx` |
| Empty herd says what to do instead of "no records match this filter" | `src/components/herd/HerdListCard.tsx` |

## What was fixed in the second round

| Change | Where |
| --- | --- |
| Kits are created by a checkbox, on by default, equal to the live count, with the outcome in words | `src/components/breeding/LitterOutcomeModal.tsx`, `src/components/breeding/useBreedingBindings.tsx` |
| The weight box takes "7 oz" and shows the pound value live; storage stays in pounds | `src/components/herd/HerdCareJournal.tsx`, `src/domain/models/helpers.ts` |
| "Show show-breeder terms (ARBA)" setting, on by default; off hides the COI, its band and the blocker banner | `src/components/settings-sync/SpeciesStandardsSection.tsx`, `src/components/settings-sync/useSettingsSyncBindings.tsx`, `src/components/herd/AnimalProfileView.tsx`, `src/components/pedigree/PedigreeControlsPanel.tsx`, `src/domain/models/settingsAndSpecies.ts`, `src/storage/sqliteRowWriters.ts`, `src/storage/sqliteRowMappers.ts` |

## What was not verified

- The certificate PDF was judged from its on-screen print preview; only the pedigree was downloaded
  to a file. The two use the same preview component, but the certificate PDF itself was not opened.
- Printed paper was not tested. `window.print()` is a no-op in this headless browser.
- The second round re-walked setup, two animals, a breeding, a kindling of 6 live and 1 stillborn, a
  "7 oz" weigh-in, and the toggle on and off, in a fresh browser. The full eight-step day was not
  repeated end to end after the fixes; each closed stop was exercised on its own.
- Phone widths were not re-run for this report; the reflow sweep covers 320 and 390 px on every
  route it measures.
- One workspace on one machine. No sample herd, no import from another registry, no photos.

## PART 2 — FOR AI / DEVELOPERS

Round three (2026-12-12, T4–T6) re-ran setup, opened the add-animal form and read its field order and
closed boxes, added a rabbit with only the basics, logged a breeding and opened the certificate with
no breeder name, and read the three Getting Started cards on a fresh profile. Round two (2026-12-12,
after the three owner-chosen fixes) re-ran setup, two animals, a breeding, a
kindling of 6 live and 1 stillborn (herd 8 active, 6 juniors), a "7 oz" weigh-in (saved 0 lb 7 oz)
and the Settings toggle on and off (COI 1/0, banner 1/0, sentence 1/1), each in a fresh profile.
The first-round claims below come from a Playwright day run against `dist/` in a clean browser profile: setup
with the empty-workspace option, four animals, one breeding, one kindling (3 live, 1 stillborn, 3 kit
records), three weigh-ins, a pedigree PDF download, a certificate preview, a chore answer, a care
note, a Needs Attention save, a ZIP export and a replace-restore into a second clean profile
("Restored 5 animals & 0 photos"). Screenshots of each step were reviewed. Not verified: paper
printing (`window.print()` is a no-op headless), the certificate PDF file itself (preview only), and
phone widths for this run. The open work is `docs/plans/workorder-teammate-day-friction.yaml`; the
changed files are listed in the "What was fixed" table above.

Checks: `tsc` pass, `npm run build` pass, herd render tests pass (49), `verify:reflow-browser` pass
(17 routes, 41 measurements), `verify:chunks` pass, `verify:module-hidability` pass. Gates and the
remaining-work check are in the landing notes.
