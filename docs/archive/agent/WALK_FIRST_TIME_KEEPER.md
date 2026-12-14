SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A first-time keeper's walk, 2026-12-13 — findings only

**Last-Edited Timestamp:** 2026-12-13

## PART 1 — FOR HUMANS

I walked the app as someone who has never seen it and does not know what a pedigree is: first open,
name a workspace, add one rabbit, add a second as its parent, look at the pedigree, try to back up.
A real build at `/`, at 390 px and at 1280 px. Nothing was fixed.

**16 findings.** The worst three:

1. **Nobody says what to do next after setup.** The screen says "Register your first animal when you
   are." with no button under it, and the species card that opens the herd is 1,304 px down on a
   phone; on a desktop the first 900 px are a device card with "~8 GB browser RAM · 4 CPU threads".
2. **The parent fields are hidden.** To record the second rabbit as the first one's parent you must
   open "More details (optional) — pedigree, registry numbers and notes", collapsed 1,048 px down the
   form, under a heading that never says "parent". It works once found.
3. **A herd of two animals is shown a red ARBA error card.** The pedigree prints "ARBA Registration
   Blockers Detected (15 3-gen nodes)" in red and "Fill the red boxes to clear it" before the keeper
   has ever heard of ARBA.

I also re-checked one finding from the earlier walk of the same day and agree with it (row 14).

## PART 2 — FOR AI / DEVELOPERS

Build and method, then the rows.

**Build.** `npm run build` on `docs/walk-kit` (which holds `main` at `1b50857c9` plus the hidden-boot
work), served with `npm run preview` on `:3001` at base `/`, 109 chunks. Headless Chromium, one fresh
profile per width, storage cleared before the first screen so every run began at "Step 1 of 3".
Widths 390×844 (touch, `isMobile`) and 1280×900. Console was collected on every run: **no page error
and no console error at either width.**

**The preview address.** The chat's preview host answers `Sign-in required` in the agent browser
(`https://62jf6vsfia-3001.agent37.app/`), which is the same result the 09:51 wire entry recorded for
`-3000`. So the walk ran in headless Chromium against the same served build on `127.0.0.1:3001`,
one step behind the preview panel rather than inside it. A keeper's app is a static `dist/`, so this
is the app under test; it is not the panel.

**The data set, and where it lives.** I typed it into the app's own forms, as a keeper would: Juniper
(a Doe, New Zealand Red, born 2025-03-04) and Flint (a Buck). No generator was added to Admin: Admin
is not in a keeper build, and a walk-only generator would add a screen and boot weight for one walk,
which is the opposite of Kim's rule. This repo is public (`AskKim/A3-5` reports `private: false`), but
**`AskKim/registration-samples` is private**, so a data set worth keeping has somewhere to live; this
one is two animals typed in, so the set is written down here instead, which is enough to repeat the walk in
ten minutes: **one Doe named Juniper, one Buck named Flint, both New Zealand Red, both born
2025-03-04, then Flint chosen as Juniper's Sire.** Nothing in the build changed.

**How bad** is one of three words. *High* — a keeper is misled, or cannot find the one thing the
screen exists for. *Medium* — extra taps, or a sentence or a layout that reads wrong. *Low* —
cosmetic or wordy.

### Findings

| # | Screen | Width | What I did | What I saw | How bad |
| --- | --- | --- | --- | --- | --- |
| 1 | Home | 390 and 1280 | Finished setup and read the first screen | "Workspace ready. Register your first animal when you are." is a sentence, not a link or a button. At 390 the species card that opens the herd sits 1,304 px down the page. At 1280 the expanded device card fills the whole first screen: "Desktop & Laptop Class · ~8 GB browser RAM · 4 CPU threads · 3586 MB JS heap limit", install steps and browser paths. Nothing on either width says what to do next. | High |
| 2 | Home | 390 and 1280 | Read the second card | "Trying things out? Load a sample herd to explore the screens — it is labelled and removable in one click." with 293 demo animals · 327 demo records. It is offered directly after the keeper chose "Add your first animal … Nothing is preloaded", and it is easier to reach than the keeper's own next step. | Medium |
| 3 | Herd, empty | 390 and 1280 | Opened `/herd/` | Two buttons do the same thing: `+ Add Rabbit` at 452 px and `Register First Rabbit` at 601 px (390); 169 px and 339 px (1280). | Low |
| 4 | Herd, empty | 390 | Read the toolbar | Three sort selects and a breed-view select are on screen before one animal exists: "Sort: Default Order", "Sort: Conflicts First", "Sort: Name (A–Z)", "Herd view: All breeds together". | Low |
| 5 | Add form | 390 | Tried to add the second rabbit as the parent of the first | The form shows no parent field. `Sire (Buck)` and `Dam (Doe)` are inside "More details (optional) — pedigree, registry numbers and notes", collapsed, 1,048 px down the dialog. The heading never says "parents"; the only clue is "Parent links restricted to Rabbit herd" in the header. | High |
| 6 | Add form | 390 and 1280 | Opened that section, chose Flint as Juniper's Sire, saved | It works once found: the toast reads "Juniper (No ID) saved." and the pedigree then reads "Known 3-Gen: 1/14 (7%)" with Flint in the tree. Until the section is opened, nothing on the form suggests a parent can be recorded. | Medium |
| 7 | Animal page | 390 and 1280 | Read the animal I had just saved | The toast answered "did that save", but the name reads "Juniper (No ID)" in the toast, in the herd and on the page, over "UNMARKED · Rabbit · Active". It reads as an error about the animal rather than as an empty ear-tattoo field. | Low |
| 8 | Animal page | 390 and 1280 | Looked for Juniper's parent | `Direct Lineage` is 1,303 px down a 1,902 px page at 390 (815 px of 1,198 px at 1280): after the backup banner, the species picker, `Back to Rabbit Herd`, two `Move` buttons, the name card, COI, registration and the photo panel. | Medium |
| 9 | Animal page | 390 and 1280 | Read the COI block | "Wright COI 0.00% (Outcross)" over "0/14 3-gen (0%) · incomplete pedigree", then a three-line caveat: "Inbreeding: 0% only means no shared ancestor was found in the generations this herd records. Parents are missing, so this is not proof they are unrelated." "Wright", "Outcross" and "3-gen" are never explained, and the excuse is longer than the number. | Medium |
| 10 | Animal page | 390 and 1280 | Read the registration block | "Registration / GC / Unregistered" and "Show Legs / GC / 0 · 0/3 legs". "GC" is never expanded. | Low |
| 11 | Pedigree | 390 | Opened `/pedigree/` with Juniper chosen | After the subject picker and eight generation chips, a red card reads "ARBA Registration Blockers Detected (15 3-gen nodes)" and "A blank or incomplete ancestor stops an ARBA-registered litter. Fill the red boxes to clear it." For a two-animal herd that is an error about a rule the keeper has not chosen and cannot yet meet. | High |
| 12 | Pedigree | 390 | Looked at the chart | The tree opens at "Fit 31%" with "Pinch to zoom or use +/- buttons (20%–200%) · Drag inside chart to pan". The first sight of a pedigree is a chart the keeper must zoom before one box can be read. | Medium |
| 13 | Pedigree | 390 and 1280 | Opened `/pedigree/` from the address bar | The subject is the first animal in the herd (Flint), not the one just saved (Juniper), and nothing says the picker above the chart is what changes it. I did not test the `Pedigree Tree` button on an animal page, so this row is about arriving by address only. | Medium |
| 14 | All screens, and the hub | 390 | Followed the backup banner | Every screen prints "Download a complete .ZIP backup (Settings → Backups & Import)". Settings holds "Backup, Sync, Install & Shortcuts" and a button "Open Backup Hub"; there is no "Backups & Import" section anywhere. The button the sentence means is "Complete Archive (.ZIP)" at 1,264 px on a 6,517 px hub (824 px at 1280). | Medium |
| 15 | Import / Export hub | 390 and 1280 | Read the vault card on a workspace made minutes earlier | "Unified Local Backup Vault (3)" and "3 snapshots · 1 OPFS · 2 IDB" before I had exported once, next to "Backup Recommended — Last: Never exported". | Medium |
| 16 | Herd | 390 | Added two rabbits and looked at the list | The first animal row starts at 848 px, just under the 844 px fold, so the herd the keeper just built is not on the screen: the backup banner, species picker, search box, five status chips, three sort selects and two buttons come first. | Medium |

### The earlier walk's finding I re-checked

The earlier walk (`docs/agent/KEEPER_WALK_2026-12-13.md`, row 16) said the backup banner names a
Settings section that does not hold the archive. **I agree.** I read the sentence on Home, on the
herd, on the animal page, on Settings and on the hub itself: all five print "Settings → Backups &
Import", Settings offers "Backup, Sync, Install & Shortcuts" and "Open Backup Hub", and the `.ZIP`
button is section 1 of the Import / Export hub, directly under the same sentence on that page. The
cost is one search in the wrong place at the one moment a keeper is trying to protect new records.

One second row I measured and mostly agree with: the earlier walk put the first herd row at about
770 px with five animals; with two animals I measure 848 px, same cause (the banner and the toolbar
come first), different number.

### Passes

- **First open** — three steps, plain words, name optional ("Leave this blank to keep My Workspace"),
  `Continue` and `Back` both work, and the species step shows exactly what each species' sample herd
  would add (293 animals · 327 records for Rabbit). Rabbit is checked already.
- **Setup end** — `Finish setup` landed on the workspace with "Workspace ready. Register your first
  animal when you are." No error, no blank screen.
- **Adding a rabbit** — `Animal Name`, Sex (Buck / Doe / Unknown), Herd Status, Breed, Variety,
  Cage / Pen and Birth Date all save. **"Did that save" is answered**: the toast reads
  "Juniper (No ID) saved." and the row appears in the herd in the same breath.
- **Parent link** — once the collapsed section is opened, Sire = Flint saved and the pedigree moved
  from "Known 3-Gen: 0/14 (0%)" to "1/14 (7%)" with Flint in the tree.
- **Backup out** — `Complete Archive (.ZIP)` downloaded `pedigree-archive-2026-12-13-172426.zip`
  (3,716 bytes) at 390 and `…-172601.zip` (3,715 bytes) at 1280, and the hub then read
  "Workspace data backed up externally".
- **No sideways scroll** — `scrollWidth` equalled `innerWidth` (390 and 1280) on every screen measured.
- **No console errors** — none at either width, in any run.

### Fixed after this walk, one commit each

| Row | Was | Now | Commit |
| --- | --- | --- | --- |
| 1 | The first screen said "Register your first animal when you are" and offered no button | An empty workspace opens with a "Register your first animal" card and button at 179 px (390) and 155 px (1280), above the sample nudge and the device card. The button opens the herd, where the empty card's `Register First Rabbit` opens the form | `b0d9ea3dc` |
| 5 | Sire and Dam sat inside the collapsed "More details (optional) — pedigree, registry numbers and notes" | They sit on the open form under a heading that says **Parents**, with "Parents (Rabbit Only)" as the section label; that details group keeps genetics, registry numbers and notes folded | `c822702f4` |
| 11 | A red "ARBA Registration Blockers Detected (15 3-gen nodes)" card on any young herd | A neutral note: "ARBA registration readiness — 15 3-gen nodes not filled", "This is information about the tree, not an error: it fills as you record parents". No danger colour anywhere in it | `a9994c64f` |

Seen in a browser at 390 and 1280 on the tree those commits make: the button in the first screen at both
widths; `Parents` visible with no details group opened and Flint selectable as the Sire; the readiness
note carrying no `workspace-danger` class or child. No console error at either width.

### Not walked

- The `Pedigree Tree` and `Birth Cert` buttons on an animal page (row 13 is about the address bar).
- A restore, a spreadsheet export, a photo, a breeding and a litter — this walk was the first ten
  minutes only.
- Offline, and the printed page as pixels.
- Any screen behind a collapsed section I did not open, and every species other than Rabbit.
