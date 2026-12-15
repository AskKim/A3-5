SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-14: the calendar choices, the .ics review dialog and the Import / Export hub

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

I walked the calendar and import screens as a keeper with a mouse, a keyboard and a finger at a
phone width (390 px). This is a report only: no app code changed.

**Which build I walked.** The preview at `https://askkim.github.io/A3-5/` served
`v0.1.0-alpha.3 · build DnN_6riY · 84e9bb3a · built 2026-12-14 18:15 · up to date`, read from the
Settings version line. That commit is the same one this branch starts from, and every commit on
`main`'s tip (`fdab868b`) is inside its history, so **the preview is not an old build**. The walk
ran in the cloud browser at 390 × 844, with touch emulation at the same width, on a fresh workspace
(0 animals, Dark · Woodland theme).

**The short answer to Kim's report.** On this desktop-browser baseline the three calendar choices do
not stick. A click, a tap and the keyboard each moved the tick and the focus to the one I picked,
every time, including two quick taps in a row. If her Android A16 still jumps one along, that is not
this code path behaving the same way in a desktop browser — it is that device, that build on it, or
its storage state. I could not reproduce her symptom here.

**What passed:**

- All three calendar choices: click, tap, Tab, ArrowDown, ArrowUp and Space. The tick moves to the
  chosen row, the row gets the sage border, focus lands on that row's radio, and the accessible name
  and checked state resolve for all three ("Google Calendar Web Links + .ICS Fallback",
  "External / Desktop Calendar App (Outlook, Apple, Android)", "Offline .ICS File Download Only").
  The chosen mode also survived a full reload.
- On-screen target sizes in the hub at 390: every button I measured is 42–51 px tall, none was
  covered by the bottom navigation when I scrolled it into view.
- Keyboard order inside `02 · Imports`, and the species picker's ArrowDown + Enter + Escape.
- A calendar file that reads gives a clean count ("1 entry in my-calendar.ics · 0 matched · 0 ready ·
  1 skipped"), and the sample calendar names why each entry was skipped.

**What failed, worst first — the first four are fixed, the rest are open:**

1. **Fixed 2026-12-14.** The `.ics` review dialog did not take focus when it opened, did not keep Tab
   inside, and Escape did nothing. A keyboard keeper could tab behind the open dialog.
2. **Fixed 2026-12-14.** When the dialog closed, focus went to the page body instead of back to the
   button that opened it.
3. **Fixed 2026-12-14.** Reopening the dialog showed the last file's rows with an empty file box, so
   old results looked like a new review.
4. **Fixed 2026-12-14.** A file that is not a calendar got no message at all — the dialog went blank
   below the file label.
5. **Fixed 2026-12-14.** The hub's tabs responded to no arrow key, all four sat in the Tab order,
   and no panel was tied to them. Now one tab is in the Tab order, Left/Right and Home/End move the
   selection with the focus, and the panel is named by the selected tab.
6. **Fixed 2026-12-14.** `Cancel` on the Pre-Restore Inspector, and a backup file that cannot be
   read, dropped focus on the page body; the confirming button also sat just below the fold at 390.
   Now a refusal puts focus on its own sentence, `Cancel` returns focus to the door that opened the
   preview, and the preview scrolls its confirm row into view.

**What I could not check:** a real Android phone and its on-screen keyboard, a screen reader's actual
speech, and creating pairings from a calendar file (the walk workspace had no animals, so every
entry was skipped by design).

## PART 2 — FOR AI / DEVELOPERS

Method: Playwright in the cloud browser against the live Pages preview, `390 × 844`, Chromium 158,
`page.setViewportSize` per script; touch through `Input.dispatchTouchEvent` at the same width. Axe
was not run. Accessible names were read with `getByRole` (a name that resolves is a name in the
accessibility tree) and state with `isChecked()` / `aria-*` attributes; the code below is quoted only
to say where each behaviour comes from.

| # | Result | Control | What I did | What happened |
| --- | --- | --- | --- | --- |
| 1 | Pass | `Calendar Destination Mode` radios in Settings §4 | Clicked each row's text; keyboard Tab, ArrowDown ×2, Space; two CDP touch taps | Tick, sage border and focus all moved to the row I picked; two quick taps ended on the second row |
| 2 | Fixed 2026-12-14 (was a fail, medium) | Dialog "Import from a calendar file", opened by `Review a calendar file (.ics)…` | Opened it, then pressed Tab 6 times | Was: focus stayed on the opener, walked the page behind the dialog, then left the dialog. Now: focus lands on `Close`, Tab cycles Close → file input → Close, and the page behind is inert |
| 3 | Fixed 2026-12-14 (was a fail, medium) | Same dialog | Pressed Escape | Was: the dialog stayed open. Now: it closes |
| 4 | Fixed 2026-12-14 (was a fail, medium) | Same dialog, `Close` | Clicked `Close` | Was: focus went to `BODY`. Now: focus returns to `Review a calendar file (.ics)…` |
| 5 | Fixed 2026-12-14 (was a fail, medium) | Same dialog, reopened | Chose `my-calendar.ics`, closed, reopened | Was: "1 entry in my-calendar.ics · 1 skipped" with an empty file input. Now: an empty review with an empty file box |
| 6 | Fixed 2026-12-14 (was a fail, medium) | Same dialog, `Calendar file (.ics)` input | Chose `notes-renamed.ics` (not a calendar) | Was: only the title, `Close` and the file label. Now: "“notes-renamed.ics” has no calendar entries that could be read. Choose another calendar file." |
| 7 | Pass | Same dialog, `Load the sample calendar` | Loaded the sample on an empty workspace | "4 entries in Sample calendar · 0 matched · 0 ready · 4 skipped", each skip naming its reason; `Create 0 pairings` disabled |
| 8 | Fixed 2026-12-14 (was a fail, low–medium) | Hub tabs `All Sections`, `01 · System Backup`, `02 · Imports`, `03 · Exporters` | Clicked `02 · Imports`, then ArrowRight, then Tab | Was: ArrowRight did nothing, all four had `tabIndex=0`, no `aria-controls`, no `role="tabpanel"`. Now: one Tab stop, ArrowRight/Left and Home/End move focus and selection, each tab names `#hub-sections-panel` and the panel is named by the selected tab |
| 9 | Pass | Hub `02 · Imports` targets | Measured every control at 390 | Tabs 153×51; `Merge (.JSON / .ZIP)` 314×44; `Restore / Replace (.JSON / .ZIP)` 314×44; `Load .SQLITE File` 314×44; `Source Platform` 306×40; `Default Species` 306×40; none hidden by the bottom bar |
| 10 | Pass | `Source Platform` select, `Default Species (Pick from list or type custom)` | Tabbed the section; typed `Ra`, ArrowDown ×2, Enter, Escape | Tab order: `03 · Exporters` → Merge → Restore → Load → Source Platform → Default Species → file button, each with the 2 px sage ring; Enter set `Rabbit` and kept focus in the input; the picker exposes `role="combobox"`, `aria-expanded`, `aria-activedescendant` and a `listbox` |
| 11 | Fixed 2026-12-14 (was a fail, low) | `Restore / Replace (.JSON / .ZIP)` | Chose `bad-backup.json` | Was: clear sentence, focus on `BODY`. Now: focus lands on the refusal sentence itself, and the next Tab reaches `Merge (.JSON / .ZIP)` then `Restore / Replace (.JSON / .ZIP)` |
| 12 | Fixed 2026-12-14 (was a fail, low) | Pre-Restore Inspector `Cancel`, `Confirm & Replace Workspace Data` | Chose the app's own backup, then `Cancel` | Was: `Cancel` dropped focus to `BODY`, and the confirm button sat at y 855–897 in an 844 px viewport. Now: the confirm row is scrolled into view (y 372–414 in the same viewport) and `Cancel` returns focus to `Restore / Replace (.JSON / .ZIP)` |
| 13 | Note | Startup guard | Reloaded the page 3 times inside 60 s | "Crash-Loop Protection Activated" with `Reload Clean App`; recovery worked. A walk artifact, not a keeper defect |

Each finding with its detail and its fix:

### 1. Pass — the three calendar choices do not stick on the desktop baseline

**What I did.** In Settings I opened `Calendar Integration & Task Alarms` and worked the
`Calendar Destination Mode` group: clicked each row's text (not just the 16 px radio), pressed
`Tab`, `ArrowDown`, `Space`, and sent CDP touch taps, including two taps with no wait between them.

**What happened.** With done against every method: the tick moved to the row I picked, that row's
border turned sage (`rgb(141, 214, 163)`), focus landed on that row's radio, and
`getByRole('radio', { name: '…' })` resolved for all three titles with the right `checked` state.
`Space` on a focused, unselected radio selected it. The rows are 104 / 104 / 73 px tall, so the tap
target is the whole row, not the 16 px circle. The chosen mode survived a full reload of the app.

**What should happen.** Exactly this. Kim's A16 symptom is not reproduced on this baseline.

**The controls.** `Calendar Destination Mode` → `Google Calendar Web Links + .ICS Fallback`,
`External / Desktop Calendar App (Outlook, Apple, Android)`, `Offline .ICS File Download Only`
(`src/components/settings-sync/CalendarSection.tsx`, `name="calendar-delivery-mode"`).

**Caveat, stated rather than hidden.** After a pointer click or a tap, `:focus-visible` is false and
the radio draws no ring; only the keyboard draws the 2 px solid sage ring. The selected row keeps its
sage border and tint, so the choice still reads, but a keeper with weak eyes gets no ring when they
tap. If the choice should be obvious after a tap, add a pointer-state ring.

### Fixed 2026-12-14 — findings 2 to 6 in one change

The dialog now uses the house pieces every other dialog uses, so this surface stops being the odd
one: `useAccessibleDialog` for the focus trap, Escape, the inert page behind and the focus return,
and `DialogShell` for the `role="dialog"` element. Nothing new was written into the boot chunk — the
hook, the shell and the `inert`/scroll handling were already on the keeper path.

| Finding | What changed | The control | The check |
| --- | --- | --- | --- |
| 2 | Focus moves to `Close` on open; Tab and Shift+Tab stay inside; the page behind is inert and its scroll is locked | Dialog opened by `Review a calendar file (.ics)…` | `moves focus into the dialog on open and keeps Tab inside it` |
| 3 | Escape closes the dialog (the hook's topmost-dialog rule) | Same dialog | `closes on Escape` |
| 4 | Any close returns focus to the opener button; a dialog opened another way still restores what had focus | Same dialog, `Close` / Escape | `returns focus to the button that opened it when it closes` |
| 5 | An open with no sample and no fetched entries starts a clean review: rows, file name, picks, choices and the status line are cleared | Same dialog, reopened | `reopens with a clean review, not the last file's rows` |
| 6 | A chosen file with no readable entry says so, in the dialog, with the file's name in the sentence | `Calendar file (.ics)` input | `says a file that is not a calendar could not be read, instead of going blank` |

The words a keeper already read are unchanged, the buttons are the same, and the review flow is the
same. The dialog has no X button; `Close` is the only button that closes it, and it is the one that
now returns focus.

Where it was seen: a local build of `27ef18780` on the dev server, Chromium at 390 × 844, opened from
Settings → `Calendar Integration & Task Alarms` → `Review a calendar file (.ics)…`. Focus landed on
`Close`, Tab cycled Close → file input → Close with 21 background nodes inert and `body` scroll
locked, Escape closed it and focus returned to the opener, reopening showed an empty review, and
`notes-renamed.ics` produced the sentence above. The keeper-walk preview (`84e9bb3a`) still shows
the old behaviour until the next Pages deploy.

### 7. Pass — the sample calendar explains its skips

**What I did.** Pressed `Load the sample calendar` on the empty workspace.

**What happened.** "4 entries in Sample calendar · 0 matched · 0 ready · 4 skipped", with one line
per entry ("Skipped SAM - bred Example Sire x Example Dam — Code SAM is not assigned to a species
yet.") and `Create 0 pairings` disabled. Correct for a workspace with no species code.

### Fixed 2026-12-14 — findings 8, 11 and 12 in one change

The hub's jump bar now behaves as a tab list, the restore door keeps the keyboard where the reason
is, and the Pre-Restore Inspector comes into reach on a phone. The words, the look, the section names
and the flow a keeper already knows are unchanged; the four guides behind the change were already in
the hub's own chunk, so no new module, no dependency and no boot bytes.

| Finding | What changed | The control | The check |
| --- | --- | --- | --- |
| 8 | One tab is in the Tab order (`tabIndex` 0 on the selected tab, -1 on the rest); Left/Right and Up/Down step with wrap, Home/End jump to the ends, and the shown section follows the focus; every tab carries `id="hub-tab-<section>"` and `aria-controls="hub-sections-panel"`, and the one panel region carries `role="tabpanel"` and `aria-labelledby` of the selected tab | Tabs `All Sections`, `01 · System Backup`, `02 · Imports`, `03 · Exporters` | `keeps one tab in the Tab order and moves the selection with the arrow keys`, and `ties each tab to the panel it controls, named by the selected tab`, both in `hubHeader.render.test.tsx` |
| 11 | The refusal sentence is itself the focus target (`tabIndex={-1}` on the alert, focused when a new refusal arrives and not on a plain section switch), so the reason is read and the keyboard continues from the doors below it | `Merge (.JSON / .ZIP)` / `Restore / Replace (.JSON / .ZIP)` refusal alert | `puts focus on the refusal sentence itself, so the reason is where the keyboard stands` in `importExportHubBackupRestore.render.test.tsx` |
| 12 | Opening the preview scrolls its confirm row into view, so `Confirm & Replace Workspace Data` is on screen at 390 without the keeper hunting for it; `Cancel` returns focus to the door that opened the preview (Merge or Restore, by mode) | `Confirm & Replace Workspace Data`, `Cancel` | `brings the inspector confirm row into view and sends Cancel back to the door that opened it`, same file |

Where it was seen: a local build of `90333f2e4` on the dev server, Chromium at 390 × 844, on the
Import / Export Hub:

- Tabs: the selected tab was the only `tabIndex=0` one. ArrowRight moved `All Sections` →
  `01 · System Backup`, and focus, `aria-selected` and the panel's `aria-labelledby` moved with it.
  End went to `03 · Exporters`, Home went back to `All Sections`, and ArrowLeft from the first tab
  wrapped to the last. The tab row looks the same as it did on the walk.
- Refusal: `bad-backup.json` put focus on the alert (`DIV`, `tabindex="-1"`) carrying
  `"bad-backup.json" could not be read as a backup. Nothing in your workspace was changed. Try that
  file again, or pick another backup.` The next Tab reached `Merge (.JSON / .ZIP)`, then
  `Restore / Replace (.JSON / .ZIP)`.
- Inspector: the app's own `pedigree-full-backup-2026-12-14-193328.json` opened the preview and the
  page scrolled itself; `Confirm & Replace Workspace Data` sat at y 372–414 in the 844 px viewport
  (it was at y 855–897 before). `Cancel` closed the preview and left focus on
  `Restore / Replace (.JSON / .ZIP)`.

The tab row stayed inside the phone width and no section changed its words.

### 13. Note — the startup guard fired during the walk

**What I did.** Reloaded the preview URL three times inside 60 s while writing each script.

**What happened.** "Crash-Loop Protection Activated — detected 3 interrupted startups within 60
seconds…", with `Reload Clean App`. That button recovered the app with the workspace intact.

**What should happen.** Nothing to change: it is the guard doing its job. Recorded so a later reader
does not mistake it for a keeper bug.

### What this walk does not prove

- Nothing about a real Android A16 tap loop, a real on-screen keyboard, or a real screen reader.
- Nothing about creating pairings from a calendar file: the workspace had no animals, so every row
  was skipped by design and `Create 0 pairings` stayed disabled.
- Sizes were measured at 390 only, not at 360 or 1280.
