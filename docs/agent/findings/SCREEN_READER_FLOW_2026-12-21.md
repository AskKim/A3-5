SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Screen reader one-flow walk — fresh keeper opening the app, first animal, first weight — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Shape:** 20 of `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: screen reader on, one flow walked. Done when every control that reads as a number, a letter or nothing at all is named.
**Job:** look and record only. No source, copy, test, rule, gate, workflow or budget was changed.
**Base:** fresh `AskKim/A3-5` `origin/main` `00c570de65`. The chat branch was reset to that tip before the walk.
**Build walked:** local production build of `00c570de65`. `dist/build.json` says `entry: assets/index-WxMf_pj0.js`, `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-21T07:22:43.205Z`, `commit: 00c570de`, `dev: false`. Served through the chat preview at `https://pv-875917f4fe7d-agent37-3ace9913-8136-40c2-a1aa-768733ec5c3b.freebuff.site/` and opened in the Cloud browser at 390 × 844 (phone width).

## PART 1 — FOR HUMANS

I opened the app as a brand-new keeper at phone width (390 × 844) and read every control with the browser's accessibility tree, treated as the screen reader's view. I named a farm (`Willow Bend`), kept Rabbit, chose `Add your first animal`, saved one rabbit (`Clover`, Doe, 5 lb), opened her page, and saved one weight entry (`5.2 lb`, Weight Check). I also opened the `Add Rabbit` form and each care entry type to read every field it shows.

### Result

- **Bad controls found: 0.** No control in this flow announced a bare number, a bare letter, or nothing at all.
- **Worst one: none.** There is no bad control to rank.
- **Controls recorded: 126 app controls plus 4 Chromium date-field sub-controls.** Every one announced a spoken name.

### What passes

- **Onboarding:** `Keep My Workspace`, `Name`, `Back`, `Continue` and `Been here before?` all read their names. The 11 species rows read as checkboxes named like `Rabbit Sample herd: 293 animals · 327 records`. The three start choices read as radios with their full titles and descriptions.
- **Add Rabbit:** the dialog reads `Add Rabbit`; the form fields read `Animal Name *`, `ID`, `Herd Status`, `Buck`, `Doe`, `Unknown`, `Breed`, `Variety / Color`, `Birth month`, `Birth day`, `Birth year`, `Choose a birth date`, `Weight`, `Weight unit`, `Sire (Buck)` and `Dam (Doe)`. The weight-unit options read `Pounds & Oz`, `Pounds # Oz (7#6)`, `Decimal Pounds`, `Kilograms (Metric)` and `Grams (Metric)`, not the short visible text `lb`, `kg`, `g`. The no-breed prompt reads `Go Back` and `Save Anyway`.
- **Herd list after saving:** the row button reads `Open Clover` (the `C` avatar is not spoken). The checkbox reads `Select Clover`, the select-all reads `Select All Shown (1)`, and the search field reads `Search Rabbit by name, ID, registration, GC number, breed, variety`.
- **Clover's page:** `Pedigree Tree`, `Print or save PDF`, `Birth Certificate` (description `Print keepsake Birth Certificate (omits breeder contact & sale pricing)`), `Edit`, `+ Add Photos`, `Start a breeding` and `Log weight or care` all read their names.
- **Weight and care entry:** the entry type reads `Care or weight log entry type`; the weight field reads `Weight`; the unit reads `Weight unit`; the optional fields read `Short note (optional)` and `More details (optional)`. Each care type adds named fields: `Scan or palpation result` and `Estimated offspring count`; `Medication or vaccine name`, `Dosage`, `Administration route` and `Withdrawal days`; `Body condition score` (with description `1–9 scale: 1 = thin, 5 = ideal, 9 = obese`), `FAMACHA eye score` and `Fecal egg count (EPG)`.
- **Saved journal row:** the two icon actions read `Edit Weight Check entry from Dec 21, 2026` and `Delete Weight Check entry from Dec 21, 2026`.

### Other announcements worth a look (not counted as bad controls)

These controls are named, so they are not bare numbers, letters or nothing. Their names are still clumsy:

- **Care entry date (Chromium native date input).** The app labels the field `Entry date`. In the full accessibility tree Chromium exposes its internal parts as `Month Month` (spin button, value 12), `Day Day` (spin button, value 21), `Year Year` (spin button, value 2026) and `Show date picker Show date picker` (button). Each word is repeated. They should announce `Month`, `Day`, `Year` and `Show date picker` once. A Playwright ARIA snapshot of the same input reads one control: `textbox "Entry date": 2026-12-21`. These are browser-owned sub-controls, not app copy.
- **Week Ahead strip toggle.** On Home the toggle reads `Week Ahead — Next 7 Days Clear` because the small `Clear` status tag is inside the button. It should announce `Week Ahead — Next 7 Days` (and its expanded or collapsed state); `Clear` is a status word, not part of the action.
- **Sire/Dam option list.** The existing rabbit appears in a parent select as `Clover ` with a trailing space. It should read `Clover` (or `Clover (No ID)`).
- **Shortcuts (?) button.** At 390 it sits in the DOM at 0 × 0 and was not exposed as a focusable control in the 390 accessibility tree. It is reachable at desktop width; not part of this phone flow.

### What this walk could not check

- **A real screen reader:** I read Chromium's accessibility tree, not NVDA, JAWS or VoiceOver. The tree is the view those tools use, but speech order, punctuation and pronunciation were not heard.
- **The native calendar popup:** opening Chromium's date picker hung the automation. The page tree does not expose the popup; only the input and its four shadow sub-controls were read.
- **A real touch screen:** 390 × 844 was Chromium with a 390-wide viewport, not a real phone; pinch zoom, touch scrolling and the on-screen keyboard were not exercised.
- **Other animals, other care types' saved rows, edit and delete rows, photos, shows, breeding, sample herd, import, Settings screens:** only the single first-keeper flow above and the visible care-type fields were walked.
- **The `Earned Official Show Leg (+1 leg)` button** seen in the care source is behind `showsEnabled`; it did not appear in this keeper build, so it was not read.

## PART 2 — FOR AI / DEVELOPERS

### Method

- **Browser and width:** Cloud browser tab on the local production preview, `page.setViewportSize({ width: 390, height: 844 })` before every read because the harness resets the viewport per call.
- **Screen reader view:** Chromium 158 `Accessibility.getFullAXTree` through a CDP session, plus `ariaSnapshot()` on the native date input. A control counts as bad when its accessible name is empty/whitespace, or is only a single digit, a single letter, or punctuation/digits with no word.
- **Walk:** fresh workspace: name `Willow Bend`, species Rabbit only, `Add your first animal`, `Finish setup`; `Register your first animal`; Add Rabbit `Clover`, Doe, Weight `5`, `Save Rabbit`, `Save Anyway`; open `Clover`; `Log weight or care`, type `Weight Check`, Weight `5.2`, `Save Entry`. `Add Rabbit` and `Edit Clover` were also opened, both optional `More details` sections expanded, and all seven care types selected in turn to read their fields.
- **Also opened on Home:** `Week Ahead — Next 7 Days` expanded (`Next 7 Days`, `Next 14 Days` shown).

### Bad controls table

| # | Screen | Control | What it announces | What it should announce |
| --- | --- | --- | --- | --- |
| — | — | none found | — | — |

Bad controls: 0. Bare-number: 0. Single-letter: 0. Empty-name: 0. Punctuation-only: 0.

### Every control recorded

All names are the exact accessible names announced by the 390 × 844 accessibility tree. "Same" in the last column means the name is right.

#### App frame (all screens)

| Control (role) | Announces | Should announce |
| --- | --- | --- |
| Skip to main content (link) | `Skip to main content` | Same |
| The Free Pedigree Project (link) | `The Free Pedigree Project` | Same |
| Settings (button) | `Settings`; description `Settings (Shortcut: S)` | Same |
| All Species (button, phone bottom bar) | `All Species` | Same |
| Dashboard (button, phone bottom bar) | `Dashboard` | Same |
| Herd (button, phone bottom bar) | `Herd` | Same |
| Breeding Record (button, phone bottom bar) | `Breeding Record` | Same |
| Pedigree (button, phone bottom bar) | `Pedigree` | Same |
| Save a backup (button, banner) | `Save a backup` | Same |
| Open Backups (button, banner) | `Open Backups` | Same |
| Remind me in 24 hours (button, banner) | `Remind me in 24 hours` | Same |
| Dismiss save notice (button) | `Dismiss save notice` | Same |
| Details (button, capability notice) | `Details` | Same |
| Close device capability notice (button) | `Close device capability notice`; description `Close notice on Home (reopen anytime in Settings)` | Same |

#### Getting Started — Step 1 Farm

| Control (role) | Announces | Should announce |
| --- | --- | --- |
| Keep My Workspace (button) | `Keep My Workspace` | Same |
| Name (textbox) | `Name` | Same |
| Back (button) | `Back` | Same |
| Continue (button) | `Continue` | Same |
| Been here before? (button) | `Been here before?` | Same |

#### Getting Started — Step 2 Species

| Control (role) | Announces | Should announce |
| --- | --- | --- |
| Keep Rabbit (button) | `Keep Rabbit` | Same |
| Rabbit (checkbox) | `Rabbit Sample herd: 293 animals · 327 records` | Same |
| Goat (checkbox) | `Goat Sample herd: 293 animals · 326 records` | Same |
| Sheep (checkbox) | `Sheep Sample herd: 324 animals · 358 records` | Same |
| Swine / Pig (checkbox) | `Swine / Pig Sample herd: 324 animals · 358 records` | Same |
| Cattle (checkbox) | `Cattle Sample herd: 293 animals · 326 records` | Same |
| Guinea Pig (checkbox) | `Guinea Pig Sample herd: 324 animals · 357 records` | Same |
| Chinchilla (checkbox) | `Chinchilla Sample herd: 293 animals · 325 records` | Same |
| Ferret (checkbox) | `Ferret Sample herd: 324 animals · 357 records` | Same |
| Alpaca (checkbox) | `Alpaca Sample herd: 324 animals · 358 records` | Same |
| Dog (checkbox) | `Dog Sample herd: 324 animals · 359 records` | Same |
| Cat (checkbox) | `Cat Sample herd: 324 animals · 359 records` | Same |

#### Getting Started — Step 3 Start

| Control (role) | Announces | Should announce |
| --- | --- | --- |
| Finish with sample herd (button) | `Finish with sample herd` | Same |
| Finish setup (button) | `Finish setup` | Same |
| Explore with a sample herd (radio) | `Explore with a sample herd RECOMMENDED Explore the app with demo records. You can remove them any time. 293 demo animals · 327 demo records across 1 species.` | Same |
| Add your first animal (radio) | `Add your first animal Your chosen species and nothing else. Add the animals you keep, one at a time. Nothing is preloaded.` | Same |
| Import my records (radio) | `Import my records Finish setup and open Import / Export to bring in a backup, a spreadsheet or another file.` | Same |

#### Home — All Species, `Willow Bend`

| Control (role) | Announces | Should announce |
| --- | --- | --- |
| Open All species Memo Pad (button) | `Open All species Memo Pad` | Same |
| Hide strip (button) | `Hide strip` | Same |
| Week Ahead toggle (button, expanded) | `Week Ahead — Next 7 Days Clear` | `Week Ahead — Next 7 Days` (see note) |
| Next 7 Days (button) | `Next 7 Days` | Same |
| Next 14 Days (button) | `Next 14 Days` | Same |
| Export calendar (.ICS) (0) (button) | `Export calendar (.ICS) (0)` | Same |
| Open Rabbit hub (button, card title) | `Open Rabbit hub` | Same |
| Open Hub (button, species card) | `Open Hub` | Same |
| Move Rabbit up (button) | `Move Rabbit up`; description `Move Rabbit up` | Same |
| Move Rabbit down (button) | `Move Rabbit down`; description `Move Rabbit down` | Same |
| Add Species (Configure Livestock & Prefix in Settings) (button) | `Add Species (Configure Livestock & Prefix in Settings)` | Same |
| Open Import / Export (button) | `Open Import / Export` | Same |

The tiles `Species 1`, `Gestations 0`, `Open Tasks 0` and `Startup` are static text, not controls. The `1`, `0`, `0` are not announced as controls.

#### Herd — empty, then one row

| Control (role) | Announces | Should announce |
| --- | --- | --- |
| Species: (combobox) | `Species:`; value `Rabbit` | Same |
| Herd status (combobox) | `Herd status`; options `Active (1)`, `Archived (0)`, `All` | Same |
| Sex (combobox) | `Sex`; options `Bucks (0)`, `Does (1)` | Same |
| Age (combobox) | `Age`; options `All ages`, `Adults (1)`, `Juniors (0)`, `Kits (0)` | Same |
| Sort herd list (combobox) | `Sort herd list`; options `Sort: Default Order`, `Sort: Conflicts First`, `Sort: Withdrawal Clear Date`, `Sort: Name (A–Z)`, `Sort: ID`, `Sort: Newest Birth Date`, `Sort: Breed (A–Z)` | Same |
| Herd breed view (combobox) | `Herd breed view`; options `Herd view: All breeds together`, `Herd view: One breed at a time` | Same |
| Bench (button) | `Bench` | Same |
| Search field (textbox) | `Search Rabbit by name, ID, registration, GC number, breed, variety` | Same |
| Add Rabbit (button) | `Add Rabbit` | Same |
| Select All Shown (1) (checkbox) | `Select All Shown (1)` | Same |
| Open Clover (button, animal row) | `Open Clover` | Same |
| Select Clover (checkbox, animal row) | `Select Clover` | Same |

The `C` avatar in the row is not a control and is not spoken.

#### Add Rabbit / Edit Clover dialog

| Control (role) | Announces | Should announce |
| --- | --- | --- |
| Dialog | `Add Rabbit` / `Edit Clover` | Same |
| Close modal (button) | `Close modal` | Same |
| Cancel (button) | `Cancel` | Same |
| Save Rabbit (button) | `Save Rabbit` | Same |
| Delete Animal (button, Edit only) | `Delete Animal` | Same |
| Go Back (button, no-breed prompt) | `Go Back` | Same |
| Save Anyway (button, no-breed prompt) | `Save Anyway` | Same |
| Animal Name * (textbox) | `Animal Name *` | Same |
| ID (textbox) | `ID` | Same |
| Herd Status (combobox) | `Herd Status`; options `Kit`, `Active`, `Junior`, `Retired`, `Archived`, `Sold`, `Deceased` | Same |
| Buck (button) | `Buck` | Same |
| Doe (button) | `Doe` | Same |
| Unknown (button) | `Unknown` | Same |
| + Choose photos (button) | `+ Choose photos` | Same |
| More details owner/cost/sale (DisclosureTriangle) | `More details (optional) — owner, cost and sale` | Same |
| More details genetics/registry/notes (DisclosureTriangle) | `More details (optional) — genetics, registry numbers and notes` | Same |
| Breed (combobox) | `Breed` | Same |
| Variety / Color (combobox) | `Variety / Color` | Same |
| Birth month (textbox) | `Birth month` | Same |
| Birth day (textbox) | `Birth day` | Same |
| Birth year (textbox) | `Birth year` | Same |
| Choose a birth date (button) | `Choose a birth date` | Same |
| Weight (textbox) | `Weight` | Same |
| Weight unit (combobox) | `Weight unit`; value `Pounds & Oz`; options `Pounds & Oz`, `Pounds # Oz (7#6)`, `Decimal Pounds`, `Kilograms (Metric)`, `Grams (Metric)` | Same |
| Sire (Buck) (combobox) | `Sire (Buck)` | Same |
| Dam (Doe) (combobox) | `Dam (Doe)` | Same |
| Registration # (textbox) | `Registration #` | Same |
| Breeder (textbox) | `Breeder` | Same |
| Owner (textbox) | `Owner` | Same |
| Memo Pad (textbox) | `Memo Pad` | Same |
| Owned (button) | `Owned` | Same |
| Reference (button) | `Reference` | Same |
| Outside (button) | `Outside` | Same |
| Archived checkbox (checkbox) | `Archived (storage box for records) Moves this animal's records to the Archived section` (full explanation follows) | Same |
| Needs review checkbox (checkbox) | `Needs review (finish record details) Shows a reminder on Home & Species Hub until you turn it off` (full explanation follows) | Same |
| Cull flag checkbox (checkbox) | `Cull flag — remove from breeding A flag on the animal. The animal leaves the working herd` (full explanation follows) | Same |

#### Clover's animal page and saved journal row

| Control (role) | Announces | Should announce |
| --- | --- | --- |
| Back (button) | `Back` | Same |
| Move to Archived (button) | `Move to Archived` | Same |
| Move Species (button) | `Move Species` | Same |
| Pedigree Tree (button) | `Pedigree Tree` | Same |
| Print or save PDF (button) | `Print or save PDF` | Same |
| Birth Certificate (button) | `Birth Certificate`; description `Print keepsake Birth Certificate (omits breeder contact & sale pricing)` | Same |
| Edit (button) | `Edit` | Same |
| + Add Photos (button) | `+ Add Photos` | Same |
| Photo drop button (button) | `Add 1 or multiple photos for Clover Drop images or tap to browse · Resized & compressed (~85–150 KB / photo)` | Same |
| Start a breeding (button) | `Start a breeding` | Same |
| Log weight or care (button) | `Log weight or care` | Same |
| Edit journal entry (button) | `Edit Weight Check entry from Dec 21, 2026` | Same |
| Delete journal entry (button) | `Delete Weight Check entry from Dec 21, 2026` | Same |

#### Log weight or care form, including every care type

| Control (role) | Announces | Should announce |
| --- | --- | --- |
| Care or weight log entry type (combobox) | `Care or weight log entry type`; value `Weight Check`; options `Weight Check`, `Palpation`, `Ultrasound`, `Health / Vet`, `Health Score / BCS`, `Grooming & Hoof`, `Journal Note` | Same |
| Entry date (textbox, native date input) | `Entry date`, value `2026-12-21` in Playwright ARIA snapshot | Same |
| Month Month (spinbutton, Chromium shadow sub-control) | `Month Month`, value `12` | `Month` (see note) |
| Day Day (spinbutton, Chromium shadow sub-control) | `Day Day`, value `21` | `Day` (see note) |
| Year Year (spinbutton, Chromium shadow sub-control) | `Year Year`, value `2026` | `Year` (see note) |
| Show date picker Show date picker (button, Chromium shadow sub-control) | `Show date picker Show date picker` | `Show date picker` (see note) |
| Weight (textbox) | `Weight` | Same |
| Weight unit (combobox) | `Weight unit`; options `Pounds & Oz`, `Pounds # Oz (7#6)`, `Decimal Pounds`, `Kilograms (Metric)`, `Grams (Metric)` | Same |
| Short note (optional) (textbox) | `Short note (optional)` | Same |
| More details (optional) (textbox) | `More details (optional)` | Same |
| Scan or palpation result (combobox, Palpation and Ultrasound) | `Scan or palpation result`; options `Not recorded`, `Positive (Pregnant)`, `Negative (Open)`, `Inconclusive / Recheck` | Same |
| Estimated offspring count (spinbutton, Palpation and Ultrasound) | `Estimated offspring count` | Same |
| Medication or vaccine name (textbox, Health / Vet) | `Medication or vaccine name` | Same |
| Dosage (textbox, Health / Vet) | `Dosage` | Same |
| Administration route (textbox with datalist, Health / Vet) | `Administration route`; suggestions `Oral`, `SubQ`, `IM`, `Topical`, `Ear / Drops` | Same |
| Withdrawal days (spinbutton, Health / Vet) | `Withdrawal days` | Same |
| Body condition score (spinbutton, Health Score / BCS) | `Body condition score`; description `1–9 scale: 1 = thin, 5 = ideal, 9 = obese` | Same |
| FAMACHA eye score (spinbutton, Health Score / BCS) | `FAMACHA eye score` | Same |
| Fecal egg count (EPG) (spinbutton, Health Score / BCS) | `Fecal egg count (EPG)` | Same |
| Cancel (button) | `Cancel` | Same |
| Save Entry (button) | `Save Entry` | Same |

`Grooming & Hoof` and `Journal Note` add no controls of their own. `Palpation` and `Ultrasound` show the same result select and offspring count. The datalist suggestions are typed-input suggestions, not focusable controls.

### Counts and landing

- **Totals:** 126 app controls and 4 Chromium date-field sub-controls recorded; 0 bad controls (0 bare-number, 0 single-letter, 0 empty-name, 0 punctuation-only).
- **Docs-only change:** this findings page plus index rows in `docs/agent/README.md` and `docs/README.md`, one line in `docs/agent/LIVE_DOCS.txt`, and one wire entry. No app code, copy, test, rule, gate, workflow or budget changed.
- **Main state at 2026-12-21 01:37 CST:** `origin/main` `00c570de65` had `build` check run conclusion `failure` (with `deploy` skipped), so `main` was not green and this branch was left unlanded for a later landing when `main` is green.
