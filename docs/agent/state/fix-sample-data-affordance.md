SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: sample-data removal menu affordance

**Last-Edited:** 2026-12-14

## PART 1 — FOR HUMANS

The two rows inside the "Remove sample data" menu did not look like buttons: they were plain text on
the panel. The owner reported it from her phone. They now look pressable — each has its own edge and
surface, a hover and press state, a focus ring for the keyboard, and a 44px tap height at phone
width. The row that removes everything also carries a bin icon, so it reads as the heavier choice
without leaning on its colour. Nothing else on the card changed.

## PART 2 — FOR AI / DEVELOPERS

### What this page is

The state page for one small fix: the two rows in the sample-data removal menu did not look like
anything you could press. The owner reported it on her own phone. This page records the branch, what
changed, what was proved at each width, and what is left. It stays until the work is landed and the
owner is happy with the look on her phone.

### Branch

- Branch: `freebuff/f95d167b79fdef589d0128da` (dev copy `AskKim/A3-5`).
- No `npm run land` was run. The owner sequences landings.

### What changed

`src/components/SampleDataNotice.tsx`, the two rows inside the `role="menu"` panel only.

- Each row is now a raised row: `border border-[var(--workspace-border)]` (the app raises that to the
  3:1 control border) and `bg-[var(--workspace-subtle)]`, which is a distinct surface from the panel's
  `--workspace-surface`. Full width is kept (`w-full`).
- Shape: `rounded-lg`, `px-3 py-2`, `min-h-[44px]` — measured 44 px tall at 390 px and at 1280 px,
  up from 36 px.
- Hover and press: the species row goes to a sage tint with a sage edge on hover and drops one pixel
  with a darker fill when pressed; the remove-all row goes to a solid terracotta fill with its own
  text colour on hover and on press.
- Keyboard focus: an explicit `focus-visible:outline-2` in the sage (terracotta on the destructive
  row) with a 2 px offset, in addition to the app-wide focus rule.
- The destructive row reads as the heavier choice without colour alone: a bin icon, a terracotta
  edge, bold text and a tinted surface.
- Not changed: the card around the menu, the menu button, the wording of both options, the counts,
  the confirmation panel and the flow. No dependency added.

### What was proved

Built with `npm run build`, served from a copy of `dist/` on the chat's preview host, and driven with
Playwright against the tab that held the seeded sample herd (327 records, 293 sample animals, 1
species — the owner's counts).

| Width | Before | After |
| --- | --- | --- |
| 390 x 844 @2x | rows 36 px tall, no edge, no surface | rows 44 px tall, full width 308 px, 1 px edge, raised surface |
| 1280 x 800 | rows 36 px tall, no edge, no surface | rows 44 px tall, full width 1174 px, 1 px edge, raised surface |

Also read from the live page: hover changes the row background and edge; a Tab into the open menu puts
a `solid 2px` outline with a `2px` offset on the focused row; the destructive row carries the bin icon.

Screenshots: `docs/screenshots/sample-data-affordance-2026-12-14/` — `before-390.png`,
`after-390.png`, `after-390-focus.png`, `before-1280.png`, `after-1280.png`.

Not proved: a light-theme render. The tab this browser runs opens in the app's dark theme, and the
theme is written as inline tokens on `<html>`, so a light render was not produced. The colour pairs
in both themes are covered by `npm run verify:contrast`, which passed.

### What is left

- The owner to look at the two screenshots, and to try the menu on her own phone.
- A landing decision (the branch is pushed, not landed).
- Optional: a light-theme screenshot if the owner wants the light look checked by eye too.
