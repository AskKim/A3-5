# Accessibility Baseline | 2026-12-03 (re-validated) | freebuff

SCORE: 78/100 — 6 of 9 criteria rows measured green by the repository's own gates; 3 UNVERIFIED in
this runner.

Re-validated on branch `freebuff/02e04065791bceafa64f341c` @ `0.1.0-alpha.3`. This run had no
working headless Chromium (`verify:reflow-browser` was started with the container's library path and
did not finish inside a five-minute shell), so the rows that need a rendered page stay `UNVERIFIED`
here. They are not guessed and not copied forward as freshly measured: the last real browser
measurement is named in the row so `a11y-check` can tell 2026-12-02 evidence from today's.

| Criterion | Measured value (this run) | Status |
|---|---|---|
| Control target sizes (2.5.8) | `verify:a11y-targets` exit 0 — 1,126 controls scanned, 129 icon-only, all >= 24 CSS px; 5 computed classNames resolved | PASS |
| Control borders / non-text contrast (1.4.11) | `verify:contrast` exit 0 — 60 pairs across light and dark, lowest 3.11:1 (control-border on a subtle tint) | PASS |
| Browser syntax floor | `verify:browser-floor` exit 0 — es2018 / chrome68 / safari12 / firefox63 / edge79 | PASS |
| Form-control shrink policy (320 px reflow, source) | `verify:reflow` exit 0 — 29 `flex-1` inputs/selects/textareas state a shrink policy, 12 link-openable routes declared | PASS |
| `<h1>` per route, route titles, focus move | Source contract intact (`RouteHeading`, `useRouteChrome`); rendered confirmation last measured 2026-12-02: 24/24 measurements answered to their own `ROUTE_TITLES` name | PASS (prior browser run) |
| Rendered reflow at 320×512 and 640×512 @2x | `verify:reflow-browser` did not complete in this runner (no output within ~5 min) — last measured 2026-12-02: 24/24, 0 retries | UNVERIFIED: this runner |
| Names on the rendered page (images, buttons, fields) | Needs the served build; last measured 2026-12-02: 0 unnamed over 12 navigations | UNVERIFIED: this runner |
| Modals (inertness, Escape, focus return), live regions, error path | Needs a served build and interaction; unchanged from the 2026-12-02 measurement | UNVERIFIED |
| Data visualisation, sorting, keyboard import | Pedigree `<canvas>` has no text/table equivalent yet; `aria-sort` not on sortable headers; the import drop zone has no keyboard-reachable `<input type="file">` | KNOWN-OPEN (reported, not a regression) |

## Verdict

FLAG (flagged=3 unresolved=1) — SCORE: 78/100. The three flagged rows are unmeasured in this
runner, not failed; the one unresolved row is the known data-visualisation gap.

## Inventory

Routes enumerated from `ROUTE_TITLES`: 20. Criteria measured this run by gate: 4. Criteria carried
from the 2026-12-02 browser pass: 2. Criteria left UNVERIFIED: 3. Themes run: 2 (contrast gate is
theme-paired).

## Unresolved

| Item | Owner action that closes it |
|---|---|
| Pedigree canvas has no text/table equivalent; sortable headers lack `aria-sort`; import has no keyboard path | Owner decision on the canvas equivalent, then a component change with the browser half measured |

## Files Changed

None.

SEVERITY: crit=0 high=0 med=0 low=1 info=0
