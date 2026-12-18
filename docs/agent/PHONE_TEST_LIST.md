SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The phone test list: Storage Stress on a real phone

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This page is for the person holding the phone, not for a developer. One phone, one step at a time.
Write a few words after each step. A step that fails is the useful find, so do not try to fix it.

### What you need

- The phone you are testing. Start with the tightest one you have.
- A second phone or a computer. Steps 4 and 5 are easier with one, and step 4 needs it.
- A pen and this page, or a notes app.
- About two hours for two phones, most of it waiting: each phone is run twice (see the next section).

### Two states on every phone

Each phone is tested in two states, and both are worth the time:

- **State A — the browser only.** Open the link in the phone's own browser and use the app there.
  Nothing is installed.
- **State B — installed.** Add the app to the home screen, then open it from that icon.

Today there are two phones, so there are four passes in all. Tick each pass when it is done:

| Phone | State A: the browser, nothing installed | State B: installed, opened from the icon |
| --- | --- | --- |
| iPhone · Safari | ☐ | ☐ |
| Android · Chrome | ☐ | ☐ |

Every step from 2 to 10 is done once in state A and once in state B. Write the two answers side by
side, and tick the two boxes each step carries. If a step fails in one state only, write down which
state it was and carry on in the other: a failure in one state is a useful find, and it does not
cancel the other pass.

**The two states may not share data.** A workspace made in the browser may not appear in the
installed app, and the other way round. That depends on the phone and the browser, so do not assume
either way. Step 1B asks you to write down what you see.

### Short chain on the Galaxy A16 — 2026-12-15

**Done.** Kim ran the short chain on the Galaxy A16 on 2026-12-15 and reported it fully done:

- ☑ Open the app
- ☑ Add a sire and a dam
- ☑ Log a breeding
- ☑ Read Bred and Due on the calendar
- ☑ Add kits with both parents
- ☑ Check a kit's pedigree
- ☑ Close and reopen the app
- ☑ Confirm it all survived

State for this pass (A or B): not recorded. Browser: not recorded. The build: not recorded.
Time taken: not recorded.

This is not a Storage Stress pass: the short chain did not run steps 1A to 10 below, so the four
pass boxes and every step box on this page stay empty. On the iPhone 15 a different set of checks
ran on 2026-12-15 after the overnight patch made it stable; the detail is Bea's record and is not in
the repo yet, so no iPhone box is ticked.

### Write this down first

Phone and browser: iPhone · Safari / Android · Chrome: ....................

State for this pass: A (browser, nothing installed) / B (installed): ....................

The build: open Admin, read the date line at the bottom of that page: ..........................

Date and who tested: ................................................

### Two words you will see

- **Admin** — the room with the tools. Open `Settings` from the bar at the bottom of the app,
  scroll to `QUICK LAUNCHERS & SYSTEM TOOLS`, and tap `Admin`. An address with `?route=admin` on
  the end opens the first screen instead and says the link cannot be opened on its own: use the
  Settings route, not the address.
- **Storage Stress** — a card on the Admin page. Tap it. Every step below happens on that page.

The page writes fake rabbits into their own species, called `Storage Stress`. Every row it makes has
an id that starts with `stress-`. Clear removes only those rows. Your own records are never touched
by Clear.

### Tonight's four known defects

All four defects are fixed in the build the link serves today, so every step that touches one is
`safe`. That includes step 8, the two-tab late save: the app warns the second tab instead of
replacing the first tab's edit. You still run each step: the run checks the fix on a real phone,
which no developer test can do. Write down what you see. If a step shows the old behaviour, say
which number it is, because that means an older build is on the phone.

1. **A weight typed in kg reads back as lb.** Step 10.
2. **An export loses the carrier flags, so they drop on a round trip.** Step 5.
3. **An import of rows the phone already has says nothing.** Steps 5 and 9.
4. **Two tabs on the same animal lose the earlier save without a word.** Step 8.

The build the public preview serves today was made on 2026-12-15 at 01:05 GMT, from tip `6a825bf7`,
entry `index-CHZUE22G.js`, and it holds all four fixes. The two-tab late save landed in two steps:
`ccf92ccb7` compares a one-click save with the newer record, and `73944561a` gives the save a stale
tab's pre-write copy as its merge base, so it keeps both edits or refuses with a warning.

All twelve rows are safe on the build the link serves today: 1A, 1B, 2, 3, 4, 5, 6, 7, 8, 9, 10 and 11.
The marks hold in both states, the browser and the installed app.

Read this before you start:

| Step | Run it in | Changes what is on the phone? | Needs a second device or a desktop? | Safe before tonight's fixes? |
| --- | --- | --- | --- | --- |
| 1A. First open in the browser | `A` only | no | no | `safe` |
| 1B. Add to Home screen, open from the icon | `B` only | no | no | `safe` |
| First run. Setup from a clean workspace, start to next step | `A` only | **yes, it creates the workspace** | no | `safe` |
| 2. Find the edge | `A` + `B` | yes, writes a lot and may crash the app | no | `safe` |
| 3. The four sizes | `A` + `B` | yes | no | `safe` |
| 4. Reload and time it | `A` + `B` | no | **yes**, for the stopwatch | `safe` |
| 5. A carrier flag out and back, then the bloat export | `A` + `B` | **yes, it replaces the workspace** | yes, to keep the file safe | `safe` |
| 6. Clear the marked rows | `A` + `B` | yes, deletes the stress rows | no | `safe` |
| 7. Airplane mode | `A` + `B` | no | no | `safe` |
| 8. Two tabs | `A` + `B` | yes, the later save keeps your typing and says so | no | `safe` |
| 9. The same file in twice | `A` + `B` | **yes, it replaces the workspace** | no | `safe` |
| 10. A weight in kg | `A` + `B` | yes, adds a weight | no | `safe` |
| 11. Weight units, dot and # | `A` + `B` | yes, changes the main unit and adds a rabbit | no | `safe` |
| Quick check. Admin Quick Add (Admin-enabled build) | `A` + `B` | yes, adds and clears test rabbits | no | `safe` |
| Quick check. A no-breed rabbit in the Herd breed filter | `A` + `B` | no | no | `safe` |
| Quick check. Connect Google Calendar, then check no Cloud Sync error | `A` + `B` | no | no | `safe` |

Do the steps in the order below. Step 1A first, because nothing else works if the app does not open
in the browser. Step 1B next, because the installed app is the other half of every phone. Step 2
after that, because it is the step most likely to stop the run, and it saves you the rest. Steps 9
and 10 are last because they were added last, so every number before them stayed the same.

Steps 2 to 10 are done twice, once per state. Start with state A on a phone, then do state B on the
same phone, then move to the next phone. If a step fails in one state, write which state and keep
going in the other.

---

### Step 1A — The first open, in the browser, with nothing installed

Do this with nothing added to the home screen. This is state A.

**What to press**

1. Open the link Kim gave you in the phone's own browser: Safari on the iPhone, Chrome on Android.
2. Stay in the browser. Do not install anything yet.

**What should happen**

- Three short setup screens, in this order: `Getting Started · Step 1 of 3` with a `Name` field,
  `Choose your species`, `Choose how to start`.
- Type any name, keep `Rabbit`, tap `Add your first animal`, then tap `Finish setup`.
- You land on your workspace. A bar at the bottom shows `All Species`, `Dashboard`, `Herd`,
  `Breeding`, `Pedigree`, and `Settings` is at the top.
- The address bar is still at the top, because this is a tab and not an installed app. That is
  correct for this step.

**If it does not, write down**

- Whether the link opened at all, and what the screen said if it did not.
- The exact words on any blank or stuck setup screen.
- How many seconds the first screen took. Count in your head: "one, two, three".

**What to write down**

Seconds to the first screen: ..............  Bottom bar present: yes / no

Address bar still showing: yes / no

---

### First run — the new-user setup walk

A plain walk of setup from a clean workspace. If the app already opens on Home, clear the app's
site data in the browser settings first (or use a private window), then open the link again.

**What to press**

1. On step 1, check the screen says `GETTING STARTED · STEP 1 OF 3` and `Welcome to The Free
   Pedigree Project`. Type any name in `Name`. Notice there is no `Settings` button and no bottom
   bar (`All Species`, `Dashboard`, `Herd`, `Breeding`, `Pedigree`) on this screen or on steps 2
   and 3.
2. Tap `Continue`. Step 2 says `Choose your species` and its top-right button says `Keep Rabbit`.
   The step bar says `2. Species`. Tap `Continue`.
3. Step 3 says `Choose how to start`, the step bar says `3. Start`, and the top-right button says
   `Finish with sample herd`. Check `Finish setup` is visible without scrolling. Tap `Finish
   setup`.
4. You land on Home: `Workspace ready — sample herds loaded for Rabbit.` The bottom bar and
   `Settings` are back. Tap `Open Rabbit herd`; the herd screen opens.
5. Now do the empty path: clear site data again, reload, type any name, tap `Continue`, tap
   `Keep Rabbit`, pick `Add your first animal`, then tap `Finish setup`. Home shows the heading
   `Start your herd` and one `Register your first animal` button. Tap that button; it opens the
   Herd screen with the Add Rabbit dialog.
6. Now check the welcome-back panel: clear site data again, reload, tap `Been here before?`, then
   `I have a backup file`. The panel says `Load a backup file` and the button says `Finish and open
   Import`. Do not press it unless you want to leave setup: it finishes setup and opens the Import
   / Export hub, not a file picker. Tap `I'm new — set me up` to stay in setup.
7. Clear site data once more and reload: step 1 setup comes back.

**What should happen**

- No welcome title, intro, clear-data notice or `Been here before?` shows on steps 2 and 3.
- `Finish setup` is on the first screen of step 3 at phone size.
- No bottom bar and no `Settings` button while setup is on screen; both come back on Home.
- Both finish paths land somewhere useful with one clear next step.

**If it does not, write down**

- Which step, the exact words on the button you tapped, and what the next screen said.
- If the bottom bar or `Settings` showed during setup, or did not come back on Home.
- If `Finish setup` was off the screen and you had to scroll to find it.

**What to write down**

Step 3 `Finish setup` visible without scrolling: yes / no  Nav and `Settings` hidden during setup: yes / no

Empty Home heading and button: ..............................

Backup file button words: ..............................

Setup came back after clear and reload: yes / no

---

### Step 1B — Add to Home screen, and open it from the icon

This is state B. Do it on the same phone, after 1A.

**What to press**

1. Open the browser menu and tap `Add to Home screen` (Android) or `Add to Home Screen` (iPhone).
2. Close the browser. Open the app from the new icon on the home screen.
3. Look at what the app shows: your workspace from 1A, or the setup screens again.

**What should happen**

- The app opens with no address bar, so it is the installed app and not a tab.
- The workspace you made in 1A is there, or you can say plainly that it is not.

**If it does not, write down**

- Whether `Add to Home screen` was there at all, or missing.
- Whether the app opened with an address bar still showing.
- The exact words on any blank or stuck setup screen.
- How many seconds the first screen took.

**What to write down**

Remembered the workspace from 1A: yes / no

Address bar still showing: yes / no  Seconds to the first screen: ..............

---

### Step 2 — Find where this phone stops (the main event)


**What to press**

1. `Settings` → `Admin` → `Storage Stress`. Above the size buttons there is a line starting with
   `Tier`. Write that whole line down now.
2. Tap `Find the edge`. A question appears. Tap `Yes, find the edge`.
3. Wait. The page writes a batch, then a bigger one, then a bigger one. The run now has 13 batches,
   from 200 to 25,973 animals. The line above the bar says how many rows it has written and how long
   it has taken. This can take several minutes on a phone, and the phone may get warm. Leave the
   screen on and let it run.

**What should happen**

- It stops by itself when the phone cannot take more. A panel appears headed
  `Where this phone stopped`, and its first line reads like
  `Refused at 9,481 rows, in the 2,280-animal batch.`
- It also stops at the tool's own cap: `100,000 rows or 2.0 GiB written by the run, whichever comes
  first` (2 GB). If the cap stops it first, the panel is headed `The tool stopped at its cap` and its
  first line reads `Stopped at the tool's cap; this phone did not refuse.` Write down which panel
  appeared.
- If the phone is big and holds every batch (all 13 batches, 93,031 rows) and never reaches the
  cap, the panel instead reads `This phone held every batch`.
- The first ten batches are unchanged: batch 10 is 7,695 animals and 9,236 rows, and the ten add up
  to 27,231 rows. On 2026-12-15 Kim's Galaxy A16 in Chrome, on the preview build from tip `6a825bf7`,
  held all ten: 27,231 rows, 123.2 seconds, 1.3 GiB written by the run, and 170 MB used by the app.
  It did not refuse. This build pushes it on past batch 10.
- The new batches are: batch 11, 11,543 animals and 13,852 rows; batch 12, 17,315 animals and
  20,780 rows; batch 13, 25,973 animals and 31,168 rows. All 13 batches add up to 93,031 rows. A
  phone can refuse or reach the cap at any of these batches, so the row count can be anywhere from
  27,231 up to 93,031.
- Either way the panel names: the rows, the batch, the batches done, the seconds, the bytes this run
  wrote, and the space the app uses in this browser.
- A refused batch can already have written its species row, animals and litters before its photo
  write fails. The first line counts the completed batches; `Rows marked for Clear`, the card and
  Clear also count those already-written rows, each row once, and never count an unwritten photo.
- The bytes this run wrote is much larger than the space the rows take, and it changes from run to
  run on the same phone: here it read 1.3 GiB on one run and 6.2 GiB on the next. Write it down, but
  do not compare it between phones. The rows at the refusal or cap and the rows per second are the
  figures to compare.

**If it does not, write down**

- The row count and the time on the progress line at the moment the screen froze, went white, or the
  app closed.
- Reopen the app if it closed. Above the size buttons a panel headed `Last run` says how far it got
  and whether it was cut off. Write that panel word for word.
- Then carry on with step 3.

**What to write down**

Pass A (browser): ☐   Pass B (installed): ☐

Row count at the refusal: .........................  Batch: .......................

Bytes this run wrote: .......................  Seconds: .......................

---

### Step 3 — The four sizes, one after another

Do these in order: Small, Medium, Large, Detonate. Clear between them.

**What to press**

1. Tap `Clear the marked rows`, then tap `Yes, remove … rows`. Wait for the `Cleared` panel.
2. Tap `Small`. Wait for `Finished: Small`. Write its first line (`361 rows in 4.2 seconds` or
   similar) and its `rows per second` line.
3. Clear again. Do the same for `Medium`, then `Large`.
4. Tap `Detonate`, then `Yes, write Detonate`. This one can take a minute and the app may stop
   answering. That is the measurement, not a fault.

**What should happen**

- Each run ends with `Finished: <Size>` and the first line naming rows in seconds.
- The panel also names the space this app uses and the bytes this run wrote.
- Clear says `Cleared`, then the rows it removed and the space it freed.

**If it does not, write down**

- A panel that reads `Not started.` means it refused before writing anything. Copy the whole
  sentence, then skip the bigger sizes: they need more room than the one that just refused.
- A panel headed `Failed:` means the write was refused part-way. Copy its heading and its message,
  then Clear and try the next size down.
- If the app closes, reopen it and write the `Last run` panel.

**What to write down**

Pass A (browser): ☐   Pass B (installed): ☐

| Size | First line of the report | Rows per second | Cleared: rows and space |
| --- | --- | --- | --- |
| Small | | | |
| Medium | | | |
| Large | | | |
| Detonate | | | |

---

### Step 4 — Reload straight after a run, and time the first screen

This is the number a keeper really feels: not how long a write took, but how long the app takes to
show the herd once a lot of data is on the phone. The page cannot measure it, because the page is not
on the screen while the app opens. So you time it.

**What you need:** a second phone or a computer, for the stopwatch.

**What to press**

1. Do this straight after `Large` or `Detonate`, before you press Clear.
2. Start the stopwatch on the second device.
3. On the test phone, reload the page: pull down on the screen, or tap the browser's reload.
4. Stop the stopwatch when the herd list shows animal names. If the app opens on another screen, tap
   `Herd` first and stop when the names appear.

**What should happen**

- The app opens by itself. It does not show the setup screens again.
- The herd list holds the stress animals, and `Active (…)` counts them.

**If it does not, write down**

- Whether the screen stayed white, showed an error page, showed the setup screens again, or opened
  with an empty herd. Write the exact heading.
- If it opened, the two times: to the first screen, and to the herd list with names.

**What to write down**

Pass A (browser): ☐   Pass B (installed): ☐

Seconds to the first screen: ..............  Seconds to the herd list: ...............

---

### Step 5 — A carrier flag out and back, then the bloat export

**This step replaces what is on the phone.** Both halves restore a file over the workspace, so use a
test phone, never a phone with your own records. The app makes its own safety copy first and says so
on the page.

**First, 5A — the real carrier-flag round trip**

The bloat export holds only stress rabbits, so it carries no carrier flag. The app's own whole
workspace backup does hold every flag, so this half uses that file, out and back.

**What to press**

1. Tap `All Species` at the bottom, then `Open Import / Export Hub (Backups, Restore & Sync)`. Stay
   near the top, in `01 · System Backup`.
2. Tap `Timestamped Full Backup (.JSON)`. A file lands in the phone's downloads, named like
   `pedigree-full-backup-2026-12-14-133127.json`. Write its name and its size.
3. Tap `Herd`, open any rabbit, tap `Edit`, scroll down and open `More details (optional) — genetics,
   registry numbers and notes`. In the box `Confirmed Carrier Of`, type one word (`Vienna` was used
   here), press Enter, then tap `Save Rabbit`.
4. On that rabbit's page, scroll to the panel `Genetics, Carrier Disclosures & Allele Inference` and
   read the line `Confirmed Carrier Of`. It names the word you typed. Write it down.
5. Back in the hub: `02 · Imports` → `Restore / Replace (.JSON / .ZIP)` → choose the
   `pedigree-full-backup-….json` file you saved. Scroll inside the `Pre-Restore Inspector` and tap
   `Confirm & Replace Workspace Data`.
6. Open the same rabbit again, and read `Confirmed Carrier Of` once more.

**What should happen**

- The app says `Restored JSON backup "pedigree-full-backup-….json".`
- The same word is on the rabbit after the restore.

**What bad looks like** (known defect 2)

The word is on the rabbit before the restore and gone after it. That is defect 2. It is fixed in the
build the link serves today, so seeing it means you have an older build. The same word still there
means this build has the fix.

**If there is no `Confirmed Carrier Of` box at all**

The Genetics module is off in the shipped app, so this box and this panel are not on the screen. That
is not a defect of the restore and not a new find. Write `no flag box anywhere`, and go on to 5B.

**What to write down**

Pass A (browser): ☐   Pass B (installed): ☐

Word before the restore: ..........  After: ..........  Restore message: .................

**Then, 5B — the bloat export, which holds only stress rabbits**

**What to press**

1. Back on `Storage Stress` (`Settings` → `QUICK LAUNCHERS & SYSTEM TOOLS` → `Admin` → `Storage
   Stress`), tap `Export the bloat workspace`. A file lands in the phone's downloads, named like
   `storage-stress-2026-12-14T05-00-00.JSON`.
2. Find the file in the phone's downloads. Write down its name and its size in words ("about 12 MB").
   Copy it to the computer if you have one, so you can look at it later.
3. Tap `All Species` at the bottom. Tap `Open Import / Export Hub (Backups, Restore & Sync)`.
4. In section `02 · Imports`, tap `Restore / Replace (.JSON / .ZIP)`. Choose the file you just saved.
5. A panel headed `Pre-Restore Inspector` appears above the button. Scroll down inside it and tap
   `Confirm & Replace Workspace Data`.

**What should happen**

- A message says how many animals and photos it restored.
- `Storage Stress` still shows the same marked row count it had before, because the file held them.

**What bad looks like** (known defect 3)

A restore that says nothing at all, with rows already on the phone, is defect 3. It is fixed in the
build the link serves today. A restore that names how many animals and photos it put back is the
normal message. The carrier flag is 5A's job: this file holds only stress rabbits and cannot carry
one.

**If it does not, write down**

- Whether the file was found at all by the file picker.
- The message the app gave, word for word. Do not try to fix it.
- What `Herd` showed afterwards.

**What to write down**

File name and size: ..................................................

Restore message: ......................................................

---

### Step 6 — Clear the marked rows, and read the counts afterwards

**What to press**

1. Back on `Storage Stress`, read and write `Rows Clear will remove now: …` and the two numbers
   above it (keeper rows, and the space this app uses).
2. Tap `Clear the marked rows`, then tap `Yes, remove … rows`. Wait for `Cleared`.
3. Reload the app. Open `Storage Stress` again and read the same numbers.

**What should happen**

- `Cleared` names the rows removed, the space freed and the time it took. Write all three down.
  The old ten-batch walk cleared 27,222 rows in 8.7 s on desktop Chromium; a run that went further
  has more rows, so write the time it takes on this phone.
- The space freed can read `0 B` even after a large run: a desktop browser reported exactly that here
  while the row count fell to nothing. Write it down as it is and do not call it a failure.
- After the reload, `Rows Clear will remove now: 0`, and the Clear button is greyed.
- `Herd` shows no rabbits named like stress rows.

**If it does not, write down**

- The two readings, before and after, and whether the space went down, stayed flat or went up.
- Any row left in the herd with the word `Stress` in its name.

**What to write down**

Pass A (browser): ☐   Pass B (installed): ☐

Space before Clear: ....................  After: ....................  Rows left: ..............

Rows removed and Clear time (from `Cleared`): ............................................

---

### Step 7 — Airplane mode, with the app already open

**What to press**

1. With the app open, turn Airplane mode on.
2. Tap `Herd`, tap one animal, then the back arrow.
3. Reload the page, with Airplane mode still on.

**What should happen**

- Tapping around still works, because everything is on the phone.
- The reload opens the app and the herd, with no network.

**If it does not, write down**

- The exact words of any offline page, error or white screen, and at which of the three taps it
  appeared.
- Whether the data was still there after the reload.

**What to write down**

Pass A (browser): ☐   Pass B (installed): ☐

Open, with no network: ..................................................

Reload, with no network: ................................................

---

### Step 8 — The same animal, in two tabs

Defect 4 is fixed in the build the link serves today, so this step is `safe`. The app warns you here
instead of losing the first tab's save, and this step checks the fix on the phone.

**What to press**

1. Open the app in a second tab: long-press the home-screen icon or the link, tap `Open in new tab`.
2. In the first tab, add one animal named `Tab One` and save it. Watch the second tab without
   touching it.
3. In both tabs, open the same animal (one of the stress rabbits is fine) for editing. Change its
   name to `First Tab` in one, and to `Second Tab` in the other.
4. Save in the first tab. Then save in the second tab.

**What should happen**

- The second tab shows `Tab One` a moment later, with no reload.
- Then the two saves: the first tab's name stays, and the second tab says the animal changed in
  another tab. Your typed name is still in the form.

**What bad looks like** (known defect 4)

The second tab saves without a word and the first tab's name is gone. That was defect 4, and a build
with the fix does not do it. The fix is in the build the link serves today. A save from a tab whose
copy is stale now either keeps both edits and says which field was changed elsewhere, or refuses. If
the two tabs changed the same field, as this step does with the name, the second tab shows *This
animal changed in another tab. Reload to see the newer version, then make your change again. Your
typed entries are kept.* with **Reload This Animal** and **Overwrite With My Edits**, and keeps your
typed name in the form. A one-click save on a rabbit's page, which has no editor to warn in, says
`Not saved. Another tab changed it.` Seeing the old silent loss means an older build. Write down
which of the three you saw: both edits kept, a refusal, or the old silent loss.

**If it does not, write down**

- Whether the second tab ever showed `Tab One`.
- Which name is left in each tab.
- Whether a field you typed in the first tab disappeared.

**What to write down**

Pass A (browser): ☐   Pass B (installed): ☐

Second tab showed the new animal: yes / no.  Name left: ....................

---

### Step 9 — The same file in, twice

The duplicate-import fix is in the build the link serves today, so this step is `safe`. It is the
clean test of one question: when the phone already has the rows, does the import say so?

**What to press**

1. On `Storage Stress`, `Rows Clear will remove now` should read `0` after step 6. If it does not, tap
   `Clear the marked rows` first and wait for `Cleared`.
2. Tap `All Species` → `Open Import / Export Hub (Backups, Restore & Sync)` → section `02 · Imports` →
   `Restore / Replace (.JSON / .ZIP)`. Choose the same `storage-stress-….JSON` file you saved in step
   5. Tap `Confirm & Replace Workspace Data`.
3. Write down what the app says.
4. Import the very same file a second time, the same way. Write down what it says.

**What should happen**

- The first import brings the stress rabbits back.
- The second import says something: that the rows were already there, or how many it skipped or
  replaced. Any sentence with a count is good.

**What bad looks like** (known defect 3)

The second import says nothing at all and nothing appears on screen. Silence is defect 3, and it is
fixed in the build the link serves today, so silence means an older build. A sentence naming the rows
the phone already had means this build has the fix.

**If it does not, write down**

- The two messages word for word, or `nothing at all` for either one.

**What to write down**

Pass A (browser): ☐   Pass B (installed): ☐

First import said: ..................  Second import said: ..................

Then tap `Clear the marked rows` once more, so the phone is clean for step 10.

---

### Step 10 — A weight typed in kg, read it back

The kg read-back fix is in the build the link serves today, so this step is `safe`.

**What to press**

1. Tap `Herd`, tap one of the stress rabbits, then scroll to `Weights, Show Legs & Care Journal` and
   tap `Log Weight / Care`.
2. Read the label on the weight box. It says `Weight (kg)` or `Weight (lbs)`.
3. If it says `Weight (lbs)`, open `Settings` and tap `Species & Units` in the section list near the
   top. In that section, find `UNITS, CURRENCY & PEDIGREE STANDARDS`, and under `Default Weight
   Display Unit` tap `Kilograms (Metric)`. Tap `Save Workspace Preferences` at the bottom of the
   screen. Come back to the box: it now reads `Weight (kg)`.
4. Type `2.2` in the box and tap `Save Entry`. `Weight Check` is already the chosen type.

**What should happen**

- The journal line shows `2.20 kg` from a kg box, or the pounds shape from a lbs box, and the page
  header shows the same unit.

**What bad looks like** (known defect 1)

A number typed in a box labelled `Weight (kg)` comes back in pounds, or as an amount that is not the
one you typed. That is defect 1, and it is fixed in the build the link serves today, so seeing it
means an older build. The same number coming back in the unit the box showed means this build has
the fix.

**If it does not, write down**

- The unit on the box, the number you typed, and the words the journal and the header showed.

**What to write down**

Pass A (browser): ☐   Pass B (installed): ☐

Box unit: ..........  Typed: ..........  Journal: ..........  Header: ..........

---

### Step 11 — Weight units, the dot form and the `#` box

**What to press**

1. Tap `Settings`, tap `Species & Units`, and find `Default Weight Display Unit`. You see two groups:
   `Imperial` with `Pounds & Oz`, `Pounds # Oz (7#6)` and `Decimal Pounds`, and `Metric` with
   `Kilograms (Metric)` and `Grams (Metric)`. Read the line under the heading that says a species can
   set its own unit.
2. Tap `Pounds # Oz (7#6)`. Go to `Herd`, tap `Add Rabbit`, and look at the weight box. It shows
   real examples such as `10#5` and `10.5`, both meaning 10 lb 5 oz, with no slash notation. Type
   `10#8`, tap `Save Rabbit`, open the rabbit and check the weight reads `10#8`.
3. Tap `Edit`, change the weight box to `10.20`, and watch the line under the box. It should say the
   ounces must be 15 or less. Do not save that change.
4. Back in `Settings` → `Species & Units`, tap `Pounds & Oz`. Edit the same rabbit's weight and type
   `10.5`. Save it and check the weight reads `10 lb 5 oz` (10 pounds 5 ounces, not 10 and a half
   pounds).
5. In the same weight box type `450 g` and save it. Check the weight reads `450 g`.
6. In `Settings` → `Species & Units`, tap `Grams (Metric)` and open `Add Rabbit` again. The weight
   box shows an example with `450`. Type `450` and save it. The weight reads `450 g`.
7. Open `Settings` → `Species & Units` → `Add Livestock`, choose a species or type a name, and find
   `Species Weight Unit Override`. Read the first choice: it says `Use main setting`.

**What should happen**

- The `#` symbol can be typed in the weight box on the phone keyboard.
- `10#8` reads as 10 lb 8 oz, `10.5` in a pound-ounce unit reads as 10 lb 5 oz, and `450 g` stays
  450 g in any unit.
- An ounce count of 16 or more shows a plain message and is not silently changed.
- A blank species override follows the main unit.
- No weight hint shows a slash like `lbs/oz` as something to type.

**If it does not, write down**

- The unit you picked, exactly what you typed, and what the weight box or saved weight shows.
- Whether the `#` symbol could be typed at all.

**What to write down**

Pass A (browser): ☐   Pass B (installed): ☐

Captured input mode: ................  Message for 10.20: ..........................

`10#8` saved as: ..........  `10.5` saved as: ..........  `450 g` saved as: ..........

---

### Quick check — Admin Quick Add on Add Rabbit Record

This is a plain check for `ADMIN-QUICK-ADD-1`. It needs a build with the `admin` module on (the
dev preview or an Admin installer build). On a keeper build the button is absent, which is correct
and is half of the check.

**What to press**

1. Tap `Herd`, then `Add Rabbit Record` (or edit a rabbit so the same header opens). Look at the top
   center/right for the button `Admin Quick Add`. On a keeper build, confirm it is not there.
2. On the Admin-enabled build, tap `Admin Quick Add`. Pick a preset (for example `5`) or type a
   custom count, then tap `Add 5 quick-add rabbits`.
3. Close the editor and find the new rabbits in `Herd`. They should have `qadd-` ids and the
   `admin-quick-add` note/tag, and no sample (`seed-`) or Storage Stress (`stress-`) row should change.
4. To check photos, open `Settings` → `Admin` → `Installer builds`, tap
   `Download & cache quick-add pack`, wait for `Cached on this device: 4 photos`, then add again.
   Turn Airplane mode on and add again: it should still work with the cached photos; with no pack
   cached it should still add text-only rabbits.
5. Tap `Clear quick-add rabbits` in the panel. Only the generated `qadd-` rabbits and photos should
   disappear; sample, stress and your own rabbits should stay.

**What should happen**

- The button is present only while `admin` is on, and a keeper build hides/stubs it completely.
- Every click gives a different random batch; count presets and custom numbers (1–200) work.
- Clear removes only `qadd-` rows and reports how many rabbits/photos it removed.

**What to write down**

Pass A (browser): ☐   Pass B (installed): ☐

Button present on Admin-enabled build: yes / no   Absent on keeper build: yes / no
Count added: ..........   `qadd-` ids/tags seen: yes / no   Clear removed only qadd rows: yes / no
Pack cached count: ..........   Worked offline after download: yes / no   Text-only without pack: yes / no

---

### Quick check — A rabbit with no breed in the Herd breed filter

This is a plain check for `HERD-NOBREED-FILTER-1`. You can run it in either state, A or B.

**What to press**

1. Tap `Herd`. Keep at least one rabbit with no breed (leave `Breed` empty when you add or edit one).
2. Change `Herd view` to `Herd view: One breed at a time`.
3. Tap the breed button that starts with `All breeds (`. Look for the option `No breed (` and its number.
4. Tap `No breed (`.

**What should happen**

- The breed button shows `No breed (` with the count of rabbits in the current status that have no
  breed, and the list shows only those rabbits.
- If every rabbit in the current status has a breed, the `No breed` option is not in the list.
- Named breeds still filter to their own rabbits as before.

**What to write down**

Pass A (browser): ☐   Pass B (installed): ☐

Saw `No breed` option: yes / no   Count shown: ..........   List showed only no-breed rabbits: yes / no

---

### Quick check — Calm Home notices on a later load

This is a plain check for `HOME-BANNER-CALM-1`. You can run it in either state, A or B.

**What to press**

1. Open Home on a later load, after the farm name is set and there is at least one real animal with
   sample data still present.
2. Look at the stack under the page heading: backup reminder, sample data, real-beside-sample
   warning and the Device Capability row.
3. Tap `Details` on the Device Capability row.
4. Open `Settings`, look for the backup reminder there, then come back to Home. Tap `Snooze 24h`
   on the backup reminder row.

**What should happen**

- Home shows one compact stack of four rows, not four large panels. The real-beside-sample warning
  is visible with its warning triangle and border.
- The tier/scoring card starts as one compact row; `Details` opens the full card with
  `See All 5 Tiers`, and coming back to Home shows it compact again.
- The backup reminder has `Save to Vault`, `Open Backups` and `Snooze 24h`; `Snooze 24h` removes the
  row, while `Settings` still shows the full backup banner.
- Onboarding for a new workspace is unchanged.

**What to write down**

Pass A (browser): ☐   Pass B (installed): ☐

Compact rows on Home: yes / no   Warning visible: yes / no   Details opened card: yes / no   Settings banner still there: yes / no

---

### Quick check — Connect Google Calendar, then check no Cloud Sync error

This is a plain check for `OAUTH-CALLBACK-CROSSTALK-1`. It needs a build with Google Calendar
connected in direct Google Calendar mode. Run it in either state, A or B.

**What to press**

1. Open `Settings`, find Google Calendar, and tap `Connect` (or reconnect if it is already connected).
2. Finish the Google sign-in in the browser or the Android app.
3. Return to the app and look at the Google Calendar row and the Cloud Sync row.
4. Do the reverse too: connect Cloud Sync (Google Drive or OneDrive), finish sign-in, and look at
   both rows again.

**What should happen**

- After Google Calendar sign-in, Google Calendar shows the connected account and Cloud Sync shows
  no error such as `Sign-in expired or was already used. Press Connect to try again.`
- After Cloud Sync sign-in, Cloud Sync shows the connected folder and Google Calendar shows no
  sign-in error.

**What to write down**

Pass A (browser): ☐   Pass B (installed): ☐

Google Calendar connected: yes / no   Cloud Sync error shown: yes / no
Cloud Sync connected: yes / no   Google Calendar error shown: yes / no

---

>>>>>>> origin/main
### Step 12 — Send it back

Write a few sentences:

1. Which step made you stop and think, or made you wait longest?
2. What is the worst thing you saw?
3. Would you trust this phone with a year of your own records? Why, or why not?
4. Which number would you want to see on this list that is not here?

---

## PART 2 — FOR AI / DEVELOPERS

Why the page is written this way, what each step proves, and what it cannot prove.

### Why this order

Worst first, so a failure early saves the rest of the run. Steps 1A and 1B gate everything: a phone
that cannot open the app in its browser, or open it from the home-screen icon, has nothing to
measure. Step 2 is the step most likely to end the run
(the app may be killed), so it comes before the four fixed sizes rather than after them. The two
destructive steps, the restore and the Clear, come after the measurements they would otherwise
disturb: the restore replaces the workspace the export came from, and Clear removes the rows whose
size steps 2 to 4 were measuring. The two cheap checks that need no data at all, Airplane mode and
two tabs, follow, so an exhausted phone still gives them. Steps 9 and 10 are last for a different
reason: they were added last, their numbers keep steps 1 to 8 as they already were, and both are
`safe` on the build the link serves today.

### The two states, and why every step runs twice

Kim's correction of 2026-12-14, in her words: 'we do test in the browser without an installation or
without an add to home and we also test with it installed / add to home. so that means there are two
states per phone minimum. later there will be more than that but at the moment it is just iOS Safari
and Android Chrome.'

So the page names state A (the phone's own browser, nothing installed) and state B (installed and
opened from the home-screen icon). Step 1 is split into 1A and 1B, and steps 2 to 10 carry a tick
box for each state and are run in both. A step that passes in one state and fails in the other is a
find about that state, not a flaky step: the browser and the installed app can keep separate
storage, so the same workspace is not promised across them. The list assumes neither answer; 1B and
the tick boxes ask the keeper to write down what she sees.

The `safe` marks apply in both states and did not change with this split. They were re-read on
2026-12-15 against the build the public preview serves, made at 01:05 GMT from tip `6a825bf7`, entry
`index-CHZUE22G.js`: all four fixes are in it, so every row from 1A to 10 is `safe`. Step 8 was the
last to flip, after `73944561a` closed the last two-tab path.

No installed-state pass has been walked: every walk behind this page drove one browser on one
device, so the split is a correction to the instructions, not a measured result.

### Walked, 2026-12-14

Every label above but two came from a build of `main` plus this job's change, driven in Chromium at
390 × 844 and 1280 × 900 on the dev server. What the walk changed on this page:

| Label | What was true on screen |
| --- | --- |
| reaching Admin | **no menu button, and `?route=admin` is refused** ("cannot be opened from a link alone"); Admin sits under `Settings` → `QUICK LAUNCHERS & SYSTEM TOOLS` → `Admin`. The step now says so. |
| `Find the edge` | ran twice on the old ten-batch plan: `This phone held every batch` with 27,231 rows, 10 of 10 batches, 27.3 s and then 76.3 s, each followed by `Cleared` removing 27,222 rows in 8.7 s. The plan now has 13 batches and a cap (93,031 rows in all); the cap panel and sentence are pinned by `storageStressPage.edge.test.tsx`, and the new max Clear size is pinned in `storageStress.test.ts` and `storageStressRun.test.ts`. |
| the edge panels | `This phone held every batch` was seen on a desktop and on Kim's Galaxy A16; `Where this phone stopped`, `The tool stopped at its cap` and the cap sentence are pinned by tests and were not reached in this desktop walk. |
| `Cleared … 0 B` | Clear removed 27,222 rows and reported `0 B` freed, so the list says that reading is not a failure. |
| the Settings kilogram path | walked at 390 × 844: `Settings` → `Species & Units` → `UNITS, CURRENCY & PEDIGREE STANDARDS` → `Default Weight Display Unit` → `Kilograms (Metric)` → `Save Workspace Preferences`. A rabbit's `Log Weight / Care` box then read `Weight (kg)`, and typing `2.2` saved `2.20 kg` on the journal line. |
| the whole-workspace backup, out and back | walked on a 3,440-animal sample herd: `Timestamped Full Backup (.JSON)` wrote `pedigree-full-backup-2026-12-14-174539.json`, 5,075,251 bytes; a rabbit's `Confirmed Carrier Of` read `Vienna`; `Restore / Replace (.JSON / .ZIP)` with that file showed the `Pre-Restore Inspector` (`Copper Creek · Mode: Replace Current Workspace`, `3440 (128 active / 3312 arch)`) and then said `Restored JSON backup "pedigree-full-backup-2026-12-14-174539.json".`; the same rabbit still read `Vienna`. |
| the carrier box's door | **on the shipped build there is no door.** `genetics` is `hidden` in `MODULE_STATUS` and on the keep-off list, and `AnimalProfileView` and `AnimalEditorModal` both wrap the panel in `ModuleOwned moduleId="genetics"`. With that module off the panel and the box are absent; with it switched on in the browser only, the panel read `Confirmed Carrier Of / None recorded`, the editor box took a typed word on Enter, and the round trip above held. |

The labels nobody has seen on a phone are `Where this phone stopped` with its refusal sentence, and
`The tool stopped at its cap` with `Stopped at the tool's cap; this phone did not refuse.` They exist
in the page and in the test; the first phone that refuses or reaches the cap shows them for real.
The Galaxy A16 has seen `This phone held every batch`, on the old ten-batch plan.

### Storage Stress run on the Galaxy A16 in Chrome — 2026-12-16, dev build

**Kim's word, relayed by Bea in the Dev chat box on 2026-12-16 at 17:32 and 17:36 CST.** State A
(the phone's own browser, nothing installed) or state B (installed and opened from the home-screen
icon) was not recorded, and neither was the build date. Device line: Tier 3, about 4 GB browser
RAM, 8 CPU threads, 905 MB JS heap limit.

| Size | Rows written this run | Already on disk | Time | Rows per second | Notes |
| --- | --- | --- | --- | --- | --- |
| Small | 361 of 361 | 0 | 1.9 s | 187 | rows marked 361 |
| Medium | 1,771 of 1,771 | 0 | 3.0 s | not given | rows marked 1,771 |
| Large | 5,901 of 5,901 | 0 | 8.6 s | 684 | rows marked 5,901 |
| Detonate | 23,501 of 23,501 | 0 | 30.5 s | 771 | rows marked 23,501; local backup 5:22:03 PM |

A local backup finished before each size run. Then the `Find the edge` run at 5:29 PM stopped at the
tool's cap: `Stopped at the tool's cap; this phone did not refuse.` 5 of 13 batches written in 138.0
s, 2.1 GiB written by the run (includes rewrites), 114 MiB app space the app uses in this browser,
3,171 rows marked. The cap is `100,000 rows or 2.0 GiB written by the run, whichever comes first`
(2 GB). The phone did not refuse, and the run did not reach all 13 batches, so this did not prove
where the phone stops.

The four Storage Stress pass boxes stay empty: the state and build date were not recorded.

### What each step proves

| Step | Proves | Where it comes from |
| --- | --- | --- |
| 1A | The app opens in the phone's own browser and takes a first workspace there, with nothing installed, and the address bar shows it is still a tab. | The three setup screens and the bottom bar are what `docs/agent/FRIEND_TEST_KIT.md` walked at `0eb059da1`, in a browser. |
| 1B | The app installs to the home screen, opens from that icon, and whether it remembered the 1A workspace or started fresh. | The install door and the workspace it opens are new to this page: no walk has run this pair. |
| 2 | Where this device stops, in rows and bytes: the edge a fixed 20,000-row Detonate cannot show, or the tool's cap when the phone is bigger than the plan. | `handleFindEdge` in `src/components/StorageStressPage.tsx`, the plan and cap in `STORAGE_STRESS_GROWTH`. |
| 3 | The four named sizes, their rows in seconds, their bytes written, and Clear's freed space. | `STORAGE_STRESS_PRESETS`, `writeStressRun`, the finished panel and the `Cleared` panel. |
| 4 | The number a keeper feels: cold open and first herd screen with a big database on the phone. | No app figure exists for this; the page cannot time a screen it is not mounted on. The list carries the stopwatch instead. |
| 5 | That a carrier flag survives the app's own whole-workspace backup out and back, and that the bloat export and the restore door take a large file on this phone. | `Timestamped Full Backup (.JSON)`, the rabbit's `Confirmed Carrier Of`, then `Restore / Replace (.JSON / .ZIP)` and `Pre-Restore Inspector`. 5B is `Export the bloat workspace`, as `FRIEND_TEST_KIT.md` step 7 words it. |
| 6 | Clear removes exactly the marked rows and the space comes back. | The `Cleared` panel and the merged generated-row set: the card, the Clear question and Clear use one count. |
| 7 | The service worker serves the app shell offline, after a reload. | Same check as `PRE_RELEASE_DEVICE_VERIFICATION.md` Phase 4. |
| 8 | Two tabs on the same animal: the second tab catches up; a second save on the same field stops and says so, and a one-click save keeps the other tab's change. | `docs/agent/findings/TWO_TABS.md`, which pins the mechanism in Node tests and was driven in two tabs of Chromium at 390 on 2026-12-14; the last of its fixes is `73944561a`. |
| 9 | That an import of rows the phone already has says something, instead of doing nothing quietly. | Defect 3, the import path; the step is the clean case because step 6 leaves the phone empty first. |
| 10 | That a weight typed in kilograms reads back in kilograms, on the same screen and in the header. | Defect 1, the weight unit path; `Settings` → `Species & Units` → `Default Weight Display Unit` → `Kilograms (Metric)` → `Save Workspace Preferences` sets the workspace unit, the box label `Weight (kg)` follows it, and the read-back is the journal line and the page header. |
| 11 | That the main weight unit offers all five units with an override note, the phone keyboard can type `#`, dot and named-unit entry parse as Kim asked, hints show real examples with no slash notation, and an ounce count of 16 or more shows a plain message. | `WEIGHT-UNITS-ENTRY-1`; parser rules in `parseWeightInputToGrams` and `getWeightInputError`, the Settings control in `SpeciesStandardsSection`, and the weigh-in box in `AnimalEditorModal` and `BenchScreen`. |

### The `Safe before tonight's fixes?` column

Four defects were fixed on 2026-12-14: a weight typed in kg read back as lb, an export that drops
carrier flags, a duplicate-only import that says nothing, and two tabs that lose the earlier save. The
build the public preview serves today, made on 2026-12-15 at 01:05 GMT from tip `6a825bf7`, entry
`index-CHZUE22G.js`, holds all four: the editor's two-tab warning, the one-click save compared with
the newer record (`ccf92ccb7`), and a stale tab's pre-write copy as the merge base (`73944561a`).
All fourteen rows are `safe` on the build the link serves today.

The column header is kept as it was, for the same reason the step numbers were: the page is already
referred to by these words. No row reads `wait` now. Step 8 was the last to flip, after `73944561a`:
a stale tab's save keeps both edits, or refuses with `Not saved. Another tab changed it.` The marks
hold in both states.

Steps 9 and 10 are new and sit at the end for one reason: numbers 1 to 8 were already referred to by
number. Neither step changes another step's actions, and no safe step was removed. The only edit to an
existing step is the route word in step 2: Admin is under `Settings`, not a menu button.

This turn changed documentation only. No app code, no test, no budget changed. The words the two
changed steps name were read on screen in Chromium at 390 × 844, on the dev server: `Species & Units`,
`UNITS, CURRENCY & PEDIGREE STANDARDS`, `Default Weight Display Unit`, `Kilograms (Metric)`,
`Save Workspace Preferences`, `Weight (kg)`, `More details (optional) — genetics, registry numbers and
notes`, `Confirmed Carrier Of`, `Timestamped Full Backup (.JSON)`, `Restore / Replace (.JSON / .ZIP)`,
`Pre-Restore Inspector`, `Confirm & Replace Workspace Data`. Three things the walk changed on this
page: the box reads `Weight (lbs)`, not `Weight (lb)`; a saved `2.2` prints `2.20 kg`; and step 5A now
names the whole-workspace backup, because the bloat export cannot carry a flag at all. A later change
of 2026-12-14, in the same evening, splits step 1 into 1A and 1B and gives every step from 2 to 10 a
tick box per state, after Kim's correction that each phone is tested both in its browser and
installed. That split changed no step's actions, no `safe` or `wait` mark, and no app code. A third
change re-read the marks against the build the preview published at 23:27 GMT from tip `1762f1b55`:
steps 5, 9 and 10 are `safe`, step 8 stays `wait`, and no step's actions changed. A fourth change,
on 2026-12-15, flips step 8 to `safe` after the two-tab fix landed as `73944561a` and the preview
published a build from tip `6a825bf7`: every row is `safe`, and no step's actions changed.

**The one thing this section has to shout about.** The carrier flag has no door on the shipped build:
`genetics` is `hidden` in `MODULE_STATUS` (`src/app/moduleHiderIds.ts`) and on the keep-off list, and
both the panel and the editor field are wrapped in `ModuleOwned moduleId="genetics"`. A phone that
installs a keeper build shows neither. So 5A can only run on a build with that module on, and the
list says so in plain words instead of sending the keeper hunting. The round trip itself is proven:
it held on a build where the module was switched on in the browser, and that is the only reason the
step is written as a keeper step at all.

### What this list cannot prove

- **Losing the phone.** Step 5 restores into the same browser profile that wrote the file. It does not
  show that a wiped or replaced phone recovers, and the list does not claim it.
- **The cold open, measured.** Step 4 is a person with a stopwatch, not an instrument. Two testers will
  read two numbers. It is the only honest way to time a screen that exists before the Admin page does.
- **Printing.** `window.print()` is a no-op in the headless browser the gates use, so a printed page is
  unproven even to us.
- **Two real windows.** Step 8 drives two tabs on one phone. `TWO_TABS.md` says the same: no real
  windows, no OPFS lane, no open editor form.
- **Apple's native storage route.** On an iPhone inside a wrapper the app must route through the native
  bridge (`docs/agent/IOS_STORAGE_ROUTING.md`). This list drives the browser or the installed PWA.
- **The two states sharing one workspace.** Step 1B asks what the installed app shows after the
  browser made a workspace. The list records the answer and promises nothing: the browser and the
  installed app can keep separate storage, and a wrapper routes storage differently again.

### Plain Windows portable build — print a pedigree

This check uses the normal Windows portable app, not the Admin test build below. It covers the
part of printing the automated checks cannot run: the real Windows print dialog and the real print
window.

1. Open the app and open a workspace that has at least one pedigree.
2. Open **Preview** and press **Print**. In the Windows print dialog, pick a printer or
   **Microsoft Print to PDF** (if you save a PDF, open it and check the pedigree is there), then
   close the dialog.
3. Look at the main app window straight after the print window closes: the page must look normal
   again (no blank page, no extra style and no second scrollbar).
4. Open **Preview** again and press **Print** once more: the print window must open again and show
   the pedigree.

Write down what happened, or **Passed** if all four steps worked.

### Windows Admin test build (test-only)

This is a separate debug copy of the Windows portable app where Admin is always on. It is for
testing Admin screens on Windows only: it is `noindex` (search engines are told to stay out),
and it is not the normal app, so do not install it as the keeper app.

How to start it:

1. Open `AskKim/A3-5` on GitHub and go to the **Actions** tab.
2. Pick **Build Windows Admin-Test Portable** in the left list.
3. Press **Run workflow**, keep branch `main`, and press **Run workflow** again.
4. When the run finishes, open the run page and download the artifact
   `windows-admin-test-portable` from the **Artifacts** section.
5. Unzip it and open `pedigree-desktop.exe`. Admin is on. The file is unsigned, so Windows says
   "Windows protected your PC": choose **More info**, then **Run anyway**.

The three artifacts are named `windows-admin-test-installer`, `windows-admin-test-msi` and
`windows-admin-test-portable`, so they cannot be mixed with the normal Windows installer on the
Admin **Installer builds** page. That page lists only the normal installer build.

### Keeping this page honest

The labels above are the page's own: `Find the edge`, `Where this phone stopped`, `This phone held
every batch`, `The tool stopped at its cap`, `Stopped at the tool's cap; this phone did not refuse.`,
`Rows Clear will remove now`, `Cleared`, `Finished: <Size>`, `Not started.`, `Last run`.
If a label changes, change it here in the same change, or the keeper hunts for a button that is not
there. The stress export's restore has not been walked on a phone; step 5 asks the keeper to write
down what happened for that reason. The two-state split is Kim's correction of 2026-12-14: it changes
what the page asks for, and no walk has yet driven the installed state.
