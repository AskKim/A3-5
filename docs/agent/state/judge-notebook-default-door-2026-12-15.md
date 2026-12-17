SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — the Judge's Notebook door under default settings

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Row U5 of `workorder-unreachable-screens` said the Judge's Notebook had no door under default
settings. The page itself exists in the tree, and its route is `judge`. The Rabbit Hub hid its
button until `settings.enableJudgeNotebook` was on or judging records existed, so a keeper on default
settings could not see a way into the screen even when the `judge` module was active in the audit
build.

**Before the fix:** in the audit build at 390 × 844, with `judge` turned on through the app's
browser-local override `{"judge":"active"}`, default settings and the sample herd, the Rabbit Hub
had no Judge's Notebook button on the empty card and no tile in the pulse strip. A desktop shortcut
`G` could open the route, but a phone keeper has no visible door.

**Final re-check (2026-12-15, later run):** the source fix below stays shape (a); see
`docs/agent/state/unreachable-u5-2026-12-15.md` and its 6 screenshots under
`docs/agent/state/unreachable-u5-2026-12-15/` for the re-walk on `4bd14acb` and the shape decision.

**What changed:** the Rabbit Hub door now depends only on `isAppRouteEnabled('judge')`. The empty
species card in `SpeciesDashboardScreen` and both tiles in `SpeciesPulseStrip` show the Judge's
Notebook button whenever the judge module is on, even with default settings and no judging records.
Pressing it opens the screen's existing activation page, which has the **Enable The Judge's
Notebook** button. No module was turned on, and hidden builds still omit the route and the door.

**Row order:** `next_action` pointed at U4 first. U4 is gated on a recorded keeper browser walk of
Storage Stress at 390 and 1280 that has not happened, and V1 waits for the `0.1.0-alpha.3` tag, so
U5 was the next open row not gated.

## PART 2 — FOR AI / DEVELOPERS

- Commit: `970517f42` (`fix(hub): show the Judge's Notebook door when judge is on`).
- Changed source:
  - `src/components/SpeciesDashboardScreen.tsx` — removed the `enableJudgeNotebook || judging
    records > 0` guard from the empty-herd card button.
  - `src/components/speciesDashboard/SpeciesPulseStrip.tsx` — removed the same guard from both
    pulse-strip buttons.
- Changed tests:
  - `src/components/__tests__/componentsScreenPanelsResiduals.test.tsx` — both hub launcher tests
    now assert default settings (`enableJudgeNotebook: false`) and no judging records show the
    button and navigate to `judge`.
  - `src/components/__tests__/speciesPulseStrip.render.test.tsx` — a new case turns the judge route
    on with default settings and asserts the tile opens `judge`.
- Record updated: `AskKim/buffy` `audits/AUDIT_BUILD_SCREENS.md` now records the 2026-12-15 door and
  its measurements.
- Proof run:
  - Focused suites: 2 files, 70 tests passed. Neighbouring suites (dashboard, pulse strip, judge
    notebook, smoke and residual suites): 9 files, 172 tests passed. Module hider/omission suites:
    4 files, 53 tests passed.
  - `npx tsc --noEmit` exit 0.
  - `npm run build` exit 0; `npm run verify:chunks` PASS: 110 chunks, 631 static edges, boot 26
    chunks / 1196 KiB, precache 130 entries / 4400 KiB.
  - `npm run verify:gates` PASS; budget check recorded in the landing block.
  - Browser proof in the audit build (`auditBuild: true`) with `judge` active in the browser-local
    override, default settings, at 390 × 844 and 1280 × 900: the door is present on the empty hub
    (`Judge's Notebook (0)`) and the seeded hub (`Judge's Notebook`), clicking it opens the Judge's
    Notebook activation page with the Enable button, `scrollWidth = clientWidth` at both widths,
    and no page errors.
- Byte cost: release asset bytes went from 4,903,130 to 4,902,839, a change of **−291 B**; the PWA
  precache went from 4,397.36 KiB to 4,397.08 KiB (−0.28 KiB). No chunk, chunk count, static edge or
  boot chunk changed; boot stayed 26 chunks / 1196 KiB against the 29-chunk / 1213-KiB ceiling.
- What is left: nothing on U5. U4 still waits for a recorded keeper Storage Stress browser walk and
  a passing `verify:chunks` check; V1 waits for the `0.1.0-alpha.3` tag.
