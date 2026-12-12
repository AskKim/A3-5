# A day in the life of a teammate — 2026-12-12

## PART 1 — FOR HUMANS

This is the story of one day a first-time keeper spent in the app, the four things written down at
every step, the five wording fixes it produced, and a plain yes or no on whether a teammate could
work unaided.

**Question this run answers:** can a person who keeps rabbits, and has never seen this app, get
through a full day alone?

**Verdict: no, not yet.** Every step was reachable, and nothing in the app crashed. But three places
make a first-time keeper stop and read like a programmer (the kindling kit records, the weight box,
and the jargon on the animal and pedigree screens). Four wording fixes and one empty-state fix went
in. Three more need a product decision, not a sentence, and are written up in
`docs/plans/workorder-teammate-day-friction.yaml`.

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
| Where I stopped | Here, the first time. Nothing on the dialog says the kits will not exist unless you type a number. **Fixed:** a line under the box now says "Type how many live kits to add to the herd as animals. 0 keeps the counts only, with no animal records." |

### 5. Weigh the kits and read the chart

| | |
| --- | --- |
| Expected | Log a weight a week, open a chart. |
| What the app did | "Log Weight / Care" opens a small form: Weight Check, Entry date, Weight (lbs), summary. Three past-dated entries saved (0.20, 0.42, 0.68 lb) and show as "0 lb 3 oz / 0 lb 7 oz / 0 lb 11 oz". Growth Chart opens the Rabbit Rate of Gain & Litter Survival lab with the kit plotted. |
| Where I guessed | That "Weight (lbs)" wants a decimal pound, not ounces. A kit is 7 oz, not 7 lb, and the box does not say so. |
| Where I stopped | Twice. Typing 0.42 to mean 7 oz is not obvious. Two entries were also refused without a visible reason because their dates were before the kit's birth date — correct, but silent in a headless run. **Fixed:** the box now reads "Weight (lbs, e.g. 0.42)" and carries a tooltip about the decimal. |

### 6. Print a pedigree and a certificate

| | |
| --- | --- |
| Expected | Two documents I would hand a buyer. |
| What the app did | Pedigree Tree opens the tree, with an "ARBA Registration Blockers Detected (15 3-gen nodes)" banner and the same jargon above it ("Wright COI 0.00% (Outcross) · Known 3-Gen 2/14 (14%)"). "Export .HTM / Print PDF" opens a print preview: 3-generation table, known parents filled, unknown ancestors marked Unknown, signature line, page in landscape or portrait, several styles. Download .PDF produced a 5.3 KB file. The breeding certificate preview is the stronger of the two: sire and dam cards with tattoo, breed, breeder, owner; service, due and kindling dates; outcome "6 Live · 1 Stillborn"; COI; signature lines; issue date. |
| Where I guessed | What "Wright COI", "Outcross" and "3-gen" mean, and whether "IAGARB German Angora" in the style list applies to a New Zealand rabbit. |
| Where I stopped | On the pedigree banner: a red warning on a three-week-old kit with no ancestors is correct for show registration, but it reads as "you did something wrong". **Fixed:** a line under the heading now says "A blank or incomplete ancestor stops an ARBA-registered litter. Fill the red boxes to clear it." The animal page now explains COI in one line. On the certificate, "Breeder: —" is left blank if the field was never filled; a keeper will not know what to type there. |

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

## What was fixed in this run

| Change | Where |
| --- | --- |
| Kindling box explains that kit animal records are only created for the number typed | `src/components/breeding/LitterOutcomeModal.tsx` |
| Weight box shows the unit and an example decimal, with a tooltip | `src/components/herd/HerdCareJournal.tsx` |
| Animal page explains the inbreeding number in one line | `src/components/herd/AnimalProfileView.tsx` |
| Pedigree banner says what a blocked ancestor means and what to do | `src/components/pedigree/PedigreeControlsPanel.tsx` |
| Empty herd says what to do instead of "no records match this filter" | `src/components/herd/HerdListCard.tsx` |

## What was not verified

- The certificate PDF was judged from its on-screen print preview; only the pedigree was downloaded
  to a file. The two use the same preview component, but the certificate PDF itself was not opened.
- Printed paper was not tested. `window.print()` is a no-op in this headless browser.
- Phone widths were not re-run for this report; the reflow sweep covers 320 and 390 px on every
  route it measures.
- One workspace on one machine. No sample herd, no import from another registry, no photos.

## PART 2 — FOR AI / DEVELOPERS

Every claim above comes from a Playwright day run against `dist/` in a clean browser profile: setup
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
