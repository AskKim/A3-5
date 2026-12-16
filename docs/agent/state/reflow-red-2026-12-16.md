SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Reflow gate red on main — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Branch:** `fix/reflow-red-2026-12-16`
**Base:** `origin/main` tip `10664298f`, CI run `49712005183`
**Commit:** `8548193e9`

## PART 1 — FOR HUMANS

### What failed

The CI check `Test, Typecheck & Build` failed at the step
`Verify every screen reflows at 400% and 200% zoom` on `10664298f`. The local run of
`npm run build -- --base=/` then `npm run verify:reflow-browser` on that tip showed 27 problems at
exit 1. No screen overflowed. Every link-openable route except Home failed the screen-title check:

```
[verify:reflow-browser] FAIL — 27 problem(s):
  - dashboard @ 400 percent (320x512 @2x): the app served "All Species — The Free Pedigree Project" instead of the "Species Hub" screen — the ?route= link did not select this route, so this measurement is not about it
  - herd @ 400 percent (320x512 @2x): the app served "All Species — The Free Pedigree Project" instead of the "Herd" screen — the ?route= link did not select this route, so this measurement is not about it
  ... (9 routes x 3 viewports = 27)
```

### Why: the check, not the screen

First-run behavior changed in `f7fe64a24` ("hold Getting Started on every screen and say what a
clear means"). While setup is unfinished, the app lands on Home and shows Getting Started on every
route; after Finish setup it stays on Home (All Species). That is the intended product rule.

The reflow check opens `/?route=<route>` on a fresh profile, finishes Getting Started to get past the
wizard, and then read the page without asking for the route again. So it measured All Species nine
times at each viewport. The screens themselves were never opened and no screen overflowed.

### Decision and fix

The check was wrong for the new first-run rule. Fix the check, not the screen and not the assertion:
after `finishGettingStarted` returns true, request `/?route=<route>` again, wait for `#main-content`,
then wait for the route's own title and measure it. The title check, the blank-render floor, the
horizontal-scroll check and the clipped-element check are unchanged; no route was removed.

### Before and after

- Before (`10664298f`): `verify:reflow-browser` exit 1, `FAIL — 27 problem(s)`, all 27 title
  mismatches (`All Species` instead of the requested screen).
- After (`8548193e9`, same `dist/`): `verify:reflow-browser` exit 0,
  `PASS — 10 link-openable route(s) x 3 viewport(s) plus 0 in-app route(s) x 4 widths = 30 rendered measurements, every route rendered rather than blank, answered to its own ROUTE_TITLES name, kept its content on screen with no horizontal document scroll and nothing unreachable past the viewport.`

## PART 2 — FOR AI / DEVELOPERS

- **Change:** `scripts/verify-reflow-browser.ts` only: in `measureRoute`, after
  `finishGettingStarted(page)` succeeds, `page.goto(\`${origin}/?route=${route}\`)`, wait for
  `#main-content`, then `settleOnRouteTitle`. Header comments updated to name the first-run rule.
- **Red proof:** local run on `10664298f` with `npm run build -- --base=/` then
  `npm run verify:reflow-browser` exited 1 with the 27 problems quoted above (no scroll or clipped
  problem was reported).
- **Green proof:** re-ran `npm run verify:reflow-browser` after the script edit on the same build:
  exit 0, 30 measurements passed, 10 routes x 3 viewports. No build or screen source changed.
- **Not changed:** no app code, no test, no assertion, no route list, no budget, ceiling, deploy file,
  scorecard, `prompts/master_system_prompt.md`, AskKim or Pedigree path.
- **In-app half note:** `development` reported `could not be measured — TimeoutError:
  locator.setInputFiles: Timeout 15000ms exceeded.` in the local PASS, so the run counted 0 in-app
  routes; this is reported by the check as not measured, not a pass, and is unchanged by this fix.
