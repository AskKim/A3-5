SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Birth Date prehighlights its existing text on focus/tap

**Last-Edited Timestamp:** 2026-12-17
**Chat:** Freebuff (this chat)
**Branch:** `fix/birth-date-select-all-1`
**Base:** fresh `origin/main` `04bee84e3`, fetched 2026-12-17
**Job:** fix Kim's defect `BIRTH-DATE-SELECT-ALL-1` on the Add Rabbit Record form
**Images:** [`./birth-date-select-all-2026-12-17/`](./birth-date-select-all-2026-12-17/)

## PART 1 — FOR HUMANS

Kim reported that the Birth Date field starts with a cursor instead of prehighlighted text when a
date already exists, so she has to backspace `12/31/2026` before typing a new date. She also said
"no drop down needed, has calendar button." The field stays the existing three text parts
(`Birth month`, `Birth day`, `Birth year`) with the existing `Choose a birth date` calendar button;
no pickers were added and the calendar button did not change.

### Red first, then green

- The new test `prehighlights the whole birth date on focus and replaces it cleanly when typing
  (BIRTH-DATE-SELECT-ALL-1)` in
  `src/components/__tests__/animalEditorModalRefusals.render.test.tsx` failed on unmodified
  `origin/main`: `AssertionError: expected [ 2, 2 ] to deeply equal [ +0, 2 ]` at the month
  selection check. Result: 1 failed | 6 skipped.
- After the fix the focused files passed: 3 files, 54 tests
  (`animalEditorModalRefusals.render.test.tsx`, `animalEditorModal.render.test.tsx`,
  `componentsEditorAndModalResiduals.test.tsx`).

### Root cause

The Birth Date field is three text inputs (`Birth month`, `Birth day`, `Birth year`) inside one
group. None of them selected its existing text on focus, so Chromium placed a caret at the end or
at the tap point (`selectionStart === selectionEnd`). The three parts also did not move focus to the
next part when a part reached its maximum length, so typing a new date over an existing one did not
replace the whole date cleanly. There is no shared date input component: the only other Birth Date
field is the Bench quick-add form's inline native `<input type="date">`, so no shared component
needed a change.

### What changed

- `src/components/AnimalEditorModal.tsx` adds `onFocus` handlers to all three Birth Date parts.
  `selectBirthDatePart` calls `event.currentTarget.select()`, so the tapped part's existing text is
  selected as a whole. It selects only the focused part: selecting the other two parts from the
  focus handler caused a focus/select recursion in Chromium (`RangeError: Maximum call stack size
  exceeded`), caught during the browser check and fixed before landing.
- `handleBirthDatePartChange` now advances focus from month to day and from day to year when a part
  reaches its maximum length (2, 2, 4) and the previous value was shorter. Each newly focused part
  selects its existing text, so typing `01`, `15`, `2025` over `12/31/2026` replaces the whole date
  without backspacing. Deliberate partial edits still work: tap one part, replace only that part.
  Backspace still clears the selected part and the hidden date input follows the parts.
- The existing hidden `<input type="date">`, `Choose a birth date` button, labels, group markup and
  future-date refusal (`Birth date cannot be in the future.`) are unchanged.
- No wording, gate, ceiling or budget changed.

### Browser look at 390 × 844 and 1280 × 900

Headless Chromium 159.0.8154.6 (Playwright 1.65.2) opened the built `dist/` from
`http://127.0.0.1:3012/herd/` in a fresh profile, finished Getting Started with an empty Rabbit
workspace, opened `Register First Rabbit` → `Add Rabbit Record`, and entered `12/31/2026`:

- At **390 × 844** with touch enabled, a real touch tap on `Birth month` after blurring selected
  `12` (`selectionStart 0`, `selectionEnd 2`, active element `Birth month`). Typing `01`, `15`,
  `2025` replaced the date to `01/15/2025` with focus advancing month → day → year and the hidden
  date input reading `2025-01-15`.
- A deliberate partial edit (blur, tap `Birth year`, type `2024`) changed only the year to
  `2024-01-15`. Tapping `Birth month` and pressing Backspace cleared only the month (`''`) and the
  hidden date input (`''`); typing `02`, `15`, `2024` refilled it to `2024-02-15`.
- Filling `12/31/2026` and pressing `Save this rabbit` showed the existing alert
  `Birth date cannot be in the future.` and kept the dialog open.
- At **1280 × 900**, tapping `Birth month` selected `02` (`selectionStart 0`, `selectionEnd 2`) on
  the existing `02/15/2024` date.
- Console errors: 0. Page errors: 0.
- Screenshots reviewed:
  [`birth-date-focused-390x844.png`](./birth-date-select-all-2026-12-17/birth-date-focused-390x844.png)
  shows `12` highlighted inside `12 / 31 / 2026` at phone width, and
  [`birth-date-focused-1280x900.png`](./birth-date-select-all-2026-12-17/birth-date-focused-1280x900.png)
  shows `02` highlighted inside `02 / 15 / 2024` at desktop width. The field remains three text
  parts, so the tapped part is highlighted as a whole and typing advances through the next parts;
  the calendar button is unchanged.

### Checks

- `npx vitest run src/components/__tests__/animalEditorModalRefusals.render.test.tsx` — red before
  the fix (1 failed | 6 skipped), green after (7 passed).
- `npx vitest run src/components/__tests__/animalEditorModalRefusals.render.test.tsx
  src/components/__tests__/animalEditorModal.render.test.tsx
  src/components/__tests__/componentsEditorAndModalResiduals.test.tsx` — 3 files, 54 tests passed.
- `npx tsc --noEmit` — exit 0.
- `npm run verify:gates` — PASS.
- `npm run build` — PASS.
- `npm run verify:chunks` and `npm run verify:hidden-omission` — PASS.
- `npm run verify:bundle-budget` — PASS.
- `npm run audit:docs -- --check` — PASS.
- `npm run verify:knowledge-base` — PASS after `npm run knowledge:write`.
- `npm run verify:landing-tree` — PASS.
- Recorded before landing: `npm run verify:coverage` stays CI-owned for this routine change.

### Files touched

- `src/components/AnimalEditorModal.tsx` (focus select on the three Birth Date parts and
  month → day → year auto-advance)
- `src/components/__tests__/animalEditorModalRefusals.render.test.tsx` (red-first
  `BIRTH-DATE-SELECT-ALL-1` test)
- `KNOWLEDGE_BASE.md` (regenerated when source line counts moved)
- `docs/agent/state/birth-date-select-all-2026-12-17.md` (this page)
- `docs/agent/state/birth-date-select-all-2026-12-17/` (two screenshots)
- `docs/README.md` (state page row)
- `docs/agent/README.md` (state page row)
- `docs/agent/team/wire/chats.md` and `docs/agent/team/wire/INDEX.md` (one chat wire entry)

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `BIRTH-DATE-SELECT-ALL-1` — on the Add Rabbit Record form, focusing/tapping Birth
  Date with an existing date left a caret instead of selecting the existing text, so the keeper had
  to backspace the old date. The field is `AnimalEditorModal.tsx`'s three-part Birth Date group
  (`Birth month`, `Birth day`, `Birth year`) plus the hidden native date input and the existing
  `Choose a birth date` button.
- **Fix:** `selectBirthDatePart(event)` calls `event.currentTarget.select()` on each part's
  `onFocus`. `handleBirthDatePartChange` compares the previous and next part length against the
  part limit (2 for month/day, 4 for year) and focuses `birthDayInputRef` after a completed month
  and `birthYearInputRef` after a completed day; the next part's `onFocus` selects its text. The
  handler deliberately selects only `currentTarget`; selecting all three refs from one focus
  handler recursed in Chromium because `select()` moved focus between parts.
- **Test:** `prehighlights the whole birth date on focus and replaces it cleanly when typing
  (BIRTH-DATE-SELECT-ALL-1)` sets the hidden date input to `2026-12-31`, focuses `Birth month`,
  asserts `[selectionStart, selectionEnd]` is `[0, 2]`, simulates typing `01`, `15`, `2025` as
  change events, asserts focus advances to day then year with their text selected, asserts the
  hidden date input is `2025-01-15`, then checks a partial year edit, a Backspace clearing only the
  month, refill to `2024-02-15`, and a clean save. On unmodified main it failed at the first
  selection assertion (`expected [ 2, 2 ] to deeply equal [ +0, 2 ]`).
- **Browser evidence:** production `npm run build` copied to `/tmp/4c9f-serve` and served on
  `127.0.0.1:3012`; headless Chromium 159.0.8154.6 via Playwright 1.65.2 with a fresh context at
  390 × 844 (`hasTouch: true`, `isMobile: true`) and resized to 1280 × 900. Real `locator.tap()`
  touch taps were used for the field interactions; screenshots are under
  `birth-date-select-all-2026-12-17/`.
- **Commits and landing:** recorded in the chat's wire entry and landed through the `queue-*`
  Merge Train on `main`.
