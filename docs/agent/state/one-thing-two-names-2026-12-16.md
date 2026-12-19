SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — One thing, two names, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

Idle job 23 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): one thing, two names. Findings are in
[`docs/agent/findings/ONE_THING_TWO_NAMES_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/ONE_THING_TWO_NAMES_2026-12-16.md).

**No app copy or code changed.** This is a look-and-record branch only. It found **23 pairs**:
9 harmless and 14 misleading. The worst three are Archived/Retired/Cull, Weight decimal lbs vs
lbs/oz, and Kindling/Litter/Kits/Offspring. Every wording choice is left open for Kim.

**What was checked:** the production keeper build at 390 × 844 and 1280 × 900 in the app browser
tools, one seeded Rabbit workspace (`Names Walk 390`: 293 sample animals, 327 records, 11 Active,
282 Archived, 3 breedings, 7 chores), 17 screens, 34 screenshots under
[`docs/agent/state/one-thing-two-names-2026-12-16/`](./one-thing-two-names-2026-12-16/).

**Branch and main:** branch `job-23-one-thing-two-names`, cut from `origin/main` `90ff630dd`.
`origin/main` was **red** at that commit, so the branch was pushed and not landed through the
Merge Train. Failed checks: CI run `49615610669` job `Test, Typecheck & Build`; Deploy to GitHub
Pages run `49616069891` job `build` (`152798456974`).

## PART 2 — FOR AI / DEVELOPERS

### Activity

- Branch: `job-23-one-thing-two-names`, cut from `origin/main` `90ff630dd`.
- Build: `npm run build` on `90ff630dd`; `dist/build.json` entry `assets/index-u8sLUt8e.js`,
  `builtAt` `2026-12-16T07:24:24.063Z`, `dev: false`.
- Browser: Playwright headless Chromium through the app browser tools; one seeded Rabbit workspace
  (`Names Walk 390`) walked at 390 × 844, then the same tab resized to 1280 × 900.
- Screenshots: 34 PNG files under
  [`docs/agent/state/one-thing-two-names-2026-12-16/`](./one-thing-two-names-2026-12-16/).
- No source, copy, gate, ceiling, budget or count change. Only docs, screenshots and the `bo` wire
  entry were added.

### Checks

- `npm run verify:agent-doc-links` — PASS: `1671 Markdown link(s) across 318 file(s) ... resolve
  from the folder each is written in, and 215 #fragment(s) match a heading in the file they open.`
- `npm run verify:gates` — PASS: `every gate in this half is green.` (Coverage floor not run by
  this command; this is a docs-only change.)

### What this walk does not prove

- A real phone, a real thumb or a screen reader.
- Hidden modules omitted from the keeper build.
- The duplicate ear-number dialog, Delete Animal dialog, Sold/Deceased offload prompt, Offloaded
  animals dialog, Archived empty state and exporter subject-list text in a browser.
- Any wording decision; every choice is left open for Kim.
