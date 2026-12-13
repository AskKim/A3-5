SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Your fifteen minutes with the app

## PART 1 — FOR HUMANS

Thank you for trying this. This page is for you, not for a programmer. Follow it top to bottom and
write a few words at each step. There are no right answers and nothing you can break.

## Before you start

- Kim sends you a link. Open it in your phone's own browser (Safari on iPhone, Chrome on Android).
- You do not make an account. You do not type a password. Nothing is uploaded. Whatever you type
  stays on your phone.
- Please use made-up names for animals, not your own name, address or phone number.
- Do the seven steps in one sitting, on the same phone. If a step goes wrong, write it down and carry
  on. A step that goes wrong is the most useful thing you can find.
- At every step, the second line tells you what you should see if it worked. The third line tells you
  what to write if it did not. One short sentence is enough. "The button did nothing" is a good note.

## Step 1 — Add one animal

Tap **Herd** in the menu. If the herd is empty, tap **Register First Rabbit**. Otherwise tap
**Add Rabbit**. Type a name, pick a sex, type a breed (free text is fine), and set a birth date. Then
tap **Save Rabbit**.

- If it worked: your animal is on the herd list, and the number at the top of the herd went up by one.
- If it did not: write the step number, the words on the button you pressed, and what you saw instead
  (a message, a blank screen, or nothing at all).

## Step 2 — Add a second animal, of the other sex

Do the same again, and pick the other sex. You need one of each for step 4.

- If it worked: the herd shows two animals with the two names you typed.
- If it did not: write which box would not take your typing, or which button did not respond.

## Step 3 — Record a weight

Open one of your two animals and tap **Log Weight / Care**. In the weight box type `7 oz`. Take the
date it offers. Save it.

- If it worked: under the box you see `7 oz = 0.44 lbs` before you save, and after the save the page
  and the journal row both read `0 lb 7 oz`.
- If it did not: write the exact words you typed, and whether the app showed a message or stayed
  silent.

## Step 4 — Log a breeding

Open **Breeding**. Pick your male in the sire box and your female in the dam box. Keep the date it
gives you. Tap **Log Rabbit Breeding**.

- If it worked: a short confirmation names both animals, and a list of jobs with dates appears
  (checking the female, a due date and so on).
- If it did not: write which picker was empty or would not open, and what the button did.

## Step 5 — Look at a pedigree

On the same breeding, open **Pedigree Tree** (or open your female and look for the pedigree view).

- If it worked: a tree shows your two animals as the parents. Empty boxes above them are normal: you
  have not typed grandparents, so the app cannot know them.
- If it did not: write whether the tree was blank, half drawn, or too wide to read on the phone.

## Step 6 — Make a backup

Open **Import / Export** (Kim's link may call it the Import / Export Hub). Find **Complete Archive
(.ZIP)** and tap it. Your phone saves a file. Note its name and its size in words ("about 5 KB").

- If it worked: the file is in your phone's downloads, its name has today's date, and the page says
  something like "Downloaded …".
- If it did not: write where you looked, whether the download started, and any message on screen.

## Step 7 — Put that backup back in

This is the last step on purpose: it puts the phone back to the moment of the backup. Do it only
after steps 1 to 6. On the same Import / Export page, use the button that **replaces** the workspace
with a file, and choose the ZIP you just saved. Agree to the warning.

- If it worked: a message says it restored your archive, and your herd shows the two animals and the
  weight again.
- If it did not: write the message the app gave, or what the herd looked like afterwards. Do **not**
  try to fix it. Tell Kim.

If the page offers a choice between "merge" and "replace", choose **replace** for this step. Merge
adds the file to what is already there, which is a different test.

## What this test cannot tell us

Please do not read more into your answers than these seven steps cover:

- **Losing the data.** Step 7 shows a file goes back into the same phone. It does not show that a
  lost, wiped or replaced phone can be recovered, and we do not claim that here.
- **Printing.** Printing a pedigree or a certificate on paper is not part of this test.
- **Two devices.** One phone, one browser. Copying data to a second phone or a computer is not
  covered.

## Your answers — five questions

Write in your own words. Short is fine. Nothing here is sent anywhere: there is no account, no
tracking and no report. Hand this page back to Kim on paper, or in a message, whichever is easier.

1. Which step made you stop and think, even for a moment? What were you unsure about?
2. Was there a word on screen you did not understand? Write the word and where you saw it.
3. Did anything look wrong or broken, even if the step still worked?
4. Step 6 and step 7: would you trust that file with a year of your own records? Why, or why not?
5. If this were yours, what is the first thing you would want changed?

Thank you. Kim reads every answer.

## PART 2 — FOR AI / DEVELOPERS

Why this page exists and what it is not. Alpha 3 is gated on real keepers trying the app, not on a
date, so the cheapest useful evidence is one non-technical person on a phone for fifteen minutes. The
seven steps are the smallest set that touches storage (1, 2), a measurement with a unit trap (3), the
breeding cascade (4), the pedigree maths (5), and the backup round trip (6, 7).

What it deliberately leaves out, and why:

- **Data-loss recovery.** Step 7 restores into the same browser profile that made the file. Proving
  recovery after a wipe or a new phone needs a second clean profile and an off-device copy, which is
  `docs/BACKUP_RECOVERY_SPEC.md` territory and not a friend's fifteen minutes.
- **Printing.** `window.print()` is a no-op in the headless browser the gates use, so a printed page
  is unproven even for us; asking a friend to judge it would be a claim we cannot check
  (`docs/agent/TEAMMATE_DAY_REPORT.md`, "What was not verified").
- **Multi-device.** Sync across devices is not in this build's tested surface.

Where the wording of each step comes from: the 2026-12-12 keeper day
(`docs/agent/TEAMMATE_DAY_REPORT.md`) recorded the exact labels `Register First Rabbit`,
`Add Rabbit`, `Log Weight / Care`, `Log Rabbit Breeding`, `Pedigree Tree`, `Complete Archive (.ZIP)`
and the `7 oz = 0.44 lbs` line, and the first-run walk (`docs/agent/FIRST_RUN_WALK.md`) recorded the
unit trap at step 3. The dev copy a friend opens is `askkim.github.io/A3-5/`; it is no-index and its
data stays in the browser. Keep this page free of screen ids, test ids and console steps: if a label
here stops matching the app, fix the label in the same change that moves it, or the friend hunts for
a button that is not there.
