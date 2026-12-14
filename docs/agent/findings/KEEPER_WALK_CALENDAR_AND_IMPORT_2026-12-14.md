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

**What failed, worst first:**

1. The `.ics` review dialog does not take focus when it opens, does not keep Tab inside, and Escape
   does nothing. A keyboard keeper can tab behind the open dialog.
2. When the dialog closes, focus goes to the page body instead of back to the button that opened it.
3. Reopening the dialog shows the last file's rows with an empty file box, so old results look like
   a new review.
4. A file that is not a calendar gets no message at all — the dialog just goes blank below the file
   label.
5. The hub's tabs look right but respond to no arrow key, all four sit in the Tab order, and no panel
   is tied to them.
6. `Cancel` on the Pre-Restore Inspector, and a backup file that cannot be read, drop focus on the
   page body; the confirming button also sits just below the fold at 390.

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
| 2 | Fail (medium) | Dialog "Import from a calendar file", opened by `Review a calendar file (.ics)…` | Opened it, then pressed Tab 6 times | Focus stayed on the opener, then walked the page behind the dialog, then out of the dialog into background inputs |
| 3 | Fail (medium) | Same dialog | Pressed Escape | Dialog stayed open (`role="dialog"` still present), focus unchanged |
| 4 | Fail (medium) | Same dialog, `Close` | Clicked `Close` | Dialog closed; `document.activeElement` was `BODY` |
| 5 | Fail (medium) | Same dialog, reopened | Chose `my-calendar.ics`, closed, reopened | Dialog showed "1 entry in my-calendar.ics · 0 matched · 1 skipped" with an empty file input |
| 6 | Fail (medium) | Same dialog, `Calendar file (.ics)` input | Chose `notes-renamed.ics` (not a calendar) | Dialog showed only the title, `Close` and the file label — no file name, no error, no count |
| 7 | Pass | Same dialog, `Load the sample calendar` | Loaded the sample on an empty workspace | "4 entries in Sample calendar · 0 matched · 0 ready · 4 skipped", each skip naming its reason; `Create 0 pairings` disabled |
| 8 | Fail (low–medium) | Hub tabs `All Sections`, `01 · System Backup`, `02 · Imports`, `03 · Exporters` | Clicked `02 · Imports`, then ArrowRight, then Tab | `aria-selected` and focus followed the click; ArrowRight did nothing; Tab moved to the next tab, because all four have `tabIndex=0`; no `aria-controls`, no `role="tabpanel"` |
| 9 | Pass | Hub `02 · Imports` targets | Measured every control at 390 | Tabs 153×51; `Merge (.JSON / .ZIP)` 314×44; `Restore / Replace (.JSON / .ZIP)` 314×44; `Load .SQLITE File` 314×44; `Source Platform` 306×40; `Default Species` 306×40; none hidden by the bottom bar |
| 10 | Pass | `Source Platform` select, `Default Species (Pick from list or type custom)` | Tabbed the section; typed `Ra`, ArrowDown ×2, Enter, Escape | Tab order: `03 · Exporters` → Merge → Restore → Load → Source Platform → Default Species → file button, each with the 2 px sage ring; Enter set `Rabbit` and kept focus in the input; the picker exposes `role="combobox"`, `aria-expanded`, `aria-activedescendant` and a `listbox` |
| 11 | Fail (low) | `Restore / Replace (.JSON / .ZIP)` | Chose `bad-backup.json`, then the app's own backup | Bad file: clear status sentence, focus on `BODY`. Good file: focus stayed on the button once and on `BODY` once |
| 12 | Fail (low) | Pre-Restore Inspector `Cancel`, `Confirm & Replace Workspace Data` | Chose the app's own backup, then `Cancel` | `Cancel` dropped focus to `BODY`; the confirm button sat at y 855–897 in an 844 px viewport, just below the fold |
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

### 2. Fail — the .ics dialog never takes focus, and Tab walks out of it

**What I did.** Opened `Review a calendar file (.ics)…` at 390 and pressed Tab six times.

**What happened.** On open, `document.activeElement` was still the opener button behind the overlay.
Tab 1 went to `Load the sample calendar`, still behind the dialog; Tab 2 to `Close`; Tab 3 to the
file input; Tabs 4–6 to `INPUT` controls behind the dialog (`insideDialog: false`). The overlay has
`role="dialog" aria-modal="true"`, but nothing is `inert` or `aria-hidden` behind it and there is no
focus trap.

**What should happen.** On open, focus moves into the dialog (the file input or `Close`); while it is
open, Tab and Shift+Tab stay inside it; the rest of the page is `inert` (or `aria-hidden`) so a
screen reader and the keyboard cannot reach it.

**The control.** `Review a calendar file (.ics)…` → dialog `Import from a calendar file`
(`src/components/CalendarImportModal.tsx`).

### 3. Fail — Escape does not close the .ics dialog

**What I did.** Pressed Escape with the dialog open.

**What happened.** The dialog stayed open and focus did not change.

**What should happen.** Escape closes the dialog, exactly like `Close`, and focus returns to the
opener.

**The control.** Dialog `Import from a calendar file`.

### 4. Fail — closing the dialog loses focus

**What I did.** Clicked `Close`.

**What happened.** The dialog closed and `document.activeElement` was `BODY`. The keeper's next Tab
starts at the top of the page.

**What should happen.** Focus returns to `Review a calendar file (.ics)…`.

### 5. Fail — the dialog reopens with the previous file's rows

**What I did.** Chose `my-calendar.ics` (one VEVENT), closed the dialog, opened it again.

**What happened.** The dialog reopened with "1 entry in my-calendar.ics · 0 matched · 0 ready ·
1 skipped" and `Create 0 pairings`, while the file input was empty. The rows survive the close
because only the Settings sample/event props are cleared on close; the parsed rows and the file name
are component state that never resets.

**What should happen.** Opening the dialog with no file and no sample shows an empty review, or keeps
the file and says it is still the same one. It must not show a review whose file box is empty.

**The control.** `Close`, then `Review a calendar file (.ics)…`.

### 6. Fail — a file that is not a calendar says nothing

**What I did.** Chose `notes-renamed.ics`, containing `this file is not a calendar at all`.

**What happened.** The dialog showed only the title, `Close` and the `Calendar file (.ics)` label. No
file name, no "nothing matched" sentence, no error. The reasoning is the render guard: the count
line, the "Nothing matched…" sentence and the `Create` button all live inside `rows.length > 0`, so a
file with zero readable entries renders nothing.

**What should happen.** The dialog names the file and says it holds no calendar entries that could be
read, so the keeper knows the file was seen and rejected — the same way a readable file is named.

**The control.** `Calendar file (.ics)` input in `Import from a calendar file`.

### 7. Pass — the sample calendar explains its skips

**What I did.** Pressed `Load the sample calendar` on the empty workspace.

**What happened.** "4 entries in Sample calendar · 0 matched · 0 ready · 4 skipped", with one line
per entry ("Skipped SAM - bred Example Sire x Example Dam — Code SAM is not assigned to a species
yet.") and `Create 0 pairings` disabled. Correct for a workspace with no species code.

### 8. Fail — the hub's tabs have no arrow keys, no roving Tab and no panel

**What I did.** Clicked `02 · Imports`, pressed ArrowRight, then Tab.

**What happened.** The click set `aria-selected="true"` and moved focus to the clicked tab. ArrowRight
changed nothing. Tab moved to `03 · Exporters` because all four tabs carry `tabIndex=0`. Every tab
has `aria-controls=null` and no element in the DOM has `role="tabpanel"`, so the selected section is
not associated with its tab.

**What should happen.** A tab list puts one tab in the Tab order and uses Left/Right (and Home/End) to
move and select; each tab names its panel with `aria-controls`, and the panel carries
`role="tabpanel"` with `aria-labelledby`.

**The control.** `All Sections`, `01 · System Backup`, `02 · Imports`, `03 · Exporters`
(`src/components/hub/HubHeader.tsx`).

### 9. Pass — hub targets are big enough at 390 and not hidden

**What I did.** Measured every interactive control in `02 · Imports` at 390 × 844 after scrolling each
into view.

**What happened.** Tabs 153×51; `Merge (.JSON / .ZIP)` 314×44; `Restore / Replace (.JSON / .ZIP)`
314×44; `Load .SQLITE File` 314×44; `Source Platform` select 306×40; `Default Species` combobox
306×40; `Review a Calendar (.ICS) File` 215×44; `Download Starter CSV Template` 237×42. None was
covered by the bottom navigation. On-screen keyboard coverage could not be measured in this browser.

### 10. Pass — keyboard order and the species picker

**What I did.** Tabbed from the `02 · Imports` tab through the section, then worked the species
picker: typed `Ra`, ArrowDown twice, Enter, Escape, Tab.

**What happened.** Focus order is `03 · Exporters` → `Merge (.JSON / .ZIP)` → `Restore / Replace
(.JSON / .ZIP)` → `Load .SQLITE File` → `Source Platform` → `Default Species (Pick from list or type
custom)` → file button, each with the 2 px sage ring. The listbox was 256 px tall and stayed inside
the viewport; ArrowDown set `aria-activedescendant="importer-species-opt-1"` ("Rabbit"); Enter set the
value to `Rabbit`, closed the list and kept focus in the input; Escape closed it; Tab left the input
and the list closed. Both the `Source Platform` select and the species box resolve by name.

### 11. Fail — restoring loses focus on the bad path, and sometimes on the good one

**What I did.** Chose `bad-backup.json` (`{"nope":true}`), then the app's own
`roundtrip-backup.json` from `Timestamped Full Backup (.JSON)`.

**What happened.** The bad file is reported well: "bad-backup.json could not be read as a backup.
Nothing in your workspace was changed." — in a status region. But `document.activeElement` was
`BODY` after the choice. With the good file the Pre-Restore Inspector appeared and focus stayed on
`Restore / Replace (.JSON / .ZIP)` in one run and was `BODY` in another.

**What should happen.** Focus stays on the button that opened the file picker (or moves to the status
sentence), so the keeper's next Tab continues from where they are.

### 12. Fail — Cancel drops focus, and the confirm button is just below the fold

**What I did.** Chose the app's own backup, read the inspector's geometry at 390, then pressed
`Cancel`.

**What happened.** `Confirm & Replace Workspace Data` sat at y 855–897 in an 844 px viewport — not
visible without a small scroll. `Cancel` closed the inspector and left focus on `BODY`.

**What should happen.** The confirming button is visible when the inspector opens (scroll it into
view, or put it above the detail), and `Cancel` returns focus to `Restore / Replace (.JSON / .ZIP)`.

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
