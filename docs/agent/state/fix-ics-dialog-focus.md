SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — the .ics review dialog's focus, Escape, focus return, clean reopen and unreadable file

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

**Chat:** Freebuff. **Branch:** `freebuff/b63fdfcc34a5918f916074f1`, cut from `84e9bb3a` and synced
with `origin/main`. **Commit:** `27ef18780`. **Landed:** through the Merge Train on 2026-12-14.

This is findings 2 to 6 of the 2026-12-14 keeper walk
([the walk page](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md)). Kim picked this set
first because the dialog is the keeper's path into a calendar import and one contained surface.

### What the keeper met before this change

Opening `Review a calendar file (.ics)…` left the keyboard on the page behind the dialog, and Tab
walked out of it. Escape did nothing. `Close` dropped focus on the page body instead of the button
that opened the dialog. Reopening the dialog showed the previous file's rows next to an empty file
box. A file that is not a calendar got no message at all; the panel just went blank below the file
label.

### What a keeper meets now

- Focus moves to `Close` when the dialog opens. The page behind it is inert and its scroll is locked.
- Tab and Shift+Tab stay inside the dialog: Close → file input → Close.
- Escape closes the dialog. So does `Close`. Either way, focus goes back to
  `Review a calendar file (.ics)…`.
- Every open starts a clean review. A sample calendar or fetched Google entries still seed it; a
  plain open shows no rows and an empty file box.
- A chosen file with no readable entry says, in the dialog:
  `“notes-renamed.ics” has no calendar entries that could be read. Choose another calendar file, or
  check that this one is a .ics export.`

Nothing else about the dialog changed: the same words where they were right, the same buttons, the
same review flow. There is no X button on this dialog; `Close` is its only close button and it is the
one that now returns focus.

## PART 2 — FOR AI / DEVELOPERS

### The change

`src/components/CalendarImportModal.tsx`:

- It now renders through `DialogShell` with the ref from `useAccessibleDialog<HTMLDivElement>({ isOpen: open, onClose })`.
  That one hook already owns initial focus, the Tab trap, Escape on the topmost
  `[role="dialog"][aria-modal="true"]`, the `inert` background, the body scroll lock and focus
  restore — the same code `AnimalEditorModal`, `AboutModal`, `BreedingCalendarModal` and the rest
  use. A comment says so at the call site.
- The open effect now always resets `rows`, `fileName`, `picks`, `choices`, `showAll` and
  `applyMessage`; a seed (`initialIcsText` or `initialEvents`) replaces the empty review. The old
  early `return` when there was no seed is what left the last file's rows on screen.
- A `fileName && rows.length === 0` block renders the unreadable-file sentence in `role="status"`.
  Before it, the count line, the `Nothing matched` sentence and the `Create` button all sat inside
  `rows.length > 0`, so zero rows rendered nothing.

No shared helper was added and no new module entered the boot set: `useAccessibleDialog`
(`src/utils/useAccessibleDialog.ts`) and `DialogShell` (`src/components/DialogShell.tsx`) were
already reachable from the keeper path. The measured cost is the import reference plus the reset
branch and one sentence.

### The failing-first tests

Written first, run red (5 failed, 6 existing passed), then made green, in
`src/components/__tests__/calendarImportModal.render.test.tsx`:

| Finding | Test |
| --- | --- |
| 2 | `moves focus into the dialog on open and keeps Tab inside it` — also asserts the opener is `inert` while open, and wraps both Tab and Shift+Tab. jsdom has no layout, so this test stubs `Element.prototype.getClientRects` for the house hook's visible-element filter and restores it at the end. |
| 3 | `closes on Escape` |
| 4 | `returns focus to the button that opened it when it closes` |
| 5 | `reopens with a clean review, not the last file's rows` — a `Harness` with two real openers (sample and plain) and the sample cleared on close, the way `CalendarSection` clears it |
| 6 | `says a file that is not a calendar could not be read, instead of going blank` |

The existing six tests in that file, plus `calendarImportHubApply.render.test.tsx` and
`componentsBindingBacklogResiduals.test.tsx`, stay green: 95 tests passed across the three files.

### Checks seen

- `npx vitest run` on the three files above → 95 passed.
- `npx tsc --noEmit` → clean (exit 0).
- `npm run build` → exit 0; `dist/sw.js` written, 130 precache entries.
- `npm run verify:bundle-budget` → PASS in both directions. Keeper: 110 chunks, 630 static edges,
  largest code chunk `index-7bOttcjT.js` 382,028 B = 373.07 KiB against the 374 KiB ceiling
  (948 B left), boot 26 chunks / 1,190 KiB, precache 130 entries / 4,377 KiB.
- `npm run verify:gates` → PASS (run on the docs commit; see the wire entry).

### Walked in the browser at 390

A local build of `27ef18780` on the Vite dev server, Chromium at 390 × 844, from Settings →
`Calendar Integration & Task Alarms` → `Review a calendar file (.ics)…`:

- Open → `document.activeElement` was the dialog's `Close` button; 21 background nodes carried
  `inert`; `document.body.style.overflow` was `hidden`.
- Eight Tabs → `Close` → file input → `Close` → …, never outside the dialog.
- Escape → dialog gone, focus on `Review a calendar file (.ics)…`, `inert` count 0, body overflow
  restored to empty.
- A chosen `my-calendar.ics` showed `1 entry in my-calendar.ics · 0 matched · 0 ready · 1 skipped`;
  `Close` put focus back on the opener.
- Reopen → a clean review, empty file box, no count line.
- `notes-renamed.ics` → the unreadable-file sentence above, in a `role="status"`.

The Pages preview still served build `84e9bb3a` during this job, so it shows the old behaviour until
the next deploy of `main`.

### Still open, on purpose

- Findings 8, 11 and 12: the hub's `role="tab"` set had no arrow keys, no roving Tab and no
  `tabpanel`; `Restore / Replace` and the Pre-Restore Inspector dropped focus on `BODY` for a bad
  backup and on `Cancel`, and the confirming button sat just below the fold at 390. **Fixed
  2026-12-14 in `90333f2e4`** — see [fix-hub-tabs-and-restore-focus.md](./fix-hub-tabs-and-restore-focus.md).
- The A16 tap loop Kim reported is still not reproduced on the desktop baseline; her phone's build
  version is the next thing that would settle it, and this job did not wait on it.
