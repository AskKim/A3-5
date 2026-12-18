SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The Getting Started wizard: step 3 now opens at its top on a phone

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

The Getting Started wizard has three steps. On a phone, a keeper who scrolled to the bottom of
**Choose your species** and pressed **Continue** landed on **Choose how to start** with the page still
at its maximum scroll. The step's own header — `GETTING STARTED · STEP 3 OF 3`, the title and the
first line of the paragraph — sat above the screen. The choices and the **Finish setup** button were
visible, but the keeper had to scroll up to read which step they were on.

That is fixed. The next step now comes in from its top, with the same 20 px gap under the top bar that
step 1 has. The words, the step order and the three start choices are unchanged. The keeper still
reaches a saved record: **Finish setup** → **Register your first animal** → name → **Save Rabbit** →
`Wizard Walk Rabbit (No ID) saved.` and `Viewing 1–1 of 1`.

The earlier report's phone-header item was checked on `25d6a97dc` and did not reproduce. At 390 px
the top bar is 56 px tall, the wordmark starts at x 12 and is 143 × 44 px, the **Settings** button ends
at x 378 and is 91 × 44 px, and both sit 12 px from the screen edge. The wizard header starts 20 px
below the bar. Nothing overlaps and **Settings** is pressable. At 1280 px the same bar is 56 px tall
with 24 px gutters, the wordmark at x 24, the primary navigation at x 450 and **Settings** at x 1147.
It is closed as not reproduced, not fixed. A later walk can reopen it if it shows on a real phone.

## PART 2 — FOR AI / DEVELOPERS

### The report and the branch

The earlier walk page is
`KEEPER_WALK_SETUP_AND_FIRST_ANIMAL_2026-12-14.md` — retired 2026-12-18; see docs/agent/state/fix-wizard-2026-12-14.md, docs/agent/state/fix-first-animal-door-2026-12-15.md and docs/agent/state/fix-finding-5-first-screens-2026-12-15.md
(Bo, 2026-12-14). It records the step 2 **Continue** as a long scroll down and suggests a sticky action
row as optional polish. `git ls-remote --heads origin` has no
branch with `wizard` or `getting-started` in its name, so there was no report branch to read. Both
breaks were judged directly on `origin/main` `25d6a97dc`.

### Build and method

- **Build:** `npm run build` on `25d6a97dc`, base `/`, served from `dist/` on port 3010.
- **Browser:** the chat's cloud Chromium, at 390 × 844 and 1280 × 900. `window.innerWidth` and
  `window.innerHeight` were read back at each measurement.
- **Fresh workspace:** service worker and caches unregistered, `localStorage`, `sessionStorage`,
  IndexedDB and OPFS cleared, then reloaded.
- **Walk:** step 1 → **Continue** → step 2 → scroll to the bottom → **Continue** → step 3 → **Add your
  first animal** → **Finish setup** → **Register your first animal** → `Wizard Walk Rabbit` →
  **Save Rabbit**.

### Break 1 — still open before this change

At 390 × 844, after **Continue** on step 2:

| Reading | Before | After |
| --- | --- | --- |
| `scrollY` / maximum scroll | 127 / 127 | 0 / 127 |
| Wizard header top | −51 | 76 |
| Wizard title top | −26 | 101 |
| Step heading top | 155 | 282 |
| **Finish setup** top | 597 | 724 |
| Bottom bar top | 788 | 788 |

The step line was fully above the viewport and the title's top 26 px were cut. The cause is the shared
heading node: `headingRef.current?.focus()` is a no-op when the same `<h2>` already has focus, so the
page kept the previous step's scroll position. At 1280 × 900 the same walk opened step 3 at `scrollY`
0, header 76, title 101, **Finish setup** 567; the break was phone-only.

### Break 2 — checked on `25d6a97dc`, closed as not reproduced

At 390 × 844 the shell header measured 56 px tall, wordmark x 12, y 6, 143 × 44, **Settings** x 287,
y 6, 91 × 44, with 12 px left and right gutters. The wizard header started at y 76, the title at 101,
the step list at 229 and the card at 265. At 1280 × 900 the header was 56 px tall, wordmark x 24,
166 × 44, primary navigation x 450, 384 × 30, **Settings** x 1147, 99 × 38, with 24 px gutters. No
overlap, no clipping and no unreachable control. The last phone-header fixes are `671a16e5e` (the
wordmark's 44 px tap area) and `bb541e994` (the phone header controls); this run changed neither. It is
closed as not reproduced, not fixed; a later walk can reopen it if it shows on a real phone.

### The fix

`src/components/GettingStartedScreen.tsx`:

- a `sectionRef` on the wizard's `<section>`;
- the step effect now calls `headingRef.current?.focus({ preventScroll: true })` and, for step 2 and
  step 3, `sectionRef.current?.scrollIntoView({ block: 'start' })`;
- `scroll-mt-5` (20 px) on the section, so the step lands at the same 20 px gap under the sticky header
  that step 1 has at rest.

No new step, screen, field, setting, control or module. The words and the step order are unchanged.

### The failing-first test

`src/components/__tests__/gettingStarted.render.test.tsx` ›
`brings the next step into view from its top when Continue moves the wizard on`.

- Red on the old code: `expected "vi.fn()" to be called 1 times, but got 0 times`.
- Green after: 9 tests in the file pass.
- The test replaces jsdom's missing `scrollIntoView` with a spy and asserts that the wizard section,
  not the heading, is scrolled with `{ block: 'start' }`.

### Bytes

| Reading | Before | After |
| --- | --- | --- |
| Keeper entry chunk `dist/assets/index-*.js` | 380,824 B | 380,824 B |
| 372 KiB ceiling | 380,928 B | 380,928 B |
| Room under the ceiling | 104 B | 104 B |

`npm run verify:chunks` PASS on the branch: 110 chunks, 631 static edges, largest code chunk 372 KiB
(`index`), precache 130 entries / 4,400 KiB, boot 26 chunks / 1,196 KiB. No budget, ceiling, gate or
deploy file was touched. The change is in the lazy Getting Started chunk, so the entry chunk did not
move. On the merged landing tree with `origin/main` `d98aa40e7`, the entry chunk is 380,763 B (165 B
under the same 372 KiB ceiling) and `verify:chunks` passes; the 61 B difference comes from main's code,
not from this fix.

### Screenshots

`docs/screenshots/wizard-fix-2026-12-14/`:

- `before-390-step1.png`, `before-390-step2.png`, `before-390-step3-after-continue.png`,
  `before-390-step3-top.png`, `before-390-saved-record.png`
- `before-1280-step1.png`, `before-1280-step2.png`, `before-1280-step3-after-continue.png`,
  `before-1280-saved-record.png`
- `after-390-step1.png`, `after-390-step2.png`, `after-390-step3-after-continue.png`,
  `after-390-saved-record.png`, `after-390-saved-record-row.png`
- `after-1280-step1.png`, `after-1280-step2.png`, `after-1280-step3-after-continue.png`,
  `after-1280-saved-record.png`

### What this does not prove

- No real Android or iPhone, no touch tap, no on-screen keyboard and no screen reader.
- Break 2 was checked on `25d6a97dc` and did not reproduce, so it has no fix and no red test; the
  measurements above are the evidence that the phone header is correct on this tip. It is closed as
  not reproduced, not fixed; a later walk can reopen it if it shows on a real phone.
- `verify:coverage` is CI-owned and was not run locally.

### Branch

`fix/wizard-scroll-spacing`, cut from `origin/main` `25d6a97dc`. Pushed, not landed. The tip is the
branch head; read it with `git rev-parse fix/wizard-scroll-spacing`.
