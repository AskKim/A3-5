SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A new keeper's first ten minutes — every point where a keeper stops and asks a question

**Last-Edited Timestamp:** 2026-12-15

**Job:** Tier A item 7 of [`IDLE_WORK.md`](./state/IDLE_WORK.md) — "A new keeper's first ten minutes:
import, add, breed, weigh, print, export. Done when the file lists every point where a keeper would stop
and ask a question."

This page is the list. It is not a defect list, and the walk itself changed no code. Each entry says the
screen, the exact words on it, and what the keeper has to guess. An entry marked **walked** was seen on the
running dev preview on 2026-12-14. An entry marked **read** was taken from the code path named beside
it and was not seen on a screen.

**Build walked:** dev preview `https://askkim.github.io/A3-5/`, which reports itself in Settings as
`v0.1.0-alpha.3 · build VDDEgi84 · 51caf862 · built 2026-12-14 10:38`. Width 390 × 844. Chrome 158 on
macOS, in the chat's cloud browser. One fresh workspace, named `Pine Row Rabbitry`, one rabbit species.

## PART 1 — FOR HUMANS

A first-time keeper with a spreadsheet of five rabbits does six things: bring the herd in, add one
animal by hand, log a breeding, record a weight, print something, and take a backup out. All six can be
finished. **Forty-two places on the way make that keeper stop and guess.** Seven of them are not
guessable from the screen at all: a dead button, a silent share, a wrong address, a chart too small to
read, a stuck spinner, a breed the app invents, and a number that disagrees with the number under it.

| Step | Could a keeper finish it? | What it cost |
| --- | --- | --- |
| 1. Import a spreadsheet | Yes, in one go | 8 stops, three of them words a keeper cannot know |
| 2. Add one animal by hand | Yes | 7 stops, and the app picks a breed the keeper did not |
| 3. Log one breeding | Yes | 5 stops, all wording |
| 4. Record one weight | Yes, after one refusal | 4 stops, and the box refuses the shape the app prints |
| 5. Print a pedigree and a certificate | **No, not from the screen** | 7 stops, the worst one is a spinner that never stops |
| 6. Export a backup | Yes, two files | 5 stops, all "which one?" |

### Before step 1: setup

**S1 · Setup, step 1 of 3, the card headed `Device Setup Check`.**
The card opens expanded and takes the first phone screen. Its words: `Measured here: Desktop/Laptop ·
~16 GB browser RAM · 14 CPU threads · 4192 MB JS heap limit · Database lane: OPFS /db`, `Browser:
Chrome 158 · macOS · Chromium`, `Best available`, then `How to install here — Install from the address
bar`, `How to proceed — Connect a backup folder: Direct folder access lets the app write backups
straight into a folder you choose.`, and three buttons: `See All 4 Browser Paths`, `Image & Backup
Settings`, `See All 5 Tiers`.
The keeper guesses: **is any of this mine to decide, or is it a warning?** Nothing says "you can close
this", and the only word that acts on it is `Close`. *(walked)*

**S2 · Setup, step 1, above the name box.** The name box is below the card, so the first thing the
keeper reads is a memory reading and the first thing they are asked is `Name your workspace`.
The keeper guesses: **did the app already decide something about my phone?** The sentence under the
card, `Everything stays on this device. Nothing is uploaded, and no account is needed.`, is the answer
that matters, and it sits at the very top, above the hardware. *(walked)*

**S3 · Setup, step 2 of 3, `Choose your species`.** Each of the eleven rows carries a line like
`Rabbit — Sample herd: 293 animals · 327 records`. The sentence above says `Pick every species you keep.
Only the species you choose stay in your workspace, and each row shows the sample herd you can explore
if you ask for one.`
The keeper guesses: **"293 animals" is the size of a herd I am about to get, or an example I can look
at?** The number is the biggest thing on every row. *(walked)*

**S4 · Setup, step 3 of 3, `Choose how to start`.** The three choices, in this order and with these
words: `Explore with a sample herd — RECOMMENDED — Explore the app with demo records. You can remove
them any time. 293 demo animals · 327 demo records across 1 species.` / `Add your first animal — Your
chosen species and nothing else. Add the animals you keep, one at a time. Nothing is preloaded.` /
`Import my records — Finish setup and open Import / Export to bring in a backup, a HerdBoss export or
another file.`
The keeper guesses: **two things.** Why the demo herd is `RECOMMENDED` for a keeper who has a real herd;
and whether `Import my records` covers a spreadsheet from Everbreed or Evans, because the sentence
names `a backup, a HerdBoss export or another file` and nothing else. *(walked)*

**S5 · Setup, step 3, the primary button.** The button is `Finish setup` until a choice is made and
`Finish and open Import` after the third one. The three choices are radio rows, and the row is a click
target with no dot that a keeper recognises.
The keeper guesses: **whether the button does the same thing either way**, because the label changes
under the finger. *(walked)*

### Step 1: import

**I1 · Import / Export Hub, the page subtitle.** `Collaborate across multiple devices with zero-cloud
sync, safeguard your workspace with redundant system backups, restore or import pedigree files, and
export open formats.` Above it, `Offline-First Local Ownership · Engine: Local SQLite (WASM +
IndexedDB)`.
The keeper guesses: **what "zero-cloud sync" and "open formats" promise, and whether "Engine: Local
SQLite" means they must find a database file.** Neither word is used again anywhere a first-time keeper
goes. *(walked)*

**I2 · Import / Export Hub, the four counters under the title.** `Workspace Records 6 animals · 1
breeding / 1 species · 6 chores`, `Stored Photos 0 photos · 0 B — Preserved in .ZIP & full .JSON`,
`Local Backup Vault 4 snapshots / 1 OPFS · 3 IDB`, `Backup Status Backup Recommended / Last: Never
exported`.
The keeper guesses: **what `1 OPFS · 3 IDB` is.** It is the only place a keeper meets these four
letters, and it never says "copies of your herd". *(walked)*

**I3 · Import / Export Hub, section `2A · Native System Restore & Archive Merge`.** The sentence:
`Inspect and restore native .JSON, .ZIP (Complete or Photos-Only), or raw .SQLITE backups before
modifying local storage.` Then three buttons side by side: `Merge (.JSON / .ZIP)`, `Restore / Replace
(.JSON / .ZIP)`, `Load .SQLITE File`.
The keeper guesses: **whether a file from another program takes `Merge` or `Restore / Replace`.** The
word `native` is the only thing that separates the two doors, and a keeper's file is never native.
*(walked)*

**I4 · Import / Export Hub, section `2B · External Format Importers`, the `Source Platform` picker.**
The heading under it reads `External Platform Importer — Kintracs · ZooEasy · CSV · JSON`, and the
paragraph names five programs: `Imports Kintracs / ZooEasy / Hutch / Everbreed / CattleMax
multi-generation CSV/TSV/pipe spreadsheets (UTF-8, UTF-16, or Windows-1252) and generic JSON pedigrees.`
The picker itself offers one line: `Spreadsheet & JSON Pedigree Importer`.
The keeper guesses: **whether they must find their program in that list, and what happens if they
cannot.** The five names look like a menu; they are not one. *(walked)*

**I5 · Import / Export Hub, `2B`, the field `Default Species (Pick from list or type custom)`.** It is
empty on a first import, and the file the keeper holds already names the species in its own row.
The keeper guesses: **whether leaving it empty will put rabbits in the wrong species, or whether typing
here makes a new species.** *(walked)*

**I6 · Import / Export Hub, `2B`, after the file is staged.** The tray says `Isolated Species Detected:
Rabbit` and `We matched all 11 spreadsheet columns`, then `Adjust any column mapping below before
merging. Sample cell values are shown for each header.` Under that, `willow-lane-rabbits.csv 5 rows ·
11/11 mapped`, and eleven dropdowns of about forty fields each, each carrying the word `Matched` and a
line `Samples: Maple · Juniper · Clover`.
The keeper guesses: **whether "Adjust" is an instruction they must follow.** The page has just said it
matched everything; the next sentence tells them to adjust. *(walked)*

**I7 · Import / Export Hub, `2B`, the two lines above the merge button.** `Herd Lifecycle
Classification: 5 Active · 0 Non-Active / Archived`, then `Deceased, sold, retired, or ancestor-only
records are automatically tagged as Archived (retained for pedigrees, excluded from active workspace
tasks).` Then `Review Active / Archived (5)` and `Inspect ZIP Manifest & Detected Columns (1 tables)`.
The keeper guesses: **whether they must press `Review` first**, and why a spreadsheet is called a ZIP
manifest. `1 tables` is the app's own typo. *(walked)*

**Updated 2026-12-15 (commit `7fc07a4e6`):** the preview now says the same thing with the same
words on every line. The sample-herd round trip (export Rabbit CSV, re-upload same file) shows
`Sample data will be replaced: importing Rabbit will replace 327 sample Rabbit records (293 sample
animals plus 34 other sample records) with the 293 Rabbit animals from this file.`; the column
summary reads `All 41 columns are accounted for: 38 mapped, 3 rebuilt by the app.` and the table
line reads `293 rows · 41 columns: 38 mapped, 3 rebuilt by the app`; the lifecycle card reads
`Herd Lifecycle Classification: 293 animals · 11 active · 282 archived`; and the disclosure button
reads `Inspect CSV file & detected columns (1 table)`. Replace, enrich and nothing-new no longer
show together; the app's own roster export is recognised with `View 41 columns` and the one-press
`Import 293 Animals From This Export` action. Before/after screenshots at 390 × 844 and
1280 × 900 are in
[`import-preview-clarity-2026-12-15/`](./state/import-preview-clarity-2026-12-15).

**I8 · Import / Export Hub, `2B`, the merge button and what follows.** The button is `Merge 5 Animals &
0 Records Into Workspace`. The file's `Weight` column holds `8 lb 4 oz`, `9 lb 1 oz` and so on. The
toast afterwards reads `Spreadsheet & JSON Pedigree Importer import complete: 5 animals (6 parent
links), 0 breedings, 0 logs.`
The keeper guesses: **where the weights went.** The herd rows do show `8 lb 4 oz`, so the number landed
on the animal; the toast says `0 logs`, so the keeper has to decide whether the weight is a record or a
one-off value. The word `logs` is not on any screen the keeper has seen. *(walked; the count comes from
`src/hooks/workspaceStore/useBackupFileTransfers.ts:335`)*

### Step 2: add one animal by hand

**A1 · Herd, the first banner, on a fresh workspace.** `No external backup exported yet` / `Download a
complete .ZIP backup (Settings → Backups & Import) to safeguard your records, SQLite database, and
images.` with `Save to Vault`, `Open Backups`, `Snooze 24h`.
The keeper guesses: **which of the three makes the warning go away, and where `Settings → Backups &
Import` is.** There is no section with that name; Settings holds `Backup, Sync, Install & Shortcuts`.
`Save to Vault` sits inside the banner that says no backup exists, which reads as if saving to the vault
were the fix. *(walked)*

**A2 · Herd, the status row and the list.** `Active (6) Archived (0) Bucks (2) Does (4) Kits (0)
Juniors (0)`, then `Sort Herd Records / Sort: Default Order`, `Herd breed view: All breeds together`,
a button `Bench`, a button `Add Rabbit`, and `Select All Shown (6)`.
The keeper guesses: **what `Bench` is** (its tooltip, `Open fast sequential Bench entry mode (Shortcut:
K)`, is not on the phone), and **what `Kits` and `Juniors` count**, since the same animals already sit
in `Active`. *(walked)*

**A3 · Herd, every row, the last line.** A row reads `Cedar / CED-4 / Buck · New Zealand Red · Active ·
Hutch B2 / 5 lb 6 oz / COI 0.0% · 2/14`.
The keeper guesses: **what `COI` is and what `2/14` counts.** The animal page explains the first in a
long sentence and shows the second as `0/14 3-gen (0%)`, but the list the keeper works from explains
neither. *(walked)*

**A4 · Add Rabbit, the `Herd Status` row.** The choices are `Kit`, `Active`, `Junior`, `Retired`,
`Archived`, `Sold`, `Deceased`. `Active` is the default.
The keeper guesses: **which one to pick for an adult doe bought last week, and which one a 10-week-old
kit takes.** No line on the form says what separates `Kit`, `Junior` and `Active`; the herd counters
use the same three words as separate totals. *(walked)*

**A5 · Add Rabbit, the `Breed` box.** It is pre-filled with `New Zealand`, in a herd whose five imported
animals are all `New Zealand Red`. `Variety / Color` sits next to it, empty.
The keeper guesses: **whether `New Zealand` or `New Zealand Red` is their breed**, and whether leaving
the prefilled value is right. After saving, the herd shows both spellings, one row per spelling, and
`Herd view: One breed at a time` will split them. *(walked: the saved row reads `Doe · New Zealand ·
Active` next to `Buck · New Zealand Red · Active`)*

**A6 · Add Rabbit, the weight box.** The label is `Weight (decimal lbs)`, the placeholder is `e.g.
10.25`, and the unit picker beside it shows `lb#oz` selected, with `lbs / oz`, `lbs`, `kg`, `g` behind
it. `lb#oz` is not a unit a keeper has seen.
The keeper guesses: **whether to type `7.25`, `7#4` or `7 lb 4 oz`.** The screenshot shape in the label
and the value in the picker disagree. *(walked)*

**A7 · Add Rabbit, the two parent pickers.** `Sire (Buck)` lists `Unknown / Foundation Buck`, `Cedar
(CED-4)`, `Juniper (JUN-2)`; `Dam (Doe)` lists `Unknown / Foundation Doe`, `Clover (CLO-3)`, `Hazel
(HAZ-5)`, `Maple (MAP-1)`. The form also offers `Or type new` on the breeding page, not here.
The keeper guesses: **what `Foundation` means**, and whether an unknown parent should be left blank or
given the `Unknown / Foundation` row. `Show Legs Won` and `More details (optional) — genetics, registry
numbers and notes` ask for two more words a new keeper does not own. *(walked)*

### Step 3: breed

**B1 · Breeding, the form title.** `Rabbit Pairing & Cage-Side Logger`, then `Select or quick-type a
Buck and Doe to log the pairing and auto-schedule workspace tasks.` Beside each picker: `Or type new`.
Above the form, a button `Bring in kindling records (CSV)`.
The keeper guesses: **what "quick-type" will create** — a new animal, or a name on the pairing only —
because a first-time keeper with five animals does not want a sixth made by a typo. "Cage-Side Logger"
and "kindling" are two more words to learn on this screen alone. *(walked)*

**B2 · Breeding, the `Initial Status` picker.** The three choices are `Bred Today / Confirmed Fall-Offs`,
`Planned Pairing`, `Palpated / Confirmed Pregnant`.
The keeper guesses: **what a fall-off is, and what to pick when the doe was bred on Tuesday.** `Bred
Today` is a date claim, not a status word. *(walked)*

**B3 · Breeding, the chore preview.** Before the keeper commits, the page shows `Auto-cascade 6 Master
Task List chores (Expected Kindling: Jan 14, 2027)` and then six dated chores, from `Palpation Check`
to `Wean Kits`. After the save the toast says `Logged Juniper × Pine Row Thistle and cascaded 6 chores.`
The keeper guesses: **where those six chores now live** (a Tasks screen is never named), and what
`cascade` and `Master Task List` mean. *(walked)*

**B4 · Breeding, the ledger row after the save.** The toast reads `Logged Juniper × Pine Row Thistle`,
the ledger row reads `Pine Row Thistle × Juniper · Bred · COI 0.00%`, with `Bred Dec 14, 2026 · Due Jan
14, 2027`, a button `Log Kindling / Counts` and a button `Breeding Cert`.
The keeper guesses: **which name is the sire**, because the two lines print the pair in opposite order.
`COI 0.00%` has no explanation here at all. *(walked)*

**B5 · Breeding, the ledger filter row.** `All Statuses`, then `Planned`, `Bred`, `Palpated Positive`,
`Kindled`, `Weaned`, `Missed`.
The keeper guesses: **whether `Bred` and `Palpated Positive` are two states of one pregnancy or two
records.** A keeper with one pairing does not need six filter words before they have one. *(walked)*

### Step 4: weigh

**W1 · Animal page, the journal.** The section is `Weights, Show Legs & Care Journal (0)` with a button
`Growth Chart` and a button `Log Weight / Care`. Pressing it opens a strip of eight types: `Weight
Check`, `Show / Leg`, `Palpation`, `Ultrasound`, `Health / Vet`, `Health Score / BCS`, `Grooming &
Hoof`, `Journal Note`, plus a checkbox `Earned Official Show Leg (+1 leg)`.
The keeper guesses: **whether a plain weight is `Weight Check`** (it is the default, and nothing says
so), and what `BCS` and `Show / Leg` are. *(walked)*

**W2 · Animal page, `Log Weight / Care`, the weight box.** The box is labelled `Weight (lbs)`. Typing the
way the app prints the number, `7 lb 4 oz`, answers `Type pounds (0.42) or ounces (7 oz). Nothing saved.`
The keeper guesses: **which of the app's two shapes it wants.** The herd row, the animal header and the
certificate all print `7 lb 4 oz`; the box takes `7.25`. *(walked, 2026-12-14; the same refusal was
recorded as C2 on 2026-12-13 and is still open)*

**W3 · Animal page, `Log Weight / Care`, the rest of the form.** `Entry date` is pre-filled with today,
then `Short summary (e.g. 12-week cage weight)` and `Optional notes`.
The keeper guesses: **whether the summary replaces the type or adds to it.** The example is a sentence
about a cage weight, which reads as required even though it is not marked so. *(walked)*

**W4 · Animal page, after the save.** The toast is `Weight Check logged.`, the journal adds `7 lb 4 oz ·
Dec 14, 2026 · Weight Check`, and the big `Weight` figure above stays at the old value until it is
edited. There is no line saying which value is now current.
The keeper guesses: **whether the new weight replaced the old one.** *(walked; the header did in this
walk show the new number because it matched, so the question is not settled by this screen)*

### Step 5: print

**P1 · Animal page, the top buttons.** `Pedigree Tree .HTM / PDF`, `Birth Cert`, `Edit`.
The keeper guesses: **whether `Pedigree Tree` prints or downloads**, because its label is a file
extension, not an action. Pressing it opens the pedigree screen, not a print preview. *(walked)*

**P2 · Pedigree, the line under the subject picker.** `Wright COI: 0.00% (Outcross) · Known 3-Gen: 0/14
(0%)`, then `Incomplete pedigree (0/14 3-gen ancestors recorded) — 0.00% reflects missing ancestry.`
The keeper guesses: **whose name `Wright` is, and what `Outcross` means about their rabbit.** The page
explains the number and not the two words that qualify it. *(walked)*

**P3 · Pedigree, the ARBA readiness card.** `ARBA registration readiness — 15 3-gen nodes not filled`,
then `Subject (Pine Row Thistle): Missing variety / color · Missing date of birth · Incomplete 3-gen
lineage (0/14 ancestors)`, then `14 missing Gen 1–3 ancestor slots still empty below`, then
`ARBA Reg (15)` on the chart beside a `Reg!` badge.
The keeper guesses: **whether 15 or 14 is the number to fix.** The page says both within one screen.
*(walked)*

**P4 · Pedigree, the chart at phone width.** `Fit 35%`, `Pinch to zoom or use +/- buttons (20%–200%) ·
Drag inside chart to pan`, `Pine Row Thistle · 5-Gen (15/63 cards rendered)`, `Expand All Gen 4+`, `Dim
Unique`.
The keeper guesses: **whether this is the document**, because at 35% the tree is unreadable and eight
cards read `Unknown` with a `+6` beside each. `Dim Unique` is unexplained. *(walked; the same 34–35%
was measured on 2026-12-13 as R6 and is still open)*

**P5 · Pedigree, the export dialog — four doors.** The dialog is `5-Generation Pedigree — Pine Row
Thistle` with `Include Primary Photo (This Export)`, `34%`, `STYLE / Formal Certificate · Landscape ·
Classic Full Tree`, and four buttons: `Share .HTM`, `Download .HTM`, `Download .PDF`, `Print / Save
PDF`.
The keeper guesses: **which one to give a buyer and which one to print.** `Share` and `Download` name
the same file, `Download .PDF` and `Print / Save PDF` name the same document, and `STYLE` offers one
line with no picker. *(walked)*

**P6 · Pedigree, `Print / Save PDF`.** Pressing it does not print. The dialog answers: `This embedded
preview frame blocked the system print dialog. Use Download .HTM (or Share) to open the file in
Chrome/Safari and print or save as PDF.` and offers `Share .HTM` and `Download .HTM`.
The keeper guesses: **what an "embedded preview frame" is**, and why the app cannot print its own page.
In this walk the app was opened directly in a browser tab, so the app's own frame detection is what
blocked it — see PART 2. *(walked, in this browser)*

**P7 · Certificate, `Birth Cert` from the animal page.** The dialog is `Pet Birth Certificate — Pine Row
Thistle`, with the same four buttons and `Privacy mode: Breeder contact info & pricing omitted.`
After `Share .HTM` is pressed, the button turns into `Sharing...` with a spinner, and `Download .HTM`
and `Download .PDF` go grey. On this machine nothing else happened: no share sheet, no file, no
sentence. Both downloads were still grey ten seconds later, so the keeper could not make a certificate
at all from this dialog. Reloading the page and pressing `Download .PDF` first gave
`birth-certificate-pine-row-thistle.pdf` (4,153 bytes) at once.
The keeper guesses: **what went wrong, and how to get out** — nothing on the panel offers a way back.
*(walked)*

**P8 · Import / Export Hub, the button `Printable Reports`.** It is the only word "report" on the hub,
next to `Workspace Settings`. Pressing it opens the Home screen. There is no reports screen and no
sentence saying so.
The keeper guesses: **whether they missed the button or the app did.** Read from code: the button calls
`onOpenReports` → `navigateToReports` → `navigate('reports')`
(`src/components/importExportHubStoreProps.ts:92`, `src/components/routes/importExport.tsx:81`), and
`reports: 'hidden'` in `src/app/moduleHiderIds.ts:180`, so the route is not in this build and the
navigation falls through to Home. *(walked: the click landed on `/`)*

### Step 6: export

**E1 · Import / Export Hub, `01 · System Backup`.** The section opens `Download self-contained system
archives (.ZIP, .JSON, .CSV, or raw .SQLITE) and manage redundant…`, and the buttons are `Complete
Archive (.ZIP)`, `Timestamped Full Backup (.JSON)`, `Herd Records Spreadsheet (.CSV)`, `Photos Folder
Archive (0) (.ZIP)`, `Verified Pre-Upgrade Snapshot`, `Connect Backup Sync Folder`, `Save Snapshot to
Vault Now`.
The keeper guesses: **which of the first two is "the backup"**, and whether a vault snapshot or the sync
folder already counts as one. Four different words — archive, backup, snapshot, sync — name four
different files here. *(walked)*

**E2 · Any screen, the banner before the first export.** `No external backup exported yet — Download a
complete .ZIP backup (Settings → Backups & Import)…` names the ZIP.
The keeper guesses: **whether the ZIP or the JSON is the one to keep**, because step 1 on the hub puts
them side by side and this banner picks one without saying why. *(walked)*

**E3 · Import / Export Hub, after `Timestamped Full Backup (.JSON)`.** A file downloads
(`pedigree-full-backup-2026-12-14-133127.json`, 17,216 bytes), `Local Backup Vault` goes from `2
snapshots` to `4 snapshots / 1 OPFS · 3 IDB`, and `Backup Status` turns from `Backup Recommended /
Last: Never exported` to `Protected & Current / Last: Dec 14, 2026, 1:31 PM (.JSON)`.
The keeper guesses: **whether the download worked and where the file is**, because no toast appears on
this path; only two counters and a status line change. *(walked)*

**E4 · Import / Export Hub, after `Complete Archive (.ZIP)`.** `pedigree-archive-2026-12-14-133143.zip`
downloads, and `Backup Status` now reads `Last: … (.ZIP)`. The vault count does not move.
The keeper guesses: **whether the archive and the full backup are two backups or two copies of one**,
because the status line shows only the newest, and the vault count follows the JSON only. *(walked)*

**E5 · Home, then the hub, on the way back.** Home reads `Pre-alpha: Use at your own risk — always back
up your data before upgrading or deleting records.`, and the way into the hub is `Open Import / Export
Hub (Backups, Restore & Sync)`.
The keeper guesses: **whether the app is safe to put a real herd into today.** That sentence is the
first thing Home says after setup, and it is the only place the word `Pre-alpha` appears. *(walked)*

### The one screen a keeper should never meet in the first ten minutes

**X1 · Startup Recovery Guard.** Seen once, after this walk reloaded the app quickly several times:
`Crash-Loop Protection Activated` / `The Free Pedigree Project detected 3 interrupted startups within
60 seconds and cleared cached Service Worker scripts automatically to break any reload loop.` / `Your
offline IndexedDB herd records and photos remain safely intact.` / `Next step: Reload now, or open
?emergency_reset=true anytime you need a clean cache reset.` with one button `Reload Clean App`.
The keeper guesses: **whether their herd is still there.** The page says it is, in the second sentence,
and the first sentence is a crash. This screen was caused by the walk's own quick reloads, not by a
keeper step; it is listed because a first-time keeper who reloads three times while learning the app
will meet it. *(walked)*

### What a keeper can finish

- The spreadsheet went in in one action: `Merge 5 Animals & 0 Records Into Workspace` →
  `Spreadsheet & JSON Pedigree Importer import complete: 5 animals (6 parent links), 0 breedings, 0
  logs.` Six animals, six parent links, weights on the rows.
- One animal by hand: `Pine Row Thistle (THI-6) saved.` The counters moved to `Active (6) · Does (4)`.
- One breeding: `Logged Juniper × Pine Row Thistle and cascaded 6 chores.` The ledger shows
  `Bred Dec 14, 2026 · Due Jan 14, 2027`.
- One weight: `Weight Check logged.` The journal shows `7 lb 4 oz · Dec 14, 2026 · Weight Check`.
- One certificate: `birth-certificate-pine-row-thistle.pdf`, 4,153 bytes, once the dialog was fresh.
- Two exports: `pedigree-full-backup-2026-12-14-133127.json` (17,216 bytes) and
  `pedigree-archive-2026-12-14-133143.zip`.

Nothing on this walk was fixed on the day. F10-1 was fixed afterwards, in its own change, and PART 2 says
which check proves it.

## PART 2 — FOR AI / DEVELOPERS

### Build, method and what is and is not a fact here

- **Origin walked:** the public dev preview `https://askkim.github.io/A3-5/`, not a local `dist/`
  build. Its own stamp, read in Settings, is `v0.1.0-alpha.3 · build VDDEgi84 · 51caf862 · built
  2026-12-14 10:38 · up to date`. Record that stamp or a later reader cannot tell which code the words
  came from.
- **Width:** 390 × 844 for every quote below. `document.documentElement.scrollWidth` was 380 against
  `innerWidth` 390 on the setup card, the import hub, the herd, the animal page, the breeding screen,
  the pedigree screen and the settings page, so nothing pushed the page sideways.
- **Browser:** Chrome 158 on macOS through the chat's cloud browser, one tab. `navigator.share` exists
  there (`typeof navigator.share === 'function'`), which is why the app offered `Share .HTM` at all.
- **Fresh workspace:** setup with the name `Pine Row Rabbitry`, one species (`Rabbit`), `Import my
  records`. No storage was wiped by hand; the browser profile was new to this walk, so the workspace
  started empty.
- **Files used:** `docs/fixtures/import-samples/willow-lane-rabbits.csv` only. It is a file this repo
  wrote, not a real Everbreed or Evans export.
- **Downloads:** `URL.createObjectURL` was wrapped on the page, so each size is the `Blob` the app
  handed the browser, and the filename is the browser's own suggested name.
- **Not a keeper fact:** X1 (`Startup Recovery Guard`) appeared after the walk's own rapid navigations.
  It is listed because the trigger is three reloads in 60 seconds, which a first-time keeper can do.
- **Not a keeper fact:** P6 (`This embedded preview frame blocked the system print dialog`). The app
  was opened in a tab, so the app's frame check is what fired. The print path itself — the window's own
  print dialog and the paper result — was not seen at all.

### The five code paths behind the entries that were read, not walked

1. **P8, the dead `Printable Reports` door.** `HubHeader` renders the button only when `onOpenReports`
   is passed (`src/components/hub/HubHeader.tsx:91-99`); `importExportHubStoreProps.ts:92` binds it to
   `navigateToReports`; `src/components/routes/importExport.tsx:81` makes that `navigate('reports')`;
   and `src/app/moduleHiderIds.ts:180` holds `reports: 'hidden'`. The route table still names it
   (`src/components/routes/index.tsx:90`), so nothing errors: the navigation just lands on Home. A
   keeper loses the only reports door and gets no sentence.
2. **I8, `0 logs` beside weights that arrived.** The toast is built in
   `src/hooks/workspaceStore/useBackupFileTransfers.ts:335`:
   `${preview.platformName} import complete: ${resolvedAnimals.length} animals (${parentLinksResolved}
   parent links), ${breedings.length} breedings, ${careLogs.length} logs`. The spreadsheet's `Weight`
   column becomes the animal's weight, not a `careLog`, so `0 logs` is true and the keeper's weights are
   still there. The word `logs` is never shown to the keeper on any screen.
3. **W2, the weight box.** The refusal sentence `Type pounds (0.42) or ounces (7 oz). Nothing saved.`
   belongs to a parser that is right; the label, placeholder and unit picker around it are not. The
   earlier walk filed this as C2 on 2026-12-13 and it is unchanged on 51caf862.
4. **P7, the stuck `Sharing...`.** `src/components/print-preview/PreviewToolbar.tsx:163-173` renders
   `Sharing...` while `fileActionBusy === 'share'`, and both download buttons take
   `disabled={fileActionBusy !== null}` (`PreviewToolbar.tsx:166`, `PreviewNotices.tsx:166`). If the
   share promise never settles — as here, where the browser exposes `navigator.share` and the share of a
   local file does not complete — the busy flag never clears and every other door in the dialog stays
   shut. The screen-reader-only line `Native file sharing is unavailable in this browser — use Download
   .HTM instead.` (`PreviewToolbar.tsx:170-173`) is the reason a sighted keeper never sees.
5. **A3, the unlabelled `COI 0.0% · 2/14`.** The second figure is `known3Gen/max3Gen` from the same
   completeness value the pedigree screen prints as `Known 3-Gen: 0/14 (0%)`
   (`src/components/pedigree/PedigreeControlsPanel.tsx:145`). The herd row prints the number without the
   label.

### The forty-two points, by count, so the list can be checked

Setup 5 (S1–S5) · import 8 (I1–I8) · add 7 (A1–A7) · breed 5 (B1–B5) · weigh 4 (W1–W4) · print 8
(P1–P8) · export 5 (E1–E5) · recovery 1 (X1, trigger named). Forty-two keeper points, plus X1 which is
this walk's own artifact.

### What this walk did not do

- **No real print.** The system print dialog never opened (P6), so nothing here says what one sheet of
  paper holds, whether the tree fits in landscape, or how many pages a 5-generation chart makes. Tier A
  item 3 owns that measurement.
- **No restore.** `Merge (.JSON / .ZIP)` and `Restore / Replace (.JSON / .ZIP)` were read and not
  pressed: both would write over the only workspace this walk had. The restore sentences and the
  pre-write counts belong to `docs/agent/findings/RESTORE_ONTO_A_WORKSPACE.md`.
- **No second device, no phone.** A desktop-class browser at phone width is not a phone; the touch
  paths, the share sheet and the OS print dialog are unproven.
- **No Evans or Everbreed file.** The CSV only. The Evans pointer that 2026-12-13 recorded as D1 is no
  longer on `2B` in this build — the section now names Kintracs / ZooEasy / Hutch / Everbreed /
  CattleMax and offers one importer — so D1 is closed by wording, not by a reader.
- **No litter, no kindling, no show legs.** `Log Kindling / Counts` was not opened. C3, C4 and R8 from
  2026-12-13 are neither confirmed nor contradicted here.
- **No network cut.** That is item 8.

### Named findings, none fixed here

Each wants its own chat and its own failing check before a fix. Ids are this page's own.

| Id | Screen | The defect | Where it comes from |
| --- | --- | --- | --- |
| F10-1 | Import / Export Hub | `Printable Reports` lands on Home; `reports: 'hidden'` with no explanation. **FIXED 2026-12-14** — the door left with the module; see *F10-1, fixed* below | Walked click + `moduleHiderIds.ts:180` |
| F10-2 | Certificate / pedigree dialog | `Share .HTM` leaves `Sharing...` forever and disables both downloads | Walked; `PreviewToolbar.tsx:163-173` |
| F10-3 | Herd banner, and the hub | `Settings → Backups & Import` does not exist; the section is `Backup, Sync, Install & Shortcuts` | Walked; also W2 finding 14 on 2026-12-13 |
| F10-4 | Add Rabbit | `Breed` defaults to `New Zealand` in a herd that imports `New Zealand Red`; two spellings, one herd | Walked, saved row |
| F10-5 | Pedigree | `15 3-gen nodes not filled` and `14 missing Gen 1–3 ancestor slots` on one screen | Walked |
| F10-6 | Pedigree, both dialogs | `Download .PDF` and `Print / Save PDF` are two doors to one document, `Share .HTM` and `Download .HTM` to another | Walked |
| F10-7 | Import feedback | `0 logs` in the toast while the weights landed on the animals | Walked + `useBackupFileTransfers.ts:335` |

Still open from 2026-12-13 and re-seen today: C2 (the weight box refuses `7 lb 4 oz`; now W2), R6 (the
chart at 34–35% at phone width; now P4), R2 (`Device Setup Check` above the name box; now S1).

### F10-1, fixed after the walk

Kim's rule, 2026-12-14, in her words: a module owns its buttons, its doors and its text; a door to a
hidden module must leave with it, and a genuinely shared door must change its words when the module it
names is off. `reports` is `'hidden'`, and the hub still printed `Printable Reports`.

- **The check, written first:** `src/components/__tests__/hiddenModuleDoors.render.test.tsx` renders
the real Import / Export Hub at the keeper build's own `MODULE_STATUS` and fails while any button on it
names a hidden module. On the old tree it printed
`AssertionError: expected [ 'Printable Reports' ] to deeply equal []`.
- **The fix:** the door is now its own component, `src/components/hub/PrintableReportsButton.tsx`, so
it can leave the build the way every other owned panel does. `MODULE_MOUNTED_PANELS.reports` stubs it
to `() => null` in a keeper build, and `HubHeader` wraps it in `ModuleOwned moduleId="reports"`, which
drops it at runtime in `npm run dev` and in the tests. The screen is not switched on.
- **The proof:** the same check passes; `npm run build` then `grep -rl "Printable Reports" dist` finds
nothing, so the words left the build and not only the DOM; `npm run verify:hidden-omission` passes. On
the built app at 390 × 844 and 1280 × 900 the header reads `Workspace Settings` alone, with no sideways
scroll, and the two screenshots are in
[`proof/2026-12-14-printable-reports-door/`](./proof/2026-12-14-printable-reports-door/).
