# Accessibility Check | 2026-12-02T05:16:00Z | Buffy (Codebuff) | freebuff | 0.1.0-alpha.3

SCORE: 78/100
REGRESSED: 0
KNOWN-OPEN: 1

This run repeats the report contract and adds the browser half. `a11y-check` used to print its score
into the transcript and write nothing, so every run's `REGRESSED:` count died with the chat; the
baseline it compares against (`reports/a11y-baseline.md`) had never been written at all. The browser
rows that were `UNVERIFIED` in the last pass were measured this time on a served `dist/`, after
`verify:reflow-browser` was repaired (its 3-of-24 crash was Skia aborting on a container with no
fontconfig, not a layout failure).

| Criterion | Measured value | vs baseline |
|---|---|---|
| Target sizes (2.5.8) | 1114 controls, 130 icon-only, all >= 24 px | unchanged, PASS |
| Computed classNames | 5 resolved | unchanged, PASS |
| Reflow (link-openable) | 12 routes x 2 viewports = 24/24 rendered measurements, 0 retries, no page overflow (`verify:reflow-browser`) | unchanged, PASS |
| Form-control shrink | 29 `flex-1` controls state a shrink policy | unchanged, PASS |
| Route titles / focus move | 24/24 measurements answered to their own `ROUTE_TITLES` name; 8 routes need a record and stay unmeasured | measured, PASS |
| One `<h1>` per route | 1 `<h1>` on each of the 8 distinct screens the sweep reached; `lang="en-US"` on all 12 navigations | measured, PASS |
| Names on the rendered page | 0 visible images without `alt`, 0 visible buttons with no accessible name, 0 visible form controls with no label across the 12 navigations | measured, PASS |
| Contrast, both themes | not measured in a browser here | UNVERIFIED |
| Modals, live regions, error path | not measured in a browser here | UNVERIFIED |
| Canvas pedigree, `aria-sort`, import drop zone | no text equivalent for the canvas yet; `aria-sort` not on sortable headers; the import drop zone has no keyboard path | KNOWN-OPEN (reported, not a regression) |

REGRESSED rows: none. Six criteria groups are measured green on this commit — the two source gates
(`verify:a11y-targets`, `verify:reflow`) plus the rendered sweep's reflow, title, heading and
accessible-name rows, taken from 24 measurements of the served build. The two `UNVERIFIED` rows are
the ones a sweep at 320 px cannot answer: contrast needs both themes, and modal/live-region/error
inertness needs interaction. They are never reported as `PASS`.

SCOPE: 6 measured criteria groups (4 gate-backed, 2 from the served build), 2 UNVERIFIED (contrast;
modals/live regions/error path), 1 KNOWN-OPEN (canvas, `aria-sort`, import drop zone). Evidence:
`npm run -s verify:a11y-targets`, `npm run -s verify:reflow` and `npm run -s verify:reflow-browser`
all exit 0 on this commit; the DOM counts come from the same 12-route pass at 320x512@2x.
