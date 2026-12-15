SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Skip link and sample-dialog Escape — state page

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Two keyboard defects from the 2026-12-15 keyboard pass are fixed.

1. **Skip link.** The link is first in the shell and is now pinned as the first Tab stop on every
   published deep-link route. Activating it prevents the hash jump and moves focus directly to
   `#main-content`, so browsers and tests do not rely on default fragment behaviour. The styles
   moved from the long Tailwind class list in `src/App.tsx` to `.skip-link` in `src/index.css`, so
   the entry chunk stays inside its unchanged 372 KiB ceiling.

   A clean-load baseline on the tested build already showed the link first at 390x844 and 1280x900;
   the reproducible failure was focus not being moved by the link's own handler, which the new test
   caught before the fix.

2. **Sample-before-add dialog.** Escape now closes the dialog and leaves the sample records in
   place. Focus returns to the `Add Rabbit` button that opened it. The dialog keeps its Tab trap and
   its two explicit answers: remove the sample records then add, or keep both.

### What was checked in the browser

Real headless Chromium (Playwright's bundled build) against the production `dist/` served on
`http://127.0.0.1:3011`, with the seeded sample Rabbit workspace, at **390x844** and **1280x900**,
using real Tab, Shift+Tab, Enter and Escape presses:

- On `/herd/`, the first Tab lands on `Skip to main content`; Shift+Tab leaves the page, Tab returns
  to the skip link, and Enter moves focus to `MAIN#main-content` at both widths.
- With `Add Rabbit` focused through real Tab presses, Enter opens the sample dialog and focus moves
  to `Remove 327 sample records, then add`. Shift+Tab goes to `Keep both`; Tab returns to the first
  button.
- Escape closes the dialog, the sample records remain, and focus returns to `Add Rabbit` with the
  2 px sage outline at both widths.
- Page errors: 0. Console errors: 0.

### Screenshots

In `docs/agent/state/keyboard-skip-and-escape-2026-12-15/`:

- `skip-focus-390.png`, `skip-focus-1280.png` — skip link focused at the top-left.
- `sample-dialog-open-390.png`, `sample-dialog-open-1280.png` — sample dialog open with focus on its
  first button.
- `sample-escape-focus-add-390.png`, `sample-escape-focus-add-1280.png` — dialog closed, focus back
  on `Add Rabbit`.

### What a person checking by hand should look at

- Reload a page, press Tab once: `Skip to main content` should appear at the top-left. Press Enter:
  focus should move into the main content.
- In Herd with sample records, Tab to `Add Rabbit` and press Enter: the sample question opens.
  Press Escape: the question closes and focus returns to `Add Rabbit`; the sample records are still
  listed.

## PART 2 — FOR AI / DEVELOPERS

### Changes

- `src/App.tsx` — skip link stays first in the shell; `onClick` calls `preventDefault()` and focuses
  `#main-content`; class moved to `.skip-link`. The sanctioned boot edit re-pinned
  `BOOT_ENTRY_LOCK_CHECKSUMS` for `src/App.tsx` and the line in `EXTRACTION_INVENTORY.md` with
  `npm run relock:boot -- --write`.
- `src/index.css` — `.skip-link` hidden-by-default and visible-on-focus styles matching the old
  utility classes (rect measured 151x32 at 8,8; 2 px sage outline).
- `src/components/herd/HerdOverlays.tsx` — new `onDismissSampleBeforeAdd` prop passed to
  `useAccessibleDialog`'s `onClose`; removed `closeOnEscape: false`.
- `src/components/HerdScreen.tsx` — passes `onDismissSampleBeforeAdd: () => setShowSampleBeforeAdd(false)`.
- `src/components/__tests__/firstRunDeepLinks.render.test.tsx` — one test per published
  deep-linkable route: skip link is the first focusable element and activating it focuses
  `#main-content`.
- `src/components/__tests__/herdRegistry.render.test.tsx` — sample dialog closes on Escape, returns
  focus to `Add Rabbit`, and does not delete sample data.
- `src/components/__tests__/herdOverlays.render.test.tsx` — required prop added to the props helper.

### Red-first evidence

- Before the fixes: `npx vitest run src/components/__tests__/firstRunDeepLinks.render.test.tsx
  src/components/__tests__/herdRegistry.render.test.tsx` — **11 failed / 43 passed** (10 skip-link
  route cases stayed on the link; the sample-dialog Escape case stayed open).
- After the fixes: `npx vitest run src/components/__tests__/firstRunDeepLinks.render.test.tsx
  src/components/__tests__/herdRegistry.render.test.tsx
  src/components/__tests__/herdOverlays.render.test.tsx` — **75 passed / 0 failed**.

### Final proof

- `npx tsc --noEmit` — exit 0.
- `npm run build` — exit 0.
- `npm run verify:chunks` — PASS: 108 chunks, 620 static edges, 0 cycles, largest code chunk 372 KiB
  (entry `380,788 B` = 371.86 KiB, 140 B under the unchanged 372 KiB ceiling), precache 128 entries /
  4,412 KiB, boot 25 chunks / 1,203 KiB.
- `npm run verify:gates` — PASS (run on the final tree).
- `npm run audit:docs -- --check` — 0 findings (this page indexed in `docs/README.md`).

### Landing status

- Fix commit `1686e61c1` on branch `freebuff/c9b795cb61fd75a8e0c42bf7`; a follow-up
  docs/wire status commit sits on the same branch.
- Not landed: `origin/main` at `bec52c524` is red — `Analyze java-kotlin` completed with failure
  (actions run `49534955055`, job `152508740739`) while build, deploy, guard, preflight and lint
  passed. `npm run land` was not run.
- Next: once `origin/main` is green, merge `origin/main` into this branch, re-run the gates and
  land with `npm run land`.

### Constraints kept

The 21 fields with an accessible name but no visible label were not changed. Not touched:
`prompts/master_system_prompt.md`, the scorecard, the deploy file pair, budgets, gates, block
lists, `AskKim/Pedigree` and its release branch, or any `docs/plans/workorder-*.yaml`. No
dependency added.
