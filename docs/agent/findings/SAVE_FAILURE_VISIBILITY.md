SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Can a keeper see a failed save?

## PART 1 — FOR HUMANS

When a save fails, the app puts an orange warning at the top of the page. That is fine while the
keeper is at the top. It is not fine while the keeper is at the bottom.

Measured on a phone-width screen (390 wide), on the demo herd of 293 rabbits: a keeper at the bottom
of the workspace dashboard taps "Remove from Hutch R-04". The save fails. The warning is drawn
**1,505 pixels above the top of the screen**. Nothing appears where the keeper is looking. The page
also gets shorter, so their view jumps. A keeper who walks away believes the cage change was saved.

The finding, first and plainly: **on a long screen, a keeper can be told nothing at all when a save
fails.** The save itself is not lost — the rows stay in memory until the page closes — but the
keeper is not told, and a page reload or closing the tab then loses the edit. The one screen that
gets this right is the animal editor: it shows its own warning right above the Save button.

## PART 2 — FOR AI / DEVELOPERS

Method: the real app, `npx vite` dev server from commit `8f549234e`, phone viewport 390 wide, sample
herd loaded (293 rabbits). Saves were made to fail by patching `IDBObjectStore.prototype.put` and
`FileSystemFileHandle.prototype.createWritable` to throw for the database image at run time in the
browser. No app code was changed. Page heights and element positions are `getBoundingClientRect` and
`scrollHeight` values read from that session at that moment.

### The layout rule that decides everything

`store.errorMessage` is rendered by `src/App.tsx` (the "Actionable Error / Quota / Persistence
Failure Recovery Banner", `role="alert"`): a block in the normal document flow, under the sticky
header, above the screen's own content. Meaning:

- The banner sits at the **same place in the document**, about document-y 106 to 190 px. It does
  not follow the viewport.
- Its height at 390 wide is 84 px for a typical save message and 204 px for the long DUR-6 one.
- So for any scroll offset over about 190 px the banner is **entirely off screen**, and the keeper
  is not told. The document also grows by the banner's height, so content under it shifts down while
  the scroll offset stays, which moves what the keeper sees.
- The message is reachable. It costs a scroll to the top: measured 1,505 px, about 1.8 screens of
  swiping, on the dashboard. Nothing on screen hints that a message is waiting there.

Saves are reported two ways. `reportPersistenceFailure` (one call per failed action, 60+ call sites
in `src/hooks/workspaceStore/`) sets `errorMessage` — banner only. A few surfaces catch the error
themselves and draw their own message next to the control — the animal editor is the measured one.

### Screens where a save can fail

| Screen | What saves there | Page height at 390 | Message the keeper gets |
| --- | --- | --- | --- |
| Species Workspace dashboard (`/`) | chore done/reschedule/escalate, hutch add/edit/remove, animal-to-hutch assign, kindling, memo pad, sample purge | **3,990 px** (measured) | Banner only. Failure measured: banner at −1,589 px, off screen |
| Animal profile (`Herd` → animal) | cage assign, archive/restore, care log and weight, wool harvest, photos and captions | **2,514 px** and **1,311 px** on two animals (measured) | Banner only; the care-log form is inline, not a dialog |
| Animal editor (add/edit) | every animal field, staged photos | 768 px sheet, body scrolls 636 px in a 612 px window (measured) | **Its own alert**, 718 to 808 px, in view next to Save |
| Herd list (`/herd/`) | bulk archive/restore/delete, cage assign, sort and filter prefs | **1,043 px** to 1,380 px (measured) | Banner only; at most 536 px of scroll, so at the bottom the banner is still 536 px up |
| Breeding | breeding record, litter outcome, chores | not measured | Banner only |
| Tasks / calendar | completion, reschedule, escalate | not measured (same list shape as chores) | Banner only |
| Settings | preferences, species schedule, card order | not measured | Banner only |
| Import / Export hub, backups, vault, sync, diagnostics | import, export, vault save, repair | not measured | Each panel draws its own status line inside the panel |

"Herd list" and "animal editor" are the two the requester named. The editor turns out to be the
safe one; the two worst are the dashboard and a long animal profile.

### The two worst screens, in words, at 390 wide

**1. Species Workspace dashboard, keeper at the bottom.** The page is 3,990 px tall, so the bottom
is 3,146 px down. They tap "Remove Cinnamon Hollow Ember from Hutch R-04". The save fails. The
failure banner is drawn at 1,505 px above the top of the screen, so **nothing appears where they are
looking**. The page then gets shorter (3,990 to 2,463 px) and their view jumps from scroll 3,146 to
scroll 1,695 — the herd list they were reading is gone and they are somewhere else, with no
explanation on screen. They get no sign at all before they walk away.

**2. A long animal profile, keeper at the bottom.** The page is 2,514 px tall. The care-log form and
the photo controls sit at the bottom; the cage and archive actions sit near the top. A failure from
the bottom of the page draws the same banner at the same document position, so it is 1,500 px or so
above them, out of view. To find it the keeper must scroll all the way back up, and the only hint
that anything is wrong is that the row they changed still shows the old value.

**For contrast, the editor at the bottom.** The keeper is at the bottom of a 636 px form inside a
768 px sheet when they tap Save. The failure is drawn at 718 to 808 px — in the visible strip, right
above the buttons. The page banner is also drawn, at −219 px, behind the dialog, but the keeper does
not need it.

### Recommendation, in plain words

Make the warning meet the keeper wherever they are, and keep the full wording one tap away. The
cheapest honest version: keep the banner as it is for the top of the page, and add one short line at
the point where the save was made — "Not saved. Open the warning." — with the existing banner
holding the full text and the existing buttons. The editor already proves the shape: a message next
to the control, not at the top of the document.

Kim's choice, one line each:

- **A. Short line at the point of the action, full text in the banner** — smallest change, works on
  every screen that has a control to sit next to, needs a wording decision per action.
- **B. Make the banner stick under the header while it is showing** — one change for every screen
  and every message, but it covers the top of the page and costs about 84 to 204 px of viewport.
- **C. Send persistence failures to the existing bottom toast (fixed, bottom right)** — always in
  view, already styled and dismissible, but the long message must be shortened and the full text
  needs a "Details" door.

Kim chose **A**. The fix landed: `src/app/saveFailureNoticeStore.ts` remembers the failed save and `src/components/SaveFailureNotice.tsx` draws the short "Not saved. Open the warning." line once per save area, sticking to the bottom of that area inside its card, above the phone's bottom bar. "Open the warning" scrolls the banner into view and focuses it. The line clears when a later save succeeds, or when the banner's Dismiss is used. Measured after the fix at 390 wide on the cages card: the line drew at 738 to 780 px in an 844 px screen, with the bottom bar starting at 788 px; before the fix the same failure drew the banner 1,505 px above the screen.

**The wording is settled.** The short line reads "Not saved. Open the warning." Bea settled it as a team ruling on 2026-12-14. It is a team ruling, not Kim's personal approval, and the sentence stays as it is.

### Numbers and the build stamp

- Live measurements: dashboard 3,990 px tall, scroll 3,146, banner at −1,589 to −1,505 px, message
  84 px tall, page shrank to 2,463 px, scroll moved to 1,695. Editor sheet 768 px, form body 636 px
  in 612 px, Save at 686 to 728 px, its alert at 718 to 808 px in view, page banner at −219 to
  −63 px. Herd list 1,043 and 1,380 px. Profile 2,514 and 1,311 px. Viewport 390 wide.
- The long DUR-6 message is 291 characters and takes 6 lines, 204 px tall, at 390 wide (measured on
  the same banner markup and the app's compiled stylesheet).
- Dev build stamp of the session: `repo 8f549234e · page 8f549234` (the dev banner said so, and that
  the repo had moved on since the page was built).
- Last production build stamp of this branch (local `npm run build`, base `345f00e8`, entry
  `BpARB8En`):
  `{"entry":"assets/index-BpARB8En.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-14T06:07:08.203Z","commit":"345f00e8","dev":false}`.
- No app code, test, module switch or dependency was changed. Markdown only.

### The wording, settled

The notice's sentence is settled: "Not saved. Open the warning." Bea made it a team ruling on 2026-12-14. It is not Kim's approval, and it is not waiting on one. The app keeps that sentence (`SaveFailureNotice.tsx`); a change to it now needs a new team ruling.

### What this does not prove

- Three screens were opened and measured; four more are named from their action modules, not
  measured. Their heights and save positions are unknown.
- Failures were forced by making the browser's storage throw. A real quota-full device, a locked
  file or a torn write were not reproduced here.
- Whether the keeper's edit is really lost after walking away depends on when the tab closes or the
  page reloads; that path was not exercised.
